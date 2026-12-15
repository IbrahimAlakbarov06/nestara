import { AuditView } from "@/components/admin/audit-view";
import { requireAdminPage } from "@/lib/admin/guard";
import { listAudit } from "@/lib/admin/queries";

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage();
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  return <AuditView data={await listAudit({ page })} />;
}
