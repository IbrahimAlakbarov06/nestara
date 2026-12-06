"use client";

import { AuthShell } from "./auth-shell";
import { LoginForm, RegisterForm } from "./auth-forms";
import { ForgotPasswordForm, ResetPasswordForm } from "./password-reset-forms";
import { useI18n } from "@/lib/i18n";

export function RegisterPage({ next }: { next?: string }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.registerEyebrow} title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}>
      <RegisterForm next={next} />
    </AuthShell>
  );
}

export function LoginPage({ next }: { next?: string }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.loginEyebrow} title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <LoginForm next={next} />
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.forgotEyebrow} title={t.auth.forgotTitle} subtitle={t.auth.forgotSubtitle}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export function ResetPasswordPage({ token, invalid }: { token: string | null; invalid: boolean }) {
  const { t } = useI18n();
  return (
    <AuthShell eyebrow={t.auth.resetEyebrow} title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <ResetPasswordForm token={token} invalid={invalid} />
    </AuthShell>
  );
}
