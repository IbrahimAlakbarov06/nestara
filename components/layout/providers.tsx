"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { AuthPromptProvider } from "@/components/auth/auth-prompt";
import { ProfileBanner } from "@/components/auth/profile-banner";
import { I18nProvider } from "@/lib/i18n";
import { NestaraProvider, type NestaraState } from "@/lib/store";
import { HydrationMark } from "./hydration-mark";
import { LocaleSync } from "./locale-sync";
import { SmoothScroll } from "./smooth-scroll";
import { UnreadPoller } from "./unread-poller";
import { HideOnAdmin } from "./hide-on-admin";

export function Providers({
  initial,
  children,
}: {
  initial: Pick<NestaraState, "viewer" | "connections" | "unread">;
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
    <I18nProvider>
      <NestaraProvider initial={initial}>
        <AuthPromptProvider>
          <SmoothScroll />
          <LocaleSync />
          <UnreadPoller />
          <HydrationMark />
          {children}
          <HideOnAdmin>
            <ProfileBanner />
          </HideOnAdmin>
          <Toaster
            position="bottom-right"
            theme="dark"
            toastOptions={{
              classNames: {
                toast: "!rounded-2xl !border !border-white/10 !bg-[#11163a]/95 !backdrop-blur-xl !text-foreground !font-sans",
                description: "!text-muted",
              },
            }}
          />
        </AuthPromptProvider>
      </NestaraProvider>
    </I18nProvider>
    </MotionConfig>
  );
}
