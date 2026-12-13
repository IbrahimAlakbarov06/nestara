import type { Cleaning, Gender, Lifestyle, RoommateGender, Sleep, Smoking, Student } from "@/lib/types";

/** The roommate side of a profile, plus the gender facts the matcher needs. */
export interface RoommateSide {
  gender: Gender | null;
  genderPref: RoommateGender;
  budget: number;
  lifestyle: Lifestyle[];
  smoking: Smoking;
  cleaning: Cleaning;
  sleep: Sleep;
  city: string;
}

export const roommateSide = (s: Student): RoommateSide | null =>
  s.roommate
    ? {
        gender: s.gender ?? null,
        genderPref: s.roommate.genderPref,
        budget: s.roommate.budget,
        lifestyle: s.roommate.lifestyle,
        smoking: s.roommate.smoking,
        cleaning: s.roommate.cleaning,
        sleep: s.roommate.sleep,
        city: s.destination.city,
      }
    : null;

/** Can these two live together as far as either side's gender preference goes? */
export function genderCompatible(a: Pick<RoommateSide, "gender" | "genderPref">, b: Pick<RoommateSide, "gender" | "genderPref">): boolean {
  const same = !!a.gender && a.gender === b.gender;
  return (a.genderPref !== "same" || same) && (b.genderPref !== "same" || same);
}

/**
 * Real compatibility between two people's roommate preferences, 0–100: smoking, tidiness,
 * sleep rhythm ("Flexible" fits both), shared lifestyle, budget within 25% and gender preference.
 * The same answers always give the same score — no randomness.
 */
export function roommateScore(a: RoommateSide, b: RoommateSide): number {
  const checks: number[] = [
    a.smoking === b.smoking ? 1 : 0,
    a.cleaning === b.cleaning ? 1 : 0,
    a.sleep === b.sleep || a.sleep === "Flexible" || b.sleep === "Flexible" ? 1 : 0,
    Math.abs(a.budget - b.budget) <= 0.25 * Math.max(a.budget, b.budget) ? 1 : 0,
  ];
  const union = new Set([...a.lifestyle, ...b.lifestyle]);
  if (union.size) checks.push(a.lifestyle.filter((l) => b.lifestyle.includes(l)).length / union.size);
  if (a.genderPref === "same" || b.genderPref === "same") checks.push(genderCompatible(a, b) ? 1 : 0);
  return Math.round((checks.reduce((x, y) => x + y, 0) / checks.length) * 100);
}

/** Best match for `me` among `pool` (same destination city first), or null. */
export function bestRoommate(me: Student, pool: Student[]): { student: Student; score: number } | null {
  const mine = roommateSide(me);
  if (!mine) return null;
  let best: { student: Student; score: number; sameCity: boolean } | null = null;
  for (const s of pool) {
    const theirs = roommateSide(s);
    if (!theirs || s.id === me.id || !genderCompatible(mine, theirs)) continue;
    const score = roommateScore(mine, theirs);
    const sameCity = !!mine.city && mine.city === theirs.city;
    if (!best || Number(sameCity) - Number(best.sameCity) > 0 || (sameCity === best.sameCity && score > best.score)) {
      best = { student: s, score, sameCity };
    }
  }
  return best && { student: best.student, score: best.score };
}
