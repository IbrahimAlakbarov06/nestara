"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { demoFilter, showDemoData } from "@/lib/demo";
import { conversation, groupMembership, message, studyGroup, studySession } from "@/lib/db/schema";
import { getGroupChat } from "@/lib/queries/study";
import { requireMember } from "@/lib/queries/viewer";
import type { GroupChatMessage, MembershipStatus } from "@/lib/types";
import { groupSchema, sessionSchema, studyErrors, type GroupData, type GroupInput, type SessionInput } from "@/lib/validation/study";
import { fail, ok, run, type ActionResult } from "./result";

const id = z.string().min(1).max(64);
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const groupColumns = (d: GroupData) => ({
  title: d.title,
  description: d.description,
  exam: d.exam,
  examName: d.exam === "Other" ? d.examName : null,
  target: d.target,
  level: d.level,
  schedule: d.schedule,
  mode: d.mode,
  country: d.mode === "Online" ? d.country || null : d.country,
  city: d.mode === "Online" ? d.city || null : d.city,
  meetingLink: d.meetingLink || null,
  capacity: d.capacity,
  visibility: d.visibility,
});

const activeCount = async (tx: Tx, groupId: string) =>
  (
    await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(groupMembership)
      .where(and(eq(groupMembership.groupId, groupId), eq(groupMembership.status, "active")))
  )[0]!.n;

/** Lock the group row: membership changes are serialized per group, so capacity can't be overshot. */
const lockGroup = async (tx: Tx, groupId: string) => (await tx.select().from(studyGroup).where(eq(studyGroup.id, groupId)).for("update").limit(1))[0];

/* ───────── Groups ───────── */

/** Create a group. The creator becomes its owner and first member; the group gets its chat. */
export async function createGroup(input: GroupInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const viewer = await requireMember();
    const r = groupSchema.safeParse(input);
    if (!r.success) return fail("invalid", studyErrors(r.error.issues) as Record<string, string>);
    const groupId = await db.transaction(async (tx) => {
      const [g] = await tx
        .insert(studyGroup)
        .values({ ...groupColumns(r.data), hostId: viewer.profileId })
        .returning({ id: studyGroup.id });
      await tx.insert(groupMembership).values({ groupId: g!.id, profileId: viewer.profileId, role: "owner" });
      await tx.insert(conversation).values({ type: "group", groupId: g!.id });
      return g!.id;
    });
    return ok({ id: groupId });
  });
}

export async function updateGroup(groupId: string, input: GroupInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    const r = groupSchema.safeParse(input);
    if (!gid.success) return fail("invalid");
    if (!r.success) return fail("invalid", studyErrors(r.error.issues) as Record<string, string>);
    return db.transaction(async (tx): Promise<ActionResult<{ id: string }>> => {
      const g = await lockGroup(tx, gid.data);
      if (!g) return fail("notFound");
      if (g.hostId !== viewer.profileId) return fail("forbidden");
      if (r.data.capacity < (await activeCount(tx, g.id))) return fail("invalid", { capacity: "capacityBelowMembers" });
      await tx.update(studyGroup).set(groupColumns(r.data)).where(eq(studyGroup.id, g.id));
      return ok({ id: g.id });
    });
  });
}

/** Delete a group (owner). Memberships, sessions and the chat go with it. */
export async function deleteGroup(groupId: string): Promise<ActionResult<true>> {
  return run(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    if (!gid.success) return fail("invalid");
    const del = await db
      .delete(studyGroup)
      .where(and(eq(studyGroup.id, gid.data), eq(studyGroup.hostId, viewer.profileId)))
      .returning({ id: studyGroup.id });
    return del.length ? ok(true) : fail("forbidden");
  });
}

type JoinResult = { status: MembershipStatus; members: number };

/** Join a public group, or request to join a private one. Blocked when the group is full. */
export async function joinGroup(groupId: string): Promise<ActionResult<JoinResult>> {
  return run(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    if (!gid.success) return fail("invalid");
    return db.transaction(async (tx): Promise<ActionResult<JoinResult>> => {
      const g = await lockGroup(tx, gid.data);
      if (!g || (g.isDemo && !(await showDemoData()))) return fail("notFound");
      const [existing] = await tx
        .select({ status: groupMembership.status })
        .from(groupMembership)
        .where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, viewer.profileId)))
        .limit(1);
      if (existing) return ok({ status: existing.status, members: await activeCount(tx, g.id) });
      const members = await activeCount(tx, g.id);
      if (members >= g.capacity) return fail("full");
      const status = g.visibility === "private" ? "requested" : "active";
      await tx.insert(groupMembership).values({ groupId: g.id, profileId: viewer.profileId, status });
      return ok({ status, members: members + (status === "active" ? 1 : 0) });
    });
  });
}

/** Leave a group, or withdraw a pending request. The owner transfers ownership or deletes the group instead. */
export async function leaveGroup(groupId: string): Promise<ActionResult<JoinResult>> {
  return run(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    if (!gid.success) return fail("invalid");
    return db.transaction(async (tx): Promise<ActionResult<JoinResult>> => {
      const g = await lockGroup(tx, gid.data);
      if (!g) return fail("notFound");
      if (g.hostId === viewer.profileId) return fail("forbidden");
      await tx.delete(groupMembership).where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, viewer.profileId)));
      return ok({ status: "none", members: await activeCount(tx, g.id) });
    });
  });
}

/* ───────── Owner: members ───────── */

async function ownerAction<T>(
  groupId: string,
  profileId: string,
  fn: (tx: Tx, g: typeof studyGroup.$inferSelect, target: string) => Promise<ActionResult<T>>
): Promise<ActionResult<T>> {
  return run(async () => {
    const viewer = await requireMember();
    const gid = id.safeParse(groupId);
    const pid = id.safeParse(profileId);
    if (!gid.success || !pid.success || pid.data === viewer.profileId) return fail("invalid");
    return db.transaction(async (tx): Promise<ActionResult<T>> => {
      const g = await lockGroup(tx, gid.data);
      if (!g) return fail("notFound");
      if (g.hostId !== viewer.profileId) return fail("forbidden");
      return fn(tx, g, pid.data);
    });
  });
}

/** Approve a request to a private group (if there's still room). */
export async function approveRequest(groupId: string, profileId: string): Promise<ActionResult<{ members: number }>> {
  return ownerAction(groupId, profileId, async (tx, g, target) => {
    if ((await activeCount(tx, g.id)) >= g.capacity) return fail("full");
    const upd = await tx
      .update(groupMembership)
      .set({ status: "active", createdAt: new Date() })
      .where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, target), eq(groupMembership.status, "requested")))
      .returning({ id: groupMembership.profileId });
    if (!upd.length) return fail("notFound");
    return ok({ members: await activeCount(tx, g.id) });
  });
}

/** Decline a request, or remove a member. */
export async function removeMember(groupId: string, profileId: string): Promise<ActionResult<{ members: number }>> {
  return ownerAction(groupId, profileId, async (tx, g, target) => {
    const del = await tx
      .delete(groupMembership)
      .where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, target)))
      .returning({ id: groupMembership.profileId });
    if (!del.length) return fail("notFound");
    return ok({ members: await activeCount(tx, g.id) });
  });
}

/** Make another active member the owner. The previous owner stays as a member. */
export async function transferOwnership(groupId: string, profileId: string): Promise<ActionResult<true>> {
  return ownerAction(groupId, profileId, async (tx, g, target) => {
    const [m] = await tx
      .select({ status: groupMembership.status })
      .from(groupMembership)
      .where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, target)))
      .limit(1);
    if (m?.status !== "active") return fail("notFound");
    await tx.update(groupMembership).set({ role: "member" }).where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, g.hostId)));
    await tx.update(groupMembership).set({ role: "owner" }).where(and(eq(groupMembership.groupId, g.id), eq(groupMembership.profileId, target)));
    await tx.update(studyGroup).set({ hostId: target }).where(eq(studyGroup.id, g.id));
    return ok(true);
  });
}

/* ───────── Owner: sessions ───────── */

type Checked<T> = { ok: true; value: T } | { ok: false; error: ActionResult<never> };

/** The viewer must own the group. */
async function ownGroup(groupId: string): Promise<Checked<string>> {
  const viewer = await requireMember();
  const gid = id.safeParse(groupId);
  if (!gid.success) return { ok: false, error: fail("invalid") };
  const [g] = await db.select({ hostId: studyGroup.hostId }).from(studyGroup).where(eq(studyGroup.id, gid.data)).limit(1);
  if (!g) return { ok: false, error: fail("notFound") };
  if (g.hostId !== viewer.profileId) return { ok: false, error: fail("forbidden") };
  return { ok: true, value: gid.data };
}

const sessionColumns = (d: z.output<typeof sessionSchema>) => ({
  startsAt: new Date(d.startsAt),
  durationMinutes: d.durationMinutes,
  topic: d.topic,
  location: d.location || null,
  link: d.link || null,
});

export async function createSession(groupId: string, input: SessionInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const own = await ownGroup(groupId);
    if (!own.ok) return own.error;
    const r = sessionSchema.safeParse(input);
    if (!r.success) return fail("invalid", studyErrors(r.error.issues) as Record<string, string>);
    const [s] = await db
      .insert(studySession)
      .values({ groupId: own.value, ...sessionColumns(r.data) })
      .returning({ id: studySession.id });
    return ok({ id: s!.id });
  });
}

export async function updateSession(groupId: string, sessionId: string, input: SessionInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const own = await ownGroup(groupId);
    if (!own.ok) return own.error;
    const sid = id.safeParse(sessionId);
    const r = sessionSchema.safeParse(input);
    if (!sid.success) return fail("invalid");
    if (!r.success) return fail("invalid", studyErrors(r.error.issues) as Record<string, string>);
    const upd = await db
      .update(studySession)
      .set(sessionColumns(r.data))
      .where(and(eq(studySession.id, sid.data), eq(studySession.groupId, own.value)))
      .returning({ id: studySession.id });
    return upd.length ? ok({ id: sid.data }) : fail("notFound");
  });
}

export async function deleteSession(groupId: string, sessionId: string): Promise<ActionResult<true>> {
  return run(async () => {
    const own = await ownGroup(groupId);
    if (!own.ok) return own.error;
    const sid = id.safeParse(sessionId);
    if (!sid.success) return fail("invalid");
    const del = await db
      .delete(studySession)
      .where(and(eq(studySession.id, sid.data), eq(studySession.groupId, own.value)))
      .returning({ id: studySession.id });
    return del.length ? ok(true) : fail("notFound");
  });
}

/* ───────── Group chat (members only) ───────── */

/** The viewer must be an active member; returns the group's conversation. */
async function memberChat(groupId: string): Promise<Checked<{ viewer: Awaited<ReturnType<typeof requireMember>>; groupId: string; conversationId: string }>> {
  const viewer = await requireMember();
  const gid = id.safeParse(groupId);
  if (!gid.success) return { ok: false, error: fail("invalid") };
  const [row] = await db
    .select({ conversationId: conversation.id })
    .from(conversation)
    .innerJoin(
      groupMembership,
      and(eq(groupMembership.groupId, conversation.groupId), eq(groupMembership.profileId, viewer.profileId), eq(groupMembership.status, "active"))
    )
    .innerJoin(studyGroup, eq(studyGroup.id, conversation.groupId))
    .where(and(eq(conversation.groupId, gid.data), await demoFilter(studyGroup.isDemo)))
    .limit(1);
  if (!row) return { ok: false, error: fail("forbidden") };
  return { ok: true, value: { viewer, groupId: gid.data, conversationId: row.conversationId } };
}

const chatSchema = z.object({ text: z.string().trim().min(1).max(2000) });

export async function sendGroupMessage(groupId: string, text: string): Promise<ActionResult<GroupChatMessage>> {
  return run(async () => {
    const c = await memberChat(groupId);
    if (!c.ok) return c.error;
    const chat = c.value;
    const r = chatSchema.safeParse({ text });
    if (!r.success) return fail("invalid");
    const now = new Date();
    const [m] = await db.insert(message).values({ conversationId: chat.conversationId, senderId: chat.viewer.profileId, body: r.data.text, createdAt: now }).returning();
    await db.update(conversation).set({ lastMessageAt: now }).where(eq(conversation.id, chat.conversationId));
    return ok({
      id: m!.id,
      senderId: m!.senderId,
      senderName: chat.viewer.name,
      senderPhoto: chat.viewer.photo,
      text: m!.body,
      createdAt: m!.createdAt.toISOString(),
    });
  });
}

/** Polling (~every 4s on the group page): messages newer than `after`. */
export async function pollGroupChat(groupId: string, after: string | null): Promise<ActionResult<GroupChatMessage[]>> {
  return run(async () => {
    const c = await memberChat(groupId);
    if (!c.ok) return c.error;
    const chat = c.value;
    const since = after && !Number.isNaN(Date.parse(after)) ? new Date(after) : undefined;
    return ok(await getGroupChat(chat.groupId, since));
  });
}
