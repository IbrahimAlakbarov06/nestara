import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Current session (or null) for Server Components, Server Actions and Route Handlers. Deduped per request. */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export class UnauthorizedError extends Error {
  constructor() {
    super("UNAUTHORIZED");
    this.name = "UnauthorizedError";
  }
}

/**
 * Pages: redirect to /login?next=<path> when signed out.
 * Server Actions: pass `{ throw: true }` to throw UnauthorizedError instead (the client shows the auth prompt).
 */
export async function requireUser(opts: { next?: string; throw?: boolean } = {}) {
  const session = await getSession();
  if (!session) {
    if (opts.throw) throw new UnauthorizedError();
    redirect(`/login${opts.next ? `?next=${encodeURIComponent(opts.next)}` : ""}`);
  }
  return session;
}

/** Thrown by Server Actions when the viewer hasn't saved the required basics yet (→ /onboarding). */
export class OnboardingRequiredError extends Error {
  constructor() {
    super("ONBOARDING_REQUIRED");
    this.name = "OnboardingRequiredError";
  }
}
