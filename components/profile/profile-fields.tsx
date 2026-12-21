"use client";

import { useId, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { Plus } from "lucide-react";
import { Chip } from "@/components/shared/chip";
import { EASE } from "@/components/shared/reveal";
import { Field, TextField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Combobox } from "@/components/ui/combobox";
import { cityOptions, countryOptions, findCity, findCountry, universityOptions } from "@/lib/geo";
import { MonthYearPicker } from "@/components/shared/month-year-picker";
import { EXAMS } from "@/lib/data/content";
import { useI18n } from "@/lib/i18n";
import {
  ACCOMMODATION,
  CLEANING,
  GENDERS,
  ROOMMATE_GENDERS,
  LEVELS,
  LIFESTYLE,
  MODES,
  SCHEDULES,
  SLEEP,
  SMOKING,
  SUGGESTED_INTERESTS,
} from "@/lib/options";
import { cn, euro } from "@/lib/utils";
import { sameGenderAllowed, type ProfileErrors, type ProfileInput } from "@/lib/validation/profile";

type Roommate = NonNullable<ProfileInput["roommate"]>;
type Study = NonNullable<ProfileInput["study"]>;

export const DEFAULT_ROOMMATE: Roommate = { budget: 500, accommodation: "Shared apartment", lifestyle: [], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", genderPref: "any" };
export const DEFAULT_STUDY: Study = { exam: "IELTS", target: "", level: "Intermediate", schedule: "Evenings", mode: "Online" };

export interface SectionProps {
  value: ProfileInput;
  set: (patch: Partial<ProfileInput>) => void;
  errors: ProfileErrors;
}

function useErr(errors: ProfileErrors) {
  const { t } = useI18n();
  return (k: string) => (errors[k] ? t.onboarding.errors[errors[k]!] : null);
}

function PickSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  render = (x) => x,
  error,
}: {
  label: string;
  value: T | "";
  options: readonly T[];
  onChange: (v: T) => void;
  render?: (v: T) => string;
  error?: string | null;
}) {
  return (
    <Field label={label} error={error}>
      <Select value={value || undefined} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger aria-invalid={!!error} className={cn(error && "border-rose-400/50")}>
          <SelectValue placeholder="—" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {render(o)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

/** Country → city (→ university) comboboxes. Anything missing from the list can be typed ("Use “…”"). */
function PlaceFields({
  country,
  city,
  university,
  onChange,
  labels,
  errors,
}: {
  country: string;
  city: string;
  university?: string;
  onChange: (p: { country?: string; city?: string; university?: string }) => void;
  labels: { country: string; city: string; university?: string; countryPh: string; cityPh: string; universityPh?: string };
  errors: { country?: string | null; city?: string | null; university?: string | null };
}) {
  const { t, lang } = useI18n();
  const ids = { country: useId(), city: useId(), university: useId() };
  const known = !!findCountry(country);
  return (
    <>
      <Field label={labels.country} error={errors.country} htmlFor={ids.country}>
        <Combobox
          id={ids.country}
          value={country}
          options={countryOptions(lang)}
          allowCustom
          placeholder={labels.countryPh}
          invalid={!!errors.country}
          onChange={(v) => {
            // A city from another country no longer fits: clear it (and its university).
            const keep = findCity(v, city) || (!findCountry(v) && !findCity(country, city));
            onChange(keep ? { country: v } : { country: v, city: "", university: "" });
          }}
        />
      </Field>
      <Field
        label={labels.city}
        error={errors.city}
        htmlFor={ids.city}
        hint={<p className="px-1 pt-1.5 text-[11.5px] text-muted-2">{known ? t.onboarding.otherHint : t.onboarding.cityFreeHint}</p>}
      >
        <Combobox
          id={ids.city}
          value={city}
          options={cityOptions(country, lang)}
          allowCustom
          placeholder={labels.cityPh}
          invalid={!!errors.city}
          onChange={(v) => onChange(university !== undefined && v !== city ? { city: v, university: "" } : { city: v })}
        />
      </Field>
      {university !== undefined && labels.university && (
        <Field label={labels.university} error={errors.university} htmlFor={ids.university} className="sm:col-span-2">
          <Combobox
            id={ids.university}
            value={university}
            options={universityOptions(country, city)}
            allowCustom
            placeholder={labels.universityPh}
            searchPlaceholder={t.onboarding.universitySearch}
            invalid={!!errors.university}
            onChange={(v) => onChange({ university: v })}
          />
        </Field>
      )}
    </>
  );
}

export function BasicsSection({ value, set, errors }: SectionProps) {
  const { t } = useI18n();
  const err = useErr(errors);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        className="sm:col-span-2"
        label={t.onboarding.name}
        value={value.name}
        maxLength={60}
        autoComplete="name"
        placeholder={t.onboarding.namePlaceholder}
        onChange={(e) => set({ name: e.target.value })}
        error={err("name")}
      />
      <Field label={t.onboarding.gender} error={err("gender")} className="sm:col-span-2">
        <div role="radiogroup" aria-label={t.onboarding.gender} className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-3">
          {GENDERS.map((g) => (
            <Chip
              key={g}
              active={value.gender === g}
              onClick={() =>
                set({
                  gender: g,
                  ...(value.roommate?.genderPref === "same" && !sameGenderAllowed(g) ? { roommate: { ...value.roommate, genderPref: "any" as const } } : {}),
                })
              }
              className="h-10 justify-center"
            >
              {t.profile.gender[g]}
            </Chip>
          ))}
        </div>
      </Field>
      <PlaceFields
        country={value.fromCountry}
        city={value.fromCity}
        onChange={(p) => set({ ...(p.country !== undefined && { fromCountry: p.country }), ...(p.city !== undefined && { fromCity: p.city }) })}
        labels={{ country: t.onboarding.fromCountry, city: t.onboarding.fromCity, countryPh: t.onboarding.fromCountryPlaceholder, cityPh: t.onboarding.fromCityPlaceholder }}
        errors={{ country: err("fromCountry"), city: err("fromCity") }}
      />
    </div>
  );
}

export function DestinationSection({ value, set, errors }: SectionProps) {
  const { t } = useI18n();
  const err = useErr(errors);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PlaceFields
        country={value.destCountry}
        city={value.destCity}
        university={value.university}
        onChange={(p) =>
          set({
            ...(p.country !== undefined && { destCountry: p.country }),
            ...(p.city !== undefined && { destCity: p.city }),
            ...(p.university !== undefined && { university: p.university }),
          })
        }
        labels={{
          country: t.onboarding.destCountry,
          city: t.onboarding.destCity,
          university: t.onboarding.university,
          countryPh: t.onboarding.destCountryPlaceholder,
          cityPh: t.onboarding.destCityPlaceholder,
          universityPh: t.onboarding.universityPlaceholder,
        }}
        errors={{ country: err("destCountry"), city: err("destCity"), university: err("university") }}
      />
      <Field label={t.onboarding.arrival} error={err("arrival")}>
        <MonthYearPicker value={value.arrival} onChange={(v) => set({ arrival: v })} invalid={!!err("arrival")} />
      </Field>
    </div>
  );
}

export function InterestsSection({ value, set, errors }: SectionProps) {
  const { t } = useI18n();
  const err = useErr(errors);
  const [custom, setCustom] = useState("");
  const toggle = (x: string) =>
    set({ interests: value.interests.includes(x) ? value.interests.filter((i) => i !== x) : value.interests.length < 10 ? [...value.interests, x] : value.interests });
  const add = () => {
    const x = custom.trim().slice(0, 30);
    if (x && !value.interests.includes(x) && value.interests.length < 10) set({ interests: [...value.interests, x] });
    setCustom("");
  };
  const all = Array.from(new Set([...SUGGESTED_INTERESTS, ...value.interests]));
  return (
    <div className="space-y-5">
      <Field label={t.onboarding.interests} error={err("interests")} hint={<p className="px-1 pt-1.5 text-[11.5px] text-muted-2">{t.onboarding.interestsHint} · {value.interests.length}/10</p>}>
        <div className="flex flex-wrap gap-2">
          {all.map((x) => (
            <Chip key={x} active={value.interests.includes(x)} onClick={() => toggle(x)}>
              {x}
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Input
            value={custom}
            maxLength={30}
            placeholder={t.onboarding.interestPlaceholder}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            className="h-10"
          />
          <Button type="button" variant="secondary" size="sm" className="h-10" onClick={add} disabled={!custom.trim() || value.interests.length >= 10}>
            <Plus /> {t.onboarding.addInterest}
          </Button>
        </div>
      </Field>
      <Field label={t.onboarding.degree} error={err("degreeLevel")} hint={<p className="px-1 pt-1.5 text-[11.5px] text-muted-2">{t.onboarding.degreeHint}</p>}>
        <div className="flex gap-2">
          {(["bachelor", "master"] as const).map((d) => (
            <Chip key={d} active={value.degreeLevel === d} onClick={() => set({ degreeLevel: value.degreeLevel === d ? null : d })}>
              {t.explore[d]}
            </Chip>
          ))}
        </div>
      </Field>
      <Field label={t.onboarding.bio} error={err("bio")} hint={<p className="px-1 pt-1.5 text-right text-[11px] text-muted-2">{value.bio.length}/400</p>}>
        <Textarea rows={4} maxLength={400} value={value.bio} placeholder={t.onboarding.bioPlaceholder} onChange={(e) => set({ bio: e.target.value })} />
      </Field>
    </div>
  );
}

function YesNo({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-lg font-semibold">{label}</p>
      <div className="flex gap-1.5">
        <Chip active={on} onClick={() => onChange(true)} className="h-9 px-4">{t.onboarding.yes}</Chip>
        <Chip active={!on} onClick={() => onChange(false)} className="h-9 px-4">{t.onboarding.no}</Chip>
      </div>
    </div>
  );
}

export function RoommateSection({ value, set, errors }: SectionProps) {
  const { t } = useI18n();
  const err = useErr(errors);
  const r = value.roommate;
  const patch = (p: Partial<Roommate>) => set({ roommate: { ...(r ?? DEFAULT_ROOMMATE), ...p } });
  const sameOk = sameGenderAllowed(value.gender);
  return (
    <div className="space-y-5">
      <YesNo label={t.onboarding.lookingRoommate} on={!!r} onChange={(v) => set({ roommate: v ? (r ?? DEFAULT_ROOMMATE) : null })} />
      <AnimatePresence initial={false}>
        {r && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
              <Field label={`${t.roommates.budget} · ${euro(r.budget)}${t.roommates.perMonth}`} error={err("roommate.budget")} className="sm:col-span-2">
                <Slider min={100} max={3000} step={25} value={[r.budget]} onValueChange={([b]) => patch({ budget: b! })} aria-label={t.roommates.budget} />
              </Field>
              <PickSelect label={t.roommates.accommodation} value={r.accommodation} options={ACCOMMODATION} onChange={(v) => patch({ accommodation: v })} />
              <PickSelect label={t.roommates.smoking} value={r.smoking} options={SMOKING} onChange={(v) => patch({ smoking: v })} />
              <PickSelect label={t.roommates.cleaning} value={r.cleaning} options={CLEANING} onChange={(v) => patch({ cleaning: v })} />
              <PickSelect label={t.roommates.sleep} value={r.sleep} options={SLEEP} onChange={(v) => patch({ sleep: v })} />
              <Field
                label={t.roommates.genderPref}
                className="sm:col-span-2"
                error={err("roommate.genderPref")}
                hint={!sameOk ? <p className="px-1 pt-1.5 text-[11.5px] text-muted-2">{t.roommates.genderPrefHint}</p> : null}
              >
                <div role="radiogroup" aria-label={t.roommates.genderPref} className="flex gap-1.5">
                  {ROOMMATE_GENDERS.map((g) => {
                    const disabled = g === "same" && !sameOk;
                    return (
                      <Chip
                        key={g}
                        active={r.genderPref === g}
                        onClick={disabled ? undefined : () => patch({ genderPref: g })}
                        className={cn("h-9 flex-1 justify-center", disabled && "cursor-not-allowed opacity-40")}
                      >
                        {g === "same" ? t.roommates.genderPrefSame : t.roommates.genderPrefAny}
                      </Chip>
                    );
                  })}
                </div>
              </Field>
              <Field label={t.roommates.lifestyle} className="sm:col-span-2" error={err("roommate.lifestyle")}>
                <div className="flex flex-wrap gap-2">
                  {LIFESTYLE.map((l) => (
                    <Chip key={l} active={r.lifestyle.includes(l)} onClick={() => patch({ lifestyle: r.lifestyle.includes(l) ? r.lifestyle.filter((x) => x !== l) : [...r.lifestyle, l] })}>
                      {l}
                    </Chip>
                  ))}
                </div>
              </Field>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StudySection({ value, set, errors }: SectionProps) {
  const { t } = useI18n();
  const err = useErr(errors);
  const s = value.study;
  const patch = (p: Partial<Study>) => set({ study: { ...(s ?? DEFAULT_STUDY), ...p } });
  return (
    <div className="space-y-5">
      <YesNo label={t.onboarding.preparingExam} on={!!s} onChange={(v) => set({ study: v ? (s ?? DEFAULT_STUDY) : null })} />
      <AnimatePresence initial={false}>
        {s && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
              <PickSelect label={t.onboarding.exam} value={s.exam} options={EXAMS.map((e) => e.id)} render={(id) => EXAMS.find((e) => e.id === id)!.label} onChange={(v) => patch({ exam: v })} />
              <TextField label={t.onboarding.targetScore} value={s.target} maxLength={12} placeholder={t.onboarding.targetPlaceholder} onChange={(e) => patch({ target: e.target.value })} error={err("study.target")} />
              <PickSelect label={t.study.level} value={s.level} options={LEVELS} onChange={(v) => patch({ level: v })} />
              <PickSelect label={t.study.schedule} value={s.schedule} options={SCHEDULES} onChange={(v) => patch({ schedule: v })} />
              <Field label={t.study.mode} className="sm:col-span-2">
                <div className="flex gap-1.5">
                  {MODES.map((m) => (
                    <Chip key={m} active={s.mode === m} onClick={() => patch({ mode: m })} className="h-9 flex-1 justify-center">
                      {m}
                    </Chip>
                  ))}
                </div>
              </Field>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
