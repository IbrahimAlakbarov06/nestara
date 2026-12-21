"use client";

import Link from "next/link";
import { m as motion } from "motion/react";
import { BadgeCheck, CalendarDays, GraduationCap, Plane } from "lucide-react";
import { SmartImage } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "./connect-button";
import { useI18n } from "@/lib/i18n";
import { cityLabel } from "@/lib/geo";
import { formatMonth, initials } from "@/lib/utils";
import type { Student } from "@/lib/types";
import { DegreeBadge } from "@/components/students/degree-badge";
import { EASE } from "@/components/shared/reveal";

export function StudentCard({ s, i = 0 }: { s: Student; i?: number }) {
  const { t, lang } = useI18n();
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 8) * 0.05, ease: EASE }}
      className="card group relative flex flex-col overflow-hidden rounded-[26px] transition-colors hover:border-lavender/30"
    >
      <Link href={`/profile/${s.id}`} className="relative block h-60 overflow-hidden" aria-label={s.name}>
        <div className="@container absolute inset-0 transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]">
          <SmartImage id={s.photo} alt={s.name} w={600} h={600} className="size-full" label={initials(s.name)} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1030] via-[#0c1030]/30 to-transparent" />
        <span className="glass absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium">
          <Plane className="size-3.5 text-orchid" /> {s.from ? `${s.from.split(",")[0]} → ` : "→ "}{cityLabel(s.destination.country, s.destination.city, lang)}
        </span>
        {s.degreeLevel && <DegreeBadge level={s.degreeLevel} className="glass absolute right-3 top-3 px-2.5 py-1.5" />}
        <div className="absolute inset-x-4 bottom-3">
          <h3 className="flex items-center gap-1.5 text-xl font-bold tracking-tight">
            {s.name}
            {s.verified && <BadgeCheck className="size-[18px] text-lavender" />}
          </h3>
          <p className="truncate text-[12.5px] text-white/65">{s.status}</p>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="grid grid-cols-2 gap-2 text-[12.5px]">
          <p className="flex items-center gap-1.5 text-muted">
            <GraduationCap className="size-3.5 shrink-0 text-lavender" /> <span className="truncate text-foreground/90">{s.university}</span>
          </p>
          <p className="flex items-center gap-1.5 text-muted">
            <CalendarDays className="size-3.5 shrink-0 text-lavender" /> {formatMonth(s.arrival, lang)}
          </p>
        </div>
        <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{s.bio}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.interests.slice(0, 4).map((x) => (
            <span key={x} className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-lavender-2">{x}</span>
          ))}
        </div>
        <div className="mt-auto flex gap-2 pt-4">
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link href={`/profile/${s.id}`}>{t.common.viewProfile}</Link>
          </Button>
          <ConnectButton student={s} className="flex-1" />
        </div>
      </div>
    </motion.article>
  );
}
