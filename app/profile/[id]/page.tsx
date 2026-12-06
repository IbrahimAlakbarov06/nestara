import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileView } from "@/components/students/profile-view";
import { getStudent, listStudents } from "@/lib/queries/students";
import { listProfileGroups } from "@/lib/queries/study";
import { getViewer } from "@/lib/queries/viewer";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = await getStudent(id);
  return { title: s ? `${s.name} · Nestara` : "Profile · Nestara" };
}

export default async function ProfilePage({ params }: Props) {
  const { id } = await params;
  const viewer = await getViewer();
  const [student, others, groups] = await Promise.all([
    getStudent(id, viewer?.profileId),
    listStudents(),
    listProfileGroups(id, viewer?.profileId ?? null),
  ]);
  if (!student) notFound();
  return <ProfileView student={student} others={others} groups={groups} />;
}
