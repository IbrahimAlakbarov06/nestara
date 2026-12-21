"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { BadgeCheck, CalendarDays, GraduationCap, Home, MapPin, SlidersHorizontal, SearchX, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { AppearCta } from "@/components/profile/appear-cta";
import { FilterCombo, ANY } from "@/components/shared/filter-select";
import { cityFilterOptions, cityLabel, countryFilterOptions, countryLabel, plainOptions } from "@/lib/geo";
import { MonthYearPicker } from "@/components/shared/month-year-picker";
import { Chip } from "@/components/shared/chip";
import { SmartImage } from "@/components/shared/smart-image";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { ConnectButton } from "@/components/students/connect-button";
import { DegreeBadge } from "@/components/students/degree-badge";
import { GenderTag } from "@/components/students/gender-tag";
import { useStudents } from "@/components/students/students-context";
import { fmt, useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";
import { EASE } from "@/components/shared/reveal";
import { euro, formatMonth, initials, unique } from "@/lib/utils";
import type { Accommodation, Cleaning, DegreeLevel, Gender, Lifestyle, RoommateGender, Sleep, Smoking, Student } from "@/lib/types";
import { genderCompatible, roommateScore, roommateSide, type RoommateSide } from "@/lib/match";

const ACCOMMODATION: Accommodation[] = ["Shared apartment", "Student dorm", "Private room", "Studio share"];
const LIFESTYLE: Lifestyle[] = ["Quiet", "Social", "Sporty", "Loves cooking", "Gamer", "Music", "Pet-friendly", "Homebody"];
const SMOKING: Smoking[] = ["Non-smoker", "Outside only", "Smoker"];
const CLEANING: Cleaning[] = ["Very tidy", "Tidy", "Relaxed"];
const SLEEP: Sleep[] = ["Early bird", "Flexible", "Night owl"];

const MAX_BUDGET = 1200;

type GenderFilter = "any" | "female" | "male";

interface Filters {
  gender: GenderFilter;
  country: string;
  city: string;
  uni: string;
  arrival: string;
  budget: number;
  accommodation: Accommodation[];
  lifestyle: Lifestyle[];
  smoking: Smoking | null;
  cleaning: Cleaning | null;
  sleep: Sleep | null;
  degree: "any" | DegreeLevel;
}
const EMPTY: Filters = { gender: "any", country: ANY, city: ANY, uni: ANY, arrival: ANY, budget: MAX_BUDGET, accommodation: [], lifestyle: [], smoking: null, cleaning: null, sleep: null, degree: "any" };

/** What the matcher needs to know about the signed-in viewer (null for guests). */
interface Me {
  gender: Gender | null;
  pref: RoommateGender | null;
  /** The viewer's own roommate answers, when they've filled them in. */
  side: RoommateSide | null;
}

/**
 * Compatibility, or null when there's nothing real to compare:
 *  - habits selected in the filters → how well the profile fits them (+ gender preference),
 *  - otherwise, your own roommate answers vs theirs (lib/match.ts),
 *  - a guest without filters gets no score.
 */
function compatibility(s: Student, f: Filters, me: Me | null): number | null {
  const r = s.roommate!;
  const checks: boolean[] = [];
  if (me && (r.genderPref === "same" || me.pref === "same")) {
    checks.push(genderCompatible({ gender: me.gender, genderPref: me.pref ?? "any" }, { gender: s.gender ?? null, genderPref: r.genderPref }));
  }
  if (f.smoking) checks.push(r.smoking === f.smoking);
  if (f.cleaning) checks.push(r.cleaning === f.cleaning);
  if (f.sleep) checks.push(r.sleep === f.sleep || r.sleep === "Flexible");
  f.lifestyle.forEach((l) => checks.push(r.lifestyle.includes(l)));
  const filtered = !!(f.smoking || f.cleaning || f.sleep || f.lifestyle.length);
  if (filtered) return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const theirs = roommateSide(s);
  return me?.side && theirs ? roommateScore(me.side, theirs) : null;
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export function RoommatesView() {
  const { t, lang } = useI18n();
  const all = useStudents();
  const viewer = useViewer();
  const mine = viewer ? all.find((s) => s.id === viewer.profileId) : undefined;
  const me: Me | null = viewer ? { gender: viewer.gender, pref: viewer.roommateGender, side: mine ? roommateSide(mine) : null } : null;
  // Your own card isn't a candidate; neither is anyone who only wants a same-gender roommate when that isn't you.
  const POOL = useMemo(
    () => all.filter((s) => s.roommate && s.id !== viewer?.profileId && (s.roommate.genderPref !== "same" || !viewer || viewer.gender === s.gender)),
    [all, viewer]
  );
  /** "Same gender only" → results start filtered to your gender. */
  const defaultGender: GenderFilter = viewer?.roommateGender === "same" && (viewer.gender === "female" || viewer.gender === "male") ? viewer.gender : "any";
  const defaults: Filters = { ...EMPTY, gender: defaultGender };
  const [f, setF] = useState<Filters>(defaults);
  const [sort, setSort] = useState<"match" | "budget" | "arrival">("match");
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }));

  const countries = unique(POOL.map((s) => s.destination.country));
  const cities = POOL.filter((s) => f.country === ANY || s.destination.country === f.country).map((s) => s.destination);
  const unis = unique(POOL.filter((s) => f.city === ANY || s.destination.city === f.city).map((s) => s.university));
  const months = unique(POOL.map((s) => s.arrival).filter((m) => /^\d{4}-\d{2}$/.test(m)));

  const results = useMemo(() => {
    const list = POOL.filter((s) => {
      const r = s.roommate!;
      return (
        // A gender filter only matches people who stated that gender ("prefer not to say" is never included).
        (f.gender === "any" || s.gender === f.gender) &&
        (f.country === ANY || s.destination.country === f.country) &&
        (f.city === ANY || s.destination.city === f.city) &&
        (f.uni === ANY || s.university === f.uni) &&
        (f.arrival === ANY || s.arrival === f.arrival) &&
        (f.degree === "any" || s.degreeLevel === f.degree) &&
        r.budget <= f.budget &&
        (f.accommodation.length === 0 || f.accommodation.includes(r.accommodation)) &&
        (f.lifestyle.length === 0 || f.lifestyle.some((l) => r.lifestyle.includes(l))) &&
        (!f.smoking || r.smoking === f.smoking) &&
        (!f.cleaning || r.cleaning === f.cleaning) &&
        (!f.sleep || r.sleep === f.sleep)
      );
    }).map((s) => ({ s, score: compatibility(s, f, me) }));
    return list.sort(
      (a, b) =>
        (sort === "match" ? (b.score ?? -1) - (a.score ?? -1) : sort === "budget" ? a.s.roommate!.budget - b.s.roommate!.budget : a.s.arrival.localeCompare(b.s.arrival))
    );
  }, [f, sort, POOL, viewer]);

  const activeCount =
    (f.gender !== defaultGender ? 1 : 0) +
    [f.country, f.city, f.uni, f.arrival].filter((x) => x !== ANY).length +
    (f.budget < MAX_BUDGET ? 1 : 0) +
    (f.degree !== "any" ? 1 : 0) +
    f.accommodation.length + f.lifestyle.length + [f.smoking, f.cleaning, f.sleep].filter(Boolean).length;

  const panel = (
    <div className="space-y-6">
      <div>
        <Group label={t.explore.degree}>
          {(["any", "bachelor", "master"] as const).map((d) => (
            <Chip key={d} active={f.degree === d} onClick={() => set("degree", d)} className="flex-1 justify-center">
              {d === "any" ? t.explore.any : t.explore[d]}
            </Chip>
          ))}
        </Group>
      </div>
      <div>
        <Group label={t.roommates.gender}>
          {(["any", "female", "male"] as const).map((g) => (
            <Chip key={g} active={f.gender === g} onClick={() => set("gender", g)} className="flex-1 justify-center">
              {g === "any" ? t.roommates.genderAny : t.profile.gender[g]}
            </Chip>
          ))}
        </Group>
        {defaultGender !== "any" && f.gender === defaultGender && (
          <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-muted-2">
            {fmt(t.roommates.genderDefaultHint, { gender: t.profile.genderGroup[defaultGender] })}
          </p>
        )}
      </div>
      <div className="grid gap-3">
        <FilterCombo label={t.roommates.country} value={f.country} onChange={(v) => setF((x) => ({ ...x, country: v, city: ANY, uni: ANY }))} anyLabel={t.explore.any} options={countryFilterOptions(countries, lang)} />
        <FilterCombo label={t.roommates.city} value={f.city} onChange={(v) => setF((x) => ({ ...x, city: v, uni: ANY }))} anyLabel={t.explore.any} options={cityFilterOptions(cities, lang)} />
        <FilterCombo label={t.explore.university} value={f.uni} onChange={(v) => set("uni", v)} anyLabel={t.explore.any} options={plainOptions(unis)} />
        <div>
          <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.explore.arrival}</span>
          <MonthYearPicker value={f.arrival === ANY ? "" : f.arrival} onChange={(v) => set("arrival", v || ANY)} available={months} anyLabel={t.explore.any} aria-label={t.explore.arrival} />
        </div>
      </div>

      <Group label={t.roommates.budget} right={f.budget >= MAX_BUDGET ? `${euro(MAX_BUDGET)}+` : `≤ ${euro(f.budget)}`}>
        <Slider value={[f.budget]} min={250} max={MAX_BUDGET} step={25} onValueChange={([v]) => set("budget", v)} />
        <div className="mt-1 flex w-full justify-between font-mono text-[10px] text-muted-2">
          <span>€250</span>
          <span>€1,200+</span>
        </div>
      </Group>

      <Group label={t.roommates.accommodation}>
        {ACCOMMODATION.map((a) => (
          <Chip key={a} active={f.accommodation.includes(a)} onClick={() => set("accommodation", toggle(f.accommodation, a))}>{a}</Chip>
        ))}
      </Group>
      <Group label={t.roommates.lifestyle}>
        {LIFESTYLE.map((a) => (
          <Chip key={a} active={f.lifestyle.includes(a)} onClick={() => set("lifestyle", toggle(f.lifestyle, a))}>{a}</Chip>
        ))}
      </Group>
      <Group label={t.roommates.smoking}>
        {SMOKING.map((a) => (
          <Chip key={a} active={f.smoking === a} onClick={() => set("smoking", f.smoking === a ? null : a)}>{a}</Chip>
        ))}
      </Group>
      <Group label={t.roommates.cleaning}>
        {CLEANING.map((a) => (
          <Chip key={a} active={f.cleaning === a} onClick={() => set("cleaning", f.cleaning === a ? null : a)}>{a}</Chip>
        ))}
      </Group>
      <Group label={t.roommates.sleep}>
        {SLEEP.map((a) => (
          <Chip key={a} active={f.sleep === a} onClick={() => set("sleep", f.sleep === a ? null : a)}>{a}</Chip>
        ))}
      </Group>
    </div>
  );

  return (
    <>
      <PageHeader eyebrow={t.roommates.eyebrow} title={t.roommates.title} subtitle={t.roommates.subtitle} />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <AppearCta section="roommate" />
      </div>
      <section className="mx-auto grid max-w-7xl gap-8 px-5 pb-28 md:px-8 lg:grid-cols-[300px_1fr]">
        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <div data-lenis-prevent className="glass no-scrollbar sticky top-[96px] max-h-[calc(100vh-120px)] overflow-y-auto rounded-[26px] p-5">
            <div className="mb-5 flex items-center justify-between">
              <p className="flex items-center gap-2 font-semibold">
                <SlidersHorizontal className="size-4 text-lavender" /> {t.roommates.filters}
                {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-lavender text-[10px] font-bold text-ink">{activeCount}</span>}
              </p>
              {activeCount > 0 && (
                <button onClick={() => setF(defaults)} className="text-xs text-muted hover:text-foreground cursor-pointer">{t.explore.clear}</button>
              )}
            </div>
            {panel}
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <b className="text-foreground">{results.length}</b> {t.explore.results}
            </p>
            <div className="flex items-center gap-2">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="secondary" size="sm" className="lg:hidden">
                    <SlidersHorizontal /> {t.roommates.filters} {activeCount > 0 && `· ${activeCount}`}
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="p-5 pt-6">
                  <SheetTitle className="mb-5 text-lg font-bold">{t.roommates.filters}</SheetTitle>
                  <div data-lenis-prevent className="no-scrollbar -mx-1 min-h-0 overflow-y-auto px-1 pb-4">{panel}</div>
                  <div className="flex gap-2 border-t border-white/10 pt-4">
                    <Button variant="ghost" onClick={() => setF(defaults)}>{t.explore.clear}</Button>
                    <SheetClose asChild>
                      <Button className="flex-1">{t.roommates.showResults} ({results.length})</Button>
                    </SheetClose>
                  </div>
                </SheetContent>
              </Sheet>
              <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
                <SelectTrigger className="h-9 w-[170px] text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="match">{t.roommates.bestMatch}</SelectItem>
                  <SelectItem value="budget">{t.roommates.lowBudget}</SelectItem>
                  <SelectItem value="arrival">{t.roommates.soonest}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <motion.div layout className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {results.map(({ s, score }, i) => (
                <RoommateCard key={s.id} s={s} score={score} i={i} />
              ))}
            </AnimatePresence>
          </motion.div>

          {results.length === 0 && POOL.length === 0 && (
            <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center" data-testid="roommates-empty">
              <Home className="size-10 text-lavender" />
              <p className="mt-4 text-lg font-semibold">{t.roommates.noneYet}</p>
              <p className="mt-2 max-w-md text-sm text-muted">{t.roommates.noneYetDesc}</p>
              {!mine?.roommate && (
                <Button asChild className="mt-6">
                  <Link href={!viewer ? "/register" : viewer.basics ? "/account#roommate" : "/onboarding"}>{t.profile.addNow}</Link>
                </Button>
              )}
            </div>
          )}
          {results.length === 0 && POOL.length > 0 && (
            <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <SearchX className="size-10 text-lavender" />
              <p className="mt-4 text-lg font-semibold">{t.explore.empty}</p>
              <Button className="mt-6" onClick={() => setF(defaults)}>{t.explore.clear}</Button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Group({ label, right, children }: { label: string; right?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{label}</span>
        {right && <span className="text-xs font-semibold text-lavender">{right}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function RoommateCard({ s, score, i }: { s: Student; score: number | null; i: number }) {
  const { t, lang } = useI18n();
  const r = s.roommate!;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 6) * 0.05, ease: EASE }}
      className="card group flex flex-col overflow-hidden rounded-[26px] transition-colors hover:border-lavender/30"
    >
      <Link href={`/profile/${s.id}`} className="relative h-56 shrink-0 overflow-hidden">
        <div className="@container absolute inset-0 transition-transform duration-[1.2s] group-hover:scale-[1.06]">
          <SmartImage id={s.photo} alt={s.name} w={700} h={500} className="size-full" label={initials(s.name)} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1030] via-[#0c1030]/10 to-transparent" />
        {score !== null && (
        <div className="glass absolute left-3 top-3 flex items-center gap-2 rounded-full py-1 pl-1 pr-3">
          <span className="relative grid size-8 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="3.5" />
              <motion.circle cx="18" cy="18" r="15" fill="none" stroke="#c4b5fd" strokeWidth="3.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: score / 100 }} transition={{ duration: 1.2, ease: EASE }} />
            </svg>
          </span>
          <span className="text-xs font-bold">{score}% <span className="font-normal text-muted">match</span></span>
        </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-1.5 text-lg font-bold tracking-tight">
              {s.name}{s.age ? <>, <span className="font-medium text-muted">{s.age}</span></> : null}
              {s.verified && <BadgeCheck className="size-4 text-lavender" />}
              <GenderTag gender={s.gender} iconOnly className="ml-0.5" />
              <DegreeBadge level={s.degreeLevel} className="ml-1" />
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted">
              <GraduationCap className="size-3.5 text-lavender" /> {s.university}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-extrabold tracking-tight">
              {euro(r.budget)}
              <span className="text-xs font-medium text-muted-2">{t.roommates.perMonth}</span>
            </p>
            <p className="text-[11px] text-muted-2">{t.common.budget}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-[12.5px] text-muted">
          <p className="flex items-center gap-1.5"><MapPin className="size-3.5 text-orchid" /> {cityLabel(s.destination.country, s.destination.city, lang)}, {countryLabel(s.destination.country, lang)}</p>
          <p className="flex items-center gap-1.5"><CalendarDays className="size-3.5 text-lavender" /> {formatMonth(s.arrival, lang)}</p>
          <p className="flex items-center gap-1.5"><Home className="size-3.5 text-lavender" /> {r.accommodation}</p>
          <p className="flex items-center gap-1.5"><Wallet className="size-3.5 text-lavender" /> {r.smoking}</p>
        </div>

        <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{s.bio}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.genderPref === "same" && (
            <span className="rounded-full border border-orchid/25 bg-orchid/10 px-2.5 py-1 text-[11px] text-orchid">{t.roommates.genderPrefSame}</span>
          )}
          {[r.sleep, r.cleaning, ...r.lifestyle].map((x) => (
            <span key={x} className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-lavender-2">{x}</span>
          ))}
        </div>

        <div className="mt-auto flex gap-2 pt-5">
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link href={`/profile/${s.id}`}>{t.common.viewProfile}</Link>
          </Button>
          <ConnectButton student={s} className="flex-1" />
        </div>
      </div>
    </motion.article>
  );
}

