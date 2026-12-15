"use client";

import { useState } from "react";
import type { DayCount } from "@/lib/admin/queries";
import { cn } from "@/lib/utils";

/**
 * 30 daily bars, drawn by hand (no chart library in the bundle). Hover or focus a bar to read it.
 * The latest day sits on the right; days without data are a hairline so gaps stay visible.
 */
export function BarChart({ data, lang, label }: { data: DayCount[]; lang: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.n));
  const day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" });
  const fmt = (d: DayCount) => `${day.format(new Date(`${d.day}T00:00:00Z`))} · ${d.n.toLocaleString(lang)}`;
  const shown = hover !== null ? data[hover] : data[data.length - 1];
  const W = 300;
  const H = 96;
  const gap = 2;
  const bw = W / data.length - gap;

  return (
    <figure className="px-4 pb-3 pt-3">
      <figcaption className="mb-2 flex h-4 items-center justify-end font-mono text-[11px] tabular-nums text-muted">
        {shown ? fmt(shown) : null}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {/* quarter gridlines */}
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="rgba(255,255,255,0.05)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
        ))}
        {data.map((d, i) => {
          const h = d.n === 0 ? 0.8 : Math.max(2, (d.n / max) * (H - 4));
          return (
            <rect
              key={d.day}
              x={i * (bw + gap) + gap / 2}
              y={H - h}
              width={bw}
              height={h}
              rx={0.8}
              tabIndex={0}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className={cn("outline-none transition-colors", hover === i ? "fill-lavender" : d.n === 0 ? "fill-white/10" : "fill-lavender/55")}
            >
              <title>{fmt(d)}</title>
            </rect>
          );
        })}
        <line x1={0} x2={W} y1={H - 0.25} y2={H - 0.25} stroke="rgba(255,255,255,0.15)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1.5 flex justify-between font-mono text-[10.5px] tabular-nums text-muted-2">
        <span>{data[0] ? day.format(new Date(`${data[0].day}T00:00:00Z`)) : ""}</span>
        <span>{data.at(-1) ? day.format(new Date(`${data.at(-1)!.day}T00:00:00Z`)) : ""}</span>
      </div>
    </figure>
  );
}
