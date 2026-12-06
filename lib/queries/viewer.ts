import "server-only";
import { cache } from "react";
import { and, eq, inArray, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoFilter } from "@/lib/demo";
import { connection, conversationParticipant, message, studentProfile } from "@/lib/db/schema";
import { completeness } from "@/lib/completeness";
import { getSession, OnboardingRequiredError, UnauthorizedError } from "@/lib/session";
import type { ConnectionState, Viewer } from "@/lib/types";

/** Seeded (demo) students accept connection requests after this long. */
export const DEMO_ACCEPT_AFTER_SECONDS = 3;

/**
 * The signed-in user + their student profile, or null for guests.
 * The profile is normally created at sign-up; this also repairs a missing one.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await getSession();
  if (!session) return null;
  const { user } = session;
  const cols = {
    id: studentProfile.id,
    name: studentProfile.name,
    photo: studentProfile.photo,
    gender: studentProfile.gender,
    roommateGender: studentProfile.roommateGender,
    basicsCompletedAt: studentProfile.basicsCompletedAt,
    interests: studentProfile.interests,
    bio: studentProfile.bio,
    budget: studentProfile.budget,
    exam: studentProfile.exam,
  };
  let [p] = await db.select(cols).from(studentProfile).where(eq(studentProfile.userId, user.id)).limit(1);
  if (!p) {
    [p] = await db
      .insert(studentProfile)
      .values({ userId: user.id, name: user.name })
      .onConflictDoUpdate({ target: studentProfile.userId, set: { updatedAt: new Date() } })
      .returning(cols);
  }
  const basics = p!.basicsCompletedAt !== null;
  const c = completeness({ basics, interests: p!.interests, bio: p!.bio, hasRoommate: p!.budget !== null, hasStudy: p!.exam !== null });
  return {
    userId: user.id,
    email: user.email,
    locale: user.locale === "az" ? "az" : "en",
    profileId: p!.id,
    name: p!.name,
    photo: p!.photo,
    gender: p!.gender,
    roommateGender: p!.budget !== null ? (p!.roommateGender ?? "any") : null,
    basics,
    completeness: c.percent,
    missing: c.missing,
  };
});

/** For Server Actions: the viewer, or throw (→ the client opens the auth prompt). */
export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) throw new UnauthorizedError();
  return v;
}

/**
 * For every social Server Action: a signed-in viewer who has saved the required basics.
 * Without them it throws OnboardingRequiredError (→ the client goes to /onboarding).
 */
export async function requireMember(): Promise<Viewer> {
  const v = await requireViewer();
  if (!v.basics) throw new OnboardingRequiredError();
  return v;
}

/** Demo students "accept" pending requests once they're a few seconds old — no timers on serverless. */
export async function acceptDueDemoRequests(profileId: string) {
  return db
    .update(connection)
    .set({ status: "accepted", respondedAt: new Date() })
    .where(
      and(
        eq(connection.requesterId, profileId),
        eq(connection.status, "pending"),
        lt(connection.createdAt, sql`now() - make_interval(secs => ${DEMO_ACCEPT_AFTER_SECONDS})`),
        inArray(connection.addresseeId, db.select({ id: studentProfile.id }).from(studentProfile).where(eq(studentProfile.isDemo, true)))
      )
    )
    .returning({ addresseeId: connection.addresseeId });
}

/** Connection state for every profile the viewer has a relationship with. Declined requests stay "pending" for the requester. */
export async function getConnectionMap(profileId: string): Promise<Record<string, ConnectionState>> {
  await acceptDueDemoRequests(profileId);
  const rows = await db
    .select({ requesterId: connection.requesterId, addresseeId: connection.addresseeId, status: connection.status })
    .from(connection)
    .where(or(eq(connection.requesterId, profileId), eq(connection.addresseeId, profileId)));
  const map: Record<string, ConnectionState> = {};
  for (const r of rows) {
    const mine = r.requesterId === profileId;
    const other = mine ? r.addresseeId : r.requesterId;
    if (r.status === "accepted") map[other] = "connected";
    else if (r.status === "pending") map[other] = mine ? "pending" : "incoming";
    else if (mine) map[other] = "pending"; // declined: don't reveal it to the requester
  }
  return map;
}

export async function getUnreadCount(profileId: string): Promise<number> {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(message)
    .innerJoin(
      conversationParticipant,
      and(eq(conversationParticipant.conversationId, message.conversationId), eq(conversationParticipant.profileId, profileId))
    )
    .innerJoin(studentProfile, eq(studentProfile.id, message.senderId))
    .where(
      and(
        ne(message.senderId, profileId),
        sql`${message.createdAt} > ${conversationParticipant.lastReadAt}`,
        sql`${message.createdAt} <= now()`,
        await demoFilter(studentProfile.isDemo)
      )
    );
  return r?.n ?? 0;
}

export interface ViewerState {
  viewer: Viewer;
  connections: Record<string, ConnectionState>;
  unread: number;
}

/** Everything the layout needs for the signed-in chrome (navbar badges, connect buttons). */
export const getViewerState = cache(async (): Promise<ViewerState | null> => {
  const viewer = await getViewer();
  if (!viewer) return null;
  const [connections, unread] = await Promise.all([getConnectionMap(viewer.profileId), getUnreadCount(viewer.profileId)]);
  return { viewer, connections, unread };
});
