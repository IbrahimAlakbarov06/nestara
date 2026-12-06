import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { GroupForm } from "@/components/study/group-form";
import { getGroupForEdit } from "@/lib/queries/study";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit study group · Nestara" };

export default async function EditGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser({ next: `/study-buddy/${id}/edit` });
  const viewer = (await getViewer())!;
  if (!viewer.basics) redirect(`/onboarding?next=/study-buddy/${encodeURIComponent(id)}/edit`);
  const initial = await getGroupForEdit(id, viewer.profileId);
  if (!initial) notFound(); // missing, or not the owner
  return <GroupForm initial={initial} groupId={id} />;
}
