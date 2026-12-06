import type { Metadata } from "next";
import { RoommatesView } from "@/components/roommates/roommates-view";
import { StudentsProvider } from "@/components/students/students-context";
import { listStudents } from "@/lib/queries/students";

export const metadata: Metadata = { title: "Find roommates · Nestara" };

export default async function RoommatesPage() {
  const students = await listStudents();
  return (
    <StudentsProvider students={students}>
      <RoommatesView />
    </StudentsProvider>
  );
}
