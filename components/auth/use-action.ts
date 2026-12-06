"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useRequireAuth, type AuthReason } from "./auth-prompt";

type Result<T> = { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Await a Server Action result with app-wide handling:
 *  - "unauthorized" (session expired) → refresh + auth prompt
 *  - "onboarding" (required basics missing) → /onboarding
 *  - "full" → friendly toast; anything else → generic error toast
 * Returns the data, or null on failure (callers roll back optimistic UI).
 */
export function useServerAction() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const requireAuth = useRequireAuth();
  return useCallback(
    async <T,>(promise: Promise<Result<T>>, reason?: AuthReason): Promise<T | null> => {
      let r: Result<T>;
      try {
        r = await promise;
      } catch {
        toast.error(t.toast.error);
        return null;
      }
      if (r.ok) return r.data;
      if (r.error === "unauthorized") {
        router.refresh();
        requireAuth.prompt(reason ?? { kind: "generic" });
      } else if (r.error === "onboarding") {
        toast.message(t.toast.finishBasics);
        if (pathname !== "/onboarding") router.push(`/onboarding?next=${encodeURIComponent(pathname)}`);
      } else if (r.error === "full") toast.message(t.toast.groupFull);
      else if (r.error === "forbidden" && reason?.kind === "message") toast.message(t.toast.notConnected);
      else if (r.error !== "invalid") toast.error(t.toast.error);
      return null;
    },
    [t, router, pathname, requireAuth]
  );
}
