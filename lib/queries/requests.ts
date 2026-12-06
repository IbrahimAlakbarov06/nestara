import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { connection, studentProfile } from "@/lib/db/schema";

export interface IncomingRequest {
  id: string; // requester profile id
  name: string;
  photo: string | null;
  destCity: string | null;
  university: string | null;
}

/** Pending requests other students sent to this profile (newest first). */
export async function listIncomingRequests(profileId: string): Promise<IncomingRequest[]> {
  return db
    .select({ id: studentProfile.id, name: studentProfile.name, photo: studentProfile.photo, destCity: studentProfile.destCity, university: studentProfile.university })
    .from(connection)
    .innerJoin(studentProfile, eq(studentProfile.id, connection.requesterId))
    .where(and(eq(connection.addresseeId, profileId), eq(connection.status, "pending")))
    .orderBy(desc(connection.createdAt));
}
