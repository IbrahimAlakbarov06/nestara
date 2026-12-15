import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export interface Admin {
  id: string;
  email: string;
  name: string;
  twoFactor: boolean;
}

/** Thrown by admin Server Actions / route handlers when the caller isn't a fully set-up admin (→ 404 / "notFound"). */
export class AdminRequiredError extends Error {
  constructor() {
    super("ADMIN_REQUIRED");
    this.name = "AdminRequiredError";
  }
}

/**
 * The signed-in admin, or null. Reads the role from the session's user row, which comes from the
 * database on every request (no cookie cache), so a revoked role takes effect immediately.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const session = await getSession();
  if (!session) return null;
  const u = session.user as typeof session.user & { role?: string | null; twoFactorEnabled?: boolean | null; banned?: boolean | null };
  if (u.role !== "admin" || u.banned) return null;
  return { id: session.user.id, email: session.user.email, name: session.user.name, twoFactor: !!u.twoFactorEnabled };
});

/**
 * Admin pages. Anyone who isn't an admin gets a plain 404 (the area doesn't exist for them).
 * An admin without two-factor auth is sent to set it up first, unless this is the setup page.
 */
export async function requireAdminPage(opts: { setup?: boolean } = {}): Promise<Admin> {
  const a = await getAdmin();
  if (!a) notFound();
  if (!a.twoFactor && !opts.setup) redirect("/admin/2fa");
  return a;
}

/** Admin Server Actions and route handlers: a signed-in admin with 2FA, or throw. */
export async function requireAdmin(): Promise<Admin> {
  const a = await getAdmin();
  if (!a || !a.twoFactor) throw new AdminRequiredError();
  return a;
}
