import { expect, test } from "@playwright/test";
import { completeBasics, findInExplore, login, newUser, register, skipOptional, skipStep } from "./helpers";

/**
 * §1 acceptance:
 *  1. Register A → required basics → skip the extras → A appears in Explore.
 *  2. Register B with a full profile → B finds A, connects, A accepts, B messages A.
 */
test.describe.configure({ mode: "serial" });

const A = newUser("a");
const B = newUser("b");

test("A: basics only, extras skipped → listed in Explore", async ({ page }) => {
  await register(page, A.email);

  // Without the basics, protected pages send you back to onboarding.
  await page.goto("/account");
  await expect(page).toHaveURL(/\/onboarding\?next=%2Faccount/);

  await completeBasics(page, { name: A.name, gender: "Female" });
  await skipOptional(page); // photo, interests & bio, roommate, study → finish
  // Onboarding was opened from /account, so it returns there (?next=), no longer redirected.
  await page.waitForURL(/\/account$/);

  // Listed for others (checked with a fresh, signed-out context below) and the meter shows 40%.
  await expect(page.getByText("Profile 40% complete")).toBeVisible();

  // Not on Roommates/Study partners yet → the CTA invites to add those sections.
  await page.goto("/roommates");
  await expect(page.getByText("Add your roommate preferences to appear here")).toBeVisible();
});

test("a guest can find A in Explore", async ({ browser }) => {
  const guest = await browser.newPage();
  const link = await findInExplore(guest, A.name);
  await link.click();
  await expect(guest.getByRole("heading", { name: A.name })).toBeVisible();
  await guest.close();
});

test("B: full profile → finds A, connects, messages", async ({ browser }) => {
  const b = await (await browser.newContext()).newPage();
  await register(b, B.email);
  await completeBasics(b, { name: B.name, gender: "Male", destCity: "Riga", destCountry: "Latvia" });
  await expect(b.getByTestId("photo-picker")).toBeVisible();
  await skipStep(b); // photo

  // Interests & bio (wait for each step's own content: steps animate in and out)
  await expect(b.getByPlaceholder(/What are you studying/)).toBeVisible();
  await b.getByRole("button", { name: "Football" }).click();
  await b.getByPlaceholder(/What are you studying/).fill("Moving to Riga for my masters.");
  await b.getByRole("button", { name: "Continue" }).click();
  // Roommate
  await expect(b.getByText("Looking for a roommate?")).toBeVisible();
  await b.getByRole("button", { name: "Yes" }).click();
  await expect(b.getByText("Accommodation type")).toBeVisible();
  await b.getByRole("button", { name: "Continue" }).click();
  // Study
  await expect(b.getByText("Preparing for an exam?")).toBeVisible();
  await b.getByRole("button", { name: "Yes" }).click();
  await b.getByLabel("Target score").fill("7.5");
  await b.getByRole("button", { name: "Finish" }).click();
  await b.waitForURL(/\/profile\//);
  const bProfileUrl = b.url();

  await b.goto("/account");
  await expect(b.getByText("Your profile is complete")).toBeVisible();

  // B finds A and sends a request.
  const link = await findInExplore(b, A.name);
  await link.click();
  await b.getByRole("button", { name: "Connect" }).click();
  await expect(b.getByRole("button", { name: "Requested" })).toBeVisible();
  const aProfileUrl = b.url();

  // A accepts (from B's profile page).
  const a = await (await browser.newContext()).newPage();
  await login(a, A.email);
  await a.goto(bProfileUrl);
  await a.getByRole("button", { name: "Accept" }).click();
  await expect(a.getByRole("button", { name: "Message" })).toBeVisible();

  // B messages A.
  await b.goto(aProfileUrl);
  await b.getByRole("button", { name: "Message" }).click();
  await b.waitForURL(/\/messages\?c=/);
  const text = `Hi from B ${Date.now()}`;
  await b.getByPlaceholder(/message/i).fill(text);
  await b.getByRole("button", { name: "Send" }).click();
  await expect(b.getByText(text).last()).toBeVisible(); // inbox preview + bubble

  // A receives it.
  await a.goto("/messages");
  await a.getByText(B.name).first().click();
  await expect(a.getByText(text).last()).toBeVisible({ timeout: 15_000 });
});
