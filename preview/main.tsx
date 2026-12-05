// Single-file preview shell — renders the exact same components as the Next.js
// app, with next/link + next/navigation shimmed to hash routing.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "../app/globals.css";
import { usePathname } from "next/navigation";
import { Providers } from "@/components/layout/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import HomePage from "../app/page";
import { ExploreView } from "@/components/students/explore-view";
import { RoommatesView } from "@/components/roommates/roommates-view";
import { ProfileView } from "@/components/students/profile-view";
import { StudyView } from "@/components/study/study-view";
import { CommunityView } from "@/components/community/community-view";
import { MessagesView } from "@/components/messages/messages-view";
import { AboutView } from "@/components/about/about-view";
import NotFound from "../app/not-found";

function Router() {
  const path = usePathname();
  if (path === "/") return <HomePage />;
  if (path === "/explore") return <ExploreView />;
  if (path === "/roommates") return <RoommatesView />;
  if (path.startsWith("/profile/")) return <ProfileView key={path} id={path.split("/")[2]} />;
  if (path === "/study-buddy") return <StudyView />;
  if (path === "/community") return <CommunityView />;
  if (path === "/messages") return <MessagesView />;
  if (path === "/about") return <AboutView />;
  return <NotFound />;
}

function App() {
  const path = usePathname();
  return (
    <Providers>
      <Navbar />
      <main key={path} className="min-h-screen">
        <Router />
      </main>
      <Footer />
    </Providers>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
