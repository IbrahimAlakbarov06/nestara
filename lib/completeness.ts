import type { ExtraSection } from "@/lib/types";

/** Weights of the profile-completeness meter. The required basics are 40%; each extra is 15%. */
const BASICS_WEIGHT = 40;
export const EXTRA_SECTIONS = ["interests", "bio", "roommate", "study"] as const satisfies readonly ExtraSection[];
const EXTRA_WEIGHT = (100 - BASICS_WEIGHT) / EXTRA_SECTIONS.length;

/** Where each missing section is edited on /account. */
export const SECTION_ANCHOR: Record<ExtraSection, string> = {
  interests: "/account#interests",
  bio: "/account#interests",
  roommate: "/account#roommate",
  study: "/account#study",
};

export interface CompletenessInput {
  basics: boolean;
  interests: readonly string[];
  bio: string | null;
  hasRoommate: boolean;
  hasStudy: boolean;
}

export function completeness(p: CompletenessInput): { percent: number; missing: ExtraSection[] } {
  const have: Record<ExtraSection, boolean> = {
    interests: p.interests.length > 0,
    bio: !!p.bio?.trim(),
    roommate: p.hasRoommate,
    study: p.hasStudy,
  };
  const missing = EXTRA_SECTIONS.filter((s) => !have[s]);
  const percent = Math.round((p.basics ? BASICS_WEIGHT : 0) + (EXTRA_SECTIONS.length - missing.length) * EXTRA_WEIGHT);
  return { percent, missing };
}
