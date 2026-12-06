import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoFilter, showDemoData } from "@/lib/demo";
import { studentProfile } from "@/lib/db/schema";
import type { Student } from "@/lib/types";

export type ProfileRow = typeof studentProfile.$inferSelect;

/** DB row → UI shape. Real users may have gaps (no photo/age/status); the UI handles those. */
export function toStudent(r: ProfileRow): Student {
  return {
    id: r.id,
    name: r.name,
    age: r.age,
    gender: r.gender,
    photo: r.photo,
    from: [r.fromCity, r.fromCountry].filter(Boolean).join(", "),
    status: r.status ?? "",
    destination: { city: r.destCity ?? "", country: r.destCountry ?? "" },
    university: r.university ?? "",
    arrival: r.arrival ?? "",
    interests: r.interests,
    bio: r.bio ?? "",
    languages: r.languages,
    verified: r.verified,
    isDemo: r.isDemo,
    roommate:
      r.budget != null && r.accommodation && r.smoking && r.cleaning && r.sleep
        ? {
            budget: r.budget,
            accommodation: r.accommodation,
            lifestyle: r.lifestyle,
            smoking: r.smoking,
            cleaning: r.cleaning,
            sleep: r.sleep,
            genderPref: r.roommateGender ?? "any",
          }
        : undefined,
    study:
      r.exam && r.examTarget && r.examLevel && r.examSchedule && r.examMode
        ? { exam: r.exam, target: r.examTarget, level: r.examLevel, schedule: r.examSchedule, mode: r.examMode }
        : undefined,
  };
}

/**
 * Profiles that are listed publicly: everyone whose required basics are saved
 * (demo students always are). Optional extras never affect visibility in Explore;
 * Roommates / Study Buddy additionally need roommate preferences / study goals.
 */
const listed = isNotNull(studentProfile.basicsCompletedAt);

/** Everyone browsable in Explore / Roommates / Study Buddy. Real users first (newest), then demo students (if shown). */
export async function listStudents(): Promise<Student[]> {
  const rows = await db
    .select()
    .from(studentProfile)
    .where(and(listed, await demoFilter(studentProfile.isDemo)))
    .orderBy(asc(studentProfile.isDemo), desc(studentProfile.basicsCompletedAt), asc(studentProfile.createdAt));
  return rows.map(toStudent);
}

/** A public profile page. A user without the basics is only visible to themselves. */
export async function getStudent(id: string, viewerProfileId?: string | null): Promise<Student | null> {
  const [row] = await db.select().from(studentProfile).where(eq(studentProfile.id, id)).limit(1);
  if (!row) return null;
  if (row.basicsCompletedAt === null && row.id !== viewerProfileId) return null;
  if (row.isDemo && !(await showDemoData())) return null;
  return toStudent(row);
}

export interface DestinationStat {
  city: string;
  country: string;
  students: number;
}

/** Destinations with at least one listed student, most popular first (homepage carousel). */
export async function listDestinations(limit = 12): Promise<DestinationStat[]> {
  const rows = await db
    .select({ city: studentProfile.destCity, country: studentProfile.destCountry, students: sql<number>`count(*)::int` })
    .from(studentProfile)
    .where(and(listed, isNotNull(studentProfile.destCity), await demoFilter(studentProfile.isDemo)))
    .groupBy(studentProfile.destCity, studentProfile.destCountry)
    .orderBy(sql`count(*) desc`, asc(studentProfile.destCity))
    .limit(limit);
  return rows.map((r) => ({ city: r.city!, country: r.country ?? "", students: r.students }));
}
