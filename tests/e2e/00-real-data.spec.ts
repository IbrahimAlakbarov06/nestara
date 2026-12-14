import { expect, test, type Browser } from "@playwright/test";
import { basicUser, completeBasics, newUser, register, roommateOnly } from "./helpers";

/**
 * Round 3 §1: no mock people or numbers. Runs first (files run in order on a freshly reset
 * database), so every list starts empty: empty states, illustrative cards, hidden counters.
 */
test.describe.configure({ mode: "serial" });

const FAKE = ["Aylin", "Murad", "Arjun", "Karimova", "2,400", "94%", "+38", "Neukölln", "€650", "Warsaw this month", "avg. shared room"];

test("homepage on an empty database: no invented people or numbers", async ({ page }) => {
  await page.goto("/");
  const main = page.locator("main");
  for (const s of FAKE) await expect(main.getByText(s, { exact: false }), s).toHaveCount(0);
  await expect(main.getByText("Fall 2027 intake · Plan your move with real students")).toBeVisible();
  // Illustrative cards: no name, no photo, no score.
  await expect(main.getByText("Your profile", { exact: true })).toBeVisible();
  await expect(main.getByText("Add your habits to see who fits you")).toBeVisible();
  await expect(main.getByText("Be one of the first students here")).toBeVisible();
  // Arrivals board: dataset routes only, without numbers.
  await main.getByText("Arrivals · Fall 2027").scrollIntoViewIfNeeded();
  await expect(main.getByRole("cell", { name: "OPEN" }).first()).toBeVisible();
  await expect(main.getByRole("cell", { name: /^(MATCHED|BOARDING|LANDED)$/ })).toHaveCount(0);
  // Auth panel too.
  await page.goto("/register");
  for (const s of FAKE) await expect(page.locator("main").getByText(s, { exact: false }), s).toHaveCount(0);
  await expect(page.getByText("Plan your move with students heading your way.")).toBeVisible();
});

test("empty states on every list", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.getByTestId("explore-empty")).toContainText("No students yet — be the first");
  await page.goto("/roommates");
  await expect(page.getByTestId("roommates-empty")).toContainText("No roommate profiles yet");
  await page.goto("/study-buddy");
  await expect(page.getByTestId("study-empty")).toHaveText("No study groups yet");
  await expect(page.getByRole("link", { name: "Create the first group" })).toBeVisible();
  await page.goto("/community");
  await expect(page.getByTestId("community-empty")).toHaveText("No posts yet — be the first to post");
  // No city groups without members or posts: only "All groups" and "Moving Abroad 101".
  const groups = page.getByTestId("community-groups").getByRole("button");
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(1)).toContainText("Moving Abroad 101");
  await expect(page.getByText("No arrivals yet")).toBeAttached();
});

test("a new user: empty inbox and requests, same card template in Explore", async ({ page }) => {
  const U = newUser("first");
  await basicUser(page, U);
  await page.goto("/messages");
  await expect(page.getByTestId("messages-empty")).toContainText("No conversations yet");
  await page.goto("/account");
  await expect(page.getByText("No pending requests right now.")).toBeVisible();
  // The new user shows up in Explore in the regular student card (the same template seeded people used).
  await page.goto("/explore");
  await expect(page.getByTestId("explore-empty")).toHaveCount(0);
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: new RegExp(U.name) }) });
  await expect(card).toBeVisible();
  await expect(card.getByRole("link", { name: "View profile" })).toBeVisible();
});

async function roommate(browser: Browser, u: { email: string; name: string }) {
  const page = await (await browser.newContext()).newPage();
  await register(page, u.email);
  await completeBasics(page, { name: u.name, gender: "Female" });
  await roommateOnly(page, "Any gender");
  return page;
}

test("hero match card: a real match and score for a signed-in roommate, counters stay hidden below 10", async ({ browser }) => {
  test.setTimeout(90_000); // two users sign up and onboard
  const other = await roommate(browser, newUser("mate"));
  await other.context().close();
  const me = await roommate(browser, newUser("seeker"));
  await me.goto("/");
  const main = me.locator("main");
  await expect(main.getByText(/^MATE · Riga · €/)).toBeVisible();
  await expect(main.getByText(/^\d{1,3}%$/)).toBeVisible();
  // Three listed students: still below the public threshold, so no counters.
  await expect(main.getByText("Fall 2027 intake · Plan your move with real students")).toBeVisible();
  await expect(main.getByText("Be one of the first students here")).toBeVisible();
  await me.context().close();
});
