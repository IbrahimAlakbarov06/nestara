"use server";

import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { studentProfile, user } from "@/lib/db/schema";
import { requireViewer } from "@/lib/queries/viewer";
import { profileErrors, profileSchema, type ProfileInput } from "@/lib/validation/profile";
import { fail, ok, run, type ActionResult } from "./result";

/** Save the viewer's profile (onboarding + /account). Marks it onboarded on first save. */
export async function saveProfile(input: ProfileInput): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const viewer = await requireViewer();
    const r = profileSchema.safeParse(input);
    if (!r.success) return fail("invalid", profileErrors(r.error.issues) as Record<string, string>);
    const d = r.data;
    const interests = Array.from(new Set(d.interests));

    await db.transaction(async (tx) => {
      await tx
        .update(studentProfile)
        .set({
          name: d.name,
          fromCity: d.fromCity || null,
          fromCountry: d.fromCountry || null,
          destCity: d.destCity,
          destCountry: d.destCountry,
          university: d.university,
          arrival: d.arrival,
          interests,
          bio: d.bio || null,
          budget: d.roommate?.budget ?? null,
          accommodation: d.roommate?.accommodation ?? null,
          lifestyle: d.roommate?.lifestyle ?? [],
          smoking: d.roommate?.smoking ?? null,
          cleaning: d.roommate?.cleaning ?? null,
          sleep: d.roommate?.sleep ?? null,
          exam: d.study?.exam ?? null,
          examTarget: d.study?.target ?? null,
          examLevel: d.study?.level ?? null,
          examSchedule: d.study?.schedule ?? null,
          examMode: d.study?.mode ?? null,
          onboardedAt: sql`coalesce(${studentProfile.onboardedAt}, now())`,
        })
        .where(eq(studentProfile.id, viewer.profileId));
      // Keep Better Auth's display name in sync.
      await tx.update(user).set({ name: d.name }).where(eq(user.id, viewer.userId));
    });

    return ok({ id: viewer.profileId });
  });
}
