"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { cn } from "@/lib/utils";

const CHARS = "ABCDEFGHIJKLMNOPRSTUVWXYZ→·0123456789";

/** One split-flap cell that shuffles before settling on its target char. */
function Flap({ char, delay, run }: { char: string; delay: number; run: number }) {
  const [shown, setShown] = useState(char);
  useEffect(() => {
    if (!run) return;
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

type Row = { time: string; route: string; n: string; status: "MATCHED" | "BOARDING" | "LANDED" | "ON TIME" };

const SETS: Row[][] = [
  [
    { time: "07:40", route: "BAKU→ISTANBUL", n: "38", status: "MATCHED" },
    { time: "09:15", route: "BAKU→BERLIN", n: "24", status: "BOARDING" },
    { time: "11:05", route: "GANJA→WARSAW", n: "12", status: "ON TIME" },
    { time: "13:30", route: "BAKU→BUDAPEST", n: "19", status: "LANDED" },
    { time: "16:50", route: "BAKU→MILAN", n: "09", status: "MATCHED" },
  ],
  [
    { time: "06:55", route: "BAKU→ANKARA", n: "27", status: "LANDED" },
    { time: "10:20", route: "TBILISI→PRAGUE", n: "08", status: "MATCHED" },
    { time: "12:45", route: "BAKU→LONDON", n: "21", status: "BOARDING" },
    { time: "15:10", route: "BAKU→VIENNA", n: "11", status: "ON TIME" },
    { time: "19:35", route: "BAKU→TORONTO", n: "06", status: "MATCHED" },
  ],
];

const STATUS_STYLE: Record<Row["status"], string> = {
  MATCHED: "text-orchid",
  BOARDING: "text-amber animate-pulse",
  LANDED: "text-mint",
  "ON TIME": "text-lavender",
};

export function ArrivalsBoard({ title, right, cols }: { title: string; right: string; cols: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-100px" });
  const [set, setSet] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return;
    setRun((r) => r + 1);
    const id = setInterval(() => {
      setSet((s) => (s + 1) % SETS.length);
      setRun((r) => r + 1);
    }, 7000);
    return () => clearInterval(id);
  }, [inView]);

  const rows = SETS[set];

  return (
    <div ref={ref} className="card relative overflow-hidden rounded-3xl p-4 md:p-6">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-2/3 -translate-x-1/2 rounded-full bg-violet/20 blur-3xl" />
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
                  <FlapText text={r.route} len={15} run={run} baseDelay={i * 120} />
                </td>
                <td className="py-2.5 pr-4">
                  <FlapText text={r.n} len={2} run={run} baseDelay={i * 120 + 400} />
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
