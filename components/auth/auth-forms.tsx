"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PasswordField, StrengthMeter, TextField } from "./fields";
import { authClient, signIn, signUp } from "@/lib/auth-client";
import { fmt, useI18n } from "@/lib/i18n";
import { loginSchema, nameFromEmail, registerSchema, safeNext, type AuthErrorCode } from "@/lib/validation/auth";
import { toast } from "sonner";

export type Errors<K extends string> = Partial<Record<K, AuthErrorCode>>;

/** First Zod issue per field, as an error code. */
export function collect<K extends string>(issues: { path: PropertyKey[]; message: string }[]): Errors<K> {
  const out: Errors<K> = {};
  for (const i of issues) {
    const k = String(i.path[0]) as K;
    if (!out[k]) out[k] = i.message as AuthErrorCode;
  }
  return out;
}

export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="flex items-start gap-2 rounded-2xl border border-rose-400/25 bg-rose-400/[0.08] px-4 py-3 text-[13px] text-rose-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Read named inputs straight from the form. */
export function fromForm<K extends string>(form: HTMLFormElement, names: Record<K, string>): Record<K, string> {
  const fd = new FormData(form);
  return Object.fromEntries(Object.entries(names).map(([k, n]) => [k, String(fd.get(n as string) ?? "")])) as Record<K, string>;
}

const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

export function RegisterForm({ next }: { next?: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState({ email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Errors<keyof typeof values>>({});
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<"emailTaken" | "tooManyRequests" | "generic" | null>(null);
  const [pending, setPending] = useState(false);

  const validate = (v = values) => {
    const r = registerSchema.safeParse(v);
    const e = r.success ? {} : collect<keyof typeof values>(r.error.issues);
    setErrors(e);
    return r;
  };

  // Always build on the latest values: autofill can change several fields in the same tick.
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
    // Source of truth = what is actually in the inputs (password managers don't always fire change events).
    const v = fromForm(e.currentTarget, { email: "email", password: "new-password", confirmPassword: "confirm-password" });
    latest.current = v;
    setValues(v);
    const r = validate(v);
    if (!r.success) return;
    setPending(true);
    setFormError(null);
    const { email, password } = r.data;
    const { error } = await signUp.email({ email, password, name: nameFromEmail(email), locale: lang });
    if (error) {
      setPending(false);
      if (error.status === 429) setFormError("tooManyRequests");
      else if (error.code?.startsWith("USER_ALREADY_EXISTS") || error.status === 422) setFormError("emailTaken");
      else setFormError("generic");
      return;
    }
    toast.success(fmt(t.toast.welcome, { name: nameFromEmail(email).split(" ")[0]! }));
    router.replace(next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding");
    router.refresh();
  };

  const err = (k: keyof typeof values) => (errors[k] ? t.auth.errors[errors[k]!] : null);

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormAlert>
        {formError === "emailTaken" ? (
          <>
            {t.auth.errors.emailTaken}{" "}
            <Link href={withNext("/login", next)} className="font-semibold text-lavender underline-offset-4 hover:underline">
              {t.auth.loginLink} →
            </Link>
          </>
        ) : formError ? (
          t.auth.errors[formError]
        ) : null}
      </FormAlert>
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
        value={values.email}
        onChange={update("email")}
        error={err("email")}
        autoFocus
      />
      <PasswordField
        label={t.auth.password}
        name="new-password"
        autoComplete="new-password"
        placeholder={t.auth.passwordPlaceholder}
        value={values.password}
        onChange={update("password")}
        error={err("password")}
        hint={<StrengthMeter password={values.password} />}
      />
      <PasswordField
        label={t.auth.confirmPassword}
        name="confirm-password"
        autoComplete="new-password"
        placeholder={t.auth.confirmPlaceholder}
        value={values.confirmPassword}
        onChange={update("confirmPassword")}
        error={err("confirmPassword")}
      />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <><Loader2 className="animate-spin" /> {t.auth.creating}</> : <>{t.auth.createAccount} <ArrowRight /></>}
      </Button>
      <p className="text-center text-[11.5px] leading-relaxed text-muted-2">{t.auth.terms}</p>
      <p className="border-t border-white/[0.07] pt-4 text-center text-sm text-muted">
        {t.auth.haveAccount}{" "}
        <Link href={withNext("/login", next)} className="font-semibold text-lavender underline-offset-4 hover:underline">
          {t.auth.loginLink}
        </Link>
      </p>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Errors<keyof typeof values>>({});
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<"invalidCredentials" | "tooManyRequests" | "banned" | "badCode" | null>(null);
  const [pending, setPending] = useState(false);
  // Second step for accounts with two-factor auth (admins): the password was right, now the code.
  const [twoFactor, setTwoFactor] = useState<null | "totp" | "backup">(null);
  const [code, setCode] = useState("");

  const done = (name?: string | null) => {
    toast.success(fmt(t.toast.welcomeBack, { name: name?.split(" ")[0] ?? "" }));
    router.replace(safeNext(next));
    router.refresh();
  };

  const verify = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const c = code.trim();
    if (!c) return setFormError("badCode");
    setPending(true);
    setFormError(null);
    const { data, error } =
      twoFactor === "backup" ? await authClient.twoFactor.verifyBackupCode({ code: c }) : await authClient.twoFactor.verifyTotp({ code: c });
    if (error) {
      setPending(false);
      setFormError(error.status === 429 ? "tooManyRequests" : "badCode");
      return;
    }
    done((data as { user?: { name?: string } } | null)?.user?.name);
  };

  const validate = (v = values) => {
    const r = loginSchema.safeParse(v);
    const e = r.success ? {} : collect<keyof typeof values>(r.error.issues);
    setErrors(e);
    return r;
  };

  // Always build on the latest values: autofill can change several fields in the same tick.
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
    const v = fromForm(e.currentTarget, { email: "email", password: "password" });
    latest.current = v;
    setValues(v);
    const r = validate(v);
    if (!r.success) return;
    setPending(true);
    setFormError(null);
    const { data, error } = await signIn.email({ email: r.data.email, password: r.data.password });
    if (error) {
      setPending(false);
      // Never reveal whether the email exists. A ban is only reported after the right password.
      setFormError(error.status === 429 ? "tooManyRequests" : error.code === "BANNED_USER" ? "banned" : "invalidCredentials");
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setPending(false);
      setTwoFactor("totp");
      return;
    }
    done(data && "user" in data ? data.user.name : null);
  };

  const err = (k: keyof typeof values) => (errors[k] ? t.auth.errors[errors[k]!] : null);

  if (twoFactor) {
    const backup = twoFactor === "backup";
    return (
      <form onSubmit={verify} noValidate className="space-y-4" data-testid="two-factor-form">
        <FormAlert>{formError ? t.auth.errors[formError] : null}</FormAlert>
        <p className="text-sm text-muted">{backup ? t.auth.backupHint : t.auth.totpHint}</p>
        <TextField
          key={twoFactor}
          label={backup ? t.auth.backupLabel : t.auth.totpLabel}
          name="code"
          autoComplete="one-time-code"
          inputMode={backup ? "text" : "numeric"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={backup ? 32 : 6}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setFormError(null);
          }}
          autoFocus
        />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <><Loader2 className="animate-spin" /> {t.auth.verifying}</> : <>{t.auth.verify} <ArrowRight /></>}
        </Button>
        <button
          type="button"
          className="w-full text-center text-[12.5px] font-medium text-lavender underline-offset-4 hover:underline"
          onClick={() => {
            setTwoFactor(backup ? "totp" : "backup");
            setCode("");
            setFormError(null);
          }}
        >
          {backup ? t.auth.useTotp : t.auth.useBackup}
        </button>
      </form>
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
        value={values.email}
        onChange={update("email")}
        error={err("email")}
        autoFocus
      />
      <PasswordField
        label={t.auth.password}
        name="password"
        autoComplete="current-password"
        placeholder={t.auth.loginPasswordPlaceholder}
        value={values.password}
        onChange={update("password")}
        error={err("password")}
      />
      <p className="-mt-1 text-right">
        <Link href="/forgot-password" className="text-[12.5px] font-medium text-lavender underline-offset-4 hover:underline">
          {t.auth.forgotLink}
        </Link>
      </p>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <><Loader2 className="animate-spin" /> {t.auth.loggingIn}</> : <>{t.auth.login} <ArrowRight /></>}
      </Button>
      {/* Later: social sign-in buttons go here. */}
      <p className="border-t border-white/[0.07] pt-4 text-center text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href={withNext("/register", next)} className="font-semibold text-lavender underline-offset-4 hover:underline">
          {t.auth.registerLink}
        </Link>
      </p>
    </form>
  );
}
