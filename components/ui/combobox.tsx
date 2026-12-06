"use client";

import * as React from "react";
import { Command } from "cmdk";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fmt, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  /** Secondary text (e.g. the country of a city). Also searchable. */
  hint?: string;
  /** Extra search terms (e.g. the name in the other language). */
  keywords?: string[];
  icon?: React.ReactNode;
}

/**
 * Searchable select (cmdk in a popover): type to filter, arrows + Enter, mouse wheel / touch to scroll.
 * `allowCustom` adds a "Use “…”" row so a value missing from the list never blocks anyone.
 * `anyLabel` adds a leading "Any" row whose value is `anyValue` (for filters).
 */
export function Combobox({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  allowCustom = false,
  anyLabel,
  anyValue = "",
  disabled,
  invalid,
  id,
  className,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string, option?: ComboOption) => void;
  options: ComboOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  allowCustom?: boolean;
  anyLabel?: string;
  anyValue?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const selected = options.find((o) => o.value === value);
  const shown = selected?.label ?? (value && value !== anyValue ? value : anyLabel && value === anyValue ? anyLabel : "");

  const pick = (v: string, o?: ComboOption) => {
    onChange(v, o);
    setOpen(false);
    setQuery("");
  };

  const q = query.trim();
  const exact = q && options.some((o) => o.label.toLowerCase() === q.toLowerCase());

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-label={ariaLabel}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-left text-sm text-foreground outline-none transition hover:border-white/20 focus-visible:border-lavender/50 focus-visible:ring-4 focus-visible:ring-lavender/10 disabled:cursor-not-allowed disabled:opacity-50",
            invalid && "border-rose-400/50",
            className
          )}
        >
          <span className={cn("truncate", !shown && "text-muted-2")}>{shown || placeholder || "—"}</span>
          <ChevronDown className="size-4 shrink-0 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="overflow-hidden p-0">
        <Command loop className="flex max-h-[min(22rem,var(--radix-popover-content-available-height))] flex-col">
          <div className="flex items-center gap-2 border-b border-white/[0.08] px-3.5">
            <Search className="size-4 shrink-0 text-muted-2" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={searchPlaceholder ?? t.picker.search}
              className="h-11 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-2"
            />
          </div>
          <Command.List data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-2">{t.picker.noResults}</Command.Empty>
            {anyLabel && !q && (
              <Row value={`__any ${anyLabel}`} selected={value === anyValue} onSelect={() => pick(anyValue)}>
                {anyLabel}
              </Row>
            )}
            {options.map((o) => (
              <Row
                key={o.value}
                value={`${o.value} ${o.label} ${o.hint ?? ""}`}
                keywords={o.keywords}
                selected={o.value === value}
                onSelect={() => pick(o.value, o)}
              >
                {o.icon}
                <span className="truncate">{o.label}</span>
                {o.hint && <span className="ml-auto shrink-0 pl-2 text-[11.5px] text-muted-2">{o.hint}</span>}
              </Row>
            ))}
            {allowCustom && q && !exact && (
              <Command.Item
                value={`__custom ${q}`}
                forceMount
                onSelect={() => pick(q.slice(0, 120))}
                className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl border-t border-white/[0.06] px-3 py-2 text-sm text-lavender outline-none data-[selected=true]:bg-white/[0.07]"
              >
                <Plus className="size-4" /> {fmt(t.picker.useCustom, { q })}
              </Command.Item>
            )}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function Row({
  children,
  selected,
  ...props
}: React.ComponentProps<typeof Command.Item> & { selected: boolean }) {
  return (
    <Command.Item
      {...props}
      className="relative flex cursor-pointer select-none items-center gap-2 rounded-xl py-2 pl-3 pr-8 text-sm text-muted outline-none data-[selected=true]:bg-white/[0.07] data-[selected=true]:text-foreground"
    >
      {children}
      {selected && <Check className="absolute right-2.5 size-4 text-lavender" />}
    </Command.Item>
  );
}
