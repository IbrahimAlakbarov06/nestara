"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, twoFactorClient } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

/**
 * Browser auth client. No baseURL: requests go to the current origin's /api/auth,
 * which works on localhost, production and every Vercel preview URL.
 */
export const authClient = createAuthClient({
  // twoFactorClient: sign-in answers `twoFactorRedirect` for admins with TOTP; the login form handles that step itself.
  plugins: [inferAdditionalFields<typeof auth>(), twoFactorClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
