import { z } from "zod";
import { EXAM_IDS, LEVELS, MODES, SCHEDULES } from "@/lib/options";

/**
 * Study groups + sessions — shared by the create/edit wizard, the session form and the Server Actions.
 * Messages are keys of `t.study.errors`.
 */
export type StudyErrorCode = "required" | "tooShort" | "tooLong" | "capacityRange" | "capacityBelowMembers" | "url" | "inPast" | "tooFar" | "durationRange";
const E = (c: StudyErrorCode) => ({ error: c });

const text = (min: number, max: number) => z.string().trim().min(min, E(min <= 1 ? "required" : "tooShort")).max(max, E("tooLong"));
const optText = (max: number) => z.string().trim().max(max, E("tooLong"));
/** Optional https link (meeting rooms, session links). */
const link = z
  .string()
  .trim()
  .max(300, E("tooLong"))
  .refine((v) => !v || /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v), E("url"));

export const GROUP_VISIBILITY = ["public", "private"] as const;

export const groupSchema = z
  .object({
    title: text(3, 80),
    description: text(10, 1000),
    exam: z.enum(EXAM_IDS),
    examName: optText(40),
    target: text(1, 12),
    level: z.enum(LEVELS),
    schedule: z.enum(SCHEDULES),
    mode: z.enum(MODES),
    country: optText(80),
    city: optText(80),
    meetingLink: link,
    capacity: z.number().int().min(2, E("capacityRange")).max(50, E("capacityRange")),
    visibility: z.enum(GROUP_VISIBILITY),
  })
  .superRefine((v, ctx) => {
    if (v.exam === "Other" && !v.examName) ctx.addIssue({ code: "custom", path: ["examName"], message: "required" });
    if (v.mode !== "Online") {
      if (!v.country) ctx.addIssue({ code: "custom", path: ["country"], message: "required" });
      if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "required" });
    }
  });

export type GroupInput = z.input<typeof groupSchema>;
export type GroupData = z.output<typeof groupSchema>;

export const EMPTY_GROUP: GroupInput = {
  title: "",
  description: "",
  exam: "IELTS",
  examName: "",
  target: "",
  level: "Intermediate",
  schedule: "Evenings",
  mode: "Online",
  country: "",
  city: "",
  meetingLink: "",
  capacity: 12,
  visibility: "public",
};

/** Wizard steps → fields each one validates. */
export const GROUP_STEPS = [
  { key: "basics", fields: ["title", "description", "exam", "examName", "target", "level"] },
  { key: "schedule", fields: ["schedule", "mode", "country", "city", "meetingLink"] },
  { key: "capacity", fields: ["capacity", "visibility"] },
  { key: "review", fields: [] },
] as const satisfies readonly { key: string; fields: readonly (keyof GroupInput)[] }[];

export const MAX_SESSION_DAYS_AHEAD = 400;

export const sessionSchema = z.object({
  startsAt: z
    .string()
    .datetime({ offset: true, error: "required" })
    .refine((v) => new Date(v).getTime() > Date.now() - 5 * 60_000, E("inPast"))
    .refine((v) => new Date(v).getTime() < Date.now() + MAX_SESSION_DAYS_AHEAD * 86_400_000, E("tooFar")),
  durationMinutes: z.number().int().min(15, E("durationRange")).max(480, E("durationRange")),
  topic: text(2, 120),
  location: optText(200),
  link,
});

export type SessionInput = z.input<typeof sessionSchema>;

export const STUDY_ERROR_CODES = ["required", "tooShort", "tooLong", "capacityRange", "capacityBelowMembers", "url", "inPast", "tooFar", "durationRange"] as const;

/** Zod issues → { field: code } (first per field). */
export function studyErrors(issues: { path: PropertyKey[]; message: string }[]): Partial<Record<string, StudyErrorCode>> {
  const out: Partial<Record<string, StudyErrorCode>> = {};
  for (const i of issues) {
    const k = String(i.path[0]);
    const code = (STUDY_ERROR_CODES as readonly string[]).includes(i.message) ? (i.message as StudyErrorCode) : "required";
    if (!out[k]) out[k] = code;
  }
  return out;
}

/** URL search params of /study-buddy (shareable filters). */
export const groupFiltersSchema = z.object({
  tab: z.enum(["discover", "mine", "partners"]).catch("discover"),
  exam: z.enum(EXAM_IDS).optional().catch(undefined),
  target: z.string().trim().max(12).optional().catch(undefined),
  level: z.enum(LEVELS).optional().catch(undefined),
  schedule: z.enum(SCHEDULES).optional().catch(undefined),
  mode: z.enum(MODES).optional().catch(undefined),
  city: z.string().trim().max(80).optional().catch(undefined),
});
export type GroupFilters = z.output<typeof groupFiltersSchema>;
