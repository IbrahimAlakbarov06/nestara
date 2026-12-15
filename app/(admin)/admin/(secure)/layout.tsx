import { requireAdminPage } from "@/lib/admin/guard";

/** Everything except the 2FA setup page: an admin without two-factor auth is sent to set it up first. */
export default async function SecureAdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return children;
}
