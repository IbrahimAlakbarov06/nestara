"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useNestara, useViewer } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AccountButton, Badge, LangSwitch, MenuButton, rememberClick } from "./navbar-parts";

// The menus (Radix, motion, auth client) load after hydration. Until then the same buttons render as placeholders
// that remember a click, so an early tap still opens the menu once it arrives.
const UserMenu = dynamic(() => import("./navbar-menus").then((m) => m.UserMenu), {
  ssr: false,
  loading: () => <AccountButton incoming={0} onClick={() => rememberClick("user")} />,
});
const MobileMenu = dynamic(() => import("./navbar-menus").then((m) => m.MobileMenu), {
  ssr: false,
  loading: () => <MenuButton onClick={() => rememberClick("mobile")} />,
});

export function Navbar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const viewer = useViewer();
  const [scrolled, setScrolled] = useState(false);
  const unread = useNestara((s) => s.unread);
  const incoming = useNestara((s) => Object.values(s.connections).filter((c) => c === "incoming").length);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/explore", label: t.nav.explore },
    { href: "/roommates", label: t.nav.roommates },
    { href: "/study-buddy", label: t.nav.study },
    { href: "/community", label: t.nav.community },
    { href: "/about", label: t.nav.about },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="nav-enter fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
      <nav
        className={cn(
          "flex w-full items-center justify-between gap-4 rounded-full transition-all duration-500 ease-out",
          scrolled ? "glass max-w-6xl px-3 py-2 pl-5" : "max-w-7xl border border-transparent px-3 py-3 md:px-6"
        )}
      >
        <Link href="/" className="shrink-0" aria-label="Nestara home">
          <Logo size={22} />
        </Link>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={cn(
                  "relative block rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors",
                  isActive(l.href) ? "text-foreground" : "text-muted hover:text-foreground"
                )}
              >
                {isActive(l.href) && <span className="fade-in absolute inset-0 rounded-full bg-white/[0.08] ring-1 ring-white/10" />}
                <span className="relative">{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <LangSwitch className="hidden sm:flex" />
          {viewer ? (
            <>
              <Link
                href="/messages"
                aria-label={t.nav.messages}
                className="relative grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-muted transition hover:text-foreground hover:border-white/20"
              >
                <MessageCircle className="size-[18px]" />
                <Badge n={unread} />
              </Link>
              <UserMenu incoming={incoming} />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-10 px-4 sm:inline-flex">
                <Link href="/login">{t.nav.login}</Link>
              </Button>
              <Button asChild size="sm" className="hidden h-10 px-4 sm:inline-flex">
                <Link href="/register">
                  {t.nav.signup} <ArrowUpRight />
                </Link>
              </Button>
            </>
          )}
          <MobileMenu links={links} isActive={isActive} incoming={incoming} />
        </div>
      </nav>
    </header>
  );
}
