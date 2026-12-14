// Server-only module (also imported by drizzle/seed scripts, so no "server-only" marker here).
import { z } from "zod";

/**
 * Server environment, validated once on first import.
 * Fails fast with a readable list of what is missing — never prints values.
 */
const isPreview = process.env.VERCEL_ENV === "preview";

const schema = z.object({
  DATABASE_URL: z.url({ error: "DATABASE_URL must be a postgres connection string" }),
  BETTER_AUTH_SECRET: z.string().min(32, { error: "BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -base64 32)" }),
  // On Vercel preview deployments the URL changes per deploy, so it is derived from VERCEL_URL instead.
  BETTER_AUTH_URL: isPreview ? z.url().optional() : z.url({ error: "BETTER_AUTH_URL must be set, e.g. http://localhost:3000" }),
  // Email: Gmail SMTP (SMTP_USER + SMTP_PASSWORD, an app password) by default; Resend instead when RESEND_API_KEY
  // is set. With neither, development prints emails to the server console.
  RESEND_API_KEY: z.string().min(1).optional(),
  SMTP_USER: z.string().min(3).optional(),
  // Gmail shows app passwords as "abcd efgh ijkl mnop": all whitespace is removed before use.
  SMTP_PASSWORD: z
    .string()
    .transform((s) => s.replace(/\s+/g, ""))
    .pipe(z.string().min(1))
    .optional(),
  SMTP_HOST: z.string().min(1).default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  EMAIL_FROM: z.string().min(3).default("Nestara <onboarding@resend.dev>"),
  // Profile photos (Vercel Blob). e2e sets E2E_BLOB_DIR instead and never touches the real store.
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
  E2E_BLOB_DIR: z.string().min(1).optional(),
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
  VERCEL_URL: z.string().optional(),
  VERCEL_BRANCH_URL: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  • ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid or missing environment variables:\n${problems}\nSee .env.example.`);
}

export const env = parsed.data;
