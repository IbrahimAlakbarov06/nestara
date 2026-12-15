"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EASE } from "@/components/shared/reveal";
import { useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";

const HIDDEN_ON = ["/onboarding", "/account", "/login", "/register", "/messages"];
const DISMISS_KEY = "nestara-profile-banner-dismissed";

/** Nudge for signed-in users who skipped onboarding. Dismissible for the browser session. */
export function ProfileBanner() {
  const { t } = useI18n();
  const viewer = useViewer();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const show = !!viewer && !viewer.basics && !dismissed && !HIDDEN_ON.some((p) => pathname.startsWith(p));

  return (
    <AnimatePresence>
      {show && (
        <motion.aside
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.7, delay: 0.6, ease: EASE }}
          className="glass glass-strong fixed inset-x-3 bottom-3 z-[60] rounded-[24px] p-4 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-sm sm:p-5"
          role="status"
        >
          <button
            onClick={() => {
              setDismissed(true);
              try {
                sessionStorage.setItem(DISMISS_KEY, "1");
              } catch {}
            }}
            aria-label="Dismiss"
            className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted transition hover:bg-white/[0.07] hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
          <p className="flex items-center gap-2 pr-8 font-semibold">
            <Sparkles className="size-4 text-lavender" /> {t.banner.title}
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t.banner.desc}</p>
          <Button asChild size="sm" className="mt-3.5">
            <Link href="/onboarding">
              {t.banner.cta} <ArrowRight />
            </Link>
          </Button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
