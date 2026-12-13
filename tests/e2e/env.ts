import { config } from "dotenv";

// .env.test.local holds TEST_DATABASE_URL (kept out of .env.local, which `vercel env pull` overwrites).
// Loaded first; .env.local then fills in the rest (BETTER_AUTH_SECRET, …) without overriding it.
config({ path: ".env.test.local", quiet: true });
config({ path: ".env.local", quiet: true });

export const PORT = 3100;
export const BASE_URL = `http://localhost:${PORT}`;
/** Every account the tests create uses this domain, so cleanup can never touch a real user. */
export const TEST_EMAIL_DOMAIN = "e2e.nestara.test";
/** The e2e build writes emails here instead of sending them (see lib/email/send.ts). */
export const OUTBOX = `${process.cwd()}/.e2e-outbox`;
/** The e2e build stores uploaded photos here instead of Vercel Blob (see lib/blob.ts). */
export const BLOB_DIR = `${process.cwd()}/.e2e-blob`;

/** The shared Dev/Preview/Production Neon endpoint. e2e must never run against it. */
const PRODUCTION_ENDPOINT = "ep-patient-leaf";

const endpoint = (url: string) => new URL(url).hostname.split(".")[0]!.replace(/-pooler$/, "");

/**
 * The e2e database (Neon branch "e2e"). Throws before anything runs if it is missing
 * or points at production / the same endpoint as DATABASE_URL.
 */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is missing. Add the Neon e2e branch URL to .env.test.local.");
  const host = endpoint(url);
  if (host.startsWith(PRODUCTION_ENDPOINT)) {
    throw new Error(`TEST_DATABASE_URL points at the production endpoint (${PRODUCTION_ENDPOINT}). Refusing to run e2e.`);
  }
  for (const name of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
    const v = process.env[name];
    if (v && endpoint(v) === host) throw new Error(`TEST_DATABASE_URL uses the same endpoint as ${name}. Refusing to run e2e.`);
  }
  return url;
}
