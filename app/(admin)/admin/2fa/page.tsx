import { redirect } from "next/navigation";
import { TwoFactorSetup } from "@/components/admin/two-factor-setup";
import { requireAdminPage } from "@/lib/admin/guard";

export default async function AdminTwoFactorPage() {
  const admin = await requireAdminPage({ setup: true });
  if (admin.twoFactor) redirect("/admin");
  return <TwoFactorSetup />;
}
