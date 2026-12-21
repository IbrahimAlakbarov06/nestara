"use client";

import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { useI18n } from "@/lib/i18n";

export function Footer() {
  const { t } = useI18n();
  const cols = [
    {
      title: t.footer.product,
      links: [
        { href: "/explore", label: t.nav.explore },
        { href: "/roommates", label: t.nav.roommates },
        { href: "/study-buddy", label: t.nav.study },
        { href: "/community", label: t.nav.community },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { href: "/about", label: t.nav.about },
        { href: "/messages", label: t.nav.messages },
      ],
    },
    {
      title: t.footer.resources,
      links: [
        { href: "/community", label: "Moving abroad 101" },
        { href: "/study-buddy", label: "IELTS · TOEFL · YÖS" },
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-[#04051a]">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-10 pt-20 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo size={24} />
          <p className="mt-4 max-w-xs text-sm text-muted">{t.footer.tagline}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-muted">
            <span className="size-1.5 animate-pulse rounded-full bg-mint" /> {t.footer.made}
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="eyebrow !text-muted-2">{c.title}</p>
            <ul className="mt-5 space-y-3">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-muted transition hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 pb-6 text-xs text-muted-2 md:flex-row md:justify-between md:px-8">
        <span>© 2026 {t.footer.rights}</span>
        <span>Photos: Unsplash</span>
      </div>
      <div aria-hidden className="pointer-events-none select-none px-2 leading-[0.75]">
        <p
          className="display translate-y-[18%] text-center text-[22vw] text-transparent"
          style={{ backgroundImage: "linear-gradient(180deg, rgba(167,139,250,0.22), rgba(167,139,250,0.02) 75%)", WebkitBackgroundClip: "text", backgroundClip: "text" }}
        >
          Nestara
        </p>
      </div>
    </footer>
  );
}
