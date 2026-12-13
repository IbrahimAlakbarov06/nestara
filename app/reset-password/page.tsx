import type { Metadata } from "next";
import { getPeopleTeaser } from "@/lib/queries/landing";
import { ResetPasswordPage } from "@/components/auth/auth-pages";

export const metadata: Metadata = { title: "Choose a new password · Nestara", referrer: "no-referrer" };

/**
 * Landing page of the emailed link. Better Auth's /api/auth/reset-password/:token checks the token
 * and redirects here with ?token=… (valid) or ?error=INVALID_TOKEN (expired / used / unknown).
 */
export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(token);
  return <ResetPasswordPage token={valid ? token : null} invalid={!!error || !valid} people={await getPeopleTeaser()} />;
}
