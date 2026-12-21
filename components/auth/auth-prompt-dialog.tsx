"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/shared/logo";
import { fmt, useI18n } from "@/lib/i18n";
import type { AuthReason } from "./auth-prompt";

/** The AuthPrompt dialog itself: its own chunk, fetched when the browser is idle (see AuthPromptProvider). */
export function AuthPrompt({ reason, onClose }: { reason: AuthReason | null; onClose: () => void }) {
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
        <Logo variant="mark" size={30} />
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
