"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { m as motion } from "motion/react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ArrowUpRight, LogOut, Settings, User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { CompletenessMeter } from "@/components/profile/completeness-meter";
import { Logo } from "@/components/shared/logo";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { signOut } from "@/lib/auth-client";
import { useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AccountButton, LangSwitch, MenuButton, takeClick } from "./navbar-parts";

/**
 * The navbar's account dropdown and mobile sheet. Loaded after hydration (next/dynamic, ssr: false) so Radix,
 * motion and the auth client stay out of every page's first-load JavaScript. A click made on the placeholder
 * button before this chunk arrived opens the menu on mount.
 */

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

export function UserMenu({ incoming }: { incoming: number }) {
  const { t } = useI18n();
  const viewer = useViewer()!;
  const logout = useLogout();
  const [open, setOpen] = useState(() => takeClick("user"));
  const item =
    "flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted outline-none transition-colors data-[highlighted]:bg-white/[0.07] data-[highlighted]:text-foreground";
  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger asChild>
        <AccountButton incoming={incoming} />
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

export function MobileMenu({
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
  const [open, setOpen] = useState(() => takeClick("mobile"));
  const all = viewer
    ? [
        ...links,
        { href: "/messages", label: t.nav.messages },
        { href: viewer.basics ? `/profile/${viewer.profileId}` : "/onboarding", label: t.nav.myProfile },
        { href: "/account", label: incoming ? `${t.nav.account} · ${incoming}` : t.nav.account },
      ]
    : links;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <MenuButton />
      </SheetTrigger>
      <SheetContent side="right" className="p-6">
        <SheetTitle className="sr-only">{t.nav.menu}</SheetTitle>
        <Logo size={22} />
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
          <LangSwitch className="w-fit sm:hidden" />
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
