import { z } from "zod";
import { ACCOMMODATION, DEGREE_LEVELS, BINARY_GENDERS, CLEANING, EXAM_IDS, GENDERS, ROOMMATE_GENDERS, LEVELS, LIFESTYLE, MODES, SCHEDULES, SLEEP, SMOKING } from "@/lib/options";
import type { OnboardingStep } from "@/lib/types";

/**
 * Student profile — shared by onboarding, /account and the saveProfile Server Action.
 * Messages are keys of `t.onboarding.errors`.
 */
export type ProfileErrorCode = "required" | "tooLong" | "tooMany" | "budgetRange" | "arrivalInvalid" | "sameGenderNeedsGender";
const E = (c: ProfileErrorCode) => ({ error: c });

const req = (max: number) => z.string().trim().min(1, E("required")).max(max, E("tooLong"));
const opt = (max: number) => z.string().trim().max(max, E("tooLong"));

export const roommateSchema = z.object({
  budget: z.number().int().min(100, E("budgetRange")).max(3000, E("budgetRange")),
  accommodation: z.enum(ACCOMMODATION),
  lifestyle: z.array(z.enum(LIFESTYLE)).max(8, E("tooMany")),
  smoking: z.enum(SMOKING),
  cleaning: z.enum(CLEANING),
  sleep: z.enum(SLEEP),
  genderPref: z.enum(ROOMMATE_GENDERS),
});

export const studySchema = z.object({
  exam: z.enum(EXAM_IDS),
  target: req(12),
  level: z.enum(LEVELS),
  schedule: z.enum(SCHEDULES),
  mode: z.enum(MODES),
});

/** Step 1 (required): who you are. */
export const aboutSchema = z.object({
  name: req(60),
  gender: z.enum(GENDERS, E("required")),
  fromCity: req(80),
  fromCountry: req(80),
});

/** Step 2 (required): where you're going. */
export const destinationSchema = z.object({
  destCity: req(80),
  destCountry: req(80),
  university: req(120),
  arrival: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, E("arrivalInvalid")),
});

/** The required basics. A profile is listed once all of these are saved. */
export const basicsSchema = aboutSchema.extend(destinationSchema.shape);

/** Optional extras. */
export const interestsSchema = z.object({
  interests: z.array(z.string().trim().min(1).max(30, E("tooLong"))).max(10, E("tooMany")),
  bio: opt(400),
  degreeLevel: z.enum(DEGREE_LEVELS).nullable().optional(),
});

/** "Same gender only" is only meaningful when your own gender is female or male. */
export const sameGenderAllowed = (gender: string | null | undefined) => (BINARY_GENDERS as readonly string[]).includes(gender ?? "");

export const profileSchema = basicsSchema
  .extend({
    ...interestsSchema.shape,
    roommate: roommateSchema.nullable(),
    study: studySchema.nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.roommate?.genderPref === "same" && !sameGenderAllowed(v.gender)) {
      ctx.addIssue({ code: "custom", path: ["roommate", "genderPref"], message: "sameGenderNeedsGender" });
    }
  });

export type ProfileInput = Omit<z.input<typeof profileSchema>, "gender"> & { gender: z.input<typeof profileSchema>["gender"] | "" };
export type ProfileData = z.output<typeof profileSchema>;

/**
 * Onboarding steps, in order. The first two are required (no "Skip"); the rest can be skipped.
 * `fields` = which form fields the step validates and saves.
 */
export const ONBOARDING_STEPS = [
  { key: "basics", required: true, fields: ["name", "gender", "fromCity", "fromCountry"] },
  { key: "destination", required: true, fields: ["destCity", "destCountry", "university", "arrival"] },
  { key: "photo", required: false, fields: [] }, // uploaded on its own (lib/actions/photo.ts)
  { key: "interests", required: false, fields: ["interests", "bio", "degreeLevel"] },
  { key: "roommate", required: false, fields: ["roommate"] },
  { key: "study", required: false, fields: ["study"] },
] as const satisfies readonly { key: Exclude<OnboardingStep, "done">; required: boolean; fields: readonly (keyof ProfileInput)[] }[];

export type OnboardingStepKey = (typeof ONBOARDING_STEPS)[number]["key"];

/** Zod schema that validates (and strips to) the fields of one onboarding step. */
export const STEP_SCHEMAS = {
  basics: aboutSchema,
  destination: destinationSchema,
  photo: z.object({}),
  interests: interestsSchema,
  roommate: z.object({ roommate: roommateSchema.nullable() }),
  study: z.object({ study: studySchema.nullable() }),
} as const satisfies Record<OnboardingStepKey, z.ZodType>;

/** The step after `key` ("done" after the last one). */
export function nextStep(key: OnboardingStepKey): OnboardingStep {
  const i = ONBOARDING_STEPS.findIndex((s) => s.key === key);
  return ONBOARDING_STEPS[i + 1]?.key ?? "done";
}

export type ProfileErrors = Partial<Record<string, ProfileErrorCode>>;

/** Flatten Zod issues to "field" / "roommate.budget" → first error code. */
export function profileErrors(issues: { path: PropertyKey[]; message: string }[]): ProfileErrors {
  const out: ProfileErrors = {};
  for (const i of issues) {
    const k = i.path.slice(0, 2).map(String).join(".");
    const code = (["required", "tooLong", "tooMany", "budgetRange", "arrivalInvalid", "sameGenderNeedsGender"] as const).includes(i.message as ProfileErrorCode)
      ? (i.message as ProfileErrorCode)
      : "required";
    if (!out[k]) out[k] = code;
  }
  return out;
}

/** Drop errors for the fields the user just edited. */
export function clearErrors(e: ProfileErrors, patch: Partial<ProfileInput>): ProfileErrors {
  const keys = Object.keys(patch);
  return Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k.split(".")[0]!)));
}
