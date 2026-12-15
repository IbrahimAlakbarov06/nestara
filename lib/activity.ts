import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/** How often `user.last_active_at` may move. "Online now" means active within this window. */
export const ACTIVITY_WINDOW_MIN = 5;

// Per-instance memo: skips even the (no-op) UPDATE while this instance knows the row is fresh.
const touched = new Map<string, number>();

/**
 * Record that a signed-in user is active. The WHERE clause is the throttle: the row is written at
 * most once per 5 minutes, and only then is today's `user_activity_day` row added (once per day).
 * Raw SQL on purpose: Drizzle's `$onUpdate` would also bump `user.updated_at`.
 * Call it from `after()` so it never delays a response.
 */
export async function touchActivity(userId: string): Promise<void> {
  const now = Date.now();
  if ((touched.get(userId) ?? 0) > now - 60_000) return;
  touched.set(userId, now);
  if (touched.size > 5_000) touched.clear();
  try {
    const moved = await db.execute(sql`
      update "user" set last_active_at = now()
      where id = ${userId}
        and (last_active_at is null or last_active_at < now() - make_interval(mins => ${ACTIVITY_WINDOW_MIN}))
      returning id`);
    if (moved.rows.length > 0) {
      await db.execute(sql`
        insert into user_activity_day (user_id, day) values (${userId}, (now() at time zone 'utc')::date)
        on conflict do nothing`);
    }
  } catch (e) {
    // Activity is best-effort: never fail a request over it.
    console.error("[activity]", e instanceof Error ? e.name : "unknown");
  }
}
