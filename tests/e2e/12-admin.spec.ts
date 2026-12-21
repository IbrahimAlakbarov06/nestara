import { execFileSync } from "node:child_process";
import { Pool } from "@neondatabase/serverless";
import { expect, test, type Page } from "@playwright/test";
import { testDatabaseUrl } from "./env";
import { PASSWORD, basicUser, hydrated, newUser, register } from "./helpers";
import { totp } from "./totp";

/**
 * Admin dashboard: access (404 for non-admins, 2FA required), KPIs, search, ban, delete, audit log, guards.
 * The admin role is granted with the real `admin:grant` script, pointed at the e2e database.
 * TOTP codes are generated from the setup key the 2FA page shows.
 */
test.describe.configure({ mode: "serial" });

const ADMIN = newUser("Admin");
const MEMBER = newUser("Member");
let secret = "";
let memberId = "";

const db = () => new Pool({ connectionString: testDatabaseUrl() });

function grantAdmin(email: string) {
  const url = testDatabaseUrl();
  execFileSync("npx", ["tsx", "scripts/admin-role.ts", "grant", email], {
    env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url },
    stdio: "pipe",
  });
}

/** Password, then (for 2FA accounts) the current TOTP code. */
async function adminLogin(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByLabel("Authentication code").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test("a non-admin gets 404 on every admin page", async ({ page }) => {
  await basicUser(page, MEMBER, { destCity: "Riga" });
  memberId = (await (async () => {
    const pool = db();
    try {
      const { rows } = await pool.query<{ id: string }>(`select id from "user" where email = lower($1)`, [MEMBER.email]);
      return rows[0]!.id;
    } finally {
      await pool.end();
    }
  })());
  // Some data that the delete must take with it.
  await page.goto("/community");
  await hydrated(page);
  await page.getByRole("button", { name: "Share a question or tip with students…" }).click();
  await page.getByPlaceholder("Title").fill("Admin e2e: a post that must disappear");
  await page.getByPlaceholder("Share a question or tip with students…").fill("Admin e2e: body.");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Admin e2e: a post that must disappear")).toBeVisible();

  for (const path of ["/admin", "/admin/users", `/admin/users/${memberId}`, "/admin/audit", "/admin/2fa"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
  // Guests too.
  await page.context().clearCookies();
  expect((await page.goto("/admin"))?.status()).toBe(404);
});

test("an admin must set up 2FA, then sees the KPIs", async ({ page }) => {
  await register(page, ADMIN.email);
  grantAdmin(ADMIN.email);

  await page.goto("/admin");
  await page.waitForURL(/\/admin\/2fa$/);
  await hydrated(page);
  await page.getByLabel("Your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Show QR code" }).click();
  secret = (await page.getByTestId("totp-secret").getAttribute("data-secret")) ?? "";
  await expect(page.getByTestId("totp-qr").locator("svg")).toBeVisible();
  expect(secret).toMatch(/^[A-Z2-7]{16,}$/);
  await page.getByLabel("6-digit code from the app").fill(totp(secret));
  await page.getByRole("button", { name: "Verify and finish" }).click();
  await expect(page.getByTestId("backup-codes").locator("li")).toHaveCount(10);
  await page.getByLabel("I've saved these codes").check();
  await page.getByRole("button", { name: "Overview" }).click();
  await page.waitForURL(/\/admin$/);

  // A fresh sign-in now asks for the code.
  await page.context().clearCookies();
  await adminLogin(page);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByTestId("kpi")).toHaveCount(11);
  const registered = page.getByTestId("kpi").filter({ hasText: "Registered" });
  expect(Number((await registered.locator("p").first().textContent())?.replace(/\D/g, ""))).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId("updated-at")).toContainText("Last updated");
  // The admin page is never indexed.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("search finds a user; ban blocks their login and is audited", async ({ page, browser }) => {
  await adminLogin(page);
  await page.goto("/admin/users");
  await hydrated(page);
  await page.getByPlaceholder("Search name or email").fill(MEMBER.email);
  await expect(page).toHaveURL(/[?&]q=/); // the debounced search has been applied
  await expect(page.getByTestId("user-row")).toHaveCount(1);
  await expect(page.getByTestId("user-row")).toContainText(MEMBER.name);

  await page.getByTestId("user-row").getByRole("link").click();
  await page.waitForURL(new RegExp(`/admin/users/${memberId}$`));
  await expect(page.getByTestId("count-posts")).toHaveText("1");
  await page.getByRole("button", { name: "Ban user" }).click();
  await page.getByLabel("Reason (shown to admins only)").fill("e2e: spam");
  await page.getByRole("button", { name: "Ban", exact: true }).click();
  await expect(page.getByText("User banned")).toBeVisible();

  // The member can't sign in any more (the right password, a clear message).
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/login");
  await p2.getByLabel("Email").fill(MEMBER.email);
  await p2.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await p2.getByRole("button", { name: "Log in" }).click();
  await expect(p2.getByText("This account has been suspended.")).toBeVisible();
  await expect(p2).toHaveURL(/\/login/);
  await other.close();

  await page.goto("/admin/audit");
  await expect(page.locator('[data-testid="audit-row"][data-action="user.banned"]').first()).toBeVisible();
});

test("delete removes the user and their data; an admin can't delete themselves", async ({ page }) => {
  await adminLogin(page);
  await page.goto(`/admin/users/${memberId}`);
  await hydrated(page);
  await page.getByRole("button", { name: "Delete user" }).click();
  const confirm = page.getByLabel(`Type ${MEMBER.email} to confirm`);
  await confirm.fill("wrong@example.com");
  await expect(page.getByRole("button", { name: "Delete permanently" })).toBeDisabled();
  await confirm.fill(MEMBER.email);
  await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page.getByText("User deleted")).toBeVisible();
  await page.waitForURL(/\/admin\/users$/);

  const pool = db();
  try {
    const [u, p, posts, audit] = await Promise.all([
      pool.query(`select 1 from "user" where id = $1`, [memberId]),
      pool.query(`select 1 from student_profile where user_id = $1`, [memberId]),
      pool.query(`select 1 from post where title like 'Admin e2e:%' or body like 'Admin e2e:%'`),
      pool.query(`select details from admin_audit_log where action = 'user.deleted' and target_id = $1`, [memberId]),
    ]);
    expect(u.rowCount).toBe(0);
    expect(p.rowCount).toBe(0);
    expect(posts.rowCount).toBe(0);
    expect(audit.rowCount).toBe(1);
    expect(JSON.stringify(audit.rows[0])).not.toMatch(/password|token|secret/i);
  } finally {
    await pool.end();
  }

  // Own account: no ban or delete controls.
  await page.getByPlaceholder("Search name or email").fill(ADMIN.email);
  await expect(page).toHaveURL(/[?&]q=/);
  await expect(page.getByTestId("user-row")).toHaveCount(1);
  await page.getByTestId("user-row").getByRole("link").click();
  await expect(page.getByText("This is your account")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete user" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ban user" })).toHaveCount(0);
});
