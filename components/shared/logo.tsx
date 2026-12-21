import { useId } from "react";
import { BRAND as B } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The N is as tall as the wordmark's cap height; the mark's crop box (N + arc + plane) in the 512 grid. */
const CROP = { x: 40, y: 112, w: 450, h: 300 };
const N_TOP = 120;
const N_H = 272; // N height incl. its 32 stroke
const SCALE = B.capHeight / N_H;

/**
 * Nestara logo.
 *  - variant "mark": the N with the arc and plane (below 24 px: the bolder tile variant that survives small sizes)
 *  - variant "full": mark + "Nestara" wordmark
 *  - tone "brand": lavender N, violet arc; "mono": everything in currentColor
 * `size` is the height in px. Backgrounds: the gap around the arc is a mask, so it works on any colour.
 */
export function Logo({ className, variant = "full", size = 32, tone = "brand" }: { className?: string; variant?: "mark" | "full"; size?: number; tone?: "brand" | "mono" }) {
  const id = useId().replace(/:/g, "");
  const n = tone === "mono" ? "currentColor" : B.lavender;
  const a = tone === "mono" ? "currentColor" : B.violet;
  const word = tone === "mono" ? "currentColor" : "#F5F3FF";

  if (variant === "mark" && size < 24) {
    return (
      <svg viewBox="0 0 512 512" width={size} height={size} className={cn("shrink-0", className)} role="img" aria-label="Nestara">
        <rect width="512" height="512" rx="112" fill={tone === "mono" ? "currentColor" : B.navy} />
        <path d={B.smallN} fill={tone === "mono" ? B.navy : n} stroke={tone === "mono" ? B.navy : n} strokeWidth="40" strokeLinejoin="round" />
        <path d={B.smallArc} fill={tone === "mono" ? "#fff" : a} stroke={B.navy} strokeWidth="20" strokeLinejoin="round" paintOrder="stroke" />
        <path d={B.smallStem} fill={tone === "mono" ? B.navy : n} stroke={tone === "mono" ? B.navy : n} strokeWidth="40" strokeLinejoin="round" />
      </svg>
    );
  }

  const mark = (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
        <rect width="512" height="512" fill="#fff" />
        <path d={B.arc} fill="#000" stroke="#000" strokeWidth="16" strokeLinejoin="round" />
      </mask>
      <g mask={`url(#${id})`} fill={n} stroke={n} strokeWidth="32" strokeLinejoin="round">
        <path d={B.n} />
      </g>
      <path d={B.arc} fill={a} />
      <path d={B.stem} fill={n} stroke={n} strokeWidth="32" strokeLinejoin="round" />
      <path d={B.plane} fill={a} transform={B.planeTransform} />
    </>
  );

  if (variant === "mark") {
    return (
      <svg viewBox={`${CROP.x} ${CROP.y} ${CROP.w} ${CROP.h}`} height={size} width={(size * CROP.w) / CROP.h} className={cn("shrink-0", className)} role="img" aria-label="Nestara">
        {mark}
      </svg>
    );
  }

  const gap = 170;
  const markW = Math.round(CROP.w * SCALE);
  const W = markW + gap + B.wordmarkWidth;
  const H = 790;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} height={size} width={(size * W) / H} className={cn("shrink-0", className)} role="img" aria-label="Nestara">
      <g transform={`translate(${-CROP.x * SCALE} ${-N_TOP * SCALE}) scale(${SCALE})`}>{mark}</g>
      <path transform={`translate(${markW + gap} ${B.capHeight})`} d={B.wordmark} fill={word} />
    </svg>
  );
}
