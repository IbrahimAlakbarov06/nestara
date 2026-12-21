"use server";

import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { studentProfile, user } from "@/lib/db/schema";
import { completeness } from "@/lib/completeness";
import { syncCityGroup } from "@/lib/queries/community";
import { requireViewer } from "@/lib/queries/viewer";
import type { OnboardingStep } from "@/lib/types";
import {
  ONBOARDING_STEPS,
  STEP_SCHEMAS,
  basicsSchema,
  nextStep,
  profileErrors,
  profileSchema,
  sameGenderAllowed,
  type OnboardingStepKey,
  type ProfileInput,
} from "@/lib/validation/profile";
import { fail, ok, run, type ActionResult } from "./result";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type ProfilePatch = Partial<typeof studentProfile.$inferInsert>;

const STEP_ORDER: OnboardingStep[] = [...ONBOARDING_STEPS.map((s) => s.key), "done"];
/** Never move the resume point backwards (editing an earlier step keeps your place). */
const furthest = (a: OnboardingStep, b: OnboardingStep) => (STEP_ORDER.indexOf(a) >= STEP_ORDER.indexOf(b) ? a : b);

/** Recompute `basics_completed_at` / `profile_completed_at` from the stored row. */
async function refreshCompletion(tx: Tx, profileId: string) {
  const [r] = await tx.select().from(studentProfile).where(eq(studentProfile.id, profileId)).limit(1);
  if (!r) return;
  const basics = basicsSchema.safeParse({ ...r, gender: r.gender ?? undefined }).success;
  const c = completeness({ basics, interests: r.interests, bio: r.bio, hasRoommate: r.budget !== null, hasStudy: r.exam !== null });
  await tx
    .update(studentProfile)
    .set({
      // A "same gender only" preference can't outlive a gender that isn't female/male.
      ...(r.roommateGender === "same" && !sameGenderAllowed(r.gender) ? { roommateGender: "any" as const } : {}),
      basicsCompletedAt: basics ? sql`coalesce(${studentProfile.basicsCompletedAt}, now())` : null,
      profileCompletedAt: c.percent === 100 ? sql`coalesce(${studentProfile.profileCompletedAt}, now())` : null,
    })
    .where(eq(studentProfile.id, profileId));
}

function columnsFor(step: OnboardingStepKey, d: Record<string, unknown>): ProfilePatch {
  switch (step) {
    case "basics": {
      const x = d as { name: string; gender: ProfilePatch["gender"]; fromCity: string; fromCountry: string };
      return { name: x.name, gender: x.gender, fromCity: x.fromCity, fromCountry: x.fromCountry };
    }
    case "destination": {
      const x = d as { destCity: string; destCountry: string; university: string; arrival: string };
      return { destCity: x.destCity, destCountry: x.destCountry, university: x.university, arrival: x.arrival };
    }
    case "photo":
      return {};
    case "interests": {
      const x = d as { interests: string[]; bio: string; degreeLevel?: "bachelor" | "master" | null };
      return { interests: Array.from(new Set(x.interests)), bio: x.bio || null, degreeLevel: x.degreeLevel ?? null };
    }
    case "roommate":
      return roommateColumns((d as { roommate: ProfileInput["roommate"] }).roommate);
    case "study":
      return studyColumns((d as { study: ProfileInput["study"] }).study);
  }
}

function roommateColumns(r: ProfileInput["roommate"]): ProfilePatch {
  return {
    budget: r?.budget ?? null,
    accommodation: r?.accommodation ?? null,
    lifestyle: r?.lifestyle ?? [],
    smoking: r?.smoking ?? null,
    cleaning: r?.cleaning ?? null,
    sleep: r?.sleep ?? null,
    roommateGender: r ? r.genderPref : null,
  };
}

function studyColumns(s: ProfileInput["study"]): ProfilePatch {
  return {
    exam: s?.exam ?? null,
    examTarget: s?.target ?? null,
    examLevel: s?.level ?? null,
    examSchedule: s?.schedule ?? null,
    examMode: s?.mode ?? null,
  };
}

/**
 * Save one onboarding step (`data`), or skip it (`data === null`, optional steps only).
 * The two required steps can't be skipped, and optional steps need the basics first.
 */
export async function saveOnboardingStep(
  step: OnboardingStepKey,
  data: Partial<ProfileInput> | null
): Promise<ActionResult<{ id: string; next: OnboardingStep; basics: boolean }>> {
  return run<{ id: string; next: OnboardingStep; basics: boolean }>(async () => {
    const viewer = await requireViewer();
    const def = ONBOARDING_STEPS.find((s) => s.key === step);
    if (!def) return fail("invalid");
    if (data === null && def.required) return fail("invalid");
    if (!def.required && !viewer.basics) return fail("onboarding");

    let patch: ProfilePatch = {};
    if (data !== null) {
      const r = STEP_SCHEMAS[step].safeParse(data);
      if (!r.success) return fail("invalid", profileErrors(r.error.issues) as Record<string, string>);
      patch = columnsFor(step, r.data as Record<string, unknown>);
    }

    const [cur] = await db
      .select({ step: studentProfile.onboardingStep, fromCity: studentProfile.fromCity, gender: studentProfile.gender })
      .from(studentProfile)
      .where(eq(studentProfile.id, viewer.profileId))
      .limit(1);
    if (!cur) return fail("notFound");
    // Step 2 needs step 1 to be stored already.
    if (step === "destination" && (!cur.gender || !cur.fromCity)) return fail("onboarding");
    if (step === "roommate" && patch.roommateGender === "same" && !sameGenderAllowed(cur.gender)) {
      return fail("invalid", { "roommate.genderPref": "sameGenderNeedsGender" });
    }

    const next = nextStep(step);
    const basics = await db.transaction(async (tx) => {
      await tx
        .update(studentProfile)
        .set({ ...patch, onboardingStep: furthest(cur.step, next) })
        .where(eq(studentProfile.id, viewer.profileId));
      if (patch.name) await tx.update(user).set({ name: patch.name }).where(eq(user.id, viewer.userId));
      if (step === "destination") await syncCityGroup(tx, viewer.profileId, patch.destCountry, patch.destCity);
      await refreshCompletion(tx, viewer.profileId);
      const [r] = await tx
        .select({ at: studentProfile.basicsCompletedAt })
        .from(studentProfile)
        .where(eq(studentProfile.id, viewer.profileId));
      return r?.at != null;
    });

    return ok({ id: viewer.profileId, next, basics });
  });
}

/** Save the whole profile from /account. The basics stay required; extras may be empty. */
export async function saveProfile(input: ProfileInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const viewer = await requireViewer();
    const r = profileSchema.safeParse(input);
    if (!r.success) return fail("invalid", profileErrors(r.error.issues) as Record<string, string>);
    const d = r.data;

    await db.transaction(async (tx) => {
      await tx
        .update(studentProfile)
        .set({
          ...columnsFor("basics", d),
          ...columnsFor("destination", d),
          ...columnsFor("interests", d),
          ...roommateColumns(d.roommate),
          ...studyColumns(d.study),
          onboardingStep: "done",
        })
        .where(eq(studentProfile.id, viewer.profileId));
      // Keep Better Auth's display name in sync.
      await tx.update(user).set({ name: d.name }).where(eq(user.id, viewer.userId));
      await syncCityGroup(tx, viewer.profileId, d.destCountry, d.destCity); // moves the auto city group, keeps manual ones
      await refreshCompletion(tx, viewer.profileId);
    });

    return ok({ id: viewer.profileId });
  });
}
