"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ArrowUpRight, LogOut, Menu as MenuIcon, MessageCircle, Settings, User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { CompletenessMeter } from "@/components/profile/completeness-meter";
import { Logo } from "@/components/shared/logo";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { signOut } from "@/lib/auth-client";
import { useI18n, type Lang } from "@/lib/i18n";
import { useNestara, useViewer } from "@/lib/store";
import { cn } from "@/lib/utils";

function useLogout() {
  const { t } = useI18n();
  const router = useRouter();
  return async () => {
    await signOut();
    toast.message(t.account.loggedOut);
    router.push("/");
    router.refresh();
  };
}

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
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3"
    >
      <nav
        className={cn(
          "flex w-full items-center justify-between gap-4 rounded-full transition-all duration-500 ease-out",
          scrolled ? "glass max-w-6xl px-3 py-2 pl-5" : "max-w-7xl border border-transparent px-3 py-3 md:px-6"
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
          <LangSwitch id="desktop" className="hidden sm:flex" />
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
    </motion.header>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orchid px-1 text-[10px] font-bold text-white ring-2 ring-background"
        >
          {n > 9 ? "9+" : n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function UserMenu({ incoming }: { incoming: number }) {
  const { t } = useI18n();
  const viewer = useViewer()!;
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const item =
    "flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted outline-none transition-colors data-[highlighted]:bg-white/[0.07] data-[highlighted]:text-foreground";
  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger asChild>
        <button className="relative rounded-full outline-none ring-lavender/40 transition focus-visible:ring-4 cursor-pointer" aria-label={t.nav.account}>
          <Avatar id={viewer.photo} name={viewer.name} className="size-10" />
          <Badge n={incoming} />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          data-lenis-prevent
          align="end"
          sideOffset={10}
          className="glass glass-strong z-[80] w-64 rounded-2xl p-1.5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="px-3 pb-2.5 pt-2">
            <p className="truncate font-semibold">{viewer.name}</p>
            <p className="truncate text-xs text-muted-2">{viewer.email}</p>
            {viewer.completeness < 100 && (
              <CompletenessMeter percent={viewer.completeness} missing={viewer.missing} basics={viewer.basics} className="mt-3" compact onNavigate={() => setOpen(false)} />
            )}
          </div>
          <Menu.Separator className="mx-1.5 my-1 h-px bg-white/[0.07]" />
          <Menu.Item asChild className={item}>
            <Link href={viewer.basics ? `/profile/${viewer.profileId}` : "/onboarding"}>
              <User className="size-4" /> {t.nav.myProfile}
            </Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/account#requests">
              <UserPlus className="size-4" /> {t.nav.requests}
              {incoming > 0 && <span className="ml-auto rounded-full bg-orchid px-1.5 text-[10px] font-bold text-white">{incoming}</span>}
            </Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/account">
              <Settings className="size-4" /> {t.nav.account}
            </Link>
          </Menu.Item>
          <Menu.Separator className="mx-1.5 my-1 h-px bg-white/[0.07]" />
          <Menu.Item className={item} onSelect={logout}>
            <LogOut className="size-4" /> {t.nav.logout}
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function LangSwitch({ id, className }: { id: string; className?: string }) {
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
              layoutId={`lang-pill-${id}`}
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

function MobileMenu({
  links,
  isActive,
  incoming,
}: {
  links: { href: string; label: string }[];
  isActive: (h: string) => boolean;
  incoming: number;
}) {
  const { t } = useI18n();
  const viewer = useViewer();
  const logout = useLogout();
  const all = viewer
    ? [
        ...links,
        { href: "/messages", label: t.nav.messages },
        { href: viewer.basics ? `/profile/${viewer.profileId}` : "/onboarding", label: t.nav.myProfile },
        { href: "/account", label: incoming ? `${t.nav.account} · ${incoming}` : t.nav.account },
      ]
    : links;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] lg:hidden cursor-pointer" aria-label={t.nav.menu}>
          <MenuIcon className="size-[18px]" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="p-6">
        <SheetTitle className="sr-only">{t.nav.menu}</SheetTitle>
        <Logo />
        {viewer && (
          <div className="mt-8 flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
            <Avatar id={viewer.photo} name={viewer.name} className="size-10" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{viewer.name}</p>
              <p className="truncate text-xs text-muted-2">{viewer.email}</p>
            </div>
          </div>
        )}
        {viewer && viewer.completeness < 100 && (
          <SheetClose asChild>
            <div className="mt-3 rounded-2xl bg-white/[0.03] px-3 py-2.5">
              <CompletenessMeter percent={viewer.completeness} missing={viewer.missing} basics={viewer.basics} compact />
            </div>
          </SheetClose>
        )}
        <ul data-lenis-prevent className={cn("min-h-0 flex-1 space-y-1 overflow-y-auto", viewer ? "mt-4" : "mt-10")}>
          {all.map((l, i) => (
            <motion.li key={l.href} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i + 0.1 }}>
              <SheetClose asChild>
                <Link
                  href={l.href}
                  className={cn(
                    "display flex items-center justify-between rounded-2xl px-4 py-2.5 text-[22px] transition",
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
        <div className="space-y-2.5 pt-5">
          <LangSwitch id="mobile" className="w-fit sm:hidden" />
          {viewer ? (
            <SheetClose asChild>
              <Button variant="secondary" size="lg" className="w-full" onClick={logout}>
                <LogOut /> {t.nav.logout}
              </Button>
            </SheetClose>
          ) : (
            <>
              <SheetClose asChild>
                <Button asChild size="lg" className="w-full">
                  <Link href="/register">{t.nav.signup}</Link>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button asChild variant="secondary" size="lg" className="w-full">
                  <Link href="/login">{t.nav.login}</Link>
                </Button>
              </SheetClose>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
