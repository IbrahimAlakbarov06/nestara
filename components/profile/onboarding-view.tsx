"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EASE } from "@/components/shared/reveal";
import { tight } from "@/components/shared/tight";
import { useServerAction } from "@/components/auth/use-action";
import { saveOnboardingStep } from "@/lib/actions/profile";
import { fmt, useI18n } from "@/lib/i18n";
import type { OnboardingStep } from "@/lib/types";
import { safeNext } from "@/lib/validation/auth";
import { ONBOARDING_STEPS, STEP_SCHEMAS, clearErrors, profileErrors, type ProfileErrors, type ProfileInput } from "@/lib/validation/profile";
import { PhotoPicker } from "./photo-picker";
import { BasicsSection, DestinationSection, InterestsSection, RoommateSection, StudySection } from "./profile-fields";

const SECTIONS = {
  basics: BasicsSection,
  destination: DestinationSection,
  photo: () => <PhotoPicker />,
  interests: InterestsSection,
  roommate: RoommateSection,
  study: StudySection,
} as const;

/** Where to open the wizard: the saved resume point, or the first optional step once everything was seen. */
function startIndex(step: OnboardingStep) {
  const i = ONBOARDING_STEPS.findIndex((s) => s.key === step);
  return i >= 0 ? i : ONBOARDING_STEPS.findIndex((s) => !s.required);
}

export function OnboardingView({ initial, next }: { initial: ProfileInput & { step: OnboardingStep }; next?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const call = useServerAction();
  const { step: savedStep, ...initialValue } = initial;
  const [value, setValue] = useState<ProfileInput>(initialValue);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [step, setStep] = useState(() => startIndex(savedStep));
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState<"save" | "skip" | null>(null);

  const total = ONBOARDING_STEPS.length;
  const current = ONBOARDING_STEPS[step]!;
  const Section = SECTIONS[current.key];
  const isLast = step === total - 1;
  const done = safeNext(next, "/explore");

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.min(total - 1, Math.max(0, s + d)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finish = (profileId: string) => {
    toast.success(t.onboarding.saved);
    router.replace(next ? done : `/profile/${profileId}`);
    router.refresh();
  };

  /** Save this step (or skip it) on the server, then move on. */
  const submit = async (skip: boolean) => {
    let data: Partial<ProfileInput> | null = null;
    if (!skip) {
      const r = STEP_SCHEMAS[current.key].safeParse(value);
      if (!r.success) {
        setErrors(profileErrors(r.error.issues));
        return;
      }
      setErrors({});
      data = Object.fromEntries(current.fields.map((f) => [f, value[f]])) as Partial<ProfileInput>;
    }
    setSaving(skip ? "skip" : "save");
    const res = await call(saveOnboardingStep(current.key, data));
    setSaving(null);
    if (!res) return;
    if (current.key === "destination" && res.basics) {
      toast.success(t.onboarding.basicsDone, { description: t.onboarding.basicsDoneDesc });
      router.refresh(); // the viewer is listed now: refresh the chrome (banner, meter)
    }
    if (isLast) return finish(res.id);
    go(1);
  };

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.25),transparent)] blur-2xl" />
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-50" />
      </div>
      <div className="relative mx-auto max-w-2xl px-5 pb-24 pt-32 md:pt-40">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="eyebrow">
          ✦ {t.onboarding.eyebrow}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1, delay: 0.06, ease: EASE }}
          className="display mt-4 text-[clamp(2.3rem,6vw,4rem)]"
        >
          {tight(t.onboarding.title)}
        </motion.h1>
        <p className="mt-3 text-muted">{t.onboarding.subtitle}</p>

        {/* Progress */}
        <div className="mt-8">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-mono uppercase tracking-[0.18em] text-muted-2">{fmt(t.onboarding.step, { n: step + 1, total })}</span>
            <span className="flex items-center gap-2 font-semibold text-lavender">
              {t.onboarding.steps[current.key]}
              <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${current.required ? "bg-orchid/15 text-orchid" : "bg-white/[0.06] text-muted-2"}`}>
                {current.required ? t.onboarding.required : t.onboarding.optional}
              </span>
            </span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
            <motion.div className="h-full rounded-full bg-gradient-to-r from-indigo via-violet to-orchid" initial={false} animate={{ width: `${((step + 1) / total) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
          <ol className="mt-3 hidden gap-2 sm:flex">
            {ONBOARDING_STEPS.map((s, i) => (
              <li key={s.key} className={`flex-1 truncate text-[11px] ${i <= step ? "text-foreground/80" : "text-muted-2"}`}>
                {i < step && <Check className="mr-1 inline size-3 text-mint" />}
                {t.onboarding.steps[s.key]}
                {s.required && <span className="ml-1 text-orchid">*</span>}
              </li>
            ))}
          </ol>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(false);
          }}
          className="glass glass-strong mt-6 overflow-hidden rounded-[28px] p-5 md:p-7"
        >
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={current.key}
              custom={dir}
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <Section value={value} set={(p) => { setValue((v) => ({ ...v, ...p })); setErrors((e) => clearErrors(e, p)); }} errors={errors} />
            </motion.div>
          </AnimatePresence>

          {current.required && <p className="mt-6 text-[12.5px] text-muted-2">{t.onboarding.requiredHint}</p>}
          <div className="mt-6 flex items-center gap-2 border-t border-white/[0.07] pt-5">
            {step > 0 && (
              <Button type="button" variant="ghost" onClick={() => go(-1)} disabled={!!saving}>
                <ArrowLeft /> {t.onboarding.back}
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2">
              {!current.required && (
                <Button type="button" variant="ghost" onClick={() => submit(true)} disabled={!!saving}>
                  {saving === "skip" && <Loader2 className="animate-spin" />} {t.onboarding.skip}
                </Button>
              )}
              <Button type="submit" disabled={!!saving}>
                {saving === "save" ? <><Loader2 className="animate-spin" /> {t.onboarding.saving}</> : isLast ? <><Check /> {t.onboarding.finish}</> : <>{t.onboarding.next} <ArrowRight /></>}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
