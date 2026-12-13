import { expect, test, type Page } from "@playwright/test";
import { CITY_PHOTOS } from "../../lib/geo/photos";

/** Read-only checks of the deployed site. No sign-ups, no writes. */
function consoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()} → ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${page.url()} → uncaught: ${e.message}`));
  return errors;
}

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

test("main pages load without errors", async ({ page }) => {
  const errors = consoleErrors(page);
  for (const path of ["/", "/explore", "/roommates", "/study-buddy", "/study-buddy?tab=partners", "/community", "/about", "/login", "/register", "/forgot-password"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await noOverflow(page);
  }
  expect(errors).toEqual([]);
});

test("§1/§4: Explore lists real students (or the empty state); place filters are searchable", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.locator("article").first().or(page.getByTestId("explore-empty"))).toBeVisible();
  await page.getByLabel("Destination", { exact: true }).click();
  await expect(page.locator("[cmdk-list]")).toBeVisible();
});

test("§3: login links to forgot password; bad reset links get the friendly page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.goto("/api/auth/reset-password/not-a-token?callbackURL=%2Freset-password");
  await expect(page).toHaveURL(/\/reset-password\?error=INVALID_TOKEN/);
  await expect(page.getByText("This link has expired or was already used")).toBeVisible();
});

test("§6: study groups are real (or the empty state); create is protected", async ({ page }) => {
  await page.goto("/study-buddy");
  const card = page.getByTestId("group-card").first();
  await expect(card.or(page.getByTestId("study-empty"))).toBeVisible();
  if (await card.isVisible()) {
    await expect(card).toContainText(/\d+\/\d+ members/);
    await card.getByRole("link").first().click();
    await expect(page.locator("h1").first()).toBeVisible();
  }
  await page.goto("/study-buddy/new");
  await expect(page).toHaveURL(/\/login\?next=%2Fstudy-buddy%2Fnew/);
});

test("§1: no mock people or numbers on the homepage", async ({ page }) => {
  await page.goto("/");
  for (const s of ["Aylin", "Arjun", "2,400", "94%", "+38", "Neukölln", "avg. shared room"]) {
    await expect(page.locator("main").getByText(s, { exact: false }), s).toHaveCount(0);
  }
});

test("§4: a profile cover is its own city (or a gradient), never Istanbul's photo", async ({ page }) => {
  await page.goto("/explore");
  const profile = page.getByRole("link", { name: "View profile" }).first();
  test.skip(!(await profile.isVisible()), "no listed students yet");
  await profile.click();
  await page.waitForURL(/\/profile\//);
  const cover = await page.locator("[data-cover]").first().getAttribute("data-cover");
  expect(cover).not.toContain(CITY_PHOTOS.istanbul!.src);
  expect(cover).not.toContain("1524231757912-21f4fe3a7200"); // the old Istanbul fallback
});

test("§5: dropdown lists scroll with the mouse wheel", async ({ page, isMobile }) => {
  test.skip(isMobile, "mouse wheel is desktop-only");
  await page.goto("/roommates");
  await page.locator("aside").getByLabel("City", { exact: true }).click();
  const list = page.locator("[cmdk-list]");
  await expect(list).toBeVisible();
  if (await list.evaluate((el) => el.scrollHeight > el.clientHeight)) {
    const box = (await list.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const y = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
  }
});
