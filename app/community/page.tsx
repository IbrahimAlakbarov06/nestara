import type { Metadata } from "next";
import { CommunityView } from "@/components/community/community-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";
import { listPosts } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";

export const metadata: Metadata = { title: "Community · Nestara" };

export default async function CommunityPage() {
  const viewer = await getViewer();
  const [students, { posts, authors }] = await Promise.all([listStudents(), listPosts(viewer?.profileId ?? null)]);
  // Listed students first (for "Arriving soon"), plus any authors who aren't listed (e.g. not onboarded yet).
  const ids = new Set(students.map((s) => s.id));
  const unlisted = authors.filter((a) => !ids.has(a.id)).map((a) => ({ ...a, arrival: "" }));
  return (
    <StudentsProvider students={[...students, ...unlisted]}>
      <CommunityView initialPosts={posts} />
    </StudentsProvider>
  );
}
