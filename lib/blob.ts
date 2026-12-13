import "server-only";
import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Avatar storage. Production/preview/dev: Vercel Blob (public URLs).
 * e2e: E2E_BLOB_DIR, a local folder served by /api/e2e-blob — tests never reach the real store.
 */
export const LOCAL_PREFIX = "/api/e2e-blob/";
const LOCAL_NAME = /^[a-z0-9-]{8,80}\.webp$/;
const BLOB_HOST = /\.public\.blob\.vercel-storage\.com$/;

function backend(): "local" | "vercel" {
  if (env.E2E_BLOB_DIR) return "local";
  if (process.env.E2E === "1") throw new Error("e2e run without E2E_BLOB_DIR: refusing to use the real Blob store");
  if (!env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  return "vercel";
}

export function localBlobPath(name: string): string | null {
  if (!env.E2E_BLOB_DIR || !LOCAL_NAME.test(name)) return null;
  return path.join(env.E2E_BLOB_DIR, name);
}

/** Store a processed avatar; returns its public URL. */
export async function storeAvatar(webp: Buffer, profileId: string): Promise<string> {
  const name = `${profileId.slice(0, 36).toLowerCase().replace(/[^a-z0-9-]/g, "")}-${randomUUID()}.webp`;
  if (backend() === "local") {
    await mkdir(env.E2E_BLOB_DIR!, { recursive: true });
    await writeFile(path.join(env.E2E_BLOB_DIR!, name), webp);
    return LOCAL_PREFIX + name;
  }
  const blob = await put(`avatars/${name}`, webp, {
    access: "public",
    contentType: "image/webp",
    addRandomSuffix: false,
    cacheControlMaxAge: 60 * 60 * 24 * 365, // names are unique, so the file never changes
    token: env.BLOB_READ_WRITE_TOKEN,
  });
  return blob.url;
}

/** True for a URL this app stored (so it may delete it). Unsplash ids and other URLs are left alone. */
export function isStoredAvatar(url: string | null | undefined): url is string {
  if (!url) return false;
  if (url.startsWith(LOCAL_PREFIX)) return LOCAL_NAME.test(url.slice(LOCAL_PREFIX.length));
  try {
    const u = new URL(url);
    return u.protocol === "https:" && BLOB_HOST.test(u.hostname) && u.pathname.startsWith("/avatars/");
  } catch {
    return false;
  }
}

/** Delete a stored avatar. Never throws: a leftover file is logged, not shown to the user. */
export async function deleteAvatar(url: string | null | undefined): Promise<void> {
  if (!isStoredAvatar(url)) return;
  try {
    if (url.startsWith(LOCAL_PREFIX)) {
      const file = localBlobPath(url.slice(LOCAL_PREFIX.length));
      if (file) await unlink(file).catch(() => {});
      return;
    }
    if (backend() === "vercel") await del(url, { token: env.BLOB_READ_WRITE_TOKEN });
  } catch (e) {
    console.error("[blob] delete failed", e instanceof Error ? e.message : "unknown");
  }
}
