import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validation/auth";

/**
 * Base URL:
 *  - production / local → BETTER_AUTH_URL (static)
 *  - Vercel preview     → the deployment's own host (VERCEL_URL / VERCEL_BRANCH_URL), allow-listed
 */
const previewHosts = [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter((h): h is string => !!h);

const baseURL: BetterAuthOptions["baseURL"] =
  env.VERCEL_ENV === "preview" && previewHosts.length
    ? { allowedHosts: previewHosts, fallback: `https://${previewHosts[0]}`, protocol: "https" }
    : env.BETTER_AUTH_URL;

export const auth = betterAuth({
  appName: "Nestara",
  secret: env.BETTER_AUTH_SECRET,
  baseURL,
  trustedOrigins: [env.BETTER_AUTH_URL, ...previewHosts.map((h) => `https://${h}`)].filter((o): o is string => !!o),

  database: drizzleAdapter(db, { provider: "pg", schema, usePlural: false }),

  emailAndPassword: {
    enabled: true,
    autoSignIn: true, // sign-up → signed in → /onboarding
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    // Later: requireEmailVerification + sendResetPassword go here.
  },
  // Later: socialProviders: { google: {...} } and emailVerification: {...}

  user: {
    deleteUser: { enabled: true },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },

  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    storage: "database", // shared across serverless instances
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 10, max: 5 },
      "/change-password": { window: 60, max: 5 },
      "/delete-user": { window: 60, max: 5 },
    },
  },

  advanced: {
    // Vercel overwrites these with the real client IP, so clients can't spoof them.
    ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-real-ip"] },
  },

  plugins: [nextCookies()], // must stay last
});

export type Session = typeof auth.$Infer.Session;
