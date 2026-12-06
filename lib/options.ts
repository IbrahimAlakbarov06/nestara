import type { Accommodation, Cleaning, Exam, Level, Lifestyle, Schedule, Sleep, Smoking, StudyMode } from "@/lib/types";

/** Fixed option lists shared by filters, onboarding/account forms and Zod schemas. */
export const ACCOMMODATION = ["Shared apartment", "Student dorm", "Private room", "Studio share"] as const satisfies readonly Accommodation[];
export const LIFESTYLE = ["Quiet", "Social", "Sporty", "Loves cooking", "Gamer", "Music", "Pet-friendly", "Homebody"] as const satisfies readonly Lifestyle[];
export const SMOKING = ["Non-smoker", "Outside only", "Smoker"] as const satisfies readonly Smoking[];
export const CLEANING = ["Very tidy", "Tidy", "Relaxed"] as const satisfies readonly Cleaning[];
export const SLEEP = ["Early bird", "Flexible", "Night owl"] as const satisfies readonly Sleep[];
export const EXAM_IDS = ["IELTS", "TOEFL", "Duolingo", "SAT", "YÖS", "ALES", "TÖMER", "Other"] as const satisfies readonly Exam[];
export const LEVELS = ["Beginner", "Intermediate", "Upper-intermediate", "Advanced"] as const satisfies readonly Level[];
export const SCHEDULES = ["Mornings", "Evenings", "Weekends", "Flexible"] as const satisfies readonly Schedule[];
export const MODES = ["Online", "Offline", "Both"] as const satisfies readonly StudyMode[];

export const SUGGESTED_INTERESTS = [
  "Photography", "Coffee", "Football", "Music", "Travel", "Cooking", "Film", "Startups",
  "Hiking", "Gaming", "Art", "Books", "Fitness", "Languages", "Tech", "Dance",
];

/** The next `count` months as "YYYY-MM", starting with the current month. */
export function upcomingMonths(count = 24, from = new Date()): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
