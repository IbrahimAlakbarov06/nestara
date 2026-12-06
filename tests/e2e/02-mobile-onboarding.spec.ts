import { expect, test, type Page } from "@playwright/test";
import { completeBasics, newUser, register, skipStep } from "./helpers";

/** §1 at 375px: onboarding, the completeness meter and the Roommates CTA fit a phone screen. */
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("onboarding + meter on a 375px phone", async ({ page }, info) => {
  const C = newUser("c");
  await register(page, C.email);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath("1-onboarding-basics.png"), fullPage: true });

  await completeBasics(page, { name: C.name, gender: "Prefer not to say" });
  await noHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath("2-onboarding-optional.png"), fullPage: true });
  await skipStep(page);
  await skipStep(page);
  await skipStep(page);
  await page.waitForURL(/\/profile\//);

  await page.goto("/account");
  await expect(page.getByText("Profile 40% complete")).toBeVisible();
  await noHorizontalOverflow(page);

  await page.goto("/roommates");
  await expect(page.getByText("Add your roommate preferences to appear here")).toBeVisible();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath("3-roommates-cta.png") });

  // The mobile menu shows the meter with links to the missing sections.
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "Add roommate preferences" })).toBeVisible();
  await page.waitForTimeout(700); // let the sheet finish sliding in before the screenshot
  await page.screenshot({ path: info.outputPath("4-mobile-menu.png") });
});
