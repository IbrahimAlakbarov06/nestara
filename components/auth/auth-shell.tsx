"use client";

import { motion } from "motion/react";
import { BadgeCheck, CalendarDays, GraduationCap, Plane } from "lucide-react";
import { HeroMap } from "@/components/home/hero-map";
import { EASE } from "@/components/shared/reveal";
import { Avatar, SmartImage } from "@/components/shared/smart-image";
import { tight } from "@/components/shared/tight";
import { photoUrl } from "@/lib/geo";
import { CITY_PHOTOS } from "@/lib/geo/photos";
import { PORTRAITS } from "@/lib/images";
import { useI18n } from "@/lib/i18n";

/** Split layout for /login and /register: form on the left, cinematic city panel on the right (desktop). */
export function AuthShell({ eyebrow, title, subtitle, children }: { eyebrow: string; title: string; subtitle: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/4 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.25),transparent)] blur-2xl" />
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-50" />
      </div>

      <div className="relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-10 px-5 pb-16 pt-28 md:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-32">
        {/* Form side */}
        <div className="mx-auto w-full max-w-md">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="eyebrow">
            ✦ {eyebrow}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1, delay: 0.06, ease: EASE }}
            className="display mt-4 text-[clamp(2.3rem,5vw,3.6rem)]"
          >
            {tight(title)}
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.14, ease: EASE }} className="mt-3 text-muted">
            {subtitle}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.22, ease: EASE }}
            className="glass glass-strong mt-8 rounded-[28px] p-5 md:p-7"
          >
            {children}
          </motion.div>
        </div>

        {/* Visual side */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.1, ease: EASE }}
          className="relative hidden h-[min(680px,78svh)] overflow-hidden rounded-[34px] border border-white/10 lg:block"
        >
          <div className="@container absolute inset-0">
            <SmartImage src={CITY_PHOTOS.berlin ? photoUrl(CITY_PHOTOS.berlin, 1400) : null} alt="Berlin" w={1400} className="size-full" priority />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-background/10" />
          <HeroMap className="absolute inset-0 size-full opacity-60 mix-blend-screen" />

          <motion.div
            initial={{ opacity: 0, y: 40, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ duration: 1.2, delay: 0.6, ease: EASE }}
            className="glass glass-strong animate-float absolute right-8 top-10 w-[300px] rounded-3xl p-5"
          >
            <div className="flex items-center gap-3">
              <Avatar id={PORTRAITS.aylin} name="Aylin Karimova" className="size-12" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-semibold">
                  Aylin K. <BadgeCheck className="size-4 text-lavender" />
                </p>
                <p className="text-xs text-muted">Baku European Lyceum</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-[13px] text-muted">
              <p className="flex items-center gap-2"><Plane className="size-3.5 text-orchid" /> Baku → <span className="text-foreground">Berlin</span></p>
              <p className="flex items-center gap-2"><GraduationCap className="size-3.5 text-lavender" /> TU Berlin</p>
              <p className="flex items-center gap-2"><CalendarDays className="size-3.5 text-lavender" /> {t.hero.cardArriving} Sep 2027</p>
            </div>
          </motion.div>

          <div className="absolute inset-x-8 bottom-8">
            <p className="eyebrow">✦ {t.auth.visualEyebrow}</p>
            <p className="display mt-3 max-w-md text-[clamp(1.8rem,2.6vw,2.4rem)]">{tight(t.auth.visualTitle)}</p>
            <p className="mt-2 max-w-sm text-sm text-muted">{t.auth.visualCaption}</p>
            <div className="mt-5 flex -space-x-2">
              {(["murad", "zahra", "kenan", "nigar", "elena"] as const).map((k) => (
                <Avatar key={k} id={PORTRAITS[k]} name={k} className="size-9 ring-[#151b45]" />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
