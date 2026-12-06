import "server-only";
import { OnboardingRequiredError, UnauthorizedError } from "@/lib/session";

export type ActionError = "unauthorized" | "onboarding" | "invalid" | "forbidden" | "notFound" | "full" | "error";
export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: ActionError; fieldErrors?: Record<string, string> };

export const ok = <T,>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: ActionError, fieldErrors?: Record<string, string>): ActionResult<never> => ({ ok: false, error, fieldErrors });

/** Wrap a Server Action body: maps a missing session to `unauthorized`, missing basics to `onboarding`, and hides internal errors. */
export async function run<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UnauthorizedError) return fail("unauthorized");
    if (e instanceof OnboardingRequiredError) return fail("onboarding");
    console.error("[action]", e instanceof Error ? e.message : e);
    return fail("error");
  }
}
