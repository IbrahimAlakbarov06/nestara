"use client";

import { motion } from "motion/react";
import { MAP_DOTS, MAP_H, MAP_PINS, MAP_W } from "@/lib/map-data";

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

/** Dotted Europe → Caucasus map with animated flight arcs out of Baku. */
export function HeroMap({ className }: { className?: string }) {
  const o = MAP_PINS[ORIGIN];
  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className={className} aria-hidden preserveAspectRatio="xMaxYMid slice">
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

      <motion.path
        d={MAP_DOTS}
        stroke="#a5b4fc"
        strokeWidth={0.34}
        strokeLinecap="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.32 }}
        transition={{ duration: 2.2, ease: "easeOut" }}
      />

      {ROUTES.map((r, i) => {
        const p = MAP_PINS[r.to];
        const d = arc(o, p);
        const delay = 0.8 + i * 0.22;
        return (
          <g key={r.to}>
            <motion.path
              d={d}
              fill="none"
              stroke="url(#arc-g)"
              strokeWidth={0.22}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.85 }}
              transition={{ duration: 1.6, delay, ease: [0.22, 1, 0.36, 1] }}
            />
            {/* travelling comet */}
            <circle r={0.45} fill="#fff" opacity={0.9}>
              <animateMotion dur={`${3.4 + (i % 3) * 0.7}s`} begin={`${delay + 1.2}s`} repeatCount="indefinite" path={d} />
            </circle>
            <motion.g initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: delay + 1.1, duration: 0.5 }} style={{ transformOrigin: `${p.x}px ${p.y}px` }}>
              <circle cx={p.x} cy={p.y} r={1.6} fill="#a78bfa" opacity={0.18} />
              <circle cx={p.x} cy={p.y} r={0.62} fill="url(#pin-g)" />
              <text x={p.x + 1.1} y={p.y + 0.4} fontSize={1.12} fill="#c4b5fd" opacity={0.8} fontFamily="JetBrains Mono, monospace">
                {r.label}
              </text>
            </motion.g>
          </g>
        );
      })}

      {/* origin */}
      <g>
        <circle cx={o.x} cy={o.y} r={1} fill="none" stroke="#e879f9" strokeWidth={0.2}>
          <animate attributeName="r" values="0.8;4;0.8" dur="2.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0;0.9" dur="2.6s" repeatCount="indefinite" />
        </circle>
        <circle cx={o.x} cy={o.y} r={0.9} fill="#e879f9" />
        <text x={o.x - 1.2} y={o.y + 3.2} fontSize={1.3} fontWeight={700} fill="#f5d0fe" fontFamily="JetBrains Mono, monospace">
          Baku
        </text>
      </g>
    </svg>
  );
}
