"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, BadgeCheck, CalendarDays, GraduationCap, MapPin, Plane, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/smart-image";
import { EASE } from "@/components/shared/reveal";
import { HeroMap } from "./hero-map";
import { useI18n } from "@/lib/i18n";
import { PORTRAITS } from "@/lib/images";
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

export function Hero() {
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
            <span className="flex -space-x-2">
              {([["aylin", "Aylin K"], ["murad", "Murad A"], ["mina", "Mina P"]] as const).map(([k, n]) => (
                <Avatar key={k} id={PORTRAITS[k]} name={n} className="size-6 ring-background" />
              ))}
            </span>
            {t.hero.badge}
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
              <div className="flex items-center gap-3">
                <Avatar id={PORTRAITS.aylin} name="Aylin Karimova" className="size-12" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-semibold">
                    Aylin K. <BadgeCheck className="size-4 text-lavender" />
                  </p>
                  <p className="text-xs text-muted">Graduated · Baku European Lyceum</p>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-[13px] text-muted">
                <p className="flex items-center gap-2"><Plane className="size-3.5 text-orchid" /> Baku → <span className="text-foreground">Berlin</span></p>
                <p className="flex items-center gap-2"><GraduationCap className="size-3.5 text-lavender" /> TU Berlin · Computer Science</p>
                <p className="flex items-center gap-2"><CalendarDays className="size-3.5 text-lavender" /> {t.hero.cardArriving} Sep 2027</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {["Photography", "Techno", "Coffee"].map((x) => (
                  <span key={x} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-lavender-2">{x}</span>
                ))}
              </div>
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
                  <Avatar id={PORTRAITS.aylin} name="Aylin Karimova" className="size-11 ring-[#151b45]" />
                  <Avatar id={PORTRAITS.arjun} name="Arjun Mehta" className="size-11 ring-[#151b45]" />
                </div>
                <div className="relative grid size-16 place-items-center">
                  <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
                    <motion.circle
                      cx="18" cy="18" r="15.5" fill="none" stroke="url(#mg)" strokeWidth="3" strokeLinecap="round"
                      initial={{ pathLength: 0 }} animate={{ pathLength: 0.94 }} transition={{ duration: 1.8, delay: 1.6, ease: EASE }}
                    />
                    <defs><linearGradient id="mg"><stop offset="0" stopColor="#a78bfa" /><stop offset="1" stopColor="#e879f9" /></linearGradient></defs>
                  </svg>
                  <span className="text-sm font-bold">94%</span>
                </div>
              </div>
              <p className="mt-3 font-semibold">Roommate {t.hero.match}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted"><MapPin className="size-3.5" /> Neukölln, Berlin · €650 / mo</p>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-mono text-[10px] uppercase tracking-wider text-muted">
                {["Early bird", "Tidy", "Non-smoker"].map((x) => (
                  <span key={x} className="rounded-lg bg-white/[0.05] px-1 py-1.5">{x}</span>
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
              <span className="flex -space-x-2">
                {([["murad", "Murad A"], ["zahra", "Zahra A"], ["kenan", "Kenan H"], ["nigar", "Nigar H"]] as const).map(([k, n]) => (
                  <Avatar key={k} id={PORTRAITS[k]} name={n} className="size-8 ring-[#151b45]" />
                ))}
              </span>
              <span className="text-[13px]">
                <b className="text-foreground">+38</b>{" "}
                <span className="text-muted">{t.hero.arrivingThisWeek}</span>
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
