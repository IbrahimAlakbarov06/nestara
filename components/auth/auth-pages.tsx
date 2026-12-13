"use client";

import { AuthShell } from "./auth-shell";
import { LoginForm, RegisterForm } from "./auth-forms";
import { ForgotPasswordForm, ResetPasswordForm } from "./password-reset-forms";
import { useI18n } from "@/lib/i18n";
import type { PeopleTeaser } from "@/lib/queries/landing";

export function RegisterPage({ next, people }: { next?: string; people: PeopleTeaser }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.registerEyebrow} title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle} people={people}>
      <RegisterForm next={next} />
    </AuthShell>
  );
}

export function LoginPage({ next, people }: { next?: string; people: PeopleTeaser }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.loginEyebrow} title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle} people={people}>
      <LoginForm next={next} />
    </AuthShell>
  );
}

export function ForgotPasswordPage({ people }: { people: PeopleTeaser }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.forgotEyebrow} title={t.auth.forgotTitle} subtitle={t.auth.forgotSubtitle} people={people}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export function ResetPasswordPage({ token, invalid, people }: { token: string | null; invalid: boolean; people: PeopleTeaser }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.resetEyebrow} title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle} people={people}>
      <ResetPasswordForm token={token} invalid={invalid} />
    </AuthShell>
  );
}
