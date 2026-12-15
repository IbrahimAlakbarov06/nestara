import { OverviewView } from "@/components/admin/overview";
import { requireAdminPage } from "@/lib/admin/guard";
import { getOverview } from "@/lib/admin/queries";

export default async function AdminOverviewPage() {
  await requireAdminPage();
  return <OverviewView data={await getOverview()} />;
}
