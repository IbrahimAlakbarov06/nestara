"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { m as motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Users } from "lucide-react";
import { Reveal, EASE } from "@/components/shared/reveal";
import { CityCover } from "@/components/shared/city-cover";
import { useI18n } from "@/lib/i18n";
import { DESTINATION_NOTES } from "@/lib/data/content";
import { cityLabel, countryLabel, findCity, flagOf } from "@/lib/geo";
import type { DestinationCard } from "@/lib/queries/landing";
import { useNestara } from "@/lib/store";
import { tight } from "@/components/shared/tight";

/** Where real users are going (counts from the public threshold), topped up with dataset cities without numbers. */
export function Destinations({ items }: { items: DestinationCard[] }) {
  const { t, lang } = useI18n();
  const track = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [index, setIndex] = useState(1);
  const setPreset = useNestara((s) => s.setPresetDestination);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      const p = max > 0 ? el.scrollLeft / max : 0;
      setProgress(p);
      setIndex(Math.min(items.length, Math.round(p * (items.length - 1)) + 1));
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [items.length]);

  if (!items.length) return null;

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("article");
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 320) + 20), behavior: "smooth" });
  };

  return (
    <section className="relative py-24 md:py-32">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 md:flex-row md:items-end md:px-8">
        <Reveal>
          <p className="eyebrow">✦ {t.destinations.eyebrow}</p>
          <h2 className="display mt-5 text-[clamp(2.2rem,5vw,4rem)]">{tight(t.destinations.title)}</h2>
        </Reveal>
        <div className="flex gap-2">
          <button onClick={() => scrollBy(-1)} aria-label="Previous" className="grid size-12 place-items-center rounded-full border border-white/10 bg-white/[0.04] transition hover:border-lavender/40 hover:bg-white/[0.08] cursor-pointer">
            <ArrowLeft className="size-5" />
          </button>
          <button onClick={() => scrollBy(1)} aria-label="Next" className="grid size-12 place-items-center rounded-full border border-white/10 bg-white/[0.04] transition hover:border-lavender/40 hover:bg-white/[0.08] cursor-pointer">
            <ArrowRight className="size-5" />
          </button>
        </div>
      </div>

      <div
        ref={track}
        data-lenis-prevent
        className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 pb-4 scroll-px-5 md:px-[max(2rem,calc((100vw_-_80rem)/2_+_2rem))] md:scroll-px-[max(2rem,calc((100vw_-_80rem)/2_+_2rem))]"
      >
        {items.map((d, i) => {
          const city = findCity(d.country, d.city);
          const notes = city ? DESTINATION_NOTES[city.slug] : undefined;
          const name = cityLabel(d.country, d.city, lang);
          return (
          <motion.article
            key={`${d.country}|${d.city}`}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: (i % 4) * 0.08, ease: EASE }}
            className="group relative h-[440px] w-[78vw] shrink-0 snap-start overflow-hidden rounded-[26px] border border-white/10 sm:w-[340px]"
          >
            <Link href="/explore" onClick={() => setPreset(d.city)} className="absolute inset-0 z-20" aria-label={`${t.destinations.discover}: ${name}`} />
            <div className="@container absolute inset-0 transition-transform duration-[1.4s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-110">
              <CityCover country={d.country} city={d.city} label={name} w={700} sizes="340px" className="size-full" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#05071a] via-[#05071a]/30 to-transparent" />
            <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
              <span className="glass rounded-full px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.18em]">
                {String(i + 1).padStart(2, "0")}
              </span>
              {d.students !== null && (
                <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px]">
                  <Users className="size-3.5 text-lavender" /> {d.students.toLocaleString(lang)}
                </span>
              )}
            </div>
            <div className="absolute inset-x-0 bottom-0 z-10 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-lavender/80">
                {flagOf(d.country)} {countryLabel(d.country, lang)}
              </p>
              <h3 className="display mt-1 text-[44px] leading-none">{name}</h3>
              <p className="mt-1 line-clamp-1 text-[13.5px] text-white/65">{notes?.tagline ?? city?.universities.slice(0, 2).join(" · ")}</p>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                <div>
                  {d.students !== null ? (
                    <p className="text-[12px] text-white/60">
                      {d.students.toLocaleString(lang)} {t.destinations.students}
                    </p>
                  ) : city?.universities.length ? (
                    <p className="text-[12px] text-white/60">
                      {city.universities.length} {t.destinations.universities}
                    </p>
                  ) : null}
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-[13px] font-semibold backdrop-blur transition group-hover:bg-lavender group-hover:text-ink">
                  {t.destinations.discover} <ArrowUpRight className="size-4" />
                </span>
              </div>
            </div>
          </motion.article>
          );
        })}
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl items-center gap-5 px-5 md:px-8">
        <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet to-orchid"
            animate={{ width: `${Math.max(8, progress * 100)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 24 }}
          />
        </div>
        <span className="font-mono text-xs tabular-nums text-muted">
          {String(index).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
        </span>
      </div>
    </section>
  );
}
