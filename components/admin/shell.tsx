"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { fmt } from "@/lib/i18n";
import { useAdminT } from "@/lib/admin/i18n";
import { cn } from "@/lib/utils";

/** Admin chrome: a quiet top bar with the sections, then a single content column. */
export function AdminShell({ email, setup, children }: { email: string; setup: boolean; children: React.ReactNode }) {
  const { a } = useAdminT();
  const pathname = usePathname();
  const links = [
    { href: "/admin", label: a.nav.overview, active: pathname === "/admin" },
    { href: "/admin/users", label: a.nav.users, active: pathname.startsWith("/admin/users") },
    { href: "/admin/audit", label: a.nav.audit, active: pathname.startsWith("/admin/audit") },
  ];
  return (
    // Native scrolling inside the admin (wide tables scroll sideways): Lenis stays out.
    <div data-lenis-prevent className="min-h-screen bg-[#060920] text-foreground">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060920]">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 md:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Logo variant="mark" size={26} />
            <span className="hidden text-[13px] font-semibold sm:inline">{a.brand}</span>
          </Link>
          {!setup && (
            <nav className="no-scrollbar -mb-px flex h-full flex-1 items-stretch gap-1 overflow-x-auto">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={l.active ? "page" : undefined}
                  className={cn(
                    "flex items-center whitespace-nowrap border-b-2 px-2.5 text-[13px] font-medium transition-colors",
                    l.active ? "border-lavender text-foreground" : "border-transparent text-muted hover:text-foreground"
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
          <div className={cn("flex items-center gap-4 text-[12px] text-muted-2", setup && "ml-auto")}>
            <span className="hidden truncate lg:inline">{fmt(a.signedInAs, { email })}</span>
            <Link href="/" className="flex items-center gap-1 whitespace-nowrap text-muted hover:text-foreground">
              <ArrowLeft className="size-3.5" /> <span className="hidden sm:inline">{a.nav.back}</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">{children}</div>
    </div>
  );
}
