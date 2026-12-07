import { defineConfig, devices } from "@playwright/test";

/**
 * Read-only smoke test against a deployed site (default: production).
 *   npm run test:smoke                      # https://nestara-seven.vercel.app
 *   SMOKE_URL=https://<preview> npm run test:smoke
 * Never signs up, posts or changes anything: production shares its database with development.
 */
export default defineConfig({
  testDir: "./tests/smoke",
  timeout: 45_000,
  retries: 1,
  reporter: [["list"]],
  use: { baseURL: process.env.SMOKE_URL ?? "https://nestara-seven.vercel.app", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
