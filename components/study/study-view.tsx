"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, Check, MapPin, Plus, SearchX, Target, Users, Wifi } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { AppearCta } from "@/components/profile/appear-cta";
import { FilterSelect, ANY } from "@/components/shared/filter-select";
import { Chip } from "@/components/shared/chip";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "@/components/students/connect-button";
import { EASE, Reveal } from "@/components/shared/reveal";
import { EXAMS } from "@/lib/data/content";
import { useStudentLookup, useStudents } from "@/components/students/students-context";
import { useRequireAuth } from "@/components/auth/auth-prompt";
import { useServerAction } from "@/components/auth/use-action";
import { toggleGroupMembership } from "@/lib/actions/social";
import { fmt, useI18n } from "@/lib/i18n";
import { cityLabel } from "@/lib/geo";
import { cn, unique } from "@/lib/utils";
import { toast } from "sonner";
import type { Exam, Level, Schedule, StudyMode, StudyGroup, Student } from "@/lib/types";

const LEVELS: Level[] = ["Beginner", "Intermediate", "Upper-intermediate", "Advanced"];
const SCHEDULES: Schedule[] = ["Mornings", "Evenings", "Weekends", "Flexible"];
const MODES: StudyMode[] = ["Online", "Offline", "Both"];

const EXAM_GRADIENT: Record<Exam, string> = {
  IELTS: "from-indigo to-violet",
  TOEFL: "from-violet to-orchid",
  Duolingo: "from-emerald-400/80 to-indigo",
  SAT: "from-sky-400/80 to-violet",
  YÖS: "from-rose-400/80 to-violet",
  ALES: "from-amber-300/80 to-orchid",
  TÖMER: "from-red-400/80 to-indigo",
  Other: "from-slate-400/70 to-violet",
};
const short = (e: Exam) => (e === "Duolingo" ? "DET" : e);

export function StudyView({ groups: STUDY_GROUPS, joined: initialJoined }: { groups: StudyGroup[]; joined: string[] }) {
  const { t } = useI18n();
  const students = useStudents();
  const [joined, setJoined] = useState(() => new Set(initialJoined));
  const [members, setMembers] = useState(() => Object.fromEntries(STUDY_GROUPS.map((g) => [g.id, g.members])) as Record<string, number>);
  const [exam, setExam] = useState<Exam | "all">("all");
  const [target, setTarget] = useState(ANY);
  const [level, setLevel] = useState(ANY);
  const [schedule, setSchedule] = useState(ANY);
  const [mode, setMode] = useState<StudyMode | null>(null);

  const partners = useMemo(() => students.filter((s) => s.study), [students]);
  const targets = unique([...partners.map((s) => s.study!), ...STUDY_GROUPS].filter((x) => exam === "all" || x.exam === exam).map((x) => x.target));

  const match = (x: { exam: Exam; target: string; level: Level; schedule: Schedule; mode: StudyMode }) =>
    (exam === "all" || x.exam === exam) &&
    (target === ANY || x.target === target) &&
    (level === ANY || x.level === level) &&
    (schedule === ANY || x.schedule === schedule || x.schedule === "Flexible") &&
    (!mode || x.mode === mode || x.mode === "Both");

  const groups = STUDY_GROUPS.filter(match);
  const people = partners.filter((s) => match(s.study!));
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    [...STUDY_GROUPS, ...partners.map((s) => s.study!)].forEach((x) => (c[x.exam] = (c[x.exam] ?? 0) + 1));
    return c;
  }, [partners, STUDY_GROUPS]);

  const reset = () => {
    setTarget(ANY);
    setLevel(ANY);
    setSchedule(ANY);
    setMode(null);
  };

  return (
    <>
      <PageHeader eyebrow={t.study.eyebrow} title={t.study.title} subtitle={t.study.subtitle} />

      <section className="mx-auto max-w-7xl px-5 pb-28 md:px-8">
        <AppearCta section="study" />
        {/* Exam rail */}
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0">
          {[{ id: "all" as const, label: t.study.all }, ...EXAMS].map((e) => (
            <button
              key={e.id}
              onClick={() => { setExam(e.id); setTarget(ANY); }}
              className={cn(
                "relative flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors cursor-pointer",
                exam === e.id ? "text-ink" : "border border-white/10 bg-white/[0.03] text-muted hover:text-foreground"
              )}
            >
              {exam === e.id && (
                <motion.span layoutId="exam-pill" className="absolute inset-0 rounded-full bg-lavender" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
              )}
              <span className="relative">{e.label}</span>
              {e.id !== "all" && counts[e.id] && (
                <span className={cn("relative rounded-full px-1.5 text-[10px] font-bold", exam === e.id ? "bg-ink/10" : "bg-white/10")}>{counts[e.id]}</span>
              )}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="glass mt-5 grid gap-3 rounded-[26px] p-4 md:grid-cols-4 md:p-5">
          <FilterSelect label={t.study.target} value={target} onChange={setTarget} anyLabel={t.explore.any} options={targets.map((x) => ({ value: x, label: x }))} />
          <FilterSelect label={t.study.level} value={level} onChange={setLevel} anyLabel={t.explore.any} options={LEVELS.map((x) => ({ value: x, label: x }))} />
          <FilterSelect label={t.study.schedule} value={schedule} onChange={setSchedule} anyLabel={t.explore.any} options={SCHEDULES.map((x) => ({ value: x, label: x }))} />
          <div>
            <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.study.mode}</span>
            <div className="flex h-11 items-center gap-1.5">
              {MODES.map((m) => (
                <Chip key={m} active={mode === m} onClick={() => setMode(mode === m ? null : m)} className="h-9 flex-1 justify-center">
                  {m}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        {/* Groups */}
        <div className="mt-14 flex items-end justify-between">
          <Reveal>
            <h2 className="display text-[clamp(1.8rem,3.5vw,2.8rem)]">{t.study.groups}</h2>
          </Reveal>
          <span className="font-mono text-xs text-muted">{groups.length}</span>
        </div>
        <motion.div layout className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {groups.map((g, i) => (
              <GroupCard
                key={g.id}
                g={g}
                i={i}
                joined={joined.has(g.id)}
                members={members[g.id] ?? g.members}
                onChange={(isJoined, count) => {
                  setJoined((prev) => {
                    const next = new Set(prev);
                    if (isJoined) next.add(g.id);
                    else next.delete(g.id);
                    return next;
                  });
                  setMembers((m) => ({ ...m, [g.id]: count }));
                }}
              />
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Partners */}
        <div className="mt-20 flex items-end justify-between">
          <Reveal>
            <h2 className="display text-[clamp(1.8rem,3.5vw,2.8rem)]">{t.study.partners}</h2>
          </Reveal>
          <span className="font-mono text-xs text-muted">{people.length}</span>
        </div>
        <motion.div layout className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {people.map((s, i) => (
              <PartnerCard key={s.id} s={s} i={i} />
            ))}
          </AnimatePresence>
        </motion.div>

        {groups.length + people.length === 0 && (
          <div className="card mt-6 flex flex-col items-center rounded-[26px] px-6 py-16 text-center">
            <SearchX className="size-10 text-lavender" />
            <p className="mt-4 text-lg font-semibold">{t.explore.empty}</p>
            <Button className="mt-6" onClick={() => { reset(); setExam("all"); }}>{t.explore.clear}</Button>
          </div>
        )}
      </section>
    </>
  );
}

function GroupCard({
  g,
  i,
  joined,
  members,
  onChange,
}: {
  g: StudyGroup;
  i: number;
  joined: boolean;
  members: number;
  onChange: (joined: boolean, members: number) => void;
}) {
  const { t } = useI18n();
  const lookup = useStudentLookup();
  const requireAuth = useRequireAuth();
  const call = useServerAction();
  const host = lookup(g.hostId);

  const toggle = async () => {
    if (!requireAuth({ kind: "join", title: g.title })) return;
    const wasJoined = joined;
    if (!wasJoined && members >= g.capacity) return void toast.message(t.toast.groupFull);
    onChange(!wasJoined, members + (wasJoined ? -1 : 1)); // optimistic
    const r = await call(toggleGroupMembership(g.id), { kind: "join", title: g.title });
    if (!r) return onChange(wasJoined, members);
    onChange(r.joined, r.members);
    if (r.joined) toast.success(fmt(t.toast.joined, { title: g.title }), { description: fmt(t.toast.nextSession, { next: g.next }) });
    else toast.message(fmt(t.toast.left, { title: g.title }));
  };
  const pct = Math.min(100, (members / g.capacity) * 100);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 6) * 0.05, ease: EASE }}
      className={cn("card group relative flex flex-col overflow-hidden rounded-[26px] p-5 transition-colors", joined ? "border-lavender/40" : "hover:border-lavender/25")}
    >
      <div className={cn("pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity group-hover:opacity-50", EXAM_GRADIENT[g.exam])} />
      <div className="relative flex items-start justify-between">
        <span className={cn("rounded-xl bg-gradient-to-br px-3 py-1.5 font-mono text-[12px] font-bold text-white", EXAM_GRADIENT[g.exam])}>{short(g.exam)}</span>
        <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px]">
          <Target className="size-3 text-lavender" /> {g.target}
        </span>
      </div>
      <h3 className="relative mt-4 text-xl font-bold tracking-tight">{g.title}</h3>
      <p className="relative mt-2 text-[13.5px] leading-relaxed text-muted">{g.description}</p>

      <div className="relative mt-4 grid grid-cols-2 gap-2 text-[12.5px] text-muted">
        <span className="flex items-center gap-1.5"><CalendarClock className="size-3.5 text-lavender" /> {g.next}</span>
        <span className="flex items-center gap-1.5"><Wifi className="size-3.5 text-lavender" /> {g.mode}{g.city ? ` · ${g.city}` : ""}</span>
        <span className="flex items-center gap-1.5"><MapPin className="size-3.5 text-lavender" /> {g.schedule}</span>
        <span className="flex items-center gap-1.5"><Users className="size-3.5 text-lavender" /> {g.level}</span>
      </div>

      <div className="relative mt-5">
        <div className="flex justify-between text-[11.5px] text-muted">
          <span>{members}/{g.capacity} {t.study.members}</span>
          {host && (
            <span className="flex items-center gap-1.5">
              {t.study.host}: <Avatar id={host.photo} name={host.name} className="size-5 ring-1" /> {host.name.split(" ")[0]}
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-violet to-orchid" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: EASE }} />
        </div>
      </div>

      <Button onClick={toggle} variant={joined ? "success" : "default"} size="sm" className="relative mt-5 w-full">
        {joined ? <><Check /> {t.study.joined}</> : <><Plus /> {t.study.join}</>}
      </Button>
    </motion.article>
  );
}

function PartnerCard({ s, i }: { s: Student; i: number }) {
  const { t, lang } = useI18n();
  const st = s.study!;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 8) * 0.04, ease: EASE }}
      className="card flex flex-col rounded-[26px] p-5 transition-colors hover:border-lavender/25"
    >
      <Link href={`/profile/${s.id}`} className="flex items-center gap-3">
        <Avatar id={s.photo} name={s.name} className="size-12" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{s.name}</p>
          <p className="truncate text-xs text-muted">→ {cityLabel(s.destination.country, s.destination.city, lang)} · {s.university}</p>
        </div>
      </Link>
      <div className="mt-4 flex items-end justify-between rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
        <div>
          <p className="display text-2xl">{short(st.exam)}</p>
          <p className="text-[11.5px] text-muted">{st.level}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-2">{t.common.target}</p>
          <p className="text-gradient display text-2xl">{st.target}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
        <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-lavender-2">{st.schedule}</span>
        <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-lavender-2">{st.mode}</span>
      </div>
      <ConnectButton student={s} className="mt-4 w-full" />
    </motion.article>
  );
}
