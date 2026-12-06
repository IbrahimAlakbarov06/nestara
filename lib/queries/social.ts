import "server-only";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoFilter, showDemoData } from "@/lib/demo";
import {
  comment,
  conversation,
  conversationParticipant,
  message,
  post,
  postLike,
  studentProfile,
} from "@/lib/db/schema";
import type { Comment, Conversation, Post, Student } from "@/lib/types";
import { toStudent } from "./students";

/* ───────── Community ───────── */

const POST_LIMIT = 100;

export async function listPosts(viewerProfileId: string | null): Promise<{ posts: Post[]; authors: Student[] }> {
  const likeCount = sql<number>`(select count(*)::int from ${postLike} where ${postLike.postId} = ${post.id})`;
  const likedByMe = viewerProfileId
    ? sql<boolean>`exists(select 1 from ${postLike} where ${postLike.postId} = ${post.id} and ${postLike.profileId} = ${viewerProfileId})`
    : sql<boolean>`false`;

  const showDemo = await showDemoData();
  // Real members' posts first, then demo posts (if shown); newest first within each.
  const rows = await db
    .select({ p: post, likes: likeCount, liked: likedByMe })
    .from(post)
    .where(showDemo ? undefined : eq(post.isDemo, false))
    .orderBy(asc(post.isDemo), desc(post.createdAt))
    .limit(POST_LIMIT);

  const ids = rows.map((r) => r.p.id);
  const comments = ids.length
    ? (
        await db
          .select({ c: comment })
          .from(comment)
          .innerJoin(studentProfile, eq(studentProfile.id, comment.authorId))
          .where(and(inArray(comment.postId, ids), showDemo ? undefined : eq(studentProfile.isDemo, false)))
          .orderBy(asc(comment.createdAt))
      ).map((r) => r.c)
    : [];

  const byPost = new Map<string, Comment[]>();
  for (const c of comments) {
    const list = byPost.get(c.postId) ?? [];
    list.push({ id: c.id, authorId: c.authorId, text: c.body, createdAt: c.createdAt.toISOString() });
    byPost.set(c.postId, list);
  }

  const posts: Post[] = rows.map(({ p, likes, liked }) => ({
    id: p.id,
    authorId: p.authorId,
    group: p.group,
    topic: p.topic,
    title: p.title,
    body: p.body,
    createdAt: p.createdAt.toISOString(),
    likes: p.baseLikes + likes,
    liked,
    comments: byPost.get(p.id) ?? [],
  }));

  const authorIds = Array.from(new Set([...rows.map((r) => r.p.authorId), ...comments.map((c) => c.authorId)]));
  const authors = authorIds.length
    ? (await db.select().from(studentProfile).where(inArray(studentProfile.id, authorIds))).map(toStudent)
    : [];

  return { posts, authors };
}

/* ───────── Messages ───────── */

/** The viewer's inbox: every conversation with its visible messages (demo replies appear once their time comes). */
export async function listConversations(profileId: string): Promise<{ conversations: Conversation[]; people: Student[] }> {
  const mine = await db
    .select({ id: conversationParticipant.conversationId, lastReadAt: conversationParticipant.lastReadAt, createdAt: conversation.createdAt })
    .from(conversationParticipant)
    .innerJoin(conversation, eq(conversation.id, conversationParticipant.conversationId))
    .where(eq(conversationParticipant.profileId, profileId));
  if (!mine.length) return { conversations: [], people: [] };

  const convIds = mine.map((m) => m.id);
  const [others, msgs] = await Promise.all([
    db
      .select({ conversationId: conversationParticipant.conversationId, profile: studentProfile })
      .from(conversationParticipant)
      .innerJoin(studentProfile, eq(studentProfile.id, conversationParticipant.profileId))
      .where(
        and(
          inArray(conversationParticipant.conversationId, convIds),
          ne(conversationParticipant.profileId, profileId),
          await demoFilter(studentProfile.isDemo) // chats with demo students disappear when demo data is hidden
        )
      ),
    db
      .select()
      .from(message)
      .where(and(inArray(message.conversationId, convIds), lte(message.createdAt, sql`now()`)))
      .orderBy(asc(message.createdAt)),
  ]);

  const otherBy = new Map(others.map((o) => [o.conversationId, o.profile]));
  const conversations: Conversation[] = mine
    .filter((m) => otherBy.has(m.id))
    .map((m) => {
      const list = msgs.filter((x) => x.conversationId === m.id);
      const last = list[list.length - 1];
      return {
        id: m.id,
        withId: otherBy.get(m.id)!.id,
        messages: list.map((x) => ({ id: x.id, senderId: x.senderId, text: x.body, createdAt: x.createdAt.toISOString() })),
        unread: list.filter((x) => x.senderId !== profileId && x.createdAt > m.lastReadAt).length,
        lastMessageAt: (last?.createdAt ?? m.createdAt).toISOString(),
      };
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  return { conversations, people: others.map((o) => toStudent(o.profile)) };
}
