import type { Metadata } from "next";
import { StudyView } from "@/components/study/study-view";
import { StudentsProvider } from "@/components/students/students-context";
import { groupFilterValues, listGroups } from "@/lib/queries/study";
import { listStudents } from "@/lib/queries/students";
import { getViewer } from "@/lib/queries/viewer";
import { groupFiltersSchema } from "@/lib/validation/study";

export const metadata: Metadata = { title: "Study buddy · Nestara" };

export default async function StudyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const filters = groupFiltersSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v || undefined])));
  const viewer = await getViewer();
  const [students, groups, options] = await Promise.all([
    listStudents(),
    filters.tab === "partners" ? Promise.resolve([]) : listGroups({ filters, viewerProfileId: viewer?.profileId ?? null, mine: filters.tab === "mine" }),
    groupFilterValues(),
  ]);
  const partners = students.filter((s) => s.study && s.id !== viewer?.profileId);
  return (
    <StudentsProvider students={students}>
      <StudyView filters={filters} groups={groups} partners={partners} options={options} />
    </StudentsProvider>
  );
}
