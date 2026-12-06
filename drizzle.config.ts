import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Local: .env.local (from `vercel env pull`). CI can provide the variable directly.
config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is missing — run `vercel env pull .env.local` (see .env.example).");

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url }, // direct (unpooled) connection for DDL
  strict: true,
  verbose: true,
});
