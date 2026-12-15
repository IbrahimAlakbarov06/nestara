import "server-only";
import { OnboardingRequiredError, UnauthorizedError } from "@/lib/session";
import { AdminRequiredError } from "@/lib/admin/guard";

export type ActionError = "unauthorized" | "onboarding" | "invalid" | "forbidden" | "notFound" | "full" | "rateLimited" | "error";
/**
 * Success data must never be `null`: the client (useServerAction) uses null for "failed".
 * Actions with nothing to return use `ok(true)`.
 */
export type ActionResult<T = true> = { ok: true; data: T } | { ok: false; error: ActionError; fieldErrors?: Record<string, string> };

export const ok = <T extends NonNullable<unknown>>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (error: ActionError, fieldErrors?: Record<string, string>): ActionResult<never> => ({ ok: false, error, fieldErrors });

/** Wrap a Server Action body: maps a missing session to `unauthorized`, missing basics to `onboarding`, and hides internal errors. */
export async function run<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UnauthorizedError) return fail("unauthorized");
    if (e instanceof OnboardingRequiredError) return fail("onboarding");
    // Not an admin (or no 2FA yet): the admin area doesn't exist for this caller.
    if (e instanceof AdminRequiredError) return fail("notFound");
    console.error("[action]", e instanceof Error ? e.message : e);
    return fail("error");
  }
}
