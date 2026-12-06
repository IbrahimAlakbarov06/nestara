"use client";

import { createAuthClient } from "better-auth/react";

/**
 * Browser auth client. No baseURL: requests go to the current origin's /api/auth,
 * which works on localhost, production and every Vercel preview URL.
 */
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;
