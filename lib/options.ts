import type { DegreeLevel, Gender, RoommateGender, Accommodation, Cleaning, Exam, Level, Lifestyle, Schedule, Sleep, Smoking, StudyMode } from "@/lib/types";

/** Fixed option lists shared by filters, onboarding/account forms and Zod schemas. */
export const GENDERS = ["female", "male", "prefer_not_to_say"] as const satisfies readonly Gender[];
export const ROOMMATE_GENDERS = ["same", "any"] as const satisfies readonly RoommateGender[];
/** Genders a "same gender only" preference can apply to. */
export const BINARY_GENDERS = ["female", "male"] as const satisfies readonly Gender[];
export const DEGREE_LEVELS = ["bachelor", "master"] as const satisfies readonly DegreeLevel[];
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
