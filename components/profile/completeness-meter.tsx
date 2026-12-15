"use client";

import Link from "next/link";
import { m as motion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { EASE } from "@/components/shared/reveal";
import { SECTION_ANCHOR } from "@/lib/completeness";
import { fmt, useI18n } from "@/lib/i18n";
import type { ExtraSection } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * "Profile 60% complete" + links to the missing optional sections.
 * `basics === false` links to /onboarding instead (the extras can't be edited before that).
 */
export function CompletenessMeter({
  percent,
  missing,
  basics = true,
  onNavigate,
  className,
  compact,
}: {
  percent: number;
  missing: ExtraSection[];
  basics?: boolean;
  onNavigate?: () => void;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const done = percent >= 100;
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3 text-[12.5px]">
        <span className={cn("font-semibold", done ? "text-mint" : "text-foreground/90")}>
          {done ? <><Check className="mr-1 inline size-3.5" />{t.profile.complete}</> : fmt(t.profile.completeness, { n: percent })}
        </span>
        <span className="font-mono text-[11px] text-muted-2">{percent}%</span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
        role="progressbar"
        aria-label={fmt(t.profile.completeness, { n: percent })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-indigo via-violet to-orchid"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.8, ease: EASE }}
        />
      </div>
      {!done && (
        <ul className={cn("mt-2.5 space-y-0.5", compact && "mt-2")}>
          {!basics ? (
            <MissingLink href="/onboarding" label={t.banner.cta} onNavigate={onNavigate} />
          ) : (
            missing.map((m) => <MissingLink key={m} href={SECTION_ANCHOR[m]} label={t.profile.add[m]} onNavigate={onNavigate} />)
          )}
        </ul>
      )}
    </div>
  );
}

function MissingLink({ href, label, onNavigate }: { href: string; label: string; onNavigate?: () => void }) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        className="group flex items-center gap-1.5 rounded-lg py-1 text-[12.5px] text-lavender transition-colors hover:text-lavender-2"
      >
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /> {label}
      </Link>
    </li>
  );
}
