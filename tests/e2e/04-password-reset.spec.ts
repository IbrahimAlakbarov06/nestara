import { existsSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";
import { expect, test } from "@playwright/test";
import { OUTBOX, testDatabaseUrl } from "./env";
import { PASSWORD, linkIn, login, newUser, register, waitForEmail } from "./helpers";

/**
 * §3 (brief scenario 3): forgot password → emailed link → reset → the old session is signed out
 * → log in with the new password. Plus: same answer for unknown emails, single-use link,
 * and the email arrives in the user's UI language.
 */
const NEW_PASSWORD = "Fresh-start-2028";

test("reset password end to end", async ({ browser }) => {
  const R = newUser("r");

  // The "old" session: R is signed in here.
  const old = await (await browser.newContext()).newPage();
  await register(old, R.email);

  // In another browser: Forgot password? (from the login page)
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);

  // Unknown address → exactly the same answer, and no email.
  const ghost = newUser("ghost").email;
  await page.getByLabel("Email").fill(ghost);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for this email, we sent a reset link.")).toBeVisible();
  await page.getByRole("button", { name: "Use a different email" }).click();

  const since = new Date();
  await page.getByLabel("Email").fill(R.email.toUpperCase()); // emails are case-insensitive
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for this email, we sent a reset link.")).toBeVisible();

  const mail = await waitForEmail(R.email, since);
  expect(existsSync(`${OUTBOX}/${ghost}.json`)).toBe(false);
  expect(mail.subject).toBe("Reset your Nestara password");
  expect(mail.html).toContain("Choose a new password");
  const link = linkIn(mail);
  expect(link).toMatch(/\/api\/auth\/reset-password\/[\w-]+\?callbackURL=%2Freset-password$/);

  // The link opens the reset page with a token.
  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password\?token=/);

  // Same rules as registration.
  await page.getByLabel("New password", { exact: true }).fill("short");
  await page.getByLabel("Confirm new password").fill("different");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Use 8–72 characters")).toBeVisible();
  await expect(page.getByText("Passwords don't match")).toBeVisible();

  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Confirm new password").fill(NEW_PASSWORD);
  await expect(page.getByRole("meter", { name: "Password strength" })).toBeVisible();
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Your password was updated")).toBeVisible();

  // The old session is gone: protected pages send it to /login.
  await old.goto("/account");
  await expect(old).toHaveURL(/\/login/);

  // The link works once.
  await page.goto(link);
  await expect(page.getByText("This link has expired or was already used")).toBeVisible();
  await expect(page.getByRole("link", { name: "Send a new link" })).toHaveAttribute("href", "/forgot-password");

  // Old password no longer works; the new one does.
  const fresh = await (await browser.newContext()).newPage();
  await fresh.goto("/login");
  await fresh.getByLabel("Email").fill(R.email);
  await fresh.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await fresh.getByRole("button", { name: "Log in" }).click();
  await expect(fresh.getByText("Invalid email or password")).toBeVisible();
  await login(fresh, R.email, NEW_PASSWORD);
  await fresh.goto("/account");
  await expect(fresh).not.toHaveURL(/\/login/);
});

test("a bad token shows the friendly error", async ({ page }) => {
  await page.goto("/api/auth/reset-password/not-a-real-token?callbackURL=%2Freset-password");
  await expect(page).toHaveURL(/\/reset-password\?error=INVALID_TOKEN/);
  await expect(page.getByText("This link has expired or was already used")).toBeVisible();
});

test("the email is sent in the user's UI language (AZ)", async ({ page }) => {
  const Z = newUser("z");
  await register(page, Z.email);
  // Switching the UI language stores it on the account.
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/onboarding"));
  await page.getByRole("button", { name: "az", exact: true }).first().click();
  await saved;

  const since = new Date();
  const res = await page.request.post("/api/auth/request-password-reset", {
    data: { email: Z.email, redirectTo: "/reset-password" },
    headers: { origin: page.url().replace(/\/onboarding.*$/, "") },
  });
  expect(res.ok()).toBe(true);
  const mail = await waitForEmail(Z.email, since);
  expect(mail.subject).toBe("Nestara şifrəni yenilə");
  expect(mail.html).toContain('lang="az"');
  expect(mail.text).toContain("Yeni şifrə seç");
});

test("mock users are never emailed, and a real sign-up with their address replaces them", async ({ page }) => {
  const mock = newUser("mock").email;
  const real = newUser("real");
  const pool = new Pool({ connectionString: testDatabaseUrl() });
  try {
    await pool.query(`insert into "user" (id, name, email, is_mock) values ($1, 'Mock Tester', $2, true)`, [`mock-${Date.now()}`, mock]);
    const ask = (email: string) =>
      page.request.post("/api/auth/request-password-reset", { data: { email, redirectTo: "/reset-password" }, headers: { origin: "http://localhost:3100" } });

    // A real account is emailed (control: proves the hook ran), the mock account gets nothing.
    const control = await register(page, real.email).then(() => ask(real.email));
    expect(control.ok()).toBe(true);
    expect((await ask(mock)).ok()).toBe(true);
    await waitForEmail(real.email);
    expect(existsSync(`${OUTBOX}/${mock}.json`)).toBe(false);

    // The real person signs up with the mock's address: the mock row goes, the new account is a normal one.
    const other = await (await page.context().browser()!.newContext()).newPage();
    await register(other, mock);
    const { rows } = await pool.query(`select is_mock from "user" where lower(email) = $1`, [mock]);
    expect(rows).toEqual([{ is_mock: false }]);
  } finally {
    await pool.end();
  }
});

test.describe("375px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  test("forgot and reset pages fit a phone", async ({ page }, info) => {
    for (const path of ["/forgot-password", "/reset-password?error=INVALID_TOKEN"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await page.waitForTimeout(900); // entrance animation, for the screenshot only
      await page.screenshot({ path: info.outputPath(`${path.slice(1, 15).replace(/\W/g, "-")}.png`), fullPage: true });
    }
  });
});
