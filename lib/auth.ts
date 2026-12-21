import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor } from "better-auth/plugins";
import { after } from "next/server";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { purgeUserData, removeMockUserByEmail } from "@/lib/purge-user";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import { resetPasswordEmail } from "@/lib/email/reset-password";
import { EmailError, sendEmail } from "@/lib/email/send";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  emailSchema,
  loginSchema,
  nameFromEmail,
  newPasswordSchema,
  signUpServerSchema,
} from "@/lib/validation/auth";

/**
 * Server-side enforcement of the same Zod rules the forms use.
 * Runs inside the HTTP handler, so Better Auth's rate limiter still applies first.
 */
const validateAuthInput = createAuthMiddleware(async (ctx) => {
  const body = (ctx.body ?? {}) as Record<string, unknown>;

  // The admin plugin's own endpoints skip our 2FA requirement, audit log and rate limit: they are never served.
  // Admin work goes through the Server Actions in lib/actions/admin.ts instead.
  if (ctx.path.startsWith("/admin/")) throw new APIError("NOT_FOUND");

  // Two-factor auth is for admins (the setup page lives under /admin). Nobody else can switch it on.
  if (ctx.path === "/two-factor/enable") {
    // (The endpoint's own session middleware hasn't run yet in a before-hook: read the session here.)
    const session = await getSessionFromCtx(ctx);
    if ((session?.user as { role?: string | null } | undefined)?.role !== "admin") throw new APIError("FORBIDDEN");
  }

  if (ctx.path === "/sign-up/email") {
    const r = signUpServerSchema.safeParse(body);
    if (!r.success) throw new APIError("BAD_REQUEST", { message: r.error.issues[0]!.message, code: "VALIDATION_ERROR" });
    // A seeded mock account holding this address makes way for the real person (normal cleanup, then sign-up continues).
    await removeMockUserByEmail(r.data.email);
    // Only accept the fields we expect; the name is always derived from the email.
    return {
      context: {
        body: {
          email: r.data.email,
          password: r.data.password,
          name: nameFromEmail(r.data.email),
          image: undefined,
          locale: body.locale === "az" ? "az" : "en",
          callbackURL: body.callbackURL,
        },
      },
    };
  }

  if (ctx.path === "/sign-in/email") {
    const r = loginSchema.safeParse(body);
    // Same generic error as a wrong password — never reveal anything about the account.
    if (!r.success) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
    return { context: { body: { ...body, email: r.data.email, password: r.data.password } } };
  }

  if (ctx.path === "/change-password" || ctx.path === "/reset-password") {
    const r = newPasswordSchema.safeParse(body.newPassword);
    if (!r.success) throw new APIError("BAD_REQUEST", { message: r.error.issues[0]!.message, code: "VALIDATION_ERROR" });
  }

  if (ctx.path === "/request-password-reset") {
    const r = emailSchema.safeParse(body.email);
    // Same answer as for an unknown address: never reveal anything about accounts.
    if (!r.success) throw new APIError("BAD_REQUEST", { message: "emailInvalid", code: "VALIDATION_ERROR" });
    return { context: { body: { email: r.data, redirectTo: "/reset-password" } } };
  }
});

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
    // Password reset: the emailed link is single-use, valid for 1 hour, and signs out every other session.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      try {
        const locale = (user as { locale?: string | null }).locale;
        await sendEmail(resetPasswordEmail({ to: user.email, name: user.name, url, locale }));
      } catch (e) {
        // Never surface delivery problems to the requester (the answer must not depend on the account).
        // EmailError messages carry provider codes only; anything else is reduced to its type.
        console.error("[auth] reset email failed:", e instanceof EmailError ? e.message : e instanceof Error ? e.name : "unknown");
      }
    },
    // Later: requireEmailVerification goes here.
  },
  // Later: socialProviders: { google: {...} } and emailVerification: {...}

  user: {
    additionalFields: {
      // UI language ("en" | "az"), used for emails. Set at sign-up and whenever the user switches language.
      locale: { type: "string", required: false, defaultValue: "en", input: true },
      // Last authenticated activity, written at most every 5 minutes (lib/activity.ts). Drives the admin metrics.
      lastActiveAt: { type: "date", required: false, input: false, index: true },
      // Seeded demo accounts (scripts/seed-mock-users.ts): never emailed, replaced by a real sign-up with the same email.
      isMock: { type: "boolean", required: true, defaultValue: false, input: false },
    },
    deleteUser: {
      enabled: true,
      // Profile, connections, posts, likes, comments and memberships cascade via FKs;
      // shared conversations and the uploaded photo are removed here (same as an admin delete).
      beforeDelete: async (user) => {
        await purgeUserData(user.id);
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Never trust a client-supplied avatar URL at sign-up.
        before: async (user) => ({ data: { ...user, image: null } }),
        // Every account gets a (not yet onboarded) student profile right away.
        after: async (user) => {
          await db.insert(schema.studentProfile).values({ userId: user.id, name: user.name }).onConflictDoNothing();
        },
      },
    },
  },

  hooks: { before: validateAuthInput },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
    // No cookie cache: a cached session would stay valid for minutes after it was revoked
    // (password reset, sign-out everywhere). Every check goes to the session table instead.
    cookieCache: { enabled: false },
  },

  rateLimit: {
    // Off in dev, and in the local e2e build (E2E=1 is ignored on Vercel), where tests sign up many users quickly.
    enabled: process.env.NODE_ENV === "production" && !(process.env.E2E === "1" && !process.env.VERCEL),
    storage: "database", // shared across serverless instances
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 10, max: 5 },
      "/change-password": { window: 60, max: 5 },
      "/request-password-reset": { window: 60 * 15, max: 3 },
      "/reset-password": { window: 60 * 10, max: 10 },
      "/delete-user": { window: 60, max: 5 },
    },
  },

  advanced: {
    // Send emails after the response: requests for known and unknown addresses take the same time.
    backgroundTasks: {
      handler: (promise) => {
        try {
          after(() => promise);
        } catch {
          void promise; // outside a request (scripts): it simply runs to completion
        }
      },
    },
    // Vercel overwrites these with the real client IP, so clients can't spoof them.
    ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-real-ip"] },
  },

  plugins: [
    // Role / ban fields (user.role, banned, ban_reason, ban_expires; session.impersonated_by). A banned user
    // can't sign in. Its HTTP endpoints are blocked above.
    admin({ defaultRole: "user", adminRoles: ["admin"], bannedUserMessage: "BANNED" }),
    // TOTP for admins (required before any /admin page; lib/admin/guard.ts).
    twoFactor({ issuer: "Nestara", totpOptions: { digits: 6, period: 30 } }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;
