"use client";

import { Mars, Venus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Gender } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Small gender label (roommate cards, profile page). Nothing for "prefer not to say" or unknown. */
export function GenderTag({ gender, className, iconOnly }: { gender?: Gender | null; className?: string; iconOnly?: boolean }) {
  const { t } = useI18n();
  if (gender !== "female" && gender !== "male") return null;
  const Icon = gender === "female" ? Venus : Mars;
  const label = t.profile.gender[gender];
  return (
    <span
      title={label}
      aria-label={iconOnly ? label : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium",
        gender === "female" ? "text-orchid" : "text-lavender-2",
        iconOnly && "px-1.5",
        className
      )}
    >
      <Icon className="size-3" aria-hidden />
      {!iconOnly && label}
    </span>
  );
}
