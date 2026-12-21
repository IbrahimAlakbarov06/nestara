// Mock (seeded demo) accounts. No "server-only" marker: lib/auth.ts, lib/email/send.ts and scripts import this.
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";

/** The one definition of "is this a mock account". Reused by the seed script, the email guard and the admin filter. */
export const isMockUser = (u: { isMock?: boolean | null } | null | undefined): boolean => u?.isMock === true;

/** SQL for the same test (admin filter, seed script). */
export const mockUserSql = () => eq(user.isMock, true);

/** The user with this email (case-insensitive), with the mock flag. */
export async function findUserByEmail(email: string): Promise<{ id: string; isMock: boolean } | undefined> {
  const [u] = await db
    .select({ id: user.id, isMock: user.isMock })
    .from(user)
    .where(sql`lower(${user.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  return u;
}
