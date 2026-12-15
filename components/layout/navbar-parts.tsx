"use client";

import { Menu as MenuIcon } from "lucide-react";
import { forwardRef, type ComponentProps } from "react";
import { Avatar } from "@/components/shared/smart-image";
import { useI18n, type Lang } from "@/lib/i18n";
import { useViewer } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Shared by the first-paint navbar and its lazily loaded menus (no motion / Radix here). */

type Menu = "user" | "mobile";
let pendingClick: Menu | null = null;
/** A placeholder button was clicked before the real menu loaded. */
export const rememberClick = (menu: Menu) => {
  pendingClick = menu;
};
/** Read once by the real menu on mount: open straight away if its placeholder was clicked. */
export const takeClick = (menu: Menu) => {
  if (pendingClick !== menu) return false;
  pendingClick = null;
  return true;
};

export function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="badge-pop absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orchid px-1 text-[10px] font-bold text-white ring-2 ring-background">
      {n > 9 ? "9+" : n}
    </span>
  );
}

export const AccountButton = forwardRef<HTMLButtonElement, ComponentProps<"button"> & { incoming: number }>(function AccountButton(
  { incoming, className, ...props },
  ref
) {
  const { t } = useI18n();
  const viewer = useViewer()!;
  return (
    <button
      ref={ref}
      type="button"
      aria-label={t.nav.account}
      className={cn("relative rounded-full outline-none ring-lavender/40 transition focus-visible:ring-4 cursor-pointer", className)}
      {...props}
    >
      <Avatar id={viewer.photo} name={viewer.name} className="size-10" />
      <Badge n={incoming} />
    </button>
  );
});

export const MenuButton = forwardRef<HTMLButtonElement, ComponentProps<"button">>(function MenuButton({ className, ...props }, ref) {
  const { t } = useI18n();
  return (
    <button
      ref={ref}
      type="button"
      aria-label={t.nav.menu}
      className={cn("grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] lg:hidden cursor-pointer", className)}
      {...props}
    >
      <MenuIcon className="size-[18px]" />
    </button>
  );
});

export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={cn("relative flex h-10 items-center rounded-full border border-white/10 bg-white/[0.04] p-1", className)}>
      {(["en", "az"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          className={cn(
            "relative h-8 w-9 rounded-full text-[11.5px] font-bold uppercase tracking-wider transition-colors duration-300 cursor-pointer",
            lang === l ? "bg-lavender text-ink" : "text-muted hover:text-foreground"
          )}
          aria-pressed={lang === l}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
