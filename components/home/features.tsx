"use client";

import Link from "next/link";
import { m as motion } from "motion/react";
import { ArrowUpRight, BookOpenCheck, Home, Users } from "lucide-react";
import { Reveal, EASE } from "@/components/shared/reveal";
import { SmartImage } from "@/components/shared/smart-image";
import { fmt, useI18n } from "@/lib/i18n";
import { SCENES } from "@/lib/images";
import { cn } from "@/lib/utils";
import { tight } from "@/components/shared/tight";

/** `groups` = real number of study groups (shown on the Study Buddy card; null below the public threshold). */
export function Features({ groups }: { groups: number | null }) {
  const { t } = useI18n();
  const items = [
    { href: "/roommates", icon: Home, img: SCENES.apartment, ...t.features.roommates, className: "md:row-span-2 md:min-h-[620px]", tag: "01" },
    { href: "/explore", icon: Users, img: SCENES.friends, ...t.features.meet, className: "md:min-h-[300px]", tag: "02" },
    { href: "/study-buddy", icon: BookOpenCheck, img: SCENES.studying, ...t.features.study, className: "md:min-h-[300px]", tag: "03" },
  ];

  return (
    <section className="relative mx-auto max-w-7xl px-5 pb-28 md:px-8 md:pb-40">
      <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end">
        <Reveal>
          <p className="eyebrow">✦ {t.features.eyebrow}</p>
          <h2 className="display mt-5 max-w-2xl text-[clamp(2.2rem,5vw,4rem)]">{tight(t.features.title)}</h2>
        </Reveal>
      </div>

      <div className="grid gap-4 md:grid-cols-2 md:grid-rows-2 md:gap-5">
        {items.map((it, i) => (
          <motion.div
            key={it.href}
            initial={{ opacity: 0, y: 50, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1, delay: i * 0.12, ease: EASE }}
            className={cn("group relative min-h-[380px] overflow-hidden rounded-[28px] border border-white/10", it.className)}
          >
            <Link href={it.href} className="absolute inset-0 z-20" aria-label={it.title} />
            <div className="@container absolute inset-0 transition-transform duration-[1.4s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]">
              <SmartImage id={it.img} alt={it.title} w={1200} className="size-full" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#05071a] via-[#05071a]/55 to-[#05071a]/5" />
            <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_100%_0%,rgba(139,92,246,0.35),transparent)] opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

            <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-8">
              <div className="flex items-start justify-between">
                <span className="glass grid size-12 place-items-center rounded-2xl">
                  <it.icon className="size-5 text-lavender" />
                </span>
                <span className="flex items-center gap-2">
                  {it.href === "/study-buddy" && groups !== null && (
                    <span className="glass rounded-full px-3 py-1 text-[12px] font-semibold text-lavender-2">{fmt(t.study.groupsCount, { n: groups })}</span>
                  )}
                  <span className="font-mono text-xs tracking-[0.2em] text-white/50">{it.tag}</span>
                </span>
              </div>
              <div>
                <h3 className="display text-[clamp(1.8rem,3.4vw,3rem)]">{it.title}</h3>
                <p className="mt-3 max-w-md text-[15px] text-white/70">{it.desc}</p>
                <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition group-hover:bg-lavender group-hover:text-ink">
                  {t.features.open} <ArrowUpRight className="size-4 transition-transform group-hover:rotate-45" />
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
