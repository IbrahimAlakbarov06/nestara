"use server";

import { and, eq, isNotNull, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { demoFilter } from "@/lib/demo";
import { connection, studentProfile } from "@/lib/db/schema";
import { getConnectionMap, requireMember } from "@/lib/queries/viewer";
import type { ConnectionState } from "@/lib/types";
import { fail, ok, run, type ActionResult } from "./result";

const idSchema = z.string().min(1).max(64);

/** Send a connection request. Seeded demo students auto-accept a few seconds later. */
export async function sendConnectionRequest(profileId: string): Promise<ActionResult<{ state: ConnectionState; demo: boolean }>> {
  return run<{ state: ConnectionState; demo: boolean }>(async () => {
    const viewer = await requireMember();
    const target = idSchema.safeParse(profileId);
    if (!target.success || target.data === viewer.profileId) return fail("invalid");

    const [other] = await db
      .select({ id: studentProfile.id, isDemo: studentProfile.isDemo })
      .from(studentProfile)
      .where(and(eq(studentProfile.id, target.data), isNotNull(studentProfile.basicsCompletedAt), await demoFilter(studentProfile.isDemo)))
      .limit(1);
    if (!other) return fail("notFound");

    const me = viewer.profileId;
    const pair = or(
      and(eq(connection.requesterId, me), eq(connection.addresseeId, other.id)),
      and(eq(connection.requesterId, other.id), eq(connection.addresseeId, me))
    );
    const [existing] = await db.select().from(connection).where(pair).limit(1);

    if (existing) {
      if (existing.status === "accepted") return ok({ state: "connected", demo: other.isDemo });
      // They already asked me → connecting means accepting.
      if (existing.requesterId === other.id && existing.status === "pending") {
        await db.update(connection).set({ status: "accepted", respondedAt: new Date() }).where(eq(connection.id, existing.id));
        return ok({ state: "connected", demo: other.isDemo });
      }
      // I declined them earlier → flip it into a fresh request from me.
      if (existing.requesterId === other.id && existing.status === "declined") {
        await db
          .update(connection)
          .set({ requesterId: me, addresseeId: other.id, status: "pending", createdAt: new Date(), respondedAt: null })
          .where(eq(connection.id, existing.id));
      }
      return ok({ state: "pending", demo: other.isDemo });
    }

    await db.insert(connection).values({ requesterId: me, addresseeId: other.id }).onConflictDoNothing();
    return ok({ state: "pending", demo: other.isDemo });
  });
}

/** Accept or decline a request someone sent the viewer. */
export async function respondToRequest(requesterProfileId: string, accept: boolean): Promise<ActionResult<{ state: ConnectionState | null }>> {
  return run<{ state: ConnectionState | null }>(async () => {
    const viewer = await requireMember();
    const id = idSchema.safeParse(requesterProfileId);
    if (!id.success || typeof accept !== "boolean") return fail("invalid");
    const updated = await db
      .update(connection)
      .set({ status: accept ? "accepted" : "declined", respondedAt: new Date() })
      .where(and(eq(connection.requesterId, id.data), eq(connection.addresseeId, viewer.profileId), eq(connection.status, "pending")))
      .returning({ id: connection.id });
    if (!updated.length) return fail("notFound");
    return ok({ state: accept ? "connected" : null });
  });
}

/** Fresh connection map (also settles due demo auto-accepts). */
export async function syncConnections(): Promise<ActionResult<Record<string, ConnectionState>>> {
  return run(async () => {
    const viewer = await requireMember();
    return ok(await getConnectionMap(viewer.profileId));
  });
}
