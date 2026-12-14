import { expect, test, type Browser, type Page } from "@playwright/test";
import { basicUser, createGroup, newUser } from "./helpers";

/**
 * Round 3 §3: two users chatting for 2 minutes (STRESS_MS) with every poller running:
 * A on /messages (inbox poller) and on the group page (group chat poller), B on the group page
 * (group chat + global unread poller). Asserts:
 *  - at most one request in flight per poller endpoint
 *  - sending (click → message on screen) under 300 ms
 *  - no long task over 200 ms
 *  - JS heap growth under 20 MB per page (after GC)
 */
const RUN_MS = Number(process.env.STRESS_MS ?? 120_000);
const A = newUser("stressa");
const B = newUser("stressb");

const LONG_TASKS = () => {
  const w = window as unknown as { __long: number[] };
  w.__long = [];
  new PerformanceObserver((list) => list.getEntries().forEach((e) => w.__long.push(e.duration))).observe({ type: "longtask" });
};

async function page(browser: Browser) {
  const ctx = await browser.newContext();
  await ctx.addInitScript(LONG_TASKS);
  return ctx.newPage();
}

/** Max concurrent requests per poller endpoint on this page. */
function trackInFlight(p: Page) {
  const key = (url: string) => {
    const path = new URL(url).pathname;
    if (path === "/api/inbox" || path === "/api/unread") return path;
    if (/^\/api\/groups\/[^/]+\/messages$/.test(path)) return "/api/groups/:id/messages";
    return null;
  };
  const now = new Map<string, number>();
  const max = new Map<string, number>();
  const count = new Map<string, number>();
  p.on("request", (r) => {
    const k = key(r.url());
    if (!k) return;
    now.set(k, (now.get(k) ?? 0) + 1);
    max.set(k, Math.max(max.get(k) ?? 0, now.get(k)!));
    count.set(k, (count.get(k) ?? 0) + 1);
  });
  const done = (r: { url(): string }) => {
    const k = key(r.url());
    if (k) now.set(k, (now.get(k) ?? 1) - 1);
  };
  p.on("requestfinished", done);
  p.on("requestfailed", done);
  return { max, count };
}

async function heap(p: Page) {
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = await cdp.send("Runtime.getHeapUsage");
  await cdp.detach();
  return usedSize;
}

/** Type, click send, return ms until the text is on screen (optimistic). */
async function timedSend(p: Page, input: string, text: string) {
  await p.getByPlaceholder(input).fill(text);
  const send = p.getByRole("button", { name: "Send" });
  const t0 = Date.now();
  await send.click();
  await expect(p.getByText(text).last()).toBeVisible();
  return Date.now() - t0;
}

test("stress: two users chatting with every poller running", async ({ browser }) => {
  test.setTimeout(RUN_MS + 120_000); // the timed run plus setup (two sign-ups, a group)

  // ── Setup: A and B connected, both in one study group.
  const a = await page(browser);
  const b = await page(browser);
  const aProfile = await basicUser(a, A);
  const bProfile = await basicUser(b, B);
  await b.goto(aProfile);
  await b.locator("button:not(article button)", { hasText: "Connect" }).click(); // the profile's own button, not a suggestion card
  await expect(b.getByRole("button", { name: "Requested" })).toBeVisible();
  // "Requested" is optimistic: wait until the server has it before A looks.
  await expect(async () => {
    await b.reload();
    await expect(b.getByRole("button", { name: "Requested" })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await a.goto(bProfile);
  await a.getByRole("button", { name: "Accept" }).click();
  await a.getByRole("button", { name: "Message" }).click();
  await a.waitForURL(/\/messages\?c=/);
  const group = await createGroup(b, `Stress ${Date.now().toString(36)}`);
  const a2 = await a.context().newPage();
  await a2.goto(group);
  await a2.getByRole("button", { name: "Join group" }).first().click();
  await expect(a2.getByPlaceholder("Message the group…")).toBeVisible({ timeout: 15_000 });
  await b.reload();
  await expect(b.getByPlaceholder("Message the group…")).toBeVisible();

  const pages = { "A /messages": a, "A group": a2, "B group": b };
  const inflight = Object.fromEntries(Object.entries(pages).map(([k, p]) => [k, trackInFlight(p)]));
  const heap0 = Object.fromEntries(await Promise.all(Object.entries(pages).map(async ([k, p]) => [k, await heap(p)] as const)));
  for (const p of Object.values(pages)) await p.evaluate(() => ((window as unknown as { __long: number[] }).__long = []));

  // ── Run: alternate DMs (A → B) and group messages (B → group) every ~3 s.
  const sendTimes: number[] = [];
  const end = Date.now() + RUN_MS;
  let i = 0;
  while (Date.now() < end) {
    i++;
    sendTimes.push(await timedSend(a, "Write a message…", `dm ${i} ${Date.now()}`));
    const g = `group ${i} ${Date.now()}`;
    sendTimes.push(await timedSend(b, "Message the group…", g));
    if (i % 5 === 0) await expect(a2.getByText(g)).toBeVisible({ timeout: 12_000 }); // delivered by A's group poller
    await b.waitForTimeout(3_000);
  }

  // B never opened /messages: the global unread poll (≤25 s) shows A's DMs on the badge.
  await expect(b.getByRole("banner").getByRole("link", { name: "Messages" })).toContainText(/\d/, { timeout: 35_000 });

  // ── Assertions
  const report: Record<string, unknown> = { rounds: i, slowestSendMs: Math.max(...sendTimes) };
  for (const [k, p] of Object.entries(pages)) {
    const t = inflight[k]!;
    const long = await p.evaluate(() => (window as unknown as { __long: number[] }).__long);
    const growth = (await heap(p)) - heap0[k]!;
    report[k] = {
      requests: Object.fromEntries(t.count),
      maxInFlight: Object.fromEntries(t.max),
      longestTaskMs: Math.round(Math.max(0, ...long)),
      heapGrowthMB: +(growth / 1048576).toFixed(2),
    };
    for (const [endpoint, n] of t.max) expect(n, `${k} ${endpoint} in flight`).toBeLessThanOrEqual(1);
    expect(Math.max(0, ...long), `${k} long task`).toBeLessThan(200);
    expect(growth, `${k} heap growth`).toBeLessThan(20 * 1048576);
  }
  console.log("[stress]", JSON.stringify(report, null, 2));
  expect(Math.max(...sendTimes), "slowest send").toBeLessThan(300);
  expect(inflight["A /messages"]!.count.get("/api/inbox") ?? 0).toBeGreaterThan(5);
  expect(inflight["A group"]!.count.get("/api/groups/:id/messages") ?? 0).toBeGreaterThan(5);
  expect(inflight["B group"]!.count.get("/api/unread") ?? 0).toBeGreaterThan(0);
});
