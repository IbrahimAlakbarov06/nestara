"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/shared/logo";
import { fmt, useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";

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
  return (
    <Ctx.Provider value={setReason}>
      {children}
      <AuthPrompt reason={reason} onClose={() => setReason(null)} />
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

function AuthPrompt({ reason, onClose }: { reason: AuthReason | null; onClose: () => void }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const next = typeof window !== "undefined" ? pathname + window.location.search : pathname;
  const q = `?next=${encodeURIComponent(next)}`;

  const title = (() => {
    switch (reason?.kind) {
      case "connect":
        return fmt(t.prompt.connect, { name: reason.name.split(" ")[0]! });
      case "message":
        return fmt(t.prompt.message, { name: reason.name.split(" ")[0]! });
      case "join":
        return fmt(t.prompt.join, { title: reason.title });
      case "like":
        return t.prompt.like;
      case "comment":
        return t.prompt.comment;
      case "post":
        return t.prompt.post;
      default:
        return t.prompt.generic;
    }
  })();

  return (
    <Dialog open={!!reason} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[radial-gradient(closest-side,rgba(232,121,249,0.2),transparent)]" />
        <Logo withWord={false} />
        <DialogTitle className="mt-5">{title}</DialogTitle>
        <DialogDescription>{t.prompt.desc}</DialogDescription>
        <div className="mt-6 grid gap-2.5">
          <Button asChild size="lg" onClick={onClose}>
            <Link href={`/register${q}`}>
              <Sparkles /> {t.prompt.signup}
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" onClick={onClose}>
            <Link href={`/login${q}`}>{t.prompt.login}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
