import { expect, test, type Locator, type Page } from "@playwright/test";
import { CITY_PHOTOS } from "../../lib/geo/photos";
import { completeBasics, newUser, pickArrival, pickCombo, register, skipStep } from "./helpers";

/**
 * §4 (brief scenarios 5 + 6):
 *  - Onboarding with Riga, Latvia → the profile cover is Riga's photo, Latvia's, or the gradient. Never Istanbul.
 *  - Cities missing from the list can be typed ("Use “…”") and are stored.
 *  - Dropdown lists scroll with the mouse wheel (and the page behind them doesn't).
 */
async function finishWithSkips(page: Page) {
  await skipStep(page);
  await skipStep(page);
  await skipStep(page);
  await page.waitForURL(/\/profile\//);
}

test("Riga, Latvia → the cover is never Istanbul", async ({ page }, info) => {
  const U = newUser("riga");
  await register(page, U.email);
  await completeBasics(page, { name: U.name, destCountry: "Latvia", destCity: "Riga" });
  await finishWithSkips(page);

  const cover = page.locator("[data-cover]").first();
  const kind = await cover.getAttribute("data-cover");
  expect(kind).not.toContain(CITY_PHOTOS.istanbul!.src);
  if (CITY_PHOTOS.riga) expect(kind).toBe(`city:${CITY_PHOTOS.riga.src}`);
  else expect(kind === "gradient" || kind!.startsWith("country:")).toBe(true);
  // The page names the city over the cover (the gradient fallback has no other image).
  await expect(page.getByText("Riga", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Riga, Latvia")).toBeVisible();
  await page.waitForTimeout(1500); // entrance animation, for the screenshot only
  await page.screenshot({ path: info.outputPath("riga-profile.png") });
});

test("a city that isn't in the list can be typed", async ({ page }) => {
  const U = newUser("other");
  await register(page, U.email);
  await page.getByLabel("Full name").fill(U.name);
  await page.getByRole("button", { name: "Male", exact: true }).click();
  // Accent-free search finds "Bakı" / "Baku".
  await pickCombo(page, "Home country", "azerb", /Azerbaijan/);
  await pickCombo(page, "Home city", "baki", /Baku/);
  await page.getByRole("button", { name: "Continue" }).click();

  await pickCombo(page, "Destination country", "Latvia");
  await pickCombo(page, "Destination city", "Ventspils", undefined, true); // not in the dataset
  await pickCombo(page, "Target university", "Ventspils University of Applied Sciences", undefined, true);
  await pickArrival(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("You're on Nestara now")).toBeVisible();
  await finishWithSkips(page);

  await expect(page.getByText("Ventspils, Latvia")).toBeVisible();
  // No photo for an unknown city: Latvia's photo or the gradient, never another city.
  const kind = await page.locator("[data-cover]").first().getAttribute("data-cover");
  expect(kind === "gradient" || kind!.startsWith("country:")).toBe(true);
});

async function wheelScrolls(page: Page, list: Locator) {
  await expect(list).toBeVisible();
  const before = await list.evaluate((el) => el.scrollTop);
  const pageBefore = await page.evaluate(() => window.scrollY);
  const box = (await list.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageBefore);
}

test("dropdown lists scroll with the mouse wheel", async ({ page }) => {
  const U = newUser("wheel");
  await register(page, U.email);

  // Country list (44 countries) in onboarding.
  await page.getByLabel("Home country", { exact: true }).click();
  await wheelScrolls(page, page.locator("[cmdk-list]"));
  await page.keyboard.press("Escape");

  // City list for Azerbaijan (20 cities).
  await pickCombo(page, "Home country", "Azerbaijan");
  await page.getByLabel("Home city", { exact: true }).click();
  await wheelScrolls(page, page.locator("[cmdk-list]"));
  await page.screenshot({ path: test.info().outputPath("city-combobox.png") });
  await page.keyboard.press("Escape");

  // A Radix Select list (Roommates sort) and the Explore destination filter.
  await page.goto("/explore");
  await page.getByLabel("Destination", { exact: true }).click();
  const list = page.locator("[cmdk-list]");
  if (await list.evaluate((el) => el.scrollHeight > el.clientHeight)) await wheelScrolls(page, list);
  await page.keyboard.press("Escape");

  await page.goto("/roommates");
  await page.locator("aside").getByLabel("City", { exact: true }).click();
  const cities = page.locator("[cmdk-list]");
  if (await cities.evaluate((el) => el.scrollHeight > el.clientHeight)) await wheelScrolls(page, cities);
});
