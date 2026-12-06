"use server";

import { and, asc, eq, gt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  comment,
  connection,
  conversation,
  conversationParticipant,
  groupMembership,
  message,
  post,
  postLike,
  studentProfile,
  studyGroup,
} from "@/lib/db/schema";
import { AUTO_REPLIES, COMMUNITY_GROUP_IDS, TOPICS } from "@/lib/data/content";
import { listConversations } from "@/lib/queries/social";
import { acceptDueDemoRequests, getUnreadCount, requireMember } from "@/lib/queries/viewer";
import type { Comment, Conversation, Message, Post, Student } from "@/lib/types";
import { fail, ok, run, type ActionResult } from "./result";

const id = z.string().min(1).max(64);

/* ───────── Study groups ───────── */

export async function toggleGroupMembership(groupId: string): Promise<ActionResult<{ joined: boolean; members: number }>> {
  return run<{ joined: boolean; members: number }>(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    if (!gid.success) return fail("invalid");

    return db.transaction(async (tx): Promise<ActionResult<{ joined: boolean; members: number }>> => {
      // Lock the group row so concurrent joins can't overshoot capacity.
      const [g] = await tx.select().from(studyGroup).where(eq(studyGroup.id, gid.data)).for("update").limit(1);
      if (!g) return fail("notFound");
      const count = async () =>
        g.baseMembers + (await tx.select({ n: sql<number>`count(*)::int` }).from(groupMembership).where(eq(groupMembership.groupId, g.id)))[0]!.n;

      const removed = await tx
        .delete(groupMembership)
        .where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, viewer.profileId)))
        .returning();
      if (removed.length) return ok({ joined: false, members: await count() });

      if ((await count()) >= g.capacity) return fail("full");
      await tx.insert(groupMembership).values({ groupId: g.id, profileId: viewer.profileId }).onConflictDoNothing();
      return ok({ joined: true, members: await count() });
    });
  });
}

/* ───────── Community ───────── */

const postSchema = z.object({
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(1).max(4000),
  group: z.enum(COMMUNITY_GROUP_IDS as [string, ...string[]]),
  topic: z.enum(TOPICS.map((t) => t.id) as [Post["topic"], ...Post["topic"][]]),
});

export async function createPost(input: z.input<typeof postSchema>): Promise<ActionResult<Post>> {
  return run(async () => {
    const viewer = await requireMember();
    const r = postSchema.safeParse(input);
    if (!r.success) return fail("invalid");
    const [p] = await db.insert(post).values({ authorId: viewer.profileId, ...r.data }).returning();
    return ok({
      id: p!.id,
      authorId: p!.authorId,
      group: p!.group,
      topic: p!.topic,
      title: p!.title,
      body: p!.body,
      createdAt: p!.createdAt.toISOString(),
      likes: 0,
      liked: false,
      comments: [],
    });
  });
}

export async function deletePost(postId: string): Promise<ActionResult> {
  return run(async () => {
    const viewer = await requireMember();
    const pid = id.safeParse(postId);
    if (!pid.success) return fail("invalid");
    const del = await db.delete(post).where(and(eq(post.id, pid.data), eq(post.authorId, viewer.profileId))).returning({ id: post.id });
    return del.length ? ok(null) : fail("forbidden");
  });
}

export async function togglePostLike(postId: string): Promise<ActionResult<{ liked: boolean; likes: number }>> {
  return run(async () => {
    const viewer = await requireMember();
    const pid = id.safeParse(postId);
    if (!pid.success) return fail("invalid");
    const [p] = await db.select({ id: post.id, baseLikes: post.baseLikes }).from(post).where(eq(post.id, pid.data)).limit(1);
    if (!p) return fail("notFound");

    const removed = await db
      .delete(postLike)
      .where(and(eq(postLike.postId, p.id), eq(postLike.profileId, viewer.profileId)))
      .returning();
    if (!removed.length) await db.insert(postLike).values({ postId: p.id, profileId: viewer.profileId }).onConflictDoNothing();
    const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(postLike).where(eq(postLike.postId, p.id))) as [{ n: number }];
    return ok({ liked: !removed.length, likes: p.baseLikes + n });
  });
}

const commentSchema = z.object({ postId: id, text: z.string().trim().min(1).max(1000) });

export async function addComment(postId: string, text: string): Promise<ActionResult<Comment>> {
  return run(async () => {
    const viewer = await requireMember();
    const r = commentSchema.safeParse({ postId, text });
    if (!r.success) return fail("invalid");
    const [p] = await db.select({ id: post.id }).from(post).where(eq(post.id, r.data.postId)).limit(1);
    if (!p) return fail("notFound");
    const [c] = await db.insert(comment).values({ postId: p.id, authorId: viewer.profileId, body: r.data.text }).returning();
    return ok({ id: c!.id, authorId: c!.authorId, text: c!.body, createdAt: c!.createdAt.toISOString() });
  });
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  return run(async () => {
    const viewer = await requireMember();
    const cid = id.safeParse(commentId);
    if (!cid.success) return fail("invalid");
    const del = await db
      .delete(comment)
      .where(and(eq(comment.id, cid.data), eq(comment.authorId, viewer.profileId)))
      .returning({ id: comment.id });
    return del.length ? ok(null) : fail("forbidden");
  });
}

/* ───────── Messages ───────── */

async function areConnected(a: string, b: string) {
  const [row] = await db
    .select({ id: connection.id })
    .from(connection)
    .where(
      and(
        eq(connection.status, "accepted"),
        sql`least(${connection.requesterId}, ${connection.addresseeId}) = least(${a}::text, ${b}::text)`,
        sql`greatest(${connection.requesterId}, ${connection.addresseeId}) = greatest(${a}::text, ${b}::text)`
      )
    )
    .limit(1);
  return !!row;
}

/** Find or create the 1:1 conversation with an accepted connection. */
export async function openConversation(profileId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const viewer = await requireMember();
    const other = id.safeParse(profileId);
    if (!other.success || other.data === viewer.profileId) return fail("invalid");
    await acceptDueDemoRequests(viewer.profileId);
    if (!(await areConnected(viewer.profileId, other.data))) return fail("forbidden");

    const [existing] = await db
      .select({ id: conversationParticipant.conversationId })
      .from(conversationParticipant)
      .where(
        and(
          eq(conversationParticipant.profileId, viewer.profileId),
          sql`exists (select 1 from ${conversationParticipant} cp2 where cp2.conversation_id = ${conversationParticipant.conversationId} and cp2.profile_id = ${other.data})`
        )
      )
      .limit(1);
    if (existing) return ok({ id: existing.id });

    const convId = await db.transaction(async (tx) => {
      const [c] = await tx.insert(conversation).values({}).returning({ id: conversation.id });
      await tx.insert(conversationParticipant).values([
        { conversationId: c!.id, profileId: viewer.profileId },
        { conversationId: c!.id, profileId: other.data },
      ]);
      return c!.id;
    });
    return ok({ id: convId });
  });
}

const DEMO_REPLY_DELAY_MS = 2200;
const sendSchema = z.object({ conversationId: id, text: z.string().trim().min(1).max(2000) });

/** Send a message. Only participants who are (still) connected may write. Demo students reply a moment later. */
export async function sendMessage(conversationId: string, text: string): Promise<ActionResult<{ message: Message; replyAt: string | null }>> {
  return run(async () => {
    const viewer = await requireMember();
    const r = sendSchema.safeParse({ conversationId, text });
    if (!r.success) return fail("invalid");

    const [other] = await db
      .select({ id: studentProfile.id, userId: studentProfile.userId })
      .from(conversationParticipant)
      .innerJoin(studentProfile, eq(studentProfile.id, conversationParticipant.profileId))
      .where(
        and(
          eq(conversationParticipant.conversationId, r.data.conversationId),
          ne(conversationParticipant.profileId, viewer.profileId),
          sql`exists (select 1 from ${conversationParticipant} me where me.conversation_id = ${r.data.conversationId} and me.profile_id = ${viewer.profileId})`
        )
      )
      .limit(1);
    if (!other) return fail("notFound");
    if (!(await areConnected(viewer.profileId, other.id))) return fail("forbidden");

    const now = new Date();
    const [m] = await db
      .insert(message)
      .values({ conversationId: r.data.conversationId, senderId: viewer.profileId, body: r.data.text, createdAt: now })
      .returning();
    await db.update(conversation).set({ lastMessageAt: now }).where(eq(conversation.id, r.data.conversationId));
    await db
      .update(conversationParticipant)
      .set({ lastReadAt: now })
      .where(and(eq(conversationParticipant.conversationId, r.data.conversationId), eq(conversationParticipant.profileId, viewer.profileId)));

    // Demo students "type" and reply. The reply is stored with a future timestamp and
    // becomes visible to polling once that moment passes. One queued reply at a time.
    let replyAt: Date | null = null;
    if (other.userId === null) {
      const [queued] = await db
        .select({ at: message.createdAt })
        .from(message)
        .where(and(eq(message.conversationId, r.data.conversationId), eq(message.senderId, other.id), gt(message.createdAt, sql`now()`)))
        .orderBy(asc(message.createdAt))
        .limit(1);
      if (queued) replyAt = queued.at;
      else {
        replyAt = new Date(now.getTime() + DEMO_REPLY_DELAY_MS);
        const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)]!;
        await db.insert(message).values({ conversationId: r.data.conversationId, senderId: other.id, body: reply, createdAt: replyAt });
      }
    }

    return ok({
      message: { id: m!.id, senderId: m!.senderId, text: m!.body, createdAt: m!.createdAt.toISOString() },
      replyAt: replyAt?.toISOString() ?? null,
    });
  });
}

/** Polling endpoint for /messages (~every 4s): marks the open thread read and returns the inbox. */
export async function pollInbox(activeConversationId: string | null): Promise<ActionResult<{ conversations: Conversation[]; people: Student[]; unread: number }>> {
  return run(async () => {
    const viewer = await requireMember();
    const active = activeConversationId ? id.safeParse(activeConversationId) : null;
    if (active?.success) {
      await db
        .update(conversationParticipant)
        .set({ lastReadAt: sql`greatest(${conversationParticipant.lastReadAt}, now())` })
        .where(and(eq(conversationParticipant.conversationId, active.data), eq(conversationParticipant.profileId, viewer.profileId)));
    }
    const [{ conversations, people }, unread] = await Promise.all([listConversations(viewer.profileId), getUnreadCount(viewer.profileId)]);
    return ok({ conversations, people, unread });
  });
}
