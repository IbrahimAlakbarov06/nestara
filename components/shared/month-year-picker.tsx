"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";
import { MONTHS_AZ, MONTHS_EN, cn, formatMonth } from "@/lib/utils";

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;

function thisMonth(now = new Date()) {
  return { y: now.getFullYear(), m: now.getMonth() + 1 };
}

/**
 * Year chips + a 12-month grid instead of a long list.
 *  - Forms: the next `years` years, past months disabled.
 *  - Filters: pass `available` (months that have at least one student) and `anyLabel`.
 */
export function MonthYearPanel({
  value,
  onChange,
  years = 4,
  available,
  allowPast = false,
}: {
  value: string;
  onChange: (v: string) => void;
  years?: number;
  available?: string[];
  allowPast?: boolean;
}) {
  const { lang } = useI18n();
  const now = thisMonth();
  const valueYear = /^\d{4}-\d{2}$/.test(value) ? Number(value.slice(0, 4)) : null;

  const yearList = available
    ? Array.from(new Set(available.map((a) => Number(a.slice(0, 4))))).sort((a, b) => a - b)
    : Array.from(new Set([...Array.from({ length: years }, (_, i) => now.y + i), ...(valueYear ? [valueYear] : [])])).sort((a, b) => a - b);

  const [year, setYear] = useState(valueYear ?? yearList[0] ?? now.y);
  const names = lang === "az" ? MONTHS_AZ : MONTHS_EN;
  const enabled = (m: number) =>
    available ? available.includes(ym(year, m)) : allowPast || year > now.y || (year === now.y && m >= now.m) || ym(year, m) === value;

  return (
    <div className="p-2">
      <div role="radiogroup" aria-label="Year" className="flex flex-wrap gap-1.5">
        {yearList.map((y) => (
          <button
            key={y}
            type="button"
            role="radio"
            aria-checked={y === year}
            onClick={() => setYear(y)}
            className={cn(
              "h-8 flex-1 cursor-pointer rounded-full border px-3 font-mono text-[12.5px] font-semibold transition",
              y === year ? "border-lavender/60 bg-lavender/15 text-lavender-2" : "border-white/10 bg-white/[0.03] text-muted hover:border-white/25 hover:text-foreground"
            )}
          >
            {y}
          </button>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {names.map((name, i) => {
          const m = i + 1;
          const v = ym(year, m);
          const on = v === value;
          const ok = enabled(m);
          return (
            <button
              key={v}
              type="button"
              disabled={!ok}
              aria-pressed={on}
              aria-label={formatMonth(v, lang)}
              onClick={() => onChange(v)}
              className={cn(
                "h-10 cursor-pointer rounded-xl border text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-30",
                on
                  ? "border-transparent bg-gradient-to-br from-indigo via-violet to-orchid text-white shadow-[0_8px_24px_-10px_rgba(167,139,250,0.8)]"
                  : "border-white/[0.08] bg-white/[0.03] text-muted enabled:hover:border-white/25 enabled:hover:text-foreground"
              )}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A field-styled trigger that opens the MonthYearPanel in a popover. */
export function MonthYearPicker({
  value,
  onChange,
  anyLabel,
  placeholder,
  invalid,
  id,
  className,
  "aria-label": ariaLabel,
  ...panel
}: {
  value: string;
  onChange: (v: string) => void;
  anyLabel?: string;
  placeholder?: string;
  invalid?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  years?: number;
  available?: string[];
  allowPast?: boolean;
}) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const label = value ? formatMonth(value, lang) : anyLabel ?? placeholder ?? t.picker.pickMonth;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-left text-sm outline-none transition hover:border-white/20 focus-visible:border-lavender/50 focus-visible:ring-4 focus-visible:ring-lavender/10",
            invalid && "border-rose-400/50",
            className
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-lavender" />
          <span className={cn("flex-1 truncate", value || anyLabel ? "text-foreground" : "text-muted-2")}>{label}</span>
          <ChevronDown className="size-4 shrink-0 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(340px,calc(100vw-2rem))]">
        <MonthYearPanel
          {...panel}
          value={value}
          onChange={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
        {anyLabel && value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="mx-2 mb-2 flex w-[calc(100%-1rem)] cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] text-muted transition hover:bg-white/[0.05] hover:text-foreground"
          >
            <X className="size-3.5" /> {anyLabel}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
