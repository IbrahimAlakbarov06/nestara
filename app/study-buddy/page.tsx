import type { Metadata } from "next";
import { StudyView } from "@/components/study/study-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";
import { listStudyGroups } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";

export const metadata: Metadata = { title: "Study buddy · Nestara" };

export default async function StudyPage() {
  const viewer = await getViewer();
  const [students, { groups, joined }] = await Promise.all([listStudents(), listStudyGroups(viewer?.profileId ?? null)]);
  return (
    <StudentsProvider students={students}>
      <StudyView groups={groups} joined={joined} />
    </StudentsProvider>
  );
}
