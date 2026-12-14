import { expect, test } from "@playwright/test";
import { completeBasics, filterChip, newUser, register, roommateCard, roommateOnly, skipStep } from "./helpers";
import type { Browser } from "@playwright/test";

/**
 * §2: gender in roommate matching.
 *  - "Same gender only" makes Roommates start filtered to your gender.
 *  - A gender filter never includes "prefer not to say".
 *  - Someone who only wants a same-gender roommate isn't shown to other genders.
 *  - Gender shows on roommate cards and the profile page, never on Explore cards.
 */
test.describe.configure({ mode: "serial" });

const P = newUser("p"); // prefer not to say, open to anyone
const F = newUser("f"); // female, same gender only
const M = newUser("m"); // male, any gender
const W = newUser("w"); // female, any gender
const N = newUser("n"); // male, any gender (someone for M to find)

async function roommate(browser: Browser, u: { email: string; name: string }, gender: "Female" | "Male", pref: "Same gender only" | "Any gender") {
  const page = await (await browser.newContext()).newPage();
  await register(page, u.email);
  await completeBasics(page, { name: u.name, gender });
  await roommateOnly(page, pref);
  await page.context().close();
}

test("P: 'prefer not to say' can't pick 'Same gender only'", async ({ page }) => {
  await register(page, P.email);
  await completeBasics(page, { name: P.name, gender: "Prefer not to say" });
  await skipStep(page); // photo
  await skipStep(page); // interests
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByText("Pick female or male under “About you”")).toBeVisible();
  await page.getByRole("button", { name: "Same gender only", exact: true }).click(); // disabled: no effect
  await expect(page.getByRole("button", { name: "Any gender", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Preparing for an exam?")).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await page.waitForURL(/\/profile\//);
  // No gender label for "prefer not to say".
  await expect(page.getByText("Prefer not to say")).toHaveCount(0);
});

test("W and N: two more roommates (female + male, open to anyone)", async ({ browser }) => {
  test.setTimeout(90_000); // two users sign up and onboard
  await roommate(browser, W, "Female", "Any gender");
  await roommate(browser, N, "Male", "Any gender");
});

test("F: same gender only → Roommates defaults to Female, P and men excluded", async ({ page }) => {
  await register(page, F.email);
  await completeBasics(page, { name: F.name, gender: "Female" });
  await roommateOnly(page, "Same gender only");
  await expect(page.getByText("Female", { exact: true })).toBeVisible(); // profile gender tag
  await expect(page.getByText("Same gender only")).toBeVisible(); // roommate preference

  await page.goto("/roommates");
  await expect(filterChip(page, "Female")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Showing female students, as in your roommate preferences.").first()).toBeVisible();
  await expect(roommateCard(page, W.name)).toBeVisible();
  await expect(roommateCard(page, N.name)).toHaveCount(0);
  await expect(roommateCard(page, P.name)).toHaveCount(0); // prefer-not-to-say is never in a gender-filtered list

  // Switching to Any shows everyone again, including P.
  await filterChip(page, "Any").click();
  await expect(roommateCard(page, N.name)).toBeVisible();
  await expect(roommateCard(page, P.name)).toBeVisible();
});

test("M: women who want a same-gender roommate are hidden; Male filter works", async ({ page }) => {
  await register(page, M.email);
  await completeBasics(page, { name: M.name, gender: "Male" });
  await roommateOnly(page, "Any gender");

  await page.goto("/roommates");
  await expect(filterChip(page, "Any")).toHaveAttribute("aria-pressed", "true");
  await expect(roommateCard(page, W.name)).toBeVisible(); // female, open to anyone
  await expect(roommateCard(page, F.name)).toHaveCount(0); // female, same gender only

  await filterChip(page, "Male").click();
  await expect(roommateCard(page, N.name)).toBeVisible();
  await expect(roommateCard(page, W.name)).toHaveCount(0);
  await expect(roommateCard(page, P.name)).toHaveCount(0);
});

test("gender is not shown on Explore cards", async ({ page }) => {
  await page.goto("/explore");
  await page.getByPlaceholder(/search/i).fill(F.name);
  await expect(page.getByRole("heading", { name: new RegExp(F.name) })).toBeVisible();
  await expect(page.locator("main").getByText("Female", { exact: true })).toHaveCount(0);
});

test.describe("375px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("gender chips fit in the Roommates filter sheet", async ({ page }, info) => {
    await page.goto("/roommates");
    await page.getByRole("button", { name: /Filters/ }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: "Female", exact: true }).click();
    await expect(sheet.getByRole("button", { name: "Female", exact: true })).toHaveAttribute("aria-pressed", "true");
    // The arrival month picker opens on top of the sheet and is usable there.
    await sheet.getByRole("button", { name: "Arrival" }).click();
    const year = String(new Date().getFullYear() + 1);
    await page.getByRole("radio", { name: year }).click();
    await page.getByRole("button", { name: `Sep ${year}` }).click();
    await expect(sheet.getByRole("button", { name: "Arrival" })).toContainText(`Sep ${year}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.waitForTimeout(600); // sheet animation, for the screenshot only
    await page.screenshot({ path: info.outputPath("roommates-filters-375.png") });
  });
});
