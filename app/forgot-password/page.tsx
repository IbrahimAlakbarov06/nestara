import type { Metadata } from "next";
import { getPeopleTeaser } from "@/lib/queries/landing";
import { ForgotPasswordPage } from "@/components/auth/auth-pages";

export const metadata: Metadata = { title: "Forgot password · Nestara" };

export default async function ForgotPassword() {
  return <ForgotPasswordPage people={await getPeopleTeaser()} />;
}
