"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";

/**
 * Shown to a signed-in user who isn't on this list yet because a section is missing
 * (roommate preferences on /roommates, study goals on /study-buddy).
 */
export function AppearCta({ section }: { section: "roommate" | "study" }) {
  const { t } = useI18n();
  const viewer = useViewer();
  if (!viewer) return null;
  if (viewer.basics && !viewer.missing.includes(section)) return null;
  const title = section === "roommate" ? t.profile.roommateCta : t.profile.studyCta;
  const desc = section === "roommate" ? t.profile.roommateCtaDesc : t.profile.studyCtaDesc;
  return (
    <Reveal className="glass mb-6 flex flex-col gap-4 rounded-[24px] border-lavender/25 p-5 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lavender/15 text-lavender">
        <Sparkles className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{desc}</p>
      </div>
      <Button asChild size="sm" className="shrink-0">
        <Link href={viewer.basics ? `/account#${section}` : "/onboarding"}>
          {viewer.basics ? t.profile.addNow : t.banner.cta} <ArrowRight />
        </Link>
      </Button>
    </Reveal>
  );
}
