"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { Search, SearchX, Users, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { FilterCombo, ANY } from "@/components/shared/filter-select";
import { cityFilterOptions, cityLabel, countryLabel, norm, plainOptions } from "@/lib/geo";
import { MonthYearPicker } from "@/components/shared/month-year-picker";
import { Chip } from "@/components/shared/chip";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StudentCard } from "./student-card";
import { useStudents } from "./students-context";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import { useNestara, useViewer } from "@/lib/store";
import { unique } from "@/lib/utils";

export function ExploreView() {
  const { t, lang } = useI18n();
  const students = useStudents();
  const viewer = useViewer();
  /** Nobody else is listed yet (the viewer's own card doesn't count). */
  const noneYet = students.every((s) => s.id === viewer?.profileId);
  const preset = useNestara((s) => s.presetDestination);
  const setPreset = useNestara((s) => s.setPresetDestination);

  const [q, setQ] = useState("");
  const [dest, setDest] = useState(ANY);
  const [uni, setUni] = useState(ANY);
  const [arrival, setArrival] = useState(ANY);
  const [interests, setInterests] = useState<string[]>([]);
  const [degree, setDegree] = useState<"any" | "bachelor" | "master">("any");

  // Arriving from a destination card on the homepage
  useEffect(() => {
    if (preset) {
      if (students.some((s) => s.destination.city === preset)) setDest(preset);
      setPreset(null);
    }
  }, [preset, setPreset, students]);

  const cities = useMemo(() => cityFilterOptions(students.map((s) => s.destination), lang), [students, lang]);
  const universities = plainOptions(students.filter((s) => dest === ANY || s.destination.city === dest).map((s) => s.university));
  const months = unique(students.map((s) => s.arrival).filter((m) => /^\d{4}-\d{2}$/.test(m)));
  const topInterests = useMemo(() => {
    const count: Record<string, number> = {};
    students.forEach((s) => s.interests.forEach((i) => (count[i] = (count[i] ?? 0) + 1)));
    return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k]) => k);
  }, [students]);

  const results = students.filter((s) => {
    const hay = norm(
      `${s.name} ${s.destination.city} ${s.destination.country} ${cityLabel(s.destination.country, s.destination.city, "az")} ${countryLabel(s.destination.country, "az")} ${s.university} ${s.status}`
    );
    return (
      (!q || hay.includes(norm(q))) &&
      (dest === ANY || s.destination.city === dest) &&
      (uni === ANY || s.university === uni) &&
      (arrival === ANY || s.arrival === arrival) &&
      (degree === "any" || s.degreeLevel === degree) &&
      (interests.length === 0 || interests.some((i) => s.interests.includes(i)))
    );
  });

  const active = [q, dest !== ANY, uni !== ANY, arrival !== ANY, degree !== "any", interests.length].filter(Boolean).length;
  const clear = () => {
    setQ("");
    setDest(ANY);
    setUni(ANY);
    setArrival(ANY);
    setInterests([]);
    setDegree("any");
  };

  return (
    <>
      <PageHeader eyebrow={t.explore.eyebrow} title={t.explore.title} subtitle={t.explore.subtitle} />

      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-8">
        {/* Filter console */}
        <div className="glass sticky top-[84px] z-30 rounded-[26px] p-4 md:p-5">
          <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <label>
              <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.common.search}</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-2" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.explore.search} className="pl-11" />
              </div>
            </label>
            <FilterCombo label={t.explore.destination} value={dest} onChange={(v) => { setDest(v); setUni(ANY); }} anyLabel={t.explore.any} options={cities} />
            <FilterCombo label={t.explore.university} value={uni} onChange={setUni} anyLabel={t.explore.any} options={universities} />
            <div>
              <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.explore.arrival}</span>
              <MonthYearPicker value={arrival === ANY ? "" : arrival} onChange={(v) => setArrival(v || ANY)} available={months} anyLabel={t.explore.any} aria-label={t.explore.arrival} />
            </div>
          </div>
          <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-0.5">
            <span className="shrink-0 pr-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.explore.degree}</span>
            {(["any", "bachelor", "master"] as const).map((d) => (
              <Chip key={d} active={degree === d} onClick={() => setDegree(d)} className="shrink-0">
                {d === "any" ? t.explore.any : t.explore[d]}
              </Chip>
            ))}
            <span className="mx-1 h-4 w-px shrink-0 bg-white/10" />
            <span className="shrink-0 pr-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.explore.interests}</span>
            {topInterests.map((i) => (
              <Chip key={i} active={interests.includes(i)} onClick={() => setInterests((xs) => (xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i]))} className="shrink-0">
                {i}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <p className="text-sm text-muted">
            <motion.b key={results.length} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="inline-block text-foreground">
              {results.length}
            </motion.b>{" "}
            {t.explore.results}
          </p>
          {active > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X /> {t.explore.clear}
            </Button>
          )}
        </div>

        <motion.div layout className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {results.map((s, i) => (
              <StudentCard key={s.id} s={s} i={i} />
            ))}
          </AnimatePresence>
        </motion.div>

        {results.length === 0 && noneYet && (
          <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center" data-testid="explore-empty">
            <Users className="size-10 text-lavender" />
            <p className="mt-4 text-lg font-semibold">{t.explore.noneYet}</p>
            <p className="mt-2 max-w-md text-sm text-muted">{t.explore.noneYetDesc}</p>
            {!viewer?.basics && (
              <Button asChild className="mt-6">
                <Link href={viewer ? "/onboarding" : "/register"}>{t.explore.createProfile}</Link>
              </Button>
            )}
          </div>
        )}
        {results.length === 0 && !noneYet && (
          <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center">
            <SearchX className="size-10 text-lavender" />
            <p className="mt-4 text-lg font-semibold">{t.explore.empty}</p>
            <Button className="mt-6" onClick={clear}>{t.explore.clear}</Button>
          </div>
        )}
      </section>
    </>
  );
}
