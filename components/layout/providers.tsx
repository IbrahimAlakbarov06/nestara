"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { AuthPromptProvider } from "@/components/auth/auth-prompt";
import { I18nProvider } from "@/lib/i18n";
import { NestaraProvider, type NestaraState } from "@/lib/store";
import { HydrationMark } from "./hydration-mark";
import { LocaleSync } from "./locale-sync";
import { SmoothScroll } from "./smooth-scroll";
import { UnreadPoller } from "./unread-poller";
import { HideOnAdmin } from "./hide-on-admin";

// Every `motion.*` in the app is motion's light `m` component; the engine itself arrives in its own chunk.
const motionFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

// Not needed for the first paint: loaded right after hydration, outside every page's first-load JavaScript.
const Toaster = dynamic(() => import("sonner").then((m) => m.Toaster), { ssr: false });
const ProfileBanner = dynamic(() => import("@/components/auth/profile-banner").then((m) => m.ProfileBanner), { ssr: false });

export function Providers({
  initial,
  children,
}: {
  initial: Pick<NestaraState, "viewer" | "connections" | "unread">;
  children: React.ReactNode;
}) {
  return (
    <LazyMotion features={motionFeatures} strict>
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
    </LazyMotion>
  );
}
