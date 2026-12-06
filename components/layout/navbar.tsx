"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUpRight, Menu, MessageCircle } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { useI18n, type Lang } from "@/lib/i18n";
import { useNestara } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const unread = useNestara((s) => s.conversations.reduce((n, c) => n + c.unread, 0));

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
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3"
    >
      <nav
        className={cn(
          "flex w-full items-center justify-between gap-4 rounded-full transition-all duration-500 ease-out",
          scrolled
            ? "glass max-w-6xl px-3 py-2 pl-5"
            : "max-w-7xl border border-transparent px-3 py-3 md:px-6"
        )}
      >
        <Link href="/" className="shrink-0" aria-label="Nestara home">
          <Logo />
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
                {isActive(l.href) && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-white/[0.08] ring-1 ring-white/10"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{l.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <LangSwitch />
          <Link
            href="/messages"
            aria-label={t.nav.messages}
            className="relative grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-muted transition hover:text-foreground hover:border-white/20"
          >
            <MessageCircle className="size-[18px]" />
            <AnimatePresence>
              {unread > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-orchid text-[10px] font-bold text-white ring-2 ring-background"
                >
                  {unread}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
          <Button asChild variant="glow" size="sm" className="hidden h-10 px-4 sm:inline-flex">
            <Link href="/register">
              {t.nav.signup} <ArrowUpRight />
            </Link>
          </Button>
          <MobileMenu links={links} isActive={isActive} />
        </div>
      </nav>
    </motion.header>
  );
}

function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={cn("relative flex h-10 items-center rounded-full border border-white/10 bg-white/[0.04] p-1", className)}>
      {(["en", "az"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn(
            "relative z-10 h-8 w-9 rounded-full text-[11.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
            lang === l ? "text-ink" : "text-muted hover:text-foreground"
          )}
          aria-pressed={lang === l}
        >
          {lang === l && (
            <motion.span
              layoutId="lang-pill"
              className="absolute inset-0 -z-10 rounded-full bg-lavender"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
          {l}
        </button>
      ))}
    </div>
  );
}

function MobileMenu({ links, isActive }: { links: { href: string; label: string }[]; isActive: (h: string) => boolean }) {
  const { t } = useI18n();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] lg:hidden cursor-pointer" aria-label="Menu">
          <Menu className="size-[18px]" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="p-6">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <Logo />
        <ul className="mt-10 space-y-1">
          {[...links, { href: "/messages", label: t.nav.messages }].map((l, i) => (
            <motion.li key={l.href} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i + 0.1 }}>
              <SheetClose asChild>
                <Link
                  href={l.href}
                  className={cn(
                    "display flex items-center justify-between rounded-2xl px-4 py-3 text-2xl transition",
                    isActive(l.href) ? "bg-white/[0.07] text-foreground" : "text-muted hover:text-foreground"
                  )}
                >
                  {l.label}
                  <ArrowUpRight className="size-5 opacity-50" />
                </Link>
              </SheetClose>
            </motion.li>
          ))}
        </ul>
        <div className="mt-auto pt-6">
          <SheetClose asChild>
            <Button asChild variant="glow" size="lg" className="w-full">
              <Link href="/roommates">{t.hero.ctaPrimary}</Link>
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
