import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupView } from "@/components/study/group-view";
import { getGroupDetail } from "@/lib/queries/study";
import { getViewer } from "@/lib/queries/viewer";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const g = await getGroupDetail(id, null);
  return { title: g ? `${g.title} · Study buddy · Nestara` : "Study group · Nestara" };
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\w-]{1,64}$/.test(id)) notFound();
  const viewer = await getViewer();
  const group = await getGroupDetail(id, viewer?.profileId ?? null);
  if (!group) notFound();
  return <GroupView group={group} />;
}
