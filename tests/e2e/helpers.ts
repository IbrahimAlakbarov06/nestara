import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { OUTBOX, TEST_EMAIL_DOMAIN } from "./env";

export const PASSWORD = "Nestara-e2e-2027";

/** A unique test account. The name has a random tag so Explore search finds exactly this user. */
/** The page has hydrated (pollers keep the network busy, so never wait for "networkidle"). */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === "1", null, { timeout: 15_000 });
}

export function newUser(label: string) {
  const tag = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { email: `${label}-${tag}@${TEST_EMAIL_DOMAIN}`, name: `${label.toUpperCase()} Tester ${tag}` };
}

export async function register(page: Page, email: string, password = PASSWORD) {
  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL(/\/onboarding/);
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

export interface Basics {
  name: string;
  gender?: "Female" | "Male" | "Prefer not to say";
  fromCountry?: string;
  fromCity?: string;
  destCountry?: string;
  destCity?: string;
  university?: string;
}

/**
 * Pick a value in a combobox (cmdk): open it by its label, type `search`, choose the option
 * whose text matches `option` — or, with `custom`, the "Use “…”" row for a free-text value.
 */
export async function pickCombo(page: Page, label: string, search: string, option?: string | RegExp, custom = false) {
  await page.getByLabel(label, { exact: true }).click();
  const input = page.getByPlaceholder(/^(Search|Axtar)/).last();
  await input.fill(search);
  if (custom) await page.getByRole("option", { name: new RegExp(`Use “${search}”`) }).click();
  else await page.getByRole("option", { name: option ?? new RegExp(search, "i") }).first().click();
  await expect(input).toBeHidden();
}

/** Fill both required onboarding steps (About you → Where you're going). */
export async function completeBasics(page: Page, b: Basics) {
  // Step 1 is required: no "Skip" here.
  await expect(page.getByRole("button", { name: "Skip for now" })).toHaveCount(0);
  await page.getByLabel("Full name").fill(b.name);
  await page.getByRole("button", { name: b.gender ?? "Female", exact: true }).click();
  await pickCombo(page, "Home country", b.fromCountry ?? "Azerbaijan");
  await pickCombo(page, "Home city", b.fromCity ?? "Baku");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("button", { name: "Skip for now" })).toHaveCount(0);
  await pickCombo(page, "Destination country", b.destCountry ?? "Latvia");
  await pickCombo(page, "Destination city", b.destCity ?? "Riga");
  await pickCombo(page, "Target university", b.university ?? "Riga Technical", b.university ? undefined : /Riga Technical University/);
  await pickArrival(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("You're on Nestara now")).toBeVisible();
}

/** Open the MonthYearPicker and choose September of next year. */
export async function pickArrival(page: Page) {
  const year = String(new Date().getFullYear() + 1);
  await page.getByRole("button", { name: "Pick a month" }).click();
  await page.getByRole("radio", { name: year }).click();
  await page.getByRole("button", { name: `Sep ${year}` }).click();
}

/** Skip an optional step and wait until the wizard has moved on (steps animate in/out). */
/** Skip every optional onboarding step (photo, interests, roommate, study) → the wizard finishes. */
export async function skipOptional(page: Page) {
  for (let i = 0; i < 4; i++) await skipStep(page);
}

export async function skipStep(page: Page) {
  const step = page.getByText(/^Step \d of \d$/);
  const before = await step.textContent();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(step).not.toHaveText(before ?? "", { timeout: 10_000 }).catch(() => {}); // last step navigates away
}

/** Search Explore for a name and return the matching card's "View profile" link. */
export async function findInExplore(page: Page, name: string) {
  await page.goto("/explore");
  await page.getByPlaceholder(/search/i).fill(name);
  const link = page.getByRole("link", { name: "View profile" });
  await expect(link).toHaveCount(1);
  return link;
}

/**
 * From the first optional step: skip photo and interests, fill the roommate step (optionally "Same gender only"),
 * skip study → profile page.
 */
export async function roommateOnly(page: Page, genderPref: "Same gender only" | "Any gender" = "Any gender") {
  await expect(page.getByTestId("photo-picker")).toBeVisible();
  await skipStep(page);
  await expect(page.getByPlaceholder(/What are you studying/)).toBeVisible();
  await skipStep(page);
  await expect(page.getByText("Looking for a roommate?")).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await page.getByRole("button", { name: genderPref, exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Preparing for an exam?")).toBeVisible();
  await skipStep(page);
  await page.waitForURL(/\/profile\//);
}

/** Desktop Roommates sidebar chip by label. */
export const filterChip = (page: Page, name: string) => page.locator("aside").getByRole("button", { name, exact: true });
/** A roommate card by the student's name. */
export const roommateCard = (page: Page, name: string) => page.getByRole("heading", { name: new RegExp(name) });

export interface SentEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  sentAt: string;
}

/** Wait for the e2e build to "send" an email to `to` (newer than `since`). */
export async function waitForEmail(to: string, since = new Date(0)): Promise<SentEmail> {
  let found: SentEmail | null = null;
  await expect
    .poll(
      async () => {
        try {
          const m = JSON.parse(await readFile(`${OUTBOX}/${to.toLowerCase()}.json`, "utf8")) as SentEmail;
          if (new Date(m.sentAt) > since) found = m;
        } catch {}
        return !!found;
      },
      { timeout: 15_000 }
    )
    .toBe(true);
  return found!;
}

/** The first http(s) link in an email's plain-text part. */
export const linkIn = (m: SentEmail) => m.text.split("\n").find((l) => /^https?:\/\//.test(l.trim()))!.trim();

/** A signed-in user with only the required basics (every optional step skipped). Returns their profile path. */
export async function basicUser(page: Page, u: { email: string; name: string }, basics: Partial<Basics> = {}) {
  await register(page, u.email);
  await completeBasics(page, { name: u.name, ...basics });
  await skipOptional(page);
  await page.waitForURL(/\/profile\//);
  return new URL(page.url()).pathname;
}

/** Create a public IELTS group with default settings as the signed-in user. Returns the group path. */
export async function createGroup(page: Page, title: string) {
  await page.goto("/study-buddy/new");
  await page.getByLabel("Group name").fill(title);
  await page.getByLabel("What will you do together?").fill("Weekly speaking mocks with feedback after every round.");
  await page.getByRole("button", { name: "IELTS", exact: true }).click();
  await page.getByLabel("Target score").fill("7");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Evenings", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByRole("button", { name: "Create group" }).click();
  await page.waitForURL((u) => /^\/study-buddy\/[\w-]+$/.test(u.pathname) && u.pathname !== "/study-buddy/new");
  return new URL(page.url()).pathname;
}
