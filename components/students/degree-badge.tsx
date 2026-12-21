"use client";

import { useI18n } from "@/lib/i18n";
import type { DegreeLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Small "Bachelor" / "Master" pill. Renders nothing when the student didn't say. */
export function DegreeBadge({ level, className }: { level?: DegreeLevel | null; className?: string }) {
  const { t } = useI18n();
  if (!level) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full bg-violet/15 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-lavender-2", className)} data-testid="degree-badge">
      {t.explore[level]}
    </span>
  );
}
