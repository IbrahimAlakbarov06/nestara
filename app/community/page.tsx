import type { Metadata } from "next";
import { CommunityView, type CommunityGroupView } from "@/components/community/community-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";
import { listPosts } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";
import { publicCount } from "@/lib/queries/landing";
import { GENERAL_GROUP, listCommunityGroups } from "@/lib/queries/community";

export const metadata: Metadata = { title: "Community · Nestara" };

export default async function CommunityPage() {
  // The student list doesn't depend on the viewer: start it before awaiting the session.
  const studentsP = listStudents();
  const viewer = await getViewer();
  const [students, { posts, authors }, cities] = await Promise.all([
    studentsP,
    listPosts(viewer?.profileId ?? null),
    listCommunityGroups(viewer?.profileId ?? null),
  ]);
  // Listed students first (for "Arriving soon"), plus any authors who aren't listed (e.g. not onboarded yet).
  const ids = new Set(students.map((s) => s.id));
  const unlisted = authors.filter((a) => !ids.has(a.id)).map((a) => ({ ...a, arrival: "" }));
  const everyone = publicCount(students.length);
  // The viewer's city first, then "Moving Abroad 101", then the other cities by real member count.
  const city = (g: (typeof cities)[number]): CommunityGroupView => ({ id: g.id, city: g.city, country: g.country, members: publicCount(g.members), mine: g.mine });
  const mine = cities.filter((g) => g.mine === "auto").map(city);
  const rest = cities.filter((g) => g.mine !== "auto").map(city);
  const groups: CommunityGroupView[] = [...mine, { id: GENERAL_GROUP, city: null, country: null, members: everyone, mine: null }, ...rest];
  return (
    <StudentsProvider students={[...students, ...unlisted]}>
      <CommunityView initialPosts={posts} groups={groups} allMembers={everyone} />
    </StudentsProvider>
  );
}
