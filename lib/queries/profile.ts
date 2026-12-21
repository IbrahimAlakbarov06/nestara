import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { studentProfile } from "@/lib/db/schema";
import type { OnboardingStep } from "@/lib/types";
import type { ProfileInput } from "@/lib/validation/profile";

/** The viewer's editable profile, shaped for the onboarding / account form. */
export async function getEditableProfile(profileId: string): Promise<ProfileInput & { step: OnboardingStep }> {
  const [r] = await db.select().from(studentProfile).where(eq(studentProfile.id, profileId)).limit(1);
  if (!r) throw new Error("Profile not found");
  return {
    step: r.onboardingStep,
    name: r.name,
    gender: r.gender ?? "",
    fromCity: r.fromCity ?? "",
    fromCountry: r.fromCountry ?? "",
    destCity: r.destCity ?? "",
    destCountry: r.destCountry ?? "",
    university: r.university ?? "",
    arrival: r.arrival ?? "",
    interests: r.interests,
    bio: r.bio ?? "",
    degreeLevel: r.degreeLevel ?? null,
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
        : null,
    study:
      r.exam && r.examTarget && r.examLevel && r.examSchedule && r.examMode
        ? { exam: r.exam, target: r.examTarget, level: r.examLevel, schedule: r.examSchedule, mode: r.examMode }
        : null,
  };
}
