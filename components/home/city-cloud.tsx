"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { CITY_CLOUD } from "@/lib/data/content";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    // A plain rAF count-up (ease-out quint): no animation engine needed for one number.
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 2200);
      setV(Math.round(to * (1 - Math.pow(1 - p, 5))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{v}</span>;
}

const SIZES = ["text-2xl md:text-4xl", "text-lg md:text-2xl", "text-3xl md:text-5xl", "text-base md:text-xl", "text-xl md:text-3xl"];

function Row({ cities, reverse, duration }: { cities: string[]; reverse?: boolean; duration: number }) {
  return (
    <div className="mask-fade-x flex overflow-hidden py-2">
      <div
        className={cn("flex shrink-0 items-center gap-8 pr-8 md:gap-12 md:pr-12", reverse ? "animate-marquee-reverse" : "animate-marquee")}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        {[...cities, ...cities].map((c, i) => (
          <Link
            key={i}
            href="/explore"
            className={cn(
              "display whitespace-nowrap !tracking-[-0.03em] text-white/20 transition-colors duration-300 hover:text-lavender",
              SIZES[(i * 7 + c.length) % SIZES.length]
            )}
          >
            {c}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function CityCloud() {
  const { t } = useI18n();
  const third = Math.ceil(CITY_CLOUD.length / 3);
  return (
    <section className="cv-auto relative overflow-hidden py-24 md:py-36">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_30%,rgba(139,92,246,0.16),transparent)]" />
      <Reveal className="relative mx-auto max-w-3xl px-5 text-center">
        <p className="eyebrow">✦ {t.cloud.eyebrow}</p>
        <p className="display mt-6 text-[clamp(5rem,16vw,12rem)] !leading-[0.85]">
          <span className="text-gradient"><CountUp to={48} />+</span>
          <span className="ml-3 align-middle text-[0.22em] !tracking-tight text-muted">{t.cloud.count}</span>
        </p>
        <p className="mx-auto mt-6 max-w-lg text-muted">{t.cloud.desc}</p>
      </Reveal>
      <div className="relative mt-16 space-y-3 md:space-y-5">
        <Row cities={CITY_CLOUD.slice(0, third)} duration={60} />
        <Row cities={CITY_CLOUD.slice(third, third * 2)} reverse duration={70} />
        <Row cities={CITY_CLOUD.slice(third * 2)} duration={65} />
      </div>
      <div className="mt-14 text-center">
        <Link href="/explore" className="group inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-lavender">
          {t.destinations.discover} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
