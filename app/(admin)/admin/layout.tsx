import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { getAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = {
  title: "Admin · Nestara",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/**
 * The admin area. The role is checked here on the server (non-admins get a plain 404) — and again in
 * every page under it and in every admin Server Action, since layouts don't re-run on client navigation.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  return (
    <AdminShell email={admin.email} setup={!admin.twoFactor}>
      {children}
    </AdminShell>
  );
}
