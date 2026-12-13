import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { studentProfile } from "@/lib/db/schema";
import { HERO_TICKER } from "@/lib/data/content";
import { bestRoommate } from "@/lib/match";
import { cityLabel } from "@/lib/geo";
import type { Student } from "@/lib/types";
import { toStudent } from "./students";
import { countGroups } from "./study";

/** Public counters below this are hidden rather than shown (never padded or faked). */
export const MIN_PUBLIC_COUNT = 10;
export const publicCount = (n: number): number | null => (n >= MIN_PUBLIC_COUNT ? n : null);

/** A destination card. `students` is null when the count is below the threshold or the city is only from the dataset. */
export interface DestinationCard {
  city: string;
  country: string;
  students: number | null;
}

/** One row of the arrivals board. `students` is null below the threshold; `arrival` is "2027-09" or null (dataset row). */
export interface RouteRow {
  from: string;
  to: string;
  arrival: string | null;
  students: number | null;
}

/** Real people for the hero / auth panel: never invented, possibly empty. */
export interface PeopleTeaser {
  /** Listed students (required basics saved), or null below the threshold. */
  total: number | null;
  /** Newest listed students with a photo (avatar stacks). */
  faces: Pick<Student, "id" | "name" | "photo">[];
  /** Newest listed student with a photo, for the profile card. */
  featured: Student | null;
}

export interface LandingData extends PeopleTeaser {
  /** Most popular destination, only when it has at least MIN_PUBLIC_COUNT students. */
  topDestination: { city: string; country: string; students: number } | null;
  destinations: DestinationCard[];
  routes: RouteRow[];
  groups: number | null;
}

const listed = isNotNull(studentProfile.basicsCompletedAt);
const withPhoto = and(listed, isNotNull(studentProfile.photo), sql`${studentProfile.photo} <> ''`);

export async function getPeopleTeaser(): Promise<PeopleTeaser> {
  const [[totalRow], photoRows] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(studentProfile).where(listed),
    db.select().from(studentProfile).where(withPhoto).orderBy(desc(studentProfile.basicsCompletedAt)).limit(7),
  ]);
  return {
    total: publicCount(totalRow?.n ?? 0),
    faces: photoRows.map((r) => ({ id: r.id, name: r.name, photo: r.photo })),
    featured: photoRows[0] ? toStudent(photoRows[0]) : null,
  };
}

/** Everything the homepage shows about real people and numbers. */
export async function getLandingData(): Promise<LandingData> {
  const [people, destRows, routeRows, groups] = await Promise.all([
    getPeopleTeaser(),
    db
      .select({ city: studentProfile.destCity, country: studentProfile.destCountry, n: sql<number>`count(*)::int` })
      .from(studentProfile)
      .where(and(listed, isNotNull(studentProfile.destCity)))
      .groupBy(studentProfile.destCity, studentProfile.destCountry)
      .orderBy(sql`count(*) desc`, asc(studentProfile.destCity))
      .limit(12),
    db
      .select({ from: studentProfile.fromCity, fromCountry: studentProfile.fromCountry, to: studentProfile.destCity, toCountry: studentProfile.destCountry, arrival: studentProfile.arrival, n: sql<number>`count(*)::int` })
      .from(studentProfile)
      .where(and(listed, isNotNull(studentProfile.fromCity), isNotNull(studentProfile.destCity)))
      .groupBy(studentProfile.fromCity, studentProfile.fromCountry, studentProfile.destCity, studentProfile.destCountry, studentProfile.arrival)
      .orderBy(sql`count(*) desc`, asc(studentProfile.arrival))
      .limit(10),
    countGroups(),
  ]);

  const real: DestinationCard[] = destRows.map((r) => ({ city: r.city!, country: r.country ?? "", students: publicCount(r.n) }));
  // Too few real destinations for a carousel → add dataset cities, without numbers.
  const seen = new Set(real.map((d) => d.city.toLowerCase()));
  const destinations = [...real, ...HERO_TICKER.filter((d) => !seen.has(d.city.toLowerCase())).map((d) => ({ ...d, students: null }))].slice(
    0,
    Math.max(real.length, 8)
  );

  const label = (country: string | null, city: string | null) => cityLabel(country, city, "en");
  const routes: RouteRow[] = routeRows.map((r) => ({ from: label(r.fromCountry, r.from), to: label(r.toCountry, r.to), arrival: r.arrival, students: publicCount(r.n) }));

  const top = destRows[0];
  return {
    ...people,
    topDestination: top && top.n >= MIN_PUBLIC_COUNT ? { city: top.city!, country: top.country ?? "", students: top.n } : null,
    destinations,
    routes,
    groups: publicCount(groups),
  };
}

/** The signed-in viewer's best roommate match (real score), or null without roommate preferences. */
export async function getViewerRoommateMatch(viewerProfileId: string): Promise<{ me: Student; student: Student; score: number } | null> {
  const [meRow] = await db.select().from(studentProfile).where(eq(studentProfile.id, viewerProfileId)).limit(1);
  if (!meRow || meRow.budget === null) return null;
  const me = toStudent(meRow);
  if (!me.roommate) return null;
  // Candidates: listed students with roommate answers (same destination first; bestRoommate prefers it).
  const rows = await db
    .select()
    .from(studentProfile)
    .where(and(listed, isNotNull(studentProfile.budget)))
    .orderBy(sql`${studentProfile.destCity} = ${meRow.destCity ?? ""} desc`, desc(studentProfile.basicsCompletedAt))
    .limit(300);
  const best = bestRoommate(me, rows.map(toStudent));
  return best && { me, ...best };
}
