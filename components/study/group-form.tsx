"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Globe2, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Field, TextField } from "@/components/auth/fields";
import { useServerAction } from "@/components/auth/use-action";
import { Chip } from "@/components/shared/chip";
import { EASE } from "@/components/shared/reveal";
import { tight } from "@/components/shared/tight";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { createGroup, updateGroup } from "@/lib/actions/study";
import { EXAMS } from "@/lib/data/content";
import { cityLabel, cityOptions, countryLabel, countryOptions, findCity, findCountry } from "@/lib/geo";
import { fmt, useI18n } from "@/lib/i18n";
import { LEVELS, MODES, SCHEDULES } from "@/lib/options";
import { cn } from "@/lib/utils";
import { GROUP_STEPS, GROUP_VISIBILITY, groupSchema, studyErrors, type GroupInput, type StudyErrorCode } from "@/lib/validation/study";
import { ExamBadge, useModeLabel } from "./shared";

type Errors = Partial<Record<string, StudyErrorCode>>;

/** Create (no `groupId`) or edit a study group in 4 steps: basics → schedule & mode → capacity & visibility → review. */
export function GroupForm({ initial, groupId }: { initial: GroupInput; groupId?: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const call = useServerAction();
  const modeLabel = useModeLabel();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);
  const ids = { country: useId(), city: useId() };
  const current = GROUP_STEPS[step]!;
  const isLast = step === GROUP_STEPS.length - 1;
  const set = (p: Partial<GroupInput>) => {
    setV((x) => ({ ...x, ...p }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p))));
  };
  const err = (k: string) => (errors[k] ? t.study.errors[errors[k]!] : null);

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.max(0, Math.min(GROUP_STEPS.length - 1, s + d)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validate = (fields?: readonly string[]) => {
    const r = groupSchema.safeParse(v);
    if (r.success) return {};
    const all = studyErrors(r.error.issues);
    return fields ? Object.fromEntries(Object.entries(all).filter(([k]) => fields.includes(k))) : all;
  };

  const submit = async () => {
    if (!isLast) {
      const e = validate(current.fields);
      setErrors(e);
      if (Object.keys(e).length) return;
      return go(1);
    }
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      const bad = GROUP_STEPS.findIndex((s) => (s.fields as readonly string[]).some((f) => e[f]));
      if (bad >= 0) {
        setDir(-1);
        setStep(bad);
      }
      return;
    }
    setSaving(true);
    const raw = await (groupId ? updateGroup(groupId, v) : createGroup(v)).catch(() => null);
    // Server-side field errors (e.g. capacity below the current member count) go back into the form.
    if (raw && !raw.ok && raw.error === "invalid" && raw.fieldErrors) {
      setSaving(false);
      const e = raw.fieldErrors as Errors;
      setErrors(e);
      const bad = GROUP_STEPS.findIndex((st) => (st.fields as readonly string[]).some((f) => e[f]));
      if (bad >= 0) {
        setDir(-1);
        setStep(bad);
      }
      return;
    }
    const res = await call(raw ? Promise.resolve(raw) : Promise.reject(new Error("network")));
    setSaving(false);
    if (!res) return;
    toast.success(groupId ? t.study.toasts.saved : t.study.toasts.created);
    router.push(`/study-buddy/${res.id}`); // a dynamic page: fetched fresh
  };

  const placeNeeded = v.mode !== "Online";

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.25),transparent)] blur-2xl" />
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-50" />
      </div>
      <div className="relative mx-auto max-w-2xl px-5 pb-24 pt-32 md:pt-40">
        <p className="eyebrow">✦ {t.study.eyebrow}</p>
        <h1 className="display mt-4 text-[clamp(2.2rem,6vw,3.8rem)]">{tight(groupId ? t.study.wizard.editTitle : t.study.wizard.newTitle)}</h1>
        <p className="mt-3 text-muted">{t.study.wizard.subtitle}</p>

        <div className="mt-8">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-mono uppercase tracking-[0.18em] text-muted-2">{fmt(t.onboarding.step, { n: step + 1, total: GROUP_STEPS.length })}</span>
            <span className="font-semibold text-lavender">{t.study.wizard.steps[current.key]}</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuemin={1} aria-valuemax={GROUP_STEPS.length} aria-valuenow={step + 1}>
            <motion.div className="h-full rounded-full bg-gradient-to-r from-indigo via-violet to-orchid" initial={false} animate={{ width: `${((step + 1) / GROUP_STEPS.length) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="glass glass-strong mt-6 overflow-hidden rounded-[28px] p-5 md:p-7"
        >
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={current.key} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.35, ease: EASE }}>
              {current.key === "basics" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField className="sm:col-span-2" label={t.study.fields.title} value={v.title} maxLength={80} placeholder={t.study.fields.titlePh} onChange={(e) => set({ title: e.target.value })} error={err("title")} />
                  <Field label={t.study.fields.description} error={err("description")} className="sm:col-span-2" hint={<p className="px-1 pt-1.5 text-right text-[11px] text-muted-2">{v.description.length}/1000</p>}>
                    <Textarea rows={4} maxLength={1000} value={v.description} placeholder={t.study.fields.descriptionPh} aria-label={t.study.fields.description} aria-invalid={!!err("description")} onChange={(e) => set({ description: e.target.value })} />
                  </Field>
                  <Field label={t.study.fields.exam} className="sm:col-span-2">
                    <div role="radiogroup" aria-label={t.study.fields.exam} className="flex flex-wrap gap-1.5">
                      {EXAMS.map((x) => (
                        <Chip key={x.id} active={v.exam === x.id} onClick={() => set({ exam: x.id })}>
                          {x.id === "Duolingo" ? "Duolingo" : x.id === "Other" ? x.label : x.id}
                        </Chip>
                      ))}
                    </div>
                  </Field>
                  {v.exam === "Other" && (
                    <TextField className="sm:col-span-2" label={t.study.fields.examName} value={v.examName} maxLength={40} placeholder={t.study.fields.examNamePh} onChange={(e) => set({ examName: e.target.value })} error={err("examName")} />
                  )}
                  <TextField label={t.study.fields.target} value={v.target} maxLength={12} placeholder={t.study.fields.targetPh} onChange={(e) => set({ target: e.target.value })} error={err("target")} />
                  <Field label={t.study.fields.level}>
                    <div className="flex flex-wrap gap-1.5">
                      {LEVELS.map((l) => (
                        <Chip key={l} active={v.level === l} onClick={() => set({ level: l })}>
                          {l}
                        </Chip>
                      ))}
                    </div>
                  </Field>
                </div>
              )}

              {current.key === "schedule" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t.study.fields.schedule} className="sm:col-span-2">
                    <div role="radiogroup" aria-label={t.study.fields.schedule} className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {SCHEDULES.map((x) => (
                        <Chip key={x} active={v.schedule === x} onClick={() => set({ schedule: x })} className="h-10 justify-center">
                          {x}
                        </Chip>
                      ))}
                    </div>
                  </Field>
                  <Field label={t.study.fields.mode} className="sm:col-span-2">
                    <div role="radiogroup" aria-label={t.study.fields.mode} className="grid grid-cols-3 gap-1.5">
                      {MODES.map((m) => (
                        <Chip key={m} active={v.mode === m} onClick={() => set({ mode: m })} className="h-10 justify-center">
                          {modeLabel(m)}
                        </Chip>
                      ))}
                    </div>
                  </Field>
                  <AnimatePresence initial={false}>
                    {placeNeeded && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                        <Field label={t.study.fields.country} error={err("country")} htmlFor={ids.country}>
                          <Combobox
                            id={ids.country}
                            value={v.country}
                            options={countryOptions(lang)}
                            allowCustom
                            invalid={!!err("country")}
                            onChange={(c) => set(findCity(c, v.city) || (!findCountry(c) && !findCity(v.country, v.city)) ? { country: c } : { country: c, city: "" })}
                          />
                        </Field>
                        <Field label={t.study.fields.city} error={err("city")} htmlFor={ids.city}>
                          <Combobox id={ids.city} value={v.city} options={cityOptions(v.country, lang)} allowCustom invalid={!!err("city")} onChange={(c) => set({ city: c })} />
                        </Field>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <TextField
                    className="sm:col-span-2"
                    label={t.study.fields.meetingLink}
                    type="url"
                    inputMode="url"
                    autoCapitalize="none"
                    value={v.meetingLink}
                    placeholder={t.study.fields.meetingLinkPh}
                    onChange={(e) => set({ meetingLink: e.target.value })}
                    error={err("meetingLink")}
                  />
                  <p className="-mt-2 px-1 text-[11.5px] text-muted-2 sm:col-span-2">{t.study.membersOnly}</p>
                </div>
              )}

              {current.key === "capacity" && (
                <div className="space-y-6">
                  <Field label={`${t.study.fields.capacity} · ${v.capacity}`} error={err("capacity")}>
                    <Slider min={2} max={50} step={1} value={[v.capacity]} onValueChange={([c]) => set({ capacity: c! })} aria-label={t.study.fields.capacity} />
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-2">
                      <span>2</span>
                      <span>50</span>
                    </div>
                  </Field>
                  <Field label={t.study.fields.visibility}>
                    <div role="radiogroup" aria-label={t.study.fields.visibility} className="grid gap-2 sm:grid-cols-2">
                      {GROUP_VISIBILITY.map((x) => {
                        const Icon = x === "public" ? Globe2 : Lock;
                        const on = v.visibility === x;
                        return (
                          <button
                            key={x}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => set({ visibility: x })}
                            className={cn(
                              "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-left transition",
                              on ? "border-lavender/60 bg-lavender/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"
                            )}
                          >
                            <Icon className={cn("mt-0.5 size-5 shrink-0", on ? "text-lavender" : "text-muted")} />
                            <span>
                              <span className="block font-semibold">{t.study.visibility[x]}</span>
                              <span className="mt-0.5 block text-[12.5px] text-muted">{x === "public" ? t.study.fields.publicDesc : t.study.fields.privateDesc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                </div>
              )}

              {current.key === "review" && (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <ExamBadge g={v} />
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px]">{t.study.visibility[v.visibility]}</span>
                  </div>
                  <h2 className="mt-4 text-2xl font-bold tracking-tight">{v.title}</h2>
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-muted">{v.description}</p>
                  <dl className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
                    {[
                      [t.study.fields.target, v.target],
                      [t.study.fields.level, v.level],
                      [t.study.fields.schedule, v.schedule],
                      [t.study.fields.mode, `${modeLabel(v.mode)}${placeNeeded && v.city ? ` · ${cityLabel(v.country, v.city, lang)}, ${countryLabel(v.country, lang)}` : ""}`],
                      [t.study.fields.capacity, String(v.capacity)],
                      [t.study.meetingLink, v.meetingLink || "—"],
                    ].map(([k, val]) => (
                      <div key={k} className="rounded-2xl bg-white/[0.03] p-3">
                        <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-2">{k}</dt>
                        <dd className="mt-1 break-words font-semibold">{val}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center gap-2 border-t border-white/[0.07] pt-5">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => go(-1)} disabled={saving}>
                <ArrowLeft /> {t.study.wizard.back}
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={() => router.back()}>
                <ArrowLeft /> {t.study.cancel}
              </Button>
            )}
            <Button type="submit" className="ml-auto" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="animate-spin" /> {groupId ? t.study.wizard.saving : t.study.wizard.creating}
                </>
              ) : isLast ? (
                <>
                  <Check /> {groupId ? t.study.wizard.save : t.study.wizard.create}
                </>
              ) : (
                <>
                  {t.study.wizard.next} <ArrowRight />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
