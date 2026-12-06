import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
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
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers initial={initial}>
          <Navbar />
          <main className="min-h-screen overflow-x-clip">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
