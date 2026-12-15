"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "motion/react";
import { cn } from "@/lib/utils";
import { useRichMotion } from "@/lib/use-rich-motion";
import type { RouteRow } from "@/lib/queries/landing";

const CHARS = "ABCDEFGHIJKLMNOPRSTUVWXYZ→·0123456789";

/** One split-flap cell that shuffles before settling on its target char. */
function Flap({ char, delay, run }: { char: string; delay: number; run: number }) {
  const [shown, setShown] = useState(char);
  useEffect(() => {
    // No shuffle (phones, reduced motion, not started yet): just show the character.
    if (!run) {
      setShown(char);
      return;
    }
    let ticks = 0;
    const total = 6 + Math.floor(Math.random() * 6);
    let id: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      id = setInterval(() => {
        ticks++;
        if (ticks >= total) {
          setShown(char);
          clearInterval(id);
        } else setShown(CHARS[Math.floor(Math.random() * CHARS.length)]);
      }, 55);
    }, delay);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, [char, delay, run]);
  return (
    <span className="flap relative grid h-7 w-[19px] place-items-center rounded-[4px] text-[13px] font-bold text-lavender-2 md:h-8 md:w-[22px] md:text-[15px]">
      {shown === " " ? " " : shown}
      <span className="absolute inset-x-0 top-1/2 h-px bg-black/50" />
    </span>
  );
}

function FlapText({ text, len, run, baseDelay = 0 }: { text: string; len: number; run: number; baseDelay?: number }) {
  const padded = text.toUpperCase().padEnd(len, " ").slice(0, len);
  return (
    <span className="flex gap-[3px]">
      {padded.split("").map((c, i) => (
        <Flap key={i} char={c} delay={baseDelay + i * 35} run={run} />
      ))}
    </span>
  );
}

type Status = "MATCHED" | "BOARDING" | "LANDED" | "ON TIME" | "OPEN";
type Row = { time: string; route: string; n: string; status: Status };

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Dataset routes (no numbers) that fill the board until enough real routes exist. */
const FALLBACK: [string, string][] = [
  ["Baku", "Istanbul"], ["Baku", "Berlin"], ["Ganja", "Warsaw"], ["Baku", "Budapest"], ["Baku", "Milan"],
  ["Baku", "Ankara"], ["Tbilisi", "Prague"], ["Baku", "London"], ["Baku", "Vienna"], ["Baku", "Toronto"],
];

const ym = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Real route → board row: arrival month as the time, count only from the public threshold, status from the arrival date. */
function toRow(r: RouteRow): Row {
  const now = ym();
  const status: Status = !r.arrival ? "ON TIME" : r.arrival < now ? "LANDED" : r.arrival === now ? "BOARDING" : (r.students ?? 0) > 1 ? "MATCHED" : "ON TIME";
  const [y, m] = r.arrival?.split("-") ?? [];
  return {
    time: y && m ? `${MONTHS[Number(m) - 1]} ${y.slice(2)}` : "—",
    route: `${r.from}→${r.to}`,
    n: r.students ? String(r.students).padStart(2, "0") : "--",
    status,
  };
}

/** Up to two boards of five rows: real routes first, then dataset routes without numbers. */
function boards(routes: RouteRow[]): Row[][] {
  const real = routes.map(toRow);
  const seen = new Set(real.map((r) => r.route.toUpperCase()));
  const filler = FALLBACK.map(([a, b]) => `${a}→${b}`)
    .filter((route) => !seen.has(route.toUpperCase()))
    .map((route): Row => ({ time: "—", route, n: "--", status: "OPEN" }));
  const rows = [...real, ...filler].slice(0, real.length > 5 ? 10 : 5);
  return rows.length > 5 ? [rows.slice(0, 5), rows.slice(5, 10)] : [rows];
}

const STATUS_STYLE: Record<Status, string> = {
  MATCHED: "text-orchid",
  BOARDING: "text-amber animate-pulse",
  LANDED: "text-mint",
  "ON TIME": "text-lavender",
  OPEN: "text-muted",
};

export function ArrivalsBoard({ title, right, cols, routes }: { title: string; right: string; cols: string[]; routes: RouteRow[] }) {
  const SETS = useMemo(() => boards(routes), [routes]);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-100px" });
  // The split-flap shuffle is ~150 timers re-rendering every 55 ms: desktop only. Phones see the settled board.
  const rich = useRichMotion();
  const [set, setSet] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return;
    setRun((r) => r + 1);
    if (SETS.length < 2) return;
    const id = setInterval(() => {
      setSet((s) => (s + 1) % SETS.length);
      setRun((r) => r + 1);
    }, 7000);
    return () => clearInterval(id);
  }, [inView, SETS.length]);

  const rows = SETS[set] ?? SETS[0]!;

  return (
    <div ref={ref} className="card relative overflow-hidden rounded-3xl p-4 md:p-6">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-2/3 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.22),transparent)]" />
      <div className="relative flex items-center justify-between border-b border-white/[0.07] pb-4 font-mono text-[11px] uppercase tracking-[0.2em]">
        <span className="flex items-center gap-2 text-lavender">
          <span className="size-1.5 animate-pulse rounded-full bg-orchid" /> {title}
        </span>
        <span className="text-muted-2">{right}</span>
      </div>
      <div className="no-scrollbar relative overflow-x-auto">
        <table className="mt-3 w-full min-w-[640px] font-mono text-[12px]">
          <thead>
            <tr className="text-left text-[10.5px] uppercase tracking-[0.18em] text-muted-2">
              {cols.map((c, i) => (
                <th key={c} className={cn("pb-3 font-medium", i === 3 && "text-right")}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-white/[0.04]">
                <td className="py-2.5 pr-4 font-bold text-foreground/90">{r.time}</td>
                <td className="py-2.5 pr-4">
                  <FlapText text={r.route} len={15} run={rich ? run : 0} baseDelay={i * 120} />
                </td>
                <td className="py-2.5 pr-4">
                  <FlapText text={r.n} len={2} run={rich ? run : 0} baseDelay={i * 120 + 400} />
                </td>
                <td className={cn("py-2.5 text-right font-bold tracking-wider", STATUS_STYLE[r.status])}>{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
