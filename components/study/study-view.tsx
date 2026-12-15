"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { Loader2, Plus, SearchX } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { FilterCombo, FilterSelect, ANY } from "@/components/shared/filter-select";
import { Chip } from "@/components/shared/chip";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "@/components/students/connect-button";
import { AppearCta } from "@/components/profile/appear-cta";
import { EASE } from "@/components/shared/reveal";
import { useRequireAuth } from "@/components/auth/auth-prompt";
import { EXAMS } from "@/lib/data/content";
import { cityFilterOptions, cityLabel, plainOptions } from "@/lib/geo";
import { useI18n } from "@/lib/i18n";
import { LEVELS, MODES, SCHEDULES } from "@/lib/options";
import type { Student, StudyGroup } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { GroupFilters } from "@/lib/validation/study";
import { GroupCard, useModeLabel } from "./shared";

const TABS = ["discover", "mine", "partners"] as const;

/**
 * /study-buddy. Filters and the tab live in the URL (shareable, survive reload); the server
 * filters groups. Partners are real users with study goals, filtered with the same rules.
 */
export function StudyView({
  filters,
  groups,
  partners,
  options,
}: {
  filters: GroupFilters;
  groups: StudyGroup[];
  partners: Student[];
  options: { targets: { exam: string; target: string }[]; cities: { city: string; country: string }[] };
}) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const requireAuth = useRequireAuth();
  const modeLabel = useModeLabel();
  const [pending, startTransition] = useTransition();

  const setParams = (patch: Partial<Record<keyof GroupFilters, string | undefined>>) => {
    const next = { ...filters, ...patch } as Record<string, string | undefined>;
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v && !(k === "tab" && v === "discover")) q.set(k, v);
    startTransition(() => router.replace(q.size ? `${pathname}?${q}` : pathname, { scroll: false }));
  };

  const people = useMemo(
    () =>
      partners.filter((s) => {
        const x = s.study!;
        return (
          (!filters.exam || x.exam === filters.exam) &&
          (!filters.target || x.target === filters.target) &&
          (!filters.level || x.level === filters.level) &&
          (!filters.schedule || x.schedule === filters.schedule || x.schedule === "Flexible") &&
          (!filters.mode || x.mode === filters.mode || x.mode === "Both") &&
          (!filters.city || s.destination.city === filters.city)
        );
      }),
    [partners, filters]
  );

  const targets = plainOptions(
    [...options.targets, ...partners.map((s) => s.study!)].filter((x) => !filters.exam || x.exam === filters.exam).map((x) => x.target)
  );
  const cities = cityFilterOptions(filters.tab === "partners" ? partners.map((s) => s.destination) : options.cities, lang);
  const active = [filters.exam, filters.target, filters.level, filters.schedule, filters.mode, filters.city].filter(Boolean).length;
  const reset = () => setParams({ exam: undefined, target: undefined, level: undefined, schedule: undefined, mode: undefined, city: undefined });
  const showPartners = filters.tab === "partners";
  const count = showPartners ? people.length : groups.length;

  return (
    <>
      <PageHeader eyebrow={t.study.eyebrow} title={t.study.title} subtitle={t.study.subtitle}>
        <div className="mt-8 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              if (requireAuth({ kind: "generic" })) router.push("/study-buddy/new");
            }}
          >
            <Plus /> {t.study.create}
          </Button>
        </div>
      </PageHeader>

      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-8">
        {showPartners && <AppearCta section="study" />}

        {/* Tabs */}
        <div role="tablist" aria-label={t.study.groups} className="glass inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1 no-scrollbar">
          {TABS.map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={filters.tab === tab}
              onClick={() => setParams({ tab })}
              className={cn(
                "relative h-10 shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors",
                filters.tab === tab ? "text-ink" : "text-muted hover:text-foreground"
              )}
            >
              {filters.tab === tab && <motion.span layoutId="study-tab" className="absolute inset-0 rounded-full bg-lavender" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative">{t.study.tabs[tab]}</span>
            </button>
          ))}
        </div>

        {/* Exam rail */}
        <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0">
          {[{ id: undefined, label: t.study.all }, ...EXAMS].map((e) => {
            const on = filters.exam === e.id;
            return (
              <button
                key={e.label}
                onClick={() => setParams({ exam: e.id, target: undefined })}
                aria-pressed={on}
                className={cn(
                  "h-10 shrink-0 cursor-pointer rounded-full px-4 text-[13px] font-semibold transition-colors",
                  on ? "bg-white/[0.12] text-foreground ring-1 ring-lavender/50" : "border border-white/10 bg-white/[0.03] text-muted hover:text-foreground"
                )}
              >
                {e.label}
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="glass mt-4 grid gap-3 rounded-[26px] p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-5">
          <FilterCombo label={t.study.target} value={filters.target ?? ANY} onChange={(v) => setParams({ target: v === ANY ? undefined : v })} anyLabel={t.explore.any} options={targets} />
          <FilterSelect label={t.study.level} value={filters.level ?? ANY} onChange={(v) => setParams({ level: v === ANY ? undefined : v })} anyLabel={t.explore.any} options={LEVELS.map((x) => ({ value: x, label: x }))} />
          <FilterSelect label={t.study.schedule} value={filters.schedule ?? ANY} onChange={(v) => setParams({ schedule: v === ANY ? undefined : v })} anyLabel={t.explore.any} options={SCHEDULES.map((x) => ({ value: x, label: x }))} />
          <FilterCombo label={t.study.fields.city} value={filters.city ?? ANY} onChange={(v) => setParams({ city: v === ANY ? undefined : v })} anyLabel={t.explore.any} options={cities} />
          <div>
            <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.study.mode}</span>
            <div className="flex h-11 items-center gap-1.5">
              {MODES.map((m) => (
                <Chip key={m} active={filters.mode === m} onClick={() => setParams({ mode: filters.mode === m ? undefined : m })} className="h-9 flex-1 justify-center px-2">
                  {modeLabel(m)}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm text-muted">
            <b className="text-foreground">{count}</b> {showPartners ? t.explore.results : t.study.groupsFound}
            {pending && <Loader2 className="size-4 animate-spin text-lavender" />}
          </p>
          {active > 0 && (
            <button onClick={reset} className="cursor-pointer text-xs text-muted hover:text-foreground">
              {t.explore.clear}
            </button>
          )}
        </div>

        <motion.div layout className={cn("mt-5 grid gap-5", showPartners ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "md:grid-cols-2 xl:grid-cols-3")}>
          <AnimatePresence mode="popLayout">
            {showPartners ? people.map((s, i) => <PartnerCard key={s.id} s={s} i={i} />) : groups.map((g, i) => <GroupCard key={g.id} g={g} i={i} />)}
          </AnimatePresence>
        </motion.div>

        {count === 0 && (
          <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center">
            <SearchX className="size-10 text-lavender" />
            <p className="mt-4 text-lg font-semibold" data-testid="study-empty">
              {filters.tab === "mine" && !active ? t.study.noMine : !showPartners && !active ? t.study.noneYet : t.study.noGroups}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {active > 0 && (
                <Button variant="secondary" onClick={reset}>
                  {t.explore.clear}
                </Button>
              )}
              {!showPartners && (
                <Button asChild>
                  <Link href="/study-buddy/new">
                    <Plus /> {filters.tab !== "mine" && !active ? t.study.createFirst : t.study.startOne}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}

function PartnerCard({ s, i }: { s: Student; i: number }) {
  const { t, lang } = useI18n();
  const modeLabel = useModeLabel();
  const st = s.study!;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 8) * 0.04, ease: EASE }}
      className="card flex flex-col rounded-[24px] p-5"
    >
      <div className="flex items-center gap-3">
        <Avatar id={s.photo} name={s.name} className="size-12" />
        <div className="min-w-0">
          <Link href={`/profile/${s.id}`} className="block truncate font-semibold hover:text-lavender-2">
            {s.name}
          </Link>
          <p className="truncate text-xs text-muted">→ {cityLabel(s.destination.country, s.destination.city, lang)} · {s.university}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5 text-[11.5px]">
        <span className="rounded-full bg-lavender/15 px-2.5 py-1 font-semibold text-lavender-2">
          {st.exam === "Duolingo" ? "DET" : st.exam} · {st.target}
        </span>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-muted">{st.level}</span>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-muted">{st.schedule}</span>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-muted">{modeLabel(st.mode)}</span>
      </div>
      <div className="mt-auto flex gap-2 pt-5">
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href={`/profile/${s.id}`}>{t.common.viewProfile}</Link>
        </Button>
        <ConnectButton student={s} className="flex-1" />
      </div>
    </motion.article>
  );
}

