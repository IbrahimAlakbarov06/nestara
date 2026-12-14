import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { conversation, groupMembership } from "@/lib/db/schema";
import { getViewer } from "./viewer";
import type { Viewer } from "@/lib/types";

/** JSON for pollers: never cached anywhere. */
export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store, max-age=0" } });

/** The signed-in member (basics saved) or an error response for a poller. */
export async function pollViewer(): Promise<{ viewer: Viewer } | { error: Response }> {
  const viewer = await getViewer();
  if (!viewer) return { error: json({ error: "unauthorized" }, 401) };
  if (!viewer.basics) return { error: json({ error: "onboarding" }, 403) };
  return { viewer };
}

/** `?since=` as a Date (falls back to "now", i.e. nothing new yet). */
export function parseSince(url: string): Date {
  const raw = new URL(url).searchParams.get("since");
  const t = raw ? Date.parse(raw) : NaN;
  return Number.isNaN(t) ? new Date() : new Date(Math.min(t, Date.now()));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether the viewer is an active member of the group (group chats have no participant rows). */
export async function isActiveMember(groupId: string, profileId: string): Promise<boolean> {
  if (!UUID.test(groupId)) return false;
  const [row] = await db
    .select({ id: conversation.id })
    .from(conversation)
    .innerJoin(
      groupMembership,
      and(eq(groupMembership.groupId, conversation.groupId), eq(groupMembership.profileId, profileId), eq(groupMembership.status, "active"))
    )
    .where(eq(conversation.groupId, groupId))
    .limit(1);
  return !!row;
}
