"use client";

import { MAP_H, MAP_PINS, MAP_W } from "@/lib/map-data";
import { useRichMotion } from "@/lib/use-rich-motion";
import { cn } from "@/lib/utils";

const ORIGIN = "baku";
const ROUTES: { to: string; label: string }[] = [
  { to: "istanbul", label: "Istanbul" },
  { to: "berlin", label: "Berlin" },
  { to: "warsaw", label: "Warsaw" },
  { to: "budapest", label: "Budapest" },
  { to: "milan", label: "Milan" },
  { to: "prague", label: "Prague" },
  { to: "london", label: "London" },
  { to: "ankara", label: "Ankara" },
  { to: "vienna", label: "Vienna" },
];

function arc(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return `M${a.x} ${a.y} Q${mx} ${my - d * 0.32} ${b.x} ${b.y}`;
}

const MONO = { fontFamily: "var(--font-mono)" };

/**
 * Dotted Europe → Caucasus map with flight arcs out of Baku.
 * The ~5,000 dots are a static image (public/map-dots.svg): never in the JS bundle, rasterised once.
 * Arcs draw in with CSS (no JS needed to see them); the endless comets and the origin pulse run only on
 * desktop-class devices.
 */
export function HeroMap({ className }: { className?: string }) {
  const rich = useRichMotion();
  const o = MAP_PINS[ORIGIN]!;
  return (
    <div className={cn("relative", className)} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative static SVG, no optimisation needed */}
      <img src="/map-dots.svg" alt="" decoding="async" className="map-dots absolute inset-0 size-full object-cover object-right" />
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 size-full" preserveAspectRatio="xMaxYMid slice">
        <defs>
          <linearGradient id="arc-g" x1="0" x2="1">
            <stop offset="0" stopColor="#e879f9" />
            <stop offset="1" stopColor="#c4b5fd" />
          </linearGradient>
          <radialGradient id="pin-g">
            <stop offset="0" stopColor="#f5f3ff" />
            <stop offset="1" stopColor="#a78bfa" />
          </radialGradient>
        </defs>

        {ROUTES.map((r, i) => {
          const p = MAP_PINS[r.to]!;
          const d = arc(o, p);
          const delay = 0.5 + i * 0.16;
          return (
            <g key={r.to}>
              <path d={d} pathLength={1} fill="none" stroke="url(#arc-g)" strokeWidth={0.22} strokeLinecap="round" className="map-arc" style={{ animationDelay: `${delay}s` }} />
              {rich && (
                <circle r={0.45} fill="#fff" opacity={0.9}>
                  <animateMotion dur={`${3.4 + (i % 3) * 0.7}s`} begin={`${delay + 1.2}s`} repeatCount="indefinite" path={d} />
                </circle>
              )}
              <g className="map-pin" style={{ animationDelay: `${delay + 0.9}s` }}>
                <circle cx={p.x} cy={p.y} r={1.6} fill="#a78bfa" opacity={0.18} />
                <circle cx={p.x} cy={p.y} r={0.62} fill="url(#pin-g)" />
                <text x={p.x + 1.1} y={p.y + 0.4} fontSize={1.12} fill="#c4b5fd" opacity={0.8} style={MONO}>
                  {r.label}
                </text>
              </g>
            </g>
          );
        })}

        <g>
          {rich && (
            <circle cx={o.x} cy={o.y} r={1} fill="none" stroke="#e879f9" strokeWidth={0.2}>
              <animate attributeName="r" values="0.8;4;0.8" dur="2.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0;0.9" dur="2.6s" repeatCount="indefinite" />
            </circle>
          )}
          <circle cx={o.x} cy={o.y} r={0.9} fill="#e879f9" />
          <text x={o.x - 1.2} y={o.y + 3.2} fontSize={1.3} fontWeight={700} fill="#f5d0fe" style={MONO}>
            Baku
          </text>
        </g>
      </svg>
    </div>
  );
}
