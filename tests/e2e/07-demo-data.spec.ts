import { expect, test } from "@playwright/test";
import { BASE_URL } from "./env";
import { completeBasics, newUser, register, skipStep } from "./helpers";

/**
 * §7: demo rows carry is_demo; real users come before demo students; SHOW_DEMO_DATA=false hides
 * demo profiles, groups and posts everywhere (lists, pages, direct links).
 * The local e2e build lets a cookie flip the flag per browser (ignored on Vercel).
 */
const DEMO_STUDENT = "Aylin Karimova";
const DEMO_GROUP = "IELTS 7.5+ Speaking Club";
const DEMO_POST = "Anmeldung without a lease";

test("real users are listed before demo students", async ({ page }) => {
  const R = newUser("real");
  await register(page, R.email);
  await completeBasics(page, { name: R.name });
  await skipStep(page);
  await skipStep(page);
  await skipStep(page);
  await page.waitForURL(/\/profile\//);

  await page.goto("/explore");
  const names = await page.locator("article h3").allInnerTexts();
  const real = names.findIndex((n) => n.includes(R.name));
  const demo = names.findIndex((n) => n.includes(DEMO_STUDENT));
  expect(real).toBeGreaterThanOrEqual(0);
  expect(demo).toBeGreaterThan(real);
});

test("SHOW_DEMO_DATA on (default): demo rows are visible", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.getByRole("heading", { name: DEMO_STUDENT })).toBeVisible();
  await page.goto("/study-buddy");
  await expect(page.getByTestId("group-card").filter({ hasText: DEMO_GROUP })).toBeVisible();
  expect((await page.goto("/profile/aylin-karimova"))?.status()).toBe(200);
});

test.describe("SHOW_DEMO_DATA off", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: "nestara-e2e-demo", value: "hide", url: BASE_URL }]);
  });

  test("demo students, groups and posts are hidden everywhere", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.locator("article").first()).toBeVisible(); // real students are still there
    await expect(page.getByRole("heading", { name: DEMO_STUDENT })).toHaveCount(0);

    await page.goto("/roommates");
    await expect(page.getByRole("heading", { name: new RegExp(DEMO_STUDENT) })).toHaveCount(0);

    await page.goto("/study-buddy");
    await expect(page.getByTestId("group-card").filter({ hasText: DEMO_GROUP })).toHaveCount(0);
    await page.goto("/study-buddy?tab=partners");
    await expect(page.getByText(DEMO_STUDENT)).toHaveCount(0);

    await page.goto("/community");
    await expect(page.getByText(DEMO_POST)).toHaveCount(0);

    // Direct links too.
    expect((await page.goto("/profile/aylin-karimova"))?.status()).toBe(404);
    expect((await page.goto("/study-buddy/g-ielts-7"))?.status()).toBe(404);
  });
});
