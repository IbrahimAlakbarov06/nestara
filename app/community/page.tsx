import type { Metadata } from "next";
import { CommunityView } from "@/components/community/community-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";
import { listPosts } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";
import { publicCount } from "@/lib/queries/landing";
import { COMMUNITY_GROUPS } from "@/lib/data/content";
import { findCity } from "@/lib/geo";

export const metadata: Metadata = { title: "Community · Nestara" };

export default async function CommunityPage() {
  const viewer = await getViewer();
  const [students, { posts, authors }] = await Promise.all([listStudents(), listPosts(viewer?.profileId ?? null)]);
  // Listed students first (for "Arriving soon"), plus any authors who aren't listed (e.g. not onboarded yet).
  const ids = new Set(students.map((s) => s.id));
  const unlisted = authors.filter((a) => !ids.has(a.id)).map((a) => ({ ...a, arrival: "" }));
  // Real members per group: listed students heading to that city ("general" and "all": everyone listed).
  const bySlug = new Map<string, number>();
  for (const s of students) {
    const slug = findCity(s.destination.country, s.destination.city)?.slug;
    if (slug) bySlug.set(slug, (bySlug.get(slug) ?? 0) + 1);
  }
  const members: Record<string, number | null> = { all: publicCount(students.length), general: publicCount(students.length) };
  for (const g of COMMUNITY_GROUPS) if (g.id !== "general") members[g.id] = publicCount(bySlug.get(g.id) ?? 0);
  return (
    <StudentsProvider students={[...students, ...unlisted]}>
      <CommunityView initialPosts={posts} members={members} />
    </StudentsProvider>
  );
}
