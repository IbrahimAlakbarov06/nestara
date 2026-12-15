"use client";

import { usePathname } from "next/navigation";

/** The site chrome (navbar, footer, banners) stays out of the admin area, which has its own shell. */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname === "/admin" || pathname.startsWith("/admin/") ? null : <>{children}</>;
}
