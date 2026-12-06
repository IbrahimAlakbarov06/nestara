import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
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

  if (ctx.path === "/sign-up/email") {
    const r = signUpServerSchema.safeParse(body);
    if (!r.success) throw new APIError("BAD_REQUEST", { message: r.error.issues[0]!.message, code: "VALIDATION_ERROR" });
    // Only accept the fields we expect; the name is always derived from the email.
    return {
      context: {
        body: { email: r.data.email, password: r.data.password, name: nameFromEmail(r.data.email), image: undefined, callbackURL: body.callbackURL },
      },
    };
  }

  if (ctx.path === "/sign-in/email") {
    const r = loginSchema.safeParse(body);
    // Same generic error as a wrong password — never reveal anything about the account.
    if (!r.success) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
    return { context: { body: { ...body, email: r.data.email, password: r.data.password } } };
  }

  if (ctx.path === "/change-password") {
    const r = newPasswordSchema.safeParse(body.newPassword);
    if (!r.success) throw new APIError("BAD_REQUEST", { message: r.error.issues[0]!.message, code: "VALIDATION_ERROR" });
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
    // Later: requireEmailVerification + sendResetPassword go here.
  },
  // Later: socialProviders: { google: {...} } and emailVerification: {...}

  user: {
    deleteUser: {
      enabled: true,
      // Profile, connections, posts, likes, comments and memberships cascade via FKs.
      // Conversations are shared, so remove the user's threads explicitly (incl. the other side's messages).
      beforeDelete: async (user) => {
        const mine = db
          .select({ id: schema.conversationParticipant.conversationId })
          .from(schema.conversationParticipant)
          .innerJoin(schema.studentProfile, eq(schema.studentProfile.id, schema.conversationParticipant.profileId))
          .where(eq(schema.studentProfile.userId, user.id));
        await db.delete(schema.conversation).where(inArray(schema.conversation.id, mine));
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
    cookieCache: { enabled: true, maxAge: 60 * 5 },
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
