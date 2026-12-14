import "server-only";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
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

  const rows = await db
    .select({ p: post, likes: likeCount, liked: likedByMe })
    .from(post)
    .orderBy(desc(post.createdAt))
    .limit(POST_LIMIT);

  const ids = rows.map((r) => r.p.id);
  const comments = ids.length
    ? (
        await db
          .select({ c: comment })
          .from(comment)
          .where(inArray(comment.postId, ids))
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
    likes,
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

/** Messages kept per conversation on /messages (older ones aren't loaded). */
export const THREAD_LIMIT = 100;
/** Polls re-read this much before the cursor, so a message committed late is never missed (the client dedupes by id). */
const POLL_OVERLAP_MS = 5_000;

export interface ConversationSummary {
  id: string;
  withId: string;
  unread: number;
  lastMessageAt: string;
}

const CP_CONV = sql.raw(`"conversation_participant"."conversation_id"`);
const CP_READ = sql.raw(`"conversation_participant"."last_read_at"`);
const CONV_CREATED = sql.raw(`"conversation"."created_at"`);

/** One row per conversation of the viewer: the other participant, unread count and last activity. */
async function summaries(profileId: string): Promise<ConversationSummary[]> {
  const rows = await db
    .select({
      id: conversationParticipant.conversationId,
      // Outer columns written out in full: a bare column name inside the subquery would bind to the inner table.
      withId: sql<string | null>`(select o.profile_id from ${conversationParticipant} o where o.conversation_id = ${CP_CONV} and o.profile_id <> ${profileId} limit 1)`,
      unread: sql<number>`(select count(*)::int from ${message} m where m.conversation_id = ${CP_CONV} and m.sender_id <> ${profileId} and m.created_at > ${CP_READ})`,
      lastAt: sql<string>`coalesce((select max(m.created_at) from ${message} m where m.conversation_id = ${CP_CONV}), ${CONV_CREATED})`,
    })
    .from(conversationParticipant)
    .innerJoin(conversation, eq(conversation.id, conversationParticipant.conversationId))
    .where(eq(conversationParticipant.profileId, profileId));
  return rows
    .filter((r): r is typeof r & { withId: string } => !!r.withId)
    .map((r) => ({ id: r.id, withId: r.withId, unread: Number(r.unread), lastMessageAt: new Date(r.lastAt).toISOString() }))
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
}

const toMessage = (x: { id: string; senderId: string; body: string; createdAt: Date }) => ({ id: x.id, senderId: x.senderId, text: x.body, createdAt: x.createdAt.toISOString() });

/** The viewer's inbox: every conversation with its latest THREAD_LIMIT messages. */
export async function listConversations(profileId: string): Promise<{ conversations: Conversation[]; people: Student[] }> {
  const sums = await summaries(profileId);
  if (!sums.length) return { conversations: [], people: [] };
  const ids = sums.map((s) => s.id);
  const ranked = db
    .select({
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt,
      rn: sql<number>`row_number() over (partition by ${message.conversationId} order by ${message.createdAt} desc)`.as("rn"),
    })
    .from(message)
    .where(inArray(message.conversationId, ids))
    .as("ranked");
  const [people, msgs] = await Promise.all([
    db.select().from(studentProfile).where(inArray(studentProfile.id, Array.from(new Set(sums.map((s) => s.withId))))),
    db.select().from(ranked).where(lte(ranked.rn, THREAD_LIMIT)),
  ]);
  const by = new Map<string, Conversation["messages"]>();
  for (const m of msgs) (by.get(m.conversationId) ?? by.set(m.conversationId, []).get(m.conversationId)!).push(toMessage(m));
  const conversations: Conversation[] = sums.map((s) => ({
    ...s,
    messages: (by.get(s.id) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }));
  return { conversations, people: people.map(toStudent) };
}

export interface InboxDelta {
  summaries: ConversationSummary[];
  messages: (Conversation["messages"][number] & { conversationId: string })[];
  people: Student[];
  unread: number;
  /** Pass back as `since` next time. */
  cursor: string;
}

/** What changed in the viewer's inbox since `since` (for the /messages poller). */
export async function getInboxDelta(profileId: string, since: Date): Promise<InboxDelta> {
  const sums = await summaries(profileId);
  const ids = sums.map((s) => s.id);
  const from = new Date(since.getTime() - POLL_OVERLAP_MS);
  const fresh = ids.length
    ? await db
        .select()
        .from(message)
        .where(and(inArray(message.conversationId, ids), sql`${message.createdAt} > ${from}`))
        .orderBy(asc(message.createdAt))
        .limit(500)
    : [];
  // Profiles only for conversations that are new or active since the cursor.
  const touched = sums.filter((s) => new Date(s.lastMessageAt) > from).map((s) => s.withId);
  const people = touched.length ? (await db.select().from(studentProfile).where(inArray(studentProfile.id, touched))).map(toStudent) : [];
  const newest = fresh.at(-1)?.createdAt;
  return {
    summaries: sums,
    messages: fresh.map((m) => ({ ...toMessage(m), conversationId: m.conversationId })),
    people,
    unread: sums.reduce((n, s) => n + s.unread, 0),
    cursor: (newest && newest > since ? newest : since).toISOString(),
  };
}
