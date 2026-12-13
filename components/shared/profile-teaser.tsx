"use client";

import { BadgeCheck, CalendarDays, GraduationCap, Plane, UserRound } from "lucide-react";
import { Avatar } from "@/components/shared/smart-image";
import { useI18n } from "@/lib/i18n";
import { cityLabel } from "@/lib/geo";
import { formatMonth } from "@/lib/utils";
import type { Student } from "@/lib/types";

/** "Aylin Karimova" → "Aylin K." (cards on public marketing surfaces show a short name). */
export const shortName = (name: string) => {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0]!.toUpperCase()}.` : (first ?? "");
};

/**
 * The floating profile card (hero, auth panel). A real listed student when there is one;
 * otherwise an illustrative card with no name, photo or numbers — never an invented person.
 */
export function ProfileTeaser({ student, tags = true }: { student: Student | null; tags?: boolean }) {
  const { t, lang } = useI18n();
  const s = student;
  const fromCity = s?.from.split(",")[0]?.trim();
  return (
    <>
      <div className="flex items-center gap-3">
        {s ? (
          <Avatar id={s.photo} name={s.name} className="size-12" />
        ) : (
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo/60 to-violet/50 ring-2 ring-white/10">
            <UserRound className="size-5 text-lavender-2" />
          </span>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">
            <span className="truncate">{s ? shortName(s.name) : t.teaser.name}</span>
            {s?.verified && <BadgeCheck className="size-4 shrink-0 text-lavender" />}
          </p>
          <p className="truncate text-xs text-muted">{s ? s.status || s.university : t.teaser.status}</p>
        </div>
      </div>
      <div className="mt-4 space-y-2 text-[13px] text-muted">
        <p className="flex items-center gap-2">
          <Plane className="size-3.5 shrink-0 text-orchid" />
          {s ? (
            <span className="truncate">
              {fromCity ? `${fromCity} → ` : ""}
              <span className="text-foreground">{cityLabel(s.destination.country, s.destination.city, lang)}</span>
            </span>
          ) : (
            <span className="truncate">{t.teaser.route}</span>
          )}
        </p>
        {(!s || s.university) && (
          <p className="flex items-center gap-2"><GraduationCap className="size-3.5 shrink-0 text-lavender" /> <span className="truncate">{s ? s.university : t.teaser.university}</span></p>
        )}
        <p className="flex items-center gap-2">
          <CalendarDays className="size-3.5 shrink-0 text-lavender" /> {t.hero.cardArriving} {s?.arrival ? formatMonth(s.arrival, lang) : t.teaser.arrival}
        </p>
      </div>
      {tags && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(s ? s.interests.slice(0, 3) : t.teaser.tags).map((x) => (
            <span key={x} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-lavender-2">{x}</span>
          ))}
        </div>
      )}
    </>
  );
}
