import { expect, test, type Page } from "@playwright/test";
import { completeBasics, newUser, register, skipStep } from "./helpers";

/** §8 quality bar: no console errors or uncaught exceptions in the browser on the main pages. */
function watch(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${page.url()} → ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`${page.url()} → uncaught: ${e.message}`));
  return errors;
}

async function visit(page: Page, paths: string[]) {
  for (const p of paths) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    // Scroll through so lazy images and in-view animations run too.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
    });
  }
}

const PUBLIC = [
  "/",
  "/explore",
  "/roommates",
  "/study-buddy",
  "/study-buddy?tab=partners",
  "/study-buddy/g-ielts-7",
  "/community",
  "/about",
  "/profile/aylin-karimova",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password?error=INVALID_TOKEN",
];

test("guest pages log no console errors", async ({ page }) => {
  const errors = watch(page);
  await visit(page, PUBLIC);
  expect(errors).toEqual([]);
});

test("signed-in pages log no console errors", async ({ page }) => {
  const errors = watch(page);
  const U = newUser("console");
  await register(page, U.email);
  await completeBasics(page, { name: U.name });
  await skipStep(page);
  await skipStep(page);
  await skipStep(page);
  await page.waitForURL(/\/profile\//);
  await visit(page, ["/account", "/messages", "/onboarding", "/study-buddy?tab=mine", "/study-buddy/new", "/explore", "/study-buddy/g-ielts-7"]);
  expect(errors).toEqual([]);
});
