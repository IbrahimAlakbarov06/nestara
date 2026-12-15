import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVars } from "./fonts";
import { Providers } from "@/components/layout/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HideOnAdmin } from "@/components/layout/hide-on-admin";
import { getViewerState } from "@/lib/queries/viewer";

export const metadata: Metadata = {
  title: "Nestara — Find Your People. Find Your Place.",
  description:
    "Find compatible roommates, connect with students moving to the same city and find study partners — before you arrive.",
};

export const viewport: Viewport = { themeColor: "#05071a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Signed-in chrome (avatar, badges, connect states) is rendered on the server — no flash after hydration.
  const state = await getViewerState();
  const initial = { viewer: state?.viewer ?? null, connections: state?.connections ?? {}, unread: state?.unread ?? 0 };
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <body>
        <Providers initial={initial}>
          <HideOnAdmin>
            <Navbar />
          </HideOnAdmin>
          <main className="min-h-screen overflow-x-clip">{children}</main>
          <HideOnAdmin>
            <Footer />
          </HideOnAdmin>
        </Providers>
      </body>
    </html>
  );
}
