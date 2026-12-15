"use client";

import { useId, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { passwordStrength } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

/** Labelled form field with an animated inline error. */
export function Field({
  label,
  error,
  children,
  htmlFor,
  hint,
  className,
}: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="flex items-center gap-1.5 overflow-hidden px-1 pt-1.5 text-[12.5px] text-rose-300"
          >
            <AlertCircle className="size-3.5 shrink-0" /> {error}
          </motion.p>
        )}
      </AnimatePresence>
      {hint}
    </div>
  );
}

export function TextField({
  label,
  error,
  className,
  ...props
}: React.ComponentProps<"input"> & { label: string; error?: string | null }) {
  const id = useId();
  return (
    <Field label={label} error={error} htmlFor={id} className={className}>
      <Input id={id} aria-invalid={!!error} className={cn(error && "border-rose-400/50 focus:border-rose-400/60 focus:ring-rose-400/10")} {...props} />
    </Field>
  );
}

export function PasswordField({
  label,
  error,
  hint,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & { label: string; error?: string | null; hint?: React.ReactNode }) {
  const { t } = useI18n();
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error} htmlFor={id} hint={hint} className={className}>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          // When shown as text, mobile keyboards would otherwise capitalise/autocorrect the
          // password, so the saved password differs from what the user types at login.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!!error}
          className={cn("pr-12", error && "border-rose-400/50 focus:border-rose-400/60 focus:ring-rose-400/10")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? t.auth.hide : t.auth.show}
          aria-pressed={show}
          className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-white/[0.07] hover:text-foreground cursor-pointer"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Field>
  );
}

/** 3-level strength meter + live rule checklist. */
export function StrengthMeter({ password }: { password: string }) {
  const { t } = useI18n();
  const level = passwordStrength(password);
  const colors = ["bg-rose-400", "bg-amber", "bg-mint"];
  const rules = [
    { ok: password.length >= 8 && password.length <= 72, label: t.auth.hintLength },
    { ok: /[A-Za-z]/.test(password) && /\d/.test(password), label: t.auth.hintLetterNumber },
  ];
  return (
    <div className="px-1 pt-2.5" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-3 gap-1.5" role="meter" aria-label={t.auth.strengthLabel} aria-valuemin={0} aria-valuemax={3} aria-valuenow={level}>
          {[1, 2, 3].map((n) => (
            <span key={n} className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.span
                className={cn("block h-full rounded-full", colors[level - 1] ?? "bg-transparent")}
                initial={false}
                animate={{ width: level >= n ? "100%" : "0%" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
          ))}
        </div>
        <span className="w-14 text-right text-[11.5px] text-muted">{level ? t.auth.strength[level - 1] : ""}</span>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {rules.map((r) => (
          <li key={r.label} className={cn("flex items-center gap-1.5 text-[11.5px] transition-colors", r.ok ? "text-mint" : "text-muted-2")}>
            <Check className={cn("size-3", !r.ok && "opacity-30")} /> {r.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
