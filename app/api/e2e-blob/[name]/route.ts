import { readFile } from "node:fs/promises";
import { localBlobPath } from "@/lib/blob";

/** Serves avatars stored in E2E_BLOB_DIR during e2e runs. 404 everywhere else (the variable is never set on Vercel). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = localBlobPath((await params).name);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(new Uint8Array(body), {
      headers: { "content-type": "image/webp", "cache-control": "no-store", "x-content-type-options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
