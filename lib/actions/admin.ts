"use server";

import { updateTag } from "next/cache";
import { and, count, eq, gt, ne, or, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { adminAuditLog, session, user } from "@/lib/db/schema";
import { deleteAvatar } from "@/lib/blob";
import { deleteUserConversations, getUserPhoto } from "@/lib/purge-user";
import { requireAdmin, type Admin } from "@/lib/admin/guard";
import { ADMIN_STATS_TAG } from "@/lib/admin/queries";
import { fail, ok, run, type ActionResult } from "./result";

/** At most this many admin mutations per admin per minute (counted from the audit log itself). */
const RATE_LIMIT = 30;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const userId = z.string().min(1).max(64);

async function rateLimited(admin: Admin): Promise<boolean> {
  const [r] = await db
    .select({ n: count() })
    .from(adminAuditLog)
    .where(and(eq(adminAuditLog.adminId, admin.id), gt(adminAuditLog.createdAt, sql`now() - interval '1 minute'`)));
  return (r?.n ?? 0) >= RATE_LIMIT;
}

function audit(tx: Tx, admin: Admin, action: string, targetId: string | null, details: Record<string, unknown> = {}) {
  return tx.insert(adminAuditLog).values({ adminId: admin.id, action, targetType: "user", targetId, details });
}

/** The target user, if it exists. */
async function target(id: string) {
  const [u] = await db.select({ id: user.id, email: user.email, role: user.role, banned: user.banned }).from(user).where(eq(user.id, id)).limit(1);
  return u ?? null;
}

/** Whether `id` is the only admin who can still sign in. */
async function isLastAdmin(id: string): Promise<boolean> {
  const [r] = await db
    .select({ n: count() })
    .from(user)
    .where(and(eq(user.role, "admin"), or(isNull(user.banned), eq(user.banned, false)), ne(user.id, id)));
  return (r?.n ?? 0) === 0;
}

/** Common prelude for every mutation: admin + 2FA (else "notFound"), validated input, rate limit. */
async function prelude<T extends z.ZodTypeAny>(schema: T, input: unknown): Promise<{ admin: Admin; data: z.infer<T> } | ActionResult<never>> {
  const admin = await requireAdmin();
  const r = schema.safeParse(input);
  if (!r.success) return fail("invalid");
  if (await rateLimited(admin)) return fail("rateLimited");
  return { admin, data: r.data };
}

const isFail = (x: unknown): x is ActionResult<never> => typeof x === "object" && x !== null && "ok" in x;

/** Recompute the dashboard numbers now instead of waiting for the 60 s cache. Read-only: no audit row. */
export async function refreshAdminStats(): Promise<ActionResult> {
  return run(async () => {
    await requireAdmin();
    updateTag(ADMIN_STATS_TAG);
    return ok(true);
  });
}

/** Sign the user out everywhere. */
export async function revokeUserSessions(input: { userId: string }): Promise<ActionResult<{ revoked: number }>> {
  return run(async () => {
    const p = await prelude(z.object({ userId }), input);
    if (isFail(p)) return p;
    const { admin, data } = p;
    if (!(await target(data.userId))) return fail("notFound");
    const revoked = await db.transaction(async (tx) => {
      const rows = await tx.delete(session).where(eq(session.userId, data.userId)).returning({ id: session.id });
      await audit(tx, admin, "user.sessions_revoked", data.userId, { count: rows.length });
      return rows.length;
    });
    updateTag(ADMIN_STATS_TAG);
    return ok({ revoked });
  });
}

/** Ban (with a reason) and sign out everywhere. Never yourself, never the last admin. */
export async function banUser(input: { userId: string; reason: string }): Promise<ActionResult> {
  return run(async () => {
    const p = await prelude(z.object({ userId, reason: z.string().trim().min(3).max(300) }), input);
    if (isFail(p)) return p;
    const { admin, data } = p;
    if (data.userId === admin.id) return fail("forbidden", { reason: "self" });
    const u = await target(data.userId);
    if (!u) return fail("notFound");
    if (u.role === "admin" && (await isLastAdmin(u.id))) return fail("forbidden", { reason: "lastAdmin" });
    await db.transaction(async (tx) => {
      await tx.update(user).set({ banned: true, banReason: data.reason, banExpires: null }).where(eq(user.id, u.id));
      const rows = await tx.delete(session).where(eq(session.userId, u.id)).returning({ id: session.id });
      await audit(tx, admin, "user.banned", u.id, { reason: data.reason, sessionsRevoked: rows.length });
    });
    updateTag(ADMIN_STATS_TAG);
    return ok(true);
  });
}

export async function unbanUser(input: { userId: string }): Promise<ActionResult> {
  return run(async () => {
    const p = await prelude(z.object({ userId }), input);
    if (isFail(p)) return p;
    const { admin, data } = p;
    if (!(await target(data.userId))) return fail("notFound");
    await db.transaction(async (tx) => {
      await tx.update(user).set({ banned: false, banReason: null, banExpires: null }).where(eq(user.id, data.userId));
      await audit(tx, admin, "user.unbanned", data.userId);
    });
    updateTag(ADMIN_STATS_TAG);
    return ok(true);
  });
}

/**
 * Delete the account and everything it owns. The admin must type the user's email.
 * In one transaction: the user's conversations, the user row (profile, posts, comments, likes,
 * connections, memberships, sessions… cascade) and the audit row. The Blob avatar goes after the commit.
 */
export async function deleteUserAccount(input: { userId: string; confirmEmail: string }): Promise<ActionResult> {
  return run(async () => {
    const p = await prelude(z.object({ userId, confirmEmail: z.string().trim().max(320) }), input);
    if (isFail(p)) return p;
    const { admin, data } = p;
    if (data.userId === admin.id) return fail("forbidden", { reason: "self" });
    const u = await target(data.userId);
    if (!u) return fail("notFound");
    if (data.confirmEmail.toLowerCase() !== u.email.toLowerCase()) return fail("invalid", { confirmEmail: "mismatch" });
    if (u.role === "admin" && (await isLastAdmin(u.id))) return fail("forbidden", { reason: "lastAdmin" });
    const photo = await getUserPhoto(u.id);
    await db.transaction(async (tx) => {
      await deleteUserConversations(tx, u.id);
      await tx.delete(user).where(eq(user.id, u.id));
      // The email stays in the log so the entry still says who was removed (no secrets in details).
      await audit(tx, admin, "user.deleted", u.id, { email: u.email, role: u.role ?? "user", hadPhoto: !!photo });
    });
    await deleteAvatar(photo);
    updateTag(ADMIN_STATS_TAG);
    return ok(true);
  });
}

/** Called by the 2FA setup page once the first code verified: the admin's own security change, logged. */
export async function recordTwoFactorEnabled(): Promise<ActionResult> {
  return run(async () => {
    const admin = await requireAdmin();
    await db.insert(adminAuditLog).values({ adminId: admin.id, action: "admin.two_factor_enabled", targetType: "user", targetId: admin.id });
    return ok(true);
  });
}
