"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useViewer } from "@/lib/store";

// Radix Dialog stays out of the first-load JavaScript: the dialog chunk is fetched once the page is idle.
const loadDialog = () => import("./auth-prompt-dialog");
const AuthPrompt = dynamic(() => loadDialog().then((m) => m.AuthPrompt), { ssr: false });

/** Why we're asking — drives the dialog title. */
export type AuthReason =
  | { kind: "connect"; name: string }
  | { kind: "message"; name: string }
  | { kind: "join"; title: string }
  | { kind: "like" }
  | { kind: "comment" }
  | { kind: "post" }
  | { kind: "generic" };

const Ctx = createContext<(reason: AuthReason) => void>(() => {});

/** Mount once (in Providers). Renders the single AuthPrompt dialog for the whole app. */
export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const [reason, setReason] = useState<AuthReason | null>(null);
  // Mounted from the first open on (so it can animate closed), never before.
  const [used, setUsed] = useState(false);
  const open = useCallback((r: AuthReason) => {
    setUsed(true);
    setReason(r);
  }, []);
  useEffect(() => {
    const prefetch = () => void loadDialog().catch(() => {});
    if ("requestIdleCallback" in window) window.requestIdleCallback(prefetch);
    else setTimeout(prefetch, 1500);
  }, []);
  return (
    <Ctx.Provider value={open}>
      {children}
      {used && <AuthPrompt reason={reason} onClose={() => setReason(null)} />}
    </Ctx.Provider>
  );
}

/**
 * Gate any action behind an account:
 *   const requireAuth = useRequireAuth();
 *   if (!requireAuth({ kind: "connect", name })) return;
 * Returns true when signed in; otherwise opens the prompt and returns false.
 * Also exposes `prompt(reason)` for when the server says the session expired.
 */
export function useRequireAuth() {
  const viewer = useViewer();
  const open = useContext(Ctx);
  const requireAuth = useCallback(
    (reason: AuthReason = { kind: "generic" }) => {
      if (viewer) return true;
      open(reason);
      return false;
    },
    [viewer, open]
  );
  return Object.assign(requireAuth, { prompt: open });
}
