import type { Metadata } from "next";
import { getPeopleTeaser } from "@/lib/queries/landing";
import { RegisterPage } from "@/components/auth/auth-pages";
import { safeNext } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Create your account · Nestara" };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <RegisterPage next={next ? safeNext(next) : undefined} people={await getPeopleTeaser()} />;
}
