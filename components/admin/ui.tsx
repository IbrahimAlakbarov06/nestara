"use client";

import { useId } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * The admin area's own quiet primitives: framed panels, square-ish controls, tabular numbers.
 * Same navy, fonts and lavender as the site, but no glass, gradients or glows.
 */

export const panel = "rounded-[10px] border border-white/[0.09] bg-[#0a0e2a]";
export const num = "font-mono tabular-nums";

export function Panel({ title, aside, children, className }: { title?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn(panel, className)}>
      {(title || aside) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
          {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
          {aside && <div className="text-[12px] text-muted-2">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/** A small "i" with the definition of a number (hover or keyboard focus). */
export function Tip({ text }: { text: string }) {
  const id = useId();
  return (
    <span className="group/tip relative inline-flex">
      <button
        type="button"
        aria-describedby={id}
        className="grid size-4 place-items-center rounded-full border border-white/15 font-mono text-[9px] leading-none text-muted-2 outline-none hover:border-lavender/50 hover:text-lavender focus-visible:border-lavender"
      >
        i
      </button>
      <span
        role="tooltip"
        id={id}
        className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 hidden w-60 -translate-x-1/2 rounded-[6px] border border-white/10 bg-[#11163a] px-3 py-2 text-[12px] font-normal normal-case leading-snug tracking-normal text-muted group-focus-within/tip:block group-hover/tip:block"
      >
        {text}
      </span>
    </span>
  );
}

const btn = {
  base: "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-[6px] px-3.5 text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 cursor-pointer",
  primary: "bg-lavender text-ink hover:bg-lavender-2",
  plain: "border border-white/12 bg-white/[0.03] text-foreground hover:bg-white/[0.07]",
  danger: "border border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20",
};

export function AdminButton({
  tone = "plain",
  busy,
  children,
  className,
  ...props
}: React.ComponentProps<"button"> & { tone?: "primary" | "plain" | "danger"; busy?: boolean }) {
  return (
    <button {...props} disabled={props.disabled || busy} aria-busy={busy || undefined} className={cn(btn.base, btn[tone], className)}>
      {busy && <Loader2 className="animate-spin" />}
      {children}
    </button>
  );
}

export const field =
  "h-9 w-full rounded-[6px] border border-white/12 bg-[#070a22] px-3 text-[13px] text-foreground outline-none placeholder:text-muted-2 focus:border-lavender/60";

export function Select({ label, className, children, ...props }: React.ComponentProps<"select"> & { label: string }) {
  return (
    <select aria-label={label} {...props} className={cn(field, "cursor-pointer pr-8", className)}>
      {children}
    </select>
  );
}

export function Pill({ tone = "muted", children }: { tone?: "muted" | "accent" | "danger" | "ok"; children: React.ReactNode }) {
  const tones = {
    muted: "border-white/12 text-muted",
    accent: "border-lavender/40 text-lavender",
    danger: "border-red-400/40 text-red-300",
    ok: "border-mint/30 text-mint",
  };
  return <span className={cn("inline-flex items-center rounded-[4px] border px-1.5 py-px font-mono text-[10.5px] uppercase tracking-wider", tones[tone])}>{children}</span>;
}

/** "3 min ago" / date, in the admin's language. */
export function useRelative(lang: string) {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" });
  const df = new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", day: "numeric" });
  return (iso: string | null | undefined, never = "—") => {
    if (!iso) return never;
    const d = new Date(iso);
    const s = (d.getTime() - Date.now()) / 1000;
    const a = Math.abs(s);
    if (a < 60) return rtf.format(Math.round(s), "second");
    if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
    if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
    if (a < 86400 * 14) return rtf.format(Math.round(s / 86400), "day");
    return df.format(d);
  };
}

export const dateTime = (lang: string, iso: string) =>
  new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
