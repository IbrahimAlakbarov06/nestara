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
  // Seeded demo students, groups and posts. "false" hides them everywhere.
  SHOW_DEMO_DATA: z
    .enum(["true", "false"], { error: 'SHOW_DEMO_DATA must be "true" or "false"' })
    .default("true")
    .transform((v) => v === "true"),
  // Email (Resend). Without a key, development prints emails to the server console instead.
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).default("Nestara <onboarding@resend.dev>"),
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
