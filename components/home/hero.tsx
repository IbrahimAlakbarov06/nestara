"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, MapPin, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/smart-image";
import { EASE } from "@/components/shared/reveal";
import { HeroMap } from "./hero-map";
import { fmt, useI18n } from "@/lib/i18n";
import { ProfileTeaser } from "@/components/shared/profile-teaser";
import type { LandingData } from "@/lib/queries/landing";
import type { Student } from "@/lib/types";
import { euro } from "@/lib/utils";
import { HERO_TICKER } from "@/lib/data/content";
import { cityLabel, countryLabel } from "@/lib/geo";
import { tight } from "@/components/shared/tight";

function SplitWords({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%", rotate: 4 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ duration: 1.1, delay: delay + i * 0.08, ease: EASE }}
          >
            {tight(w)}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** A placeholder avatar for illustrative cards (no photo, no name). */
const Blank = ({ className }: { className: string }) => (
  <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo/60 to-violet/50 ring-2 ${className}`}>
    <UserRound className="size-1/2 text-lavender-2" />
  </span>
);

const shortFirst = (name: string) => name.trim().split(/\s+/)[0] ?? "";

export function Hero({ data, match }: { data: LandingData; match: { me: Student; student: Student; score: number } | null }) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const mapY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const layer = (depth: number) => ({
    x: useTransform(sx, (v) => v * depth),
    y: useTransform(sy, (v) => v * depth),
  });
  const l1 = layer(18);
  const l2 = layer(-26);
  const l3 = layer(34);

  return (
    <section
      ref={ref}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      {/* ── Cinematic backdrop ── */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_20%,#141a4a_0%,#070a22_45%,#05071a_75%)]" />
        <motion.div style={{ y: mapY }} className="absolute inset-y-0 right-0 w-full md:w-[74%]">
          <HeroMap className="h-full w-full opacity-35 md:opacity-100 [mask-image:radial-gradient(80%_75%_at_62%_48%,#000_50%,transparent_100%)]" />
        </motion.div>
        {/* halo ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
          className="absolute left-[-18%] top-[6%] h-[70vh] w-[70vw] rounded-[50%] border-[40px] border-violet/10 blur-2xl"
        />
        <div className="absolute -left-40 top-1/3 size-[520px] rounded-full bg-indigo/25 blur-[140px]" />
        <div className="absolute right-[10%] top-[10%] size-[420px] rounded-full bg-orchid/15 blur-[140px]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-background to-transparent" />
      </div>

      <motion.div style={{ opacity: fade }} className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-5 pb-10 pt-32 md:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:pt-28">
        {/* ── Copy ── */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 text-xs text-muted backdrop-blur"
          >
            {data.faces.length > 0 && (
              <span className="flex -space-x-2">
                {data.faces.slice(0, 3).map((f) => (
                  <Avatar key={f.id} id={f.photo} name={f.name} className="size-6 ring-background" />
                ))}
              </span>
            )}
            {data.total ? fmt(t.hero.badgeCount, { n: data.total.toLocaleString(lang) }) : t.hero.badge}
          </motion.div>

          <h1 key={lang} className="display mt-7 text-[clamp(3rem,8.4vw,7.4rem)]">
            <SplitWords text={t.hero.title1} delay={0.3} className="block" />
            <SplitWords text={t.hero.title2} delay={0.55} className="text-gradient block" />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1, delay: 0.95, ease: EASE }}
            className="mt-7 max-w-xl text-[17px] leading-relaxed text-muted md:text-lg"
          >
            {t.hero.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.1, ease: EASE }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Button asChild size="lg" className="group">
              <Link href="/roommates">
                {t.hero.ctaPrimary}
                <ArrowRight className="transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="glow">
              <Link href="/community">{t.hero.ctaSecondary}</Link>
            </Button>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 1 }}
            className="mt-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-2"
          >
            <Sparkles className="size-3.5 text-lavender" /> {t.hero.trust}
          </motion.p>
        </div>

        {/* ── Floating glass cards ── */}
        <div className="relative hidden h-[560px] lg:block">
          <motion.div style={l1} className="absolute right-6 top-4 w-[330px]">
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: -2 }}
              transition={{ duration: 1.2, delay: 0.9, ease: EASE }}
              className="glass glass-strong animate-float rounded-3xl p-5"
            >
              <ProfileTeaser student={data.featured} />
            </motion.div>
          </motion.div>

          <motion.div style={l2} className="absolute left-0 top-[46%] w-[300px]">
            <motion.div
              initial={{ opacity: 0, y: 40, rotate: 5 }}
              animate={{ opacity: 1, y: 0, rotate: 2 }}
              transition={{ duration: 1.2, delay: 1.15, ease: EASE }}
              className="glass glass-strong rounded-3xl p-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex -space-x-3">
                  {match ? (
                    <>
                      <Avatar id={match.me.photo} name={match.me.name} className="size-11 ring-[#151b45]" />
                      <Avatar id={match.student.photo} name={match.student.name} className="size-11 ring-[#151b45]" />
                    </>
                  ) : (
                    <>
                      <Blank className="size-11 ring-[#151b45]" />
                      <Blank className="size-11 ring-[#151b45]" />
                    </>
                  )}
                </div>
                <div className="relative grid size-16 place-items-center">
                  <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
                    <motion.circle
                      cx="18" cy="18" r="15.5" fill="none" stroke="url(#mg)" strokeWidth="3" strokeLinecap="round"
                      initial={{ pathLength: 0 }} animate={{ pathLength: match ? match.score / 100 : 1 }} transition={{ duration: 1.8, delay: 1.6, ease: EASE }}
                      opacity={match ? 1 : 0.35}
                    />
                    <defs><linearGradient id="mg"><stop offset="0" stopColor="#a78bfa" /><stop offset="1" stopColor="#e879f9" /></linearGradient></defs>
                  </svg>
                  {match ? <span className="text-sm font-bold">{match.score}%</span> : <Sparkles className="size-4 text-lavender" />}
                </div>
              </div>
              <p className="mt-3 font-semibold">{t.hero.roommateMatch}</p>
              {match ? (
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                  <MapPin className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {shortFirst(match.student.name)} · {cityLabel(match.student.destination.country, match.student.destination.city, lang)} · {euro(match.student.roommate!.budget)} / mo
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-[13px] text-muted">{t.hero.matchHint}</p>
              )}
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-mono text-[10px] uppercase tracking-wider text-muted">
                {(match ? [match.student.roommate!.sleep, match.student.roommate!.cleaning, match.student.roommate!.smoking] : t.hero.matchChips).map((x) => (
                  <span key={x} className="truncate rounded-lg bg-white/[0.05] px-1 py-1.5">{x}</span>
                ))}
              </div>
            </motion.div>
          </motion.div>

          <motion.div style={l3} className="absolute bottom-0 left-[6%]">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1.45, ease: EASE }}
              className="glass glass-strong flex items-center gap-3 rounded-full py-2 pl-2 pr-5"
            >
              {data.faces.length > 0 ? (
                <span className="flex -space-x-2">
                  {data.faces.slice(0, 4).map((f) => (
                    <Avatar key={f.id} id={f.photo} name={f.name} className="size-8 ring-[#151b45]" />
                  ))}
                </span>
              ) : (
                <span className="flex -space-x-2">
                  <Blank className="size-8 ring-[#151b45]" />
                  <Blank className="size-8 ring-[#151b45]" />
                </span>
              )}
              <span className="text-[13px]">
                {data.topDestination ? (
                  <>
                    <b className="text-foreground">{data.topDestination.students.toLocaleString(lang)}</b>{" "}
                    <span className="text-muted">{fmt(t.hero.headingTo, { city: cityLabel(data.topDestination.country, data.topDestination.city, lang) })}</span>
                  </>
                ) : (
                  <span className="text-muted">{t.hero.beFirst}</span>
                )}
              </span>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      {/* ── City ticker ── */}
      <div className="relative border-y border-white/[0.06] bg-white/[0.015] py-4">
        <div className="mask-fade-x flex overflow-hidden">
          <div className="animate-marquee flex shrink-0 gap-10 pr-10 font-mono text-[12px] uppercase tracking-[0.22em] text-muted-2 [--marquee-duration:55s]">
            {[...HERO_TICKER, ...HERO_TICKER].map((d, i) => (
              <span key={i} className="flex items-center gap-3 whitespace-nowrap">
                <span className="text-violet">✦</span> {cityLabel(d.country, d.city, lang)}
                <span className="text-white/20">{countryLabel(d.country, lang)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
