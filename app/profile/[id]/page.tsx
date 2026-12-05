import type { Metadata } from "next";
import { ProfileView } from "@/components/students/profile-view";
import { getStudent, STUDENTS } from "@/lib/data/students";

export function generateStaticParams() {
  return STUDENTS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = getStudent(id);
  return { title: s ? `${s.name} · Nestara` : "Profile · Nestara" };
}

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProfileView id={id} />;
}
