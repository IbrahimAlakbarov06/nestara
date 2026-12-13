import { readFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { completeBasics, login, newUser, register, skipStep } from "./helpers";

/**
 * §6 (brief scenario 4): B creates a study group; A joins; the count updates; A sees the chat;
 * reload persists; A leaves. Plus sessions + .ics, "Full", URL filters, private requests, delete.
 */
test.describe.configure({ mode: "serial", timeout: 120_000 });

const B = newUser("owner");
const A = newUser("joiner");
const C = newUser("third");
const TITLE = `IELTS Night Owls ${Date.now().toString(36)}`;
let groupUrl = "";

async function member(browser: Browser, u: { email: string; name: string }, fresh: boolean): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  if (fresh) {
    await register(page, u.email);
    await completeBasics(page, { name: u.name });
    await skipStep(page);
    await skipStep(page);
    await skipStep(page);
    await page.waitForURL(/\/profile\//);
  } else await login(page, u.email);
  return page;
}

/** Navigate and wait until the page is interactive (server-rendered buttons are visible before hydration). */
async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

const localInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

test("B creates a group, adds a session (.ics) and posts in the chat", async ({ browser }) => {
  const b = await member(browser, B, true);
  await b.goto("/study-buddy");
  await b.getByRole("button", { name: "Create a group" }).click();
  await b.waitForURL(/\/study-buddy\/new$/);

  // Step 1: validation, then basics
  await b.getByRole("button", { name: "Continue" }).click();
  await expect(b.getByText("That's too short").first()).toBeVisible();
  await b.getByLabel("Group name").fill(TITLE);
  await b.getByLabel("What will you do together?").fill("Speaking mocks in pairs every week, band-descriptor feedback.");
  await b.getByRole("button", { name: "IELTS", exact: true }).click();
  await b.getByLabel("Target score").fill("7.5");
  await b.getByRole("button", { name: "Continue" }).click();
  // Step 2: schedule & mode
  await b.getByRole("button", { name: "Evenings", exact: true }).click();
  await b.getByLabel("Meeting link (optional)").fill("not a link");
  await b.getByRole("button", { name: "Continue" }).click();
  await expect(b.getByText("Enter a link that starts with https://")).toBeVisible();
  await b.getByLabel("Meeting link (optional)").fill("https://meet.example.com/night-owls");
  await b.getByRole("button", { name: "Continue" }).click();
  // Step 3: capacity 2 (owner + one more), public
  const slider = b.getByRole("slider", { name: "Max members" });
  await slider.focus();
  await slider.press("Home");
  await expect(b.getByText("Max members · 2")).toBeVisible();
  await b.getByRole("button", { name: "Continue" }).click();
  // Step 4: review → create
  await expect(b.getByRole("heading", { name: TITLE })).toBeVisible();
  await b.getByRole("button", { name: "Create group" }).click();
  await b.waitForURL((u) => /^\/study-buddy\/[\w-]+$/.test(u.pathname) && u.pathname !== "/study-buddy/new");
  groupUrl = new URL(b.url()).pathname;
  await expect(b.getByText("1/2 members")).toBeVisible();
  await expect(b.getByText("https://meet.example.com/night-owls")).toBeVisible();

  // Session tomorrow 19:30 (local time)
  const at = new Date();
  at.setDate(at.getDate() + 1);
  at.setHours(19, 30, 0, 0);
  await b.getByRole("button", { name: "Add session" }).click();
  await b.getByLabel("Date & time").fill(localInput(at));
  await b.getByLabel("Duration (minutes)").fill("60");
  await b.getByLabel("Topic", { exact: true }).fill("Speaking mock, part 2");
  await b.getByRole("button", { name: "Save session" }).click();
  const session = b.getByTestId("session");
  await expect(session).toContainText("Speaking mock, part 2");
  await expect(session).toContainText("19:30"); // shown in the viewer's time zone

  const download = b.waitForEvent("download");
  await session.getByRole("button", { name: "Add to calendar" }).click();
  const ics = await readFile((await (await download).path())!, "utf8");
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).toContain(`DTSTART:${at.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`);
  expect(ics).toMatch(/SUMMARY:IELTS Night Owls .*: Speaking mock\\, part 2/);

  await b.getByPlaceholder("Message the group…").fill("Welcome! First mock tomorrow.");
  await b.getByRole("button", { name: "Send" }).click();
  await expect(b.getByText("Welcome! First mock tomorrow.")).toBeVisible();
  await b.context().close();
});

test("A joins: count updates, chat + meeting link, reload persists", async ({ browser }) => {
  const a = await member(browser, A, true);
  // Discover → find the group card
  await a.goto("/study-buddy");
  const card = a.getByTestId("group-card").filter({ hasText: TITLE });
  await expect(card).toContainText("1/2 members");
  await open(a, groupUrl);
  await expect(a.getByText("Join the group to see the chat")).toBeVisible();
  await expect(a.getByText("https://meet.example.com/night-owls")).toHaveCount(0); // members only

  await a.getByRole("button", { name: "Join group" }).first().click();
  await expect(a.getByText(`Joined “${TITLE}”`)).toBeVisible(); // the server confirmed
  await expect(a.getByText("2/2 members")).toBeVisible();
  await expect(a.getByText("Welcome! First mock tomorrow.")).toBeVisible();
  await expect(a.getByText("https://meet.example.com/night-owls")).toBeVisible();
  await a.getByPlaceholder("Message the group…").fill("Hi B, count me in!");
  await a.getByRole("button", { name: "Send" }).click();
  await expect(a.getByText("Hi B, count me in!")).toBeVisible();

  await a.reload();
  await expect(a.getByText("2/2 members")).toBeVisible();
  await expect(a.getByRole("button", { name: "Leave group" })).toBeVisible();
  await expect(a.getByText("Hi B, count me in!")).toBeVisible();
  // "My groups" lists it
  await a.goto("/study-buddy?tab=mine");
  await expect(a.getByTestId("group-card").filter({ hasText: TITLE })).toBeVisible();

  // B sees A's message through polling (another device).
  const b = await member(browser, B, false);
  await open(b, groupUrl);
  await expect(b.getByText("Hi B, count me in!")).toBeVisible({ timeout: 15_000 });
  await b.getByPlaceholder("Message the group…").fill("Great to have you!");
  await b.getByRole("button", { name: "Send" }).click();
  await open(a, groupUrl);
  await expect(a.getByText("Great to have you!")).toBeVisible();
  await a.context().close();
  await b.context().close();
});

test("C sees 'Full'; filters live in the URL", async ({ browser }) => {
  const c = await member(browser, C, true);
  await open(c, groupUrl);
  await expect(c.getByRole("button", { name: "Full" }).first()).toBeDisabled();

  await c.goto("/study-buddy");
  await c.getByRole("button", { name: "IELTS", exact: true }).click();
  await expect(c).toHaveURL(/exam=IELTS/);
  await c.getByRole("button", { name: "Online", exact: true }).click();
  await expect(c).toHaveURL(/mode=Online/);
  await c.reload();
  await expect(c.getByRole("button", { name: "IELTS", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(c.getByTestId("group-card").filter({ hasText: TITLE })).toBeVisible();
  await c.goto("/study-buddy?exam=SAT");
  await expect(c.getByTestId("group-card").filter({ hasText: TITLE })).toHaveCount(0);
  await c.context().close();
});

test("A leaves; B makes it private; C requests and B approves; B deletes", async ({ browser }) => {
  const a = await member(browser, A, false);
  await open(a, groupUrl);
  await a.getByRole("button", { name: "Leave group" }).click();
  await expect(a.getByText(`Left “${TITLE}”`)).toBeVisible(); // the server confirmed
  await expect(a.getByText("1/2 members")).toBeVisible();
  await expect(a.getByText("Join the group to see the chat")).toBeVisible();
  await a.reload();
  await expect(a.getByText("1/2 members")).toBeVisible();
  await a.context().close();

  const b = await member(browser, B, false);
  await open(b, groupUrl);
  await b.getByRole("link", { name: "Edit group" }).click();
  await b.getByRole("button", { name: "Continue" }).click();
  await b.getByRole("button", { name: "Continue" }).click();
  await b.getByRole("radio", { name: /Private/ }).click();
  await b.getByRole("button", { name: "Continue" }).click();
  await b.getByRole("button", { name: "Save changes" }).click();
  await b.waitForURL(new RegExp(`${groupUrl}$`));
  await expect(b.getByText("Private").first()).toBeVisible();

  const c = await member(browser, C, false);
  await open(c, groupUrl);
  await c.getByRole("button", { name: "Request to join" }).first().click();
  await expect(c.getByText("Request sent to the owner")).toBeVisible();
  await expect(c.getByRole("button", { name: "Cancel request" })).toBeVisible();
  await expect(c.getByText("The owner will review your request")).toBeVisible();

  await b.reload();
  await expect(b.getByText("Requests to join · 1")).toBeVisible();
  await b.getByRole("button", { name: `Approve: ${C.name}` }).click();
  await expect(b.getByText("2/2 members")).toBeVisible();

  await c.reload();
  await expect(c.getByRole("button", { name: "Leave group" })).toBeVisible();
  await expect(c.getByText("Welcome! First mock tomorrow.")).toBeVisible();
  await c.context().close();

  // The group page fits a phone (checked here, before the group is deleted).
  const phone = await (await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })).newPage();
  await phone.goto(groupUrl);
  await expect(phone.locator("h1").first()).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await phone.context().close();

  // Delete (with confirmation)
  await b.getByRole("button", { name: "Delete group" }).click();
  await b.getByRole("dialog").getByRole("button", { name: "Delete group" }).click();
  await b.waitForURL(/\/study-buddy\?tab=mine/);
  const res = await b.goto(groupUrl);
  expect(res?.status()).toBe(404);
  await b.context().close();
});

test.describe("375px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  test("study pages fit a phone", async ({ page }, info) => {
    for (const path of ["/study-buddy", "/study-buddy?tab=partners"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await page.waitForTimeout(1200);
    await page.screenshot({ path: info.outputPath("group-375.png"), fullPage: true });
  });
});
