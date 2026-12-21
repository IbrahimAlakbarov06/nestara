"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { m as motion } from "motion/react";
import {
  ArrowLeft, BadgeCheck, BookOpen, CalendarDays, Cigarette, GraduationCap, Home, Languages, MapPin,
  Moon, Plane, Sparkles, Target, Users, Wallet, Wifi,
} from "lucide-react";
import { SmartImage } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "./connect-button";
import { GenderTag } from "./gender-tag";
import { ExamBadge } from "@/components/study/shared";
import { StudentCard } from "./student-card";
import { EASE, Reveal } from "@/components/shared/reveal";
import { CityCover, CoverCredit } from "@/components/shared/city-cover";
import { cityLabel, countryLabel } from "@/lib/geo";
import { useI18n } from "@/lib/i18n";
import { euro, formatMonth, initials } from "@/lib/utils";
import type { Student, StudyGroup } from "@/lib/types";

export function ProfileView({ student: s, others, groups }: { student: Student; others: Student[]; groups: StudyGroup[] }) {
  const { t, lang } = useI18n();
  const router = useRouter();

  const similar = others.filter((x) => x.id !== s.id && x.destination.city === s.destination.city).slice(0, 3);
  const more = similar.length ? similar : others.filter((x) => x.id !== s.id).slice(0, 3);

  const destCity = cityLabel(s.destination.country, s.destination.city, lang);
  const destCountry = countryLabel(s.destination.country, lang);

  const facts = [
    { icon: Plane, label: t.common.from, value: s.from || "—" },
    { icon: MapPin, label: t.explore.destination, value: [destCity, destCountry].filter(Boolean).join(", ") },
    { icon: GraduationCap, label: t.explore.university, value: s.university },
    { icon: CalendarDays, label: t.common.arriving, value: formatMonth(s.arrival, lang) },
    ...(s.degreeLevel ? [{ icon: GraduationCap, label: t.explore.degree, value: t.explore[s.degreeLevel] }] : []),
  ];

  return (
    <div className="pb-28">
      {/* Cinematic cover */}
      <div className="relative h-[52vh] min-h-[380px] overflow-hidden">
        <motion.div initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.2, ease: EASE }} className="@container absolute inset-0">
          <CityCover country={s.destination.country} city={s.destination.city} label={destCity} showLabel={false} w={1800} className="size-full" priority />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/10" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_0%,rgba(139,92,246,0.35),transparent)]" />
        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.2, ease: EASE }}
          className="display pointer-events-none absolute bottom-6 right-5 text-[clamp(4rem,14vw,11rem)] text-white/10 md:right-10"
        >
          {destCity}
        </motion.p>
        <CoverCredit country={s.destination.country} city={s.destination.city} className="absolute right-5 top-24 z-10 md:right-8" />
        <div className="absolute left-5 top-24 md:left-8">
          <Button variant="secondary" size="sm" onClick={() => router.back()} className="backdrop-blur">
            <ArrowLeft /> {t.common.back}
          </Button>
        </div>
      </div>

      <div className="relative mx-auto -mt-40 max-w-6xl px-5 md:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Main column */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: EASE }}
              className="glass glass-strong rounded-[30px] p-6 md:p-8"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
                <div className="@container relative size-32 shrink-0 overflow-hidden rounded-[28px] ring-4 ring-background md:size-36">
                  <SmartImage id={s.photo} alt={s.name} w={400} h={400} className="size-full" label={initials(s.name)} priority />
                </div>
                <div className="flex-1">
                  {s.verified && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender/10 px-2.5 py-1 text-[11px] font-semibold text-lavender-2">
                      <BadgeCheck className="size-3.5" /> {t.common.verified}
                    </span>
                  )}
                  <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.6rem)]">{s.name}</h1>
                  <GenderTag gender={s.gender} className="mt-2" />
                  <p className="mt-1 text-muted">{[s.age, s.status].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex gap-2">
                  <ConnectButton student={s} size="default" />
                </div>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {facts.map((f) => (
                  <div key={f.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                    <f.icon className="size-4 text-lavender" />
                    <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{f.label}</p>
                    <p className="mt-1 text-[14px] font-semibold leading-snug">{f.value}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <Reveal className="card rounded-[30px] p-6 md:p-8">
              <p className="eyebrow">✦ {t.common.about}</p>
              {s.bio && <p className="mt-4 text-lg leading-relaxed text-foreground/90">{s.bio}</p>}
              <div className="mt-6 flex flex-wrap gap-2">
                {s.interests.map((x) => (
                  <span key={x} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm">
                    <Sparkles className="size-3.5 text-lavender" /> {x}
                  </span>
                ))}
              </div>
              {s.languages.length > 0 && (
                <p className="mt-6 flex items-center gap-2 text-sm text-muted">
                  <Languages className="size-4 text-lavender" /> {t.common.languages}: <span className="text-foreground">{s.languages.join(" · ")}</span>
                </p>
              )}
            </Reveal>
          </div>

          {/* Side column */}
          <div className="space-y-6">
            {s.roommate && (
              <Reveal delay={0.1} className="card rounded-[30px] p-6">
                <p className="eyebrow">✦ {t.common.roommatePrefs}</p>
                <div className="mt-5 space-y-3.5">
                  {[
                    { icon: Wallet, k: t.common.budget, v: `${euro(s.roommate.budget)}${t.roommates.perMonth}` },
                    { icon: Home, k: t.roommates.accommodation, v: s.roommate.accommodation },
                    { icon: Moon, k: t.roommates.sleep, v: s.roommate.sleep },
                    { icon: Sparkles, k: t.roommates.cleaning, v: s.roommate.cleaning },
                    { icon: Cigarette, k: t.roommates.smoking, v: s.roommate.smoking },
                    { icon: Users, k: t.roommates.genderPref, v: s.roommate.genderPref === "same" ? t.roommates.genderPrefSame : t.roommates.genderPrefAny },
                  ].map((r) => (
                    <div key={r.k} className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-3.5 text-sm last:border-0 last:pb-0">
                      <span className="flex items-center gap-2 text-muted"><r.icon className="size-4 text-lavender" /> {r.k}</span>
                      <span className="text-right font-semibold">{r.v}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {s.roommate.lifestyle.map((l) => (
                    <span key={l} className="rounded-full bg-lavender/10 px-2.5 py-1 text-[11.5px] text-lavender-2">{l}</span>
                  ))}
                </div>
              </Reveal>
            )}
            {s.study && (
              <Reveal delay={0.2} className="card relative overflow-hidden rounded-[30px] p-6">
                <div className="pointer-events-none absolute -right-10 -top-10 size-56 rounded-full bg-[radial-gradient(closest-side,rgba(232,121,249,0.2),transparent)]" />
                <p className="eyebrow">✦ {t.common.studyGoals}</p>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="display text-4xl">{s.study.exam === "Duolingo" ? "DET" : s.study.exam}</p>
                    <p className="mt-1 text-sm text-muted">{s.study.level}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.common.target}</p>
                    <p className="text-gradient display text-4xl">{s.study.target}</p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2 text-[13px]">
                  <span className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] px-3 py-2"><BookOpen className="size-3.5 text-lavender" /> {s.study.schedule}</span>
                  <span className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] px-3 py-2"><Wifi className="size-3.5 text-lavender" /> {t.study.modes[s.study.mode]}</span>
                </div>
                <Button asChild variant="secondary" size="sm" className="mt-4 w-full">
                  <Link href="/study-buddy"><Target /> {t.nav.study}</Link>
                </Button>
              </Reveal>
            )}
            {groups.length > 0 && (
              <Reveal delay={0.25} className="card rounded-[30px] p-6" data-testid="profile-groups">
                <p className="eyebrow">
                  ✦ {t.study.profileGroups} · {groups.length}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <Link href={`/study-buddy/${g.id}`} className="group flex items-center gap-3 rounded-2xl bg-white/[0.03] p-3 transition hover:bg-white/[0.06]">
                        <ExamBadge g={g} className="shrink-0 px-2 py-1 text-[11px]" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold group-hover:text-lavender-2">{g.title}</span>
                          <span className="block text-[11.5px] text-muted">
                            {g.members}/{g.capacity} {t.study.members}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}
          </div>
        </div>

        <div className="mt-20">
          <Reveal>
            <p className="eyebrow">✦ {t.common.similar}</p>
            <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">{destCity}</h2>
          </Reveal>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((x, i) => (
              <StudentCard key={x.id} s={x} i={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
