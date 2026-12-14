import { expect, test, type Page } from "@playwright/test";
import { basicUser, newUser, pickCombo } from "./helpers";

/**
 * Round 3 §5: one community group per destination city.
 *  - onboarding with destination Riga → member of "Riga students", listed first as "My city"
 *  - posting works in any group
 *  - changing the destination moves the auto membership; a manually joined group stays
 */
test.describe.configure({ mode: "serial" });

const R = newUser("riga");
const V = newUser("vilnius");

const sidebar = (page: Page) => page.getByTestId("community-groups").getByRole("button");
const group = (page: Page, name: string) => page.getByTestId("community-groups").getByRole("button", { name: new RegExp(name) });

test("Riga onboarding → in the Riga group, listed first as My city; can post anywhere", async ({ page }) => {
  await basicUser(page, R); // destination Riga, Latvia (helper default)
  await page.goto("/community");
  await expect(sidebar(page).nth(1)).toContainText("Riga students");
  await expect(sidebar(page).nth(1)).toContainText("My city");
  await expect(sidebar(page).nth(2)).toContainText("Moving Abroad 101");

  // Post in the Riga group (the composer defaults to the viewer's city).
  await group(page, "Riga students").click();
  await expect(page.getByText("Be the first to post in Riga")).toBeVisible();
  await page.getByRole("button", { name: "Share a question or tip with students…" }).click();
  await page.getByPlaceholder("Title").fill("Best area to live near RTU?");
  await page.getByPlaceholder("Share a question or tip with students…").fill("Looking for something walkable.");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Best area to live near RTU?")).toBeVisible();
  await page.reload();
  await group(page, "Riga students").click();
  await expect(page.getByText("Best area to live near RTU?")).toBeVisible();
});

test("changing the destination moves the city group; a manually joined group is kept", async ({ page }) => {
  // A second student heading to Vilnius makes that group visible; R joins it by hand.
  await basicUser(page, V, { destCountry: "Lithuania", destCity: "Vilnius", university: "Vilnius University" });
  await page.context().clearCookies();

  await page.goto("/login");
  await page.getByLabel("Email").fill(R.email);
  await page.getByLabel("Password", { exact: true }).fill("Nestara-e2e-2027");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/community");
  await page.getByPlaceholder("Search cities…").fill("Vil");
  await group(page, "Vilnius students").click();
  await page.getByRole("button", { name: "Join group" }).click();
  await expect(page.getByText("You joined Vilnius students")).toBeVisible();
  await page.getByPlaceholder("Search cities…").fill("");

  // Move from Riga to Warsaw on /account.
  await page.goto("/account");
  await pickCombo(page, "Destination country", "Poland");
  await pickCombo(page, "Destination city", "Warsaw");
  await pickCombo(page, "Target university", "Warsaw", /University of Warsaw/);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved").or(page.getByText("Changes saved")).first()).toBeVisible();

  await page.goto("/community");
  await expect(sidebar(page).nth(1)).toContainText("Warsaw students");
  await expect(sidebar(page).nth(1)).toContainText("My city");
  await group(page, "Vilnius students").click();
  await expect(page.getByRole("button", { name: "Leave group" })).toBeVisible(); // still a member (manual)
  // Riga stays listed (it has R's post) but R is no longer its member.
  await group(page, "Riga students").click();
  await expect(page.getByRole("button", { name: "Join group" })).toBeVisible();
});
