import { execSync } from "node:child_process";
import { rm } from "node:fs/promises";
import { Pool } from "@neondatabase/serverless";
import { BLOB_DIR, OUTBOX, testDatabaseUrl } from "./env";

/**
 * Rebuild the e2e database from scratch on every run: empty schema → all migrations. No seed:
 * every test creates its own users and data.
 * This exercises the real migrations and keeps runs independent of each other.
 * testDatabaseUrl() has already refused production before anything here runs.
 */
export default async function globalSetup() {
  const url = testDatabaseUrl();
  const host = new URL(url).hostname.split(".")[0];
  console.log(`[e2e] database: ${host} (reset → migrate)`);

  const pool = new Pool({ connectionString: url });
  try {
    await pool.query(`drop schema if exists drizzle cascade`);
    await pool.query(`drop schema if exists public cascade`);
    await pool.query(`create schema public`);
  } finally {
    await pool.end();
  }

  await rm(OUTBOX, { recursive: true, force: true });
  await rm(BLOB_DIR, { recursive: true, force: true });

  const env = { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url };
  execSync("npx drizzle-kit migrate", { env, stdio: "pipe" });
}
