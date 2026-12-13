import type { Metadata } from "next";
import { getPeopleTeaser } from "@/lib/queries/landing";
import { LoginPage } from "@/components/auth/auth-pages";
import { safeNext } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Log in · Nestara" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginPage next={next ? safeNext(next) : undefined} people={await getPeopleTeaser()} />;
}
