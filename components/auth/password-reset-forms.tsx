"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { m as motion } from "motion/react";
import { ArrowLeft, ArrowRight, CheckCircle2, Link2Off, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE } from "@/components/shared/reveal";
import { authClient } from "@/lib/auth-client";
import { useI18n } from "@/lib/i18n";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/auth";
import { FormAlert, collect, fromForm, type Errors } from "./auth-forms";
import { PasswordField, StrengthMeter, TextField } from "./fields";

/** Success / error panel shared by both pages. */
function StatePanel({ icon: Icon, tone, title, desc, children }: { icon: typeof MailCheck; tone: "ok" | "warn"; title: string; desc: string; children?: React.ReactNode }) {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="glass rounded-[24px] p-6"
    >
      <span className={`grid size-12 place-items-center rounded-2xl ${tone === "ok" ? "bg-mint/15 text-mint" : "bg-orchid/15 text-orchid"}`}>
        <Icon className="size-6" />
      </span>
      <p className="mt-4 text-lg font-semibold leading-snug">{title}</p>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{desc}</p>
      {children && <div className="mt-6 flex flex-wrap gap-2">{children}</div>}
    </motion.div>
  );
}

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<Errors<"email">>({});
  const [formError, setFormError] = useState<"tooManyRequests" | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fromForm(e.currentTarget, { email: "email" });
    setEmail(v.email);
    const r = forgotPasswordSchema.safeParse(v);
    setError(r.success ? {} : collect<"email">(r.error.issues));
    if (!r.success) return;
    setPending(true);
    setFormError(null);
    const { error: err } = await authClient.requestPasswordReset({ email: r.data.email, redirectTo: "/reset-password" });
    setPending(false);
    // Whatever happened, the answer is the same (it must not reveal whether the account exists),
    // except for rate limiting, which says nothing about the account.
    if (err?.status === 429) return setFormError("tooManyRequests");
    setSent(true);
  };

  if (sent) {
    return (
      <StatePanel icon={MailCheck} tone="ok" title={t.auth.forgotSent} desc={t.auth.forgotSentDesc}>
        <Button asChild variant="secondary" size="sm">
          <Link href="/login">
            <ArrowLeft /> {t.auth.backToLogin}
          </Link>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setSent(false)}>
          {t.auth.useOtherEmail}
        </Button>
      </StatePanel>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormAlert>{formError ? t.auth.errors[formError] : null}</FormAlert>
      <TextField
        label={t.auth.email}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={t.auth.emailPlaceholder}
        defaultValue={email}
        error={error.email ? t.auth.errors[error.email] : null}
        autoFocus
      />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <><Loader2 className="animate-spin" /> {t.auth.sending}</> : <>{t.auth.sendLink} <ArrowRight /></>}
      </Button>
      <p className="border-t border-white/[0.07] pt-4 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-lavender underline-offset-4 hover:underline">
          <ArrowLeft className="size-3.5" /> {t.auth.backToLogin}
        </Link>
      </p>
    </form>
  );
}

function InvalidLink() {
  const { t } = useI18n();
  return (
    <StatePanel icon={Link2Off} tone="warn" title={t.auth.invalidLinkTitle} desc={t.auth.invalidLinkDesc}>
      <Button asChild size="sm">
        <Link href="/forgot-password">
          {t.auth.sendNewLink} <ArrowRight />
        </Link>
      </Button>
      <Button asChild variant="ghost" size="sm">
        <Link href="/login">{t.auth.backToLogin}</Link>
      </Button>
    </StatePanel>
  );
}

export function ResetPasswordForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Errors<keyof typeof values>>({});
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<"tooManyRequests" | "generic" | null>(null);
  const [state, setState] = useState<"form" | "done" | "invalid">(invalid || !token ? "invalid" : "form");
  const [pending, setPending] = useState(false);

  const validate = (v = values) => {
    const r = resetPasswordSchema.safeParse(v);
    setErrors(r.success ? {} : collect<keyof typeof values>(r.error.issues));
    return r;
  };

  const latest = useRef(values);
  const update = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = { ...latest.current, [k]: e.target.value };
    latest.current = v;
    setValues(v);
    setFormError(null);
    if (touched) validate(v);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    const v = fromForm(e.currentTarget, { password: "new-password", confirmPassword: "confirm-password" });
    latest.current = v;
    setValues(v);
    const r = validate(v);
    if (!r.success || !token) return;
    setPending(true);
    setFormError(null);
    const { error } = await authClient.resetPassword({ newPassword: r.data.password, token });
    setPending(false);
    if (error) {
      if (error.status === 429) setFormError("tooManyRequests");
      else if (error.code === "INVALID_TOKEN" || error.code === "USER_NOT_FOUND") setState("invalid");
      else setFormError("generic");
      return;
    }
    setState("done");
    router.refresh(); // every session was revoked, including this browser's if it was signed in
  };

  if (state === "invalid") return <InvalidLink />;
  if (state === "done") {
    return (
      <StatePanel icon={CheckCircle2} tone="ok" title={t.auth.resetDone} desc={t.auth.resetDoneDesc}>
        <Button asChild size="sm">
          <Link href="/login">
            {t.auth.login} <ArrowRight />
          </Link>
        </Button>
      </StatePanel>
    );
  }

  const err = (k: keyof typeof values) => (errors[k] ? t.auth.errors[errors[k]!] : null);
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormAlert>{formError ? t.auth.errors[formError] : null}</FormAlert>
      <PasswordField
        label={t.auth.newPassword}
        name="new-password"
        autoComplete="new-password"
        placeholder={t.auth.passwordPlaceholder}
        value={values.password}
        onChange={update("password")}
        error={err("password")}
        hint={<StrengthMeter password={values.password} />}
        autoFocus
      />
      <PasswordField
        label={t.auth.confirmNewPassword}
        name="confirm-password"
        autoComplete="new-password"
        placeholder={t.auth.confirmPlaceholder}
        value={values.confirmPassword}
        onChange={update("confirmPassword")}
        error={err("confirmPassword")}
      />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <><Loader2 className="animate-spin" /> {t.auth.resetting}</> : <>{t.auth.resetSubmit} <ArrowRight /></>}
      </Button>
    </form>
  );
}
