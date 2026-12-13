import { readdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { BLOB_DIR } from "./env";
import { completeBasics, newUser, register, skipStep } from "./helpers";

/**
 * Round 3 §2: profile photo upload. The e2e build stores photos in BLOB_DIR (never Vercel Blob).
 * Client crops square and resizes; the server sniffs the real type and re-encodes to a 512×512
 * WebP without metadata, then deletes the previous file.
 */
const U = newUser("Photo");

const stored = async () => (await readdir(BLOB_DIR).catch(() => [] as string[])).filter((f) => f.endsWith(".webp"));

/** A landscape JPEG with EXIF (rotation + a copyright tag standing in for GPS etc.). */
async function jpegWithExif() {
  const buf = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#7c3aed" } })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .withExif({ IFD0: { Copyright: "e2e-secret-exif" } })
    .toBuffer();
  expect((await sharp(buf).metadata()).exif, "fixture carries EXIF").toBeTruthy();
  return buf;
}

const navAvatar = (page: Page) => page.getByRole("banner").getByRole("img", { name: U.name }).first();

async function upload(page: Page, file: { name: string; mimeType: string; buffer: Buffer }, shot?: string) {
  await page.getByTestId("photo-input").setInputFiles(file);
  const dialog = page.getByRole("dialog", { name: "Crop your photo" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("slider", { name: "Zoom" })).toBeVisible();
  if (shot) await page.screenshot({ path: shot });
  await dialog.getByRole("button", { name: "Save photo" }).click();
  await expect(page.getByText("Photo updated").first()).toBeVisible();
  await expect(dialog).toBeHidden();
}

test("photo: onboarding step, shown everywhere, replaced and removed on /account", async ({ page }, info) => {
  test.setTimeout(120_000);
  await register(page, U.email);
  await completeBasics(page, { name: U.name });

  // Optional step right after the required basics.
  await expect(page.getByText("Step 3 of 6")).toBeVisible();
  await expect(page.getByTestId("photo-picker")).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip for now" })).toBeVisible();

  // Not an image (even if it says so): refused in the browser, nothing stored.
  await page.getByTestId("photo-input").setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("not really a png") });
  await expect(page.getByText("That file isn't a photo we can use. Try a JPG, PNG or WebP.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await upload(page, { name: "me.jpg", mimeType: "image/jpeg", buffer: await jpegWithExif() }, info.outputPath("1-crop.png"));
  await page.screenshot({ path: info.outputPath("2-onboarding-photo.png") });
  await expect(navAvatar(page)).toHaveAttribute("src", /^\/api\/e2e-blob\/[a-z0-9-]+\.webp$/);
  const first = (await navAvatar(page).getAttribute("src"))!;
  expect(await stored()).toHaveLength(1);

  // What the server stored: 512×512 WebP, metadata gone.
  const res = await page.request.get(first);
  expect(res.headers()["content-type"]).toBe("image/webp");
  const meta = await sharp(await res.body()).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(["webp", 512, 512]);
  expect(meta.exif).toBeUndefined();
  expect(meta.orientation).toBeUndefined();

  // Finish onboarding: the profile page and Explore show the photo.
  for (let i = 0; i < 4; i++) await skipStep(page);
  await page.waitForURL(/\/profile\//);
  await expect(page.locator("main").getByRole("img", { name: U.name }).first()).toHaveAttribute("src", first);
  await page.goto("/explore");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: new RegExp(U.name) }) });
  await expect(card.getByRole("img", { name: U.name })).toHaveAttribute("src", first);

  // Change on /account: a new file, the old one deleted.
  await page.goto("/account");
  await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();
  const png = await sharp({ create: { width: 300, height: 400, channels: 4, background: "#22d3ee" } }).png().toBuffer();
  await upload(page, { name: "me.png", mimeType: "image/png", buffer: png });
  await expect(navAvatar(page)).not.toHaveAttribute("src", first);
  await page.screenshot({ path: info.outputPath("3-account-photo.png") });
  const second = (await navAvatar(page).getAttribute("src"))!;
  await expect.poll(stored).toEqual([second.split("/").pop()]);
  expect((await page.request.get(first)).status()).toBe(404);

  // Server-side check: a client that sends garbage labelled as WebP is refused by the type sniffing.
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = function (cb) {
      cb(new Blob(["<svg onload=alert(1)>"], { type: "image/webp" }));
    };
  });
  await page.getByTestId("photo-input").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: png });
  await page.getByRole("dialog").getByRole("button", { name: "Save photo" }).click();
  await expect(page.getByText("That file isn't a photo we can use. Try a JPG, PNG or WebP.")).toBeVisible();
  await expect(navAvatar(page)).toHaveAttribute("src", second); // rolled back
  expect(await stored()).toEqual([second.split("/").pop()]);

  // Remove: back to initials, file deleted, and it stays that way after a reload.
  await page.reload();
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.getByText("Photo removed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload photo" })).toBeVisible();
  await expect.poll(stored).toEqual([]);
  await page.reload();
  await expect(page.getByRole("button", { name: "Upload photo" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("img", { name: U.name })).toHaveCount(0);
});
