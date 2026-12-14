import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, BLOB_DIR, OUTBOX, PORT, testDatabaseUrl } from "./tests/e2e/env";

const db = testDatabaseUrl();
// E2E_REUSE_BUILD=1 skips `next build` when .next-e2e exists (only when no source changed since that build).
const reuse = process.env.E2E_REUSE_BUILD === "1" && existsSync(".next-e2e/BUILD_ID");

/**
 * e2e against a local production build on the TEST database (never the shared one).
 *   npm run test:e2e
 */
export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000, // per test; a hang fails fast instead of blocking the run
  // Whole run. The full suite needs ~11 min: E2E_GLOBAL_TIMEOUT_MIN=20 npm run test:e2e
  globalTimeout: Number(process.env.E2E_GLOBAL_TIMEOUT_MIN ?? 10) * 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: reuse ? `npx next start -p ${PORT}` : `npx next build && npx next start -p ${PORT}`,
    url: BASE_URL,
    timeout: 300_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      DATABASE_URL: db,
      DATABASE_URL_UNPOOLED: db,
      BETTER_AUTH_URL: BASE_URL,
      NEXT_DIST_DIR: ".next-e2e",
      E2E: "1",
      E2E_OUTBOX: OUTBOX,
      E2E_BLOB_DIR: BLOB_DIR, // photos go to a local folder, never the real Blob store
    },
  },
});
