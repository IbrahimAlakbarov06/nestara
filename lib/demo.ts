import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { eq, type AnyColumn, type SQL } from "drizzle-orm";
import { env } from "@/lib/env";

/** Local e2e build only (ignored on Vercel): lets a test view the site with demo data hidden. */
export const E2E_DEMO_COOKIE = "nestara-e2e-demo";

/**
 * Whether seeded demo rows (profiles, groups, posts) are shown — SHOW_DEMO_DATA, read per
 * request, so it can be switched in Vercel without a rebuild.
 */
export const showDemoData = cache(async (): Promise<boolean> => {
  if (process.env.E2E === "1" && !process.env.VERCEL) {
    try {
      const v = (await cookies()).get(E2E_DEMO_COOKIE)?.value;
      if (v === "hide") return false;
      if (v === "show") return true;
    } catch {
      // outside a request (scripts)
    }
  }
  return env.SHOW_DEMO_DATA;
});

/** `where` fragment for an is_demo column: nothing when demo data is shown, `is_demo = false` otherwise. */
export async function demoFilter(isDemo: AnyColumn): Promise<SQL | undefined> {
  return (await showDemoData()) ? undefined : eq(isDemo, false);
}
