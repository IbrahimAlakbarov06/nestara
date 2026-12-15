"use client";

import { m as motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Globe2, HeartHandshake, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SmartImage } from "@/components/shared/smart-image";
import { EASE, Reveal } from "@/components/shared/reveal";
import { FinalCta } from "@/components/home/final-cta";
import type { Student } from "@/lib/types";
import { tight } from "@/components/shared/tight";
import { useI18n } from "@/lib/i18n";
import { SCENES } from "@/lib/images";
import { cn } from "@/lib/utils";

const ICONS = [HeartHandshake, ShieldCheck, Globe2];

export function AboutView({ faces }: { faces: Pick<Student, "id" | "name" | "photo">[] }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], ["8%", "-8%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["-4%", "12%"]);
  const y3 = useTransform(scrollYProgress, [0, 1], ["14%", "-14%"]);

  return (
    <>
      <PageHeader eyebrow={t.about.eyebrow} title={t.about.title} />

      <section className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <p className="max-w-4xl text-[clamp(1.4rem,2.8vw,2.3rem)] font-semibold leading-snug tracking-tight text-foreground/90">
            {t.about.mission}
          </p>
        </Reveal>

        {/* Parallax collage */}
        <div ref={ref} className="relative mt-16 grid h-[520px] grid-cols-12 gap-4 md:h-[640px]">
          {[
            { id: SCENES.moving, y: y1, cls: "col-span-7 row-span-1 h-[62%] md:col-span-5" },
            { id: SCENES.friends2, y: y2, cls: "col-span-5 mt-[18%] h-[70%] md:col-span-4" },
            { id: SCENES.library, y: y3, cls: "hidden md:block md:col-span-3 h-[52%] mt-[8%]" },
          ].map((im, i) => (
            <motion.div key={i} style={{ y: im.y }} className={cn("@container overflow-hidden rounded-[28px] border border-white/10", im.cls)}>
              <SmartImage id={im.id} alt="Students" w={900} className="size-full" />
            </motion.div>
          ))}
        </div>

        {/* Values */}
        <div className="grid gap-5 md:grid-cols-3">
          {t.about.values.map((v, i) => {
            const Icon = ICONS[i];
            return (
              <motion.div
                key={v.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.9, delay: i * 0.1, ease: EASE }}
                className="card group rounded-[26px] p-7 transition-colors hover:border-lavender/30"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet/30 to-orchid/20 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
                  <Icon className="size-5 text-lavender-2" />
                </span>
                <h3 className="mt-6 text-xl font-bold tracking-tight">{v.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{v.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Roadmap */}
        <div className="py-28 md:py-36">
          <Reveal>
            <p className="eyebrow">✦ Roadmap</p>
            <h2 className="display mt-5 text-[clamp(2.2rem,5vw,4rem)]">{tight(t.about.roadmapTitle)}</h2>
          </Reveal>
          <div className="relative mt-14 grid gap-5 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-[27px] hidden h-px bg-gradient-to-r from-lavender via-violet/40 to-transparent md:block" />
            {t.about.roadmap.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.12}>
                <span className={cn("relative z-10 inline-flex h-14 items-center rounded-full px-5 font-mono text-xs font-bold uppercase tracking-[0.2em]", i === 0 ? "bg-lavender text-ink shadow-[0_0_40px_rgba(196,181,253,0.5)]" : "glass text-muted")}>
                  {i === 0 && <span className="mr-2 size-2 animate-pulse rounded-full bg-ink" />}
                  {r.tag}
                </span>
                <h3 className="mt-6 text-2xl font-bold tracking-tight">{r.title}</h3>
                <p className="mt-2 max-w-xs text-[14.5px] text-muted">{r.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <FinalCta faces={faces} />
    </>
  );
}
