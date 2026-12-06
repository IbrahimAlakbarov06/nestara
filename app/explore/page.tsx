import type { Metadata } from "next";
import { ExploreView } from "@/components/students/explore-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";

export const metadata: Metadata = { title: "Explore students · Nestara" };

export default async function ExplorePage() {
  const students = await listStudents();
  return (
    <StudentsProvider students={students}>
      <ExploreView />
    </StudentsProvider>
  );
}
