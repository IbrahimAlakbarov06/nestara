import { notFound } from "next/navigation";
import { UserDetailView } from "@/components/admin/user-detail";
import { requireAdminPage } from "@/lib/admin/guard";
import { getUserDetail } from "@/lib/admin/queries";

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  const user = id.length <= 64 ? await getUserDetail(id) : null;
  if (!user) notFound();
  return <UserDetailView user={user} self={user.id === admin.id} />;
}
