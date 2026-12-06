import type { Metadata } from "next";
import { OnboardingView } from "@/components/profile/onboarding-view";
import { getEditableProfile } from "@/lib/queries/profile";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Set up your profile · Nestara" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  await requireUser({ next: "/onboarding" });
  const viewer = (await getViewer())!;
  const initial = await getEditableProfile(viewer.profileId);
  return <OnboardingView initial={initial} next={next} />;
}
