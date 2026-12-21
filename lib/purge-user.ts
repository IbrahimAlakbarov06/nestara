import { eq, inArray } from "drizzle-orm";
import { deleteAvatar } from "@/lib/blob";
import { db, type DB } from "@/lib/db";
import { findUserByEmail, isMockUser } from "@/lib/mock-user";
import { conversation, conversationParticipant, studentProfile, user } from "@/lib/db/schema";

type Tx = DB | Parameters<Parameters<DB["transaction"]>[0]>[0];

/**
 * What must go before a `user` row is deleted, beyond what the foreign keys cascade
 * (profile, connections, posts, likes, comments, memberships, sessions, accounts, 2FA):
 *  - the user's 1:1 conversations (shared rows, incl. the other side's messages);
 *  - the uploaded avatar, which lives in Vercel Blob, outside the database.
 * (No `server-only` import: lib/auth.ts uses this and the Better Auth CLI loads that file.)
 */
export async function deleteUserConversations(tx: Tx, userId: string): Promise<void> {
  const mine = tx
    .select({ id: conversationParticipant.conversationId })
    .from(conversationParticipant)
    .innerJoin(studentProfile, eq(studentProfile.id, conversationParticipant.profileId))
    .where(eq(studentProfile.userId, userId));
  await tx.delete(conversation).where(inArray(conversation.id, mine));
}

export async function getUserPhoto(userId: string): Promise<string | null> {
  const [p] = await db.select({ photo: studentProfile.photo }).from(studentProfile).where(eq(studentProfile.userId, userId));
  return p?.photo ?? null;
}

/** Self-service deletion (Better Auth `deleteUser.beforeDelete`). The admin delete does the same in its own transaction. */
export async function purgeUserData(userId: string): Promise<void> {
  const photo = await getUserPhoto(userId);
  await deleteUserConversations(db, userId);
  await deleteAvatar(photo);
}

/** Delete an account and everything it owns: conversations + the user row (the rest cascades) in one transaction, then the Blob avatar. */
export async function removeUserCompletely(userId: string): Promise<void> {
  const photo = await getUserPhoto(userId);
  await db.transaction(async (tx) => {
    await deleteUserConversations(tx, userId);
    await tx.delete(user).where(eq(user.id, userId));
  });
  await deleteAvatar(photo);
}

/** A real sign-up with a mock account's email replaces the mock account. Never touches a real user. */
export async function removeMockUserByEmail(email: string): Promise<void> {
  const u = await findUserByEmail(email);
  if (u && isMockUser(u)) await removeUserCompletely(u.id);
}
