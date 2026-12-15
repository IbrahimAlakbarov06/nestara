"use client";

import { useRef } from "react";
import { m as motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useI18n } from "@/lib/i18n";
import { useRichMotion } from "@/lib/use-rich-motion";

function Word({ children, progress, range, blurIn }: { children: string; progress: MotionValue<number>; range: [number, number]; blurIn: boolean }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const blur = useTransform(progress, range, ["blur(6px)", "blur(0px)"]);
  // The per-word blur re-rasterises every word on every scrolled frame: desktop only. Phones fade.
  return (
    <motion.span style={blurIn ? { opacity, filter: blur } : { opacity }} className="mr-[0.25em] inline-block">
      {children}
    </motion.span>
  );
}

/** Scroll-scrubbed manifesto line — words light up as you scroll. */
export function Statement() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = t.statement.line.split(" ");
  const glow = useTransform(scrollYProgress, [0, 1], [0.2, 1]);
  const rich = useRichMotion();

  return (
    <section className="cv-auto relative overflow-hidden py-32 md:py-48">
      <motion.div
        aria-hidden
        style={{ opacity: glow }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.2),transparent)]"
      />
      <div ref={ref} className="relative mx-auto max-w-5xl px-5 md:px-8">
        <p className="eyebrow mb-8">✦ {t.statement.eyebrow}</p>
        <p className="display text-[clamp(2rem,4.8vw,4.2rem)] !leading-[1.08]">
          {words.map((w, i) => (
            <Word key={i + w} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} blurIn={rich}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}
