"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EASE } from "@/components/shared/reveal";
import { tight } from "@/components/shared/tight";
import { useServerAction } from "@/components/auth/use-action";
import { saveProfile } from "@/lib/actions/profile";
import { fmt, useI18n } from "@/lib/i18n";
import { safeNext } from "@/lib/validation/auth";
import { PROFILE_STEPS, clearErrors, profileErrors, profileSchema, type ProfileErrors, type ProfileInput } from "@/lib/validation/profile";
import { BasicsSection, DestinationSection, InterestsSection, RoommateSection, StudySection } from "./profile-fields";

const SECTIONS = {
  basics: BasicsSection,
  destination: DestinationSection,
  interests: InterestsSection,
  roommate: RoommateSection,
  study: StudySection,
} as const;

export function OnboardingView({ initial, next }: { initial: ProfileInput; next?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const call = useServerAction();
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);

  const total = PROFILE_STEPS.length;
  const current = PROFILE_STEPS[step]!;
  const Section = SECTIONS[current.key];
  const isLast = step === total - 1;
  const done = safeNext(next, "/explore");

  /** Errors for the fields on this step only. */
  const stepErrors = () => {
    const r = profileSchema.safeParse(value);
    if (r.success) return {};
    const all = profileErrors(r.error.issues);
    return Object.fromEntries(Object.entries(all).filter(([k]) => (current.fields as readonly string[]).includes(k.split(".")[0]!)));
  };

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.min(total - 1, Math.max(0, s + d)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onNext = async () => {
    const e = stepErrors();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!isLast) return go(1);

    const r = profileSchema.safeParse(value);
    if (!r.success) {
      // Jump back to the first step with a problem.
      const all = profileErrors(r.error.issues);
      setErrors(all);
      const bad = PROFILE_STEPS.findIndex((s) => Object.keys(all).some((k) => (s.fields as readonly string[]).includes(k.split(".")[0]!)));
      if (bad >= 0) {
        setDir(-1);
        setStep(bad);
      }
      return;
    }
    setSaving(true);
    const res = await call(saveProfile(value));
    setSaving(false);
    if (!res) return;
    toast.success(t.onboarding.saved);
    router.replace(next ? done : `/profile/${res.id}`);
    router.refresh();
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
            <span className="font-semibold text-lavender">{t.onboarding.steps[current.key]}</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
            <motion.div className="h-full rounded-full bg-gradient-to-r from-indigo via-violet to-orchid" initial={false} animate={{ width: `${((step + 1) / total) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
          <ol className="mt-3 hidden gap-2 sm:flex">
            {PROFILE_STEPS.map((s, i) => (
              <li key={s.key} className={`flex-1 truncate text-[11px] ${i <= step ? "text-foreground/80" : "text-muted-2"}`}>
                {i < step && <Check className="mr-1 inline size-3 text-mint" />}
                {t.onboarding.steps[s.key]}
              </li>
            ))}
          </ol>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onNext();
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

          <div className="mt-8 flex items-center gap-2 border-t border-white/[0.07] pt-5">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => go(-1)}>
                <ArrowLeft /> {t.onboarding.back}
              </Button>
            ) : (
              <Button asChild type="button" variant="ghost">
                <Link href={done}>{t.onboarding.skip}</Link>
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2">
              {step > 0 && (
                <Button asChild type="button" variant="ghost" className="hidden sm:inline-flex">
                  <Link href={done}>{t.onboarding.skip}</Link>
                </Button>
              )}
              <Button type="submit" disabled={saving}>
                {saving ? <><Loader2 className="animate-spin" /> {t.onboarding.saving}</> : isLast ? <><Check /> {t.onboarding.finish}</> : <>{t.onboarding.next} <ArrowRight /></>}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
