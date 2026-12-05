"use client";

import { Toaster } from "sonner";
import { I18nProvider } from "@/lib/i18n";
import { SmoothScroll } from "./smooth-scroll";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <SmoothScroll />
      {children}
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
    </I18nProvider>
  );
}
