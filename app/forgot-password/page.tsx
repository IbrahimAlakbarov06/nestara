import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/components/auth/auth-pages";

export const metadata: Metadata = { title: "Forgot password · Nestara" };

export default function ForgotPassword() {
  return <ForgotPasswordPage />;
}
