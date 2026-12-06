"use client";

import { useId } from "react";
import { Combobox, type ComboOption } from "@/components/ui/combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const ANY = "__any";

/** Labelled select with an "Any" option. value === ANY means no filter. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  anyLabel,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  anyLabel: string;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

/**
 * Searchable filter (cmdk) for long lists such as cities and universities.
 * value === ANY means no filter; options should only contain values at least one student has.
 */
export function FilterCombo({
  label,
  value,
  onChange,
  options,
  anyLabel,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ComboOption[];
  anyLabel: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">
        {label}
      </label>
      <Combobox id={id} value={value} onChange={onChange} options={options} anyLabel={anyLabel} anyValue={ANY} />
    </div>
  );
}
