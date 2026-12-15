"use client";

import { useRef } from "react";
import { m as motion, useScroll, useSpring } from "motion/react";
import { Check, Compass, HeartHandshake, KeyRound } from "lucide-react";
import { Reveal, EASE } from "@/components/shared/reveal";
import dynamic from "next/dynamic";
import type { RouteRow } from "@/lib/queries/landing";
import { useI18n } from "@/lib/i18n";
import { tight } from "@/components/shared/tight";

// Below the fold: its own chunk, so it doesn't weigh on the first load (still server-rendered).
const ArrivalsBoard = dynamic(() => import("./arrivals-board").then((m) => m.ArrivalsBoard));

const ICONS = [Compass, HeartHandshake, KeyRound];
const META = [
  { gate: "A1", seat: "2A", code: "NS-101" },
  { gate: "B4", seat: "14C", code: "NS-204" },
  { gate: "C7", seat: "1F", code: "NS-309" },
];

function Barcode() {
  const bars = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1];
  return (
    <div className="flex h-10 items-stretch gap-[2px]">
      {bars.map((w, i) => (
        <span key={i} className="bg-ink" style={{ width: w }} />
      ))}
    </div>
  );
}

export function HowItWorks({ routes }: { routes: RouteRow[] }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const line = useSpring(scrollYProgress, { stiffness: 80, damping: 24 });

  return (
    <section id="how" className="relative py-28 md:py-40">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(99,102,241,0.18),transparent)]" />
      <div className="relative mx-auto max-w-5xl px-5 md:px-8">
        <Reveal className="text-center">
          <p className="eyebrow">✦ {t.how.eyebrow}</p>
          <h2 className="display mx-auto mt-5 max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">{tight(t.how.title)}</h2>
          <p className="mx-auto mt-5 max-w-xl text-muted">{t.how.subtitle}</p>
        </Reveal>

        <Reveal delay={0.1} className="mt-14">
          <ArrivalsBoard title={t.how.board} right={t.how.boardRight} cols={t.how.cols} routes={routes} />
        </Reveal>

        {/* Boarding-pass steps with a scroll-drawn timeline */}
        <div ref={ref} className="relative mt-20 md:mt-28">
          <div className="absolute bottom-10 left-[19px] top-10 w-px bg-white/[0.08] md:left-[27px]" />
          <motion.div
            style={{ scaleY: line }}
            className="absolute bottom-10 left-[19px] top-10 w-px origin-top bg-gradient-to-b from-lavender via-violet to-orchid md:left-[27px]"
          />

          <div className="space-y-10 md:space-y-14">
            {t.how.steps.map((s, i) => {
              const Icon = ICONS[i];
              return (
                <div key={i} className="relative pl-14 md:pl-24">
                  <motion.span
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, margin: "-120px" }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="absolute left-0 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid shadow-[0_0_30px_rgba(232,121,249,0.5)] md:size-14"
                  >
                    <Icon className="size-4 text-white md:size-5" />
                  </motion.span>

                  <motion.article
                    initial={{ opacity: 0, x: 60, rotate: 1.5 }}
                    whileInView={{ opacity: 1, x: 0, rotate: i % 2 ? 0.6 : -0.6 }}
                    whileHover={{ rotate: 0, y: -6 }}
                    viewport={{ once: true, margin: "-120px" }}
                    transition={{ duration: 1, ease: EASE }}
                    className="ticket-notch relative flex overflow-hidden rounded-[22px] bg-paper text-ink shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
                  >
                    {/* stripe */}
                    <div className="relative w-9 shrink-0 bg-gradient-to-b from-indigo via-violet to-orchid md:w-11">
                      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap font-mono text-[9px] font-bold tracking-[0.35em] text-white/90">
                        NESTARA PASS
                      </span>
                    </div>

                    <div className="flex-1 p-5 md:p-7">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-violet">
                        {["Check-in", "Boarding", "Landing"][i]} · {META[i].code}
                      </p>
                      <h3 className="mt-2 text-2xl font-extrabold tracking-tight md:text-[28px]">{s.title}</h3>
                      <p className="mt-2 max-w-lg text-[14.5px] text-ink/65">{s.desc}</p>
                      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                        {s.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2 text-[13px] text-ink/80">
                            <Check className="mt-0.5 size-3.5 shrink-0 text-violet" strokeWidth={3} /> {b}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* stub */}
                    <div className="hidden w-40 shrink-0 flex-col justify-between border-l-2 border-dashed border-ink/15 p-6 sm:flex">
                      <span className="display text-5xl text-violet">0{i + 1}</span>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[10px] uppercase tracking-wider text-ink/50">
                        <div>
                          {t.how.gate}
                          <p className="text-[15px] font-bold text-ink">{META[i].gate}</p>
                        </div>
                        <div>
                          {t.how.seat}
                          <p className="text-[15px] font-bold text-ink">{META[i].seat}</p>
                        </div>
                      </div>
                      <Barcode />
                    </div>
                  </motion.article>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
