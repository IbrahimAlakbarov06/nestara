"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Student } from "@/lib/types";

/** Profiles loaded by the current page (from the DB), for id → profile lookups in nested components. */
const Ctx = createContext<{ list: Student[]; byId: Map<string, Student> }>({ list: [], byId: new Map() });

export function StudentsProvider({ students, children }: { students: Student[]; children: ReactNode }) {
  const value = useMemo(() => ({ list: students, byId: new Map(students.map((s) => [s.id, s])) }), [students]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStudents = () => useContext(Ctx).list;
export const useStudentLookup = () => {
  const { byId } = useContext(Ctx);
  return (id: string) => byId.get(id);
};
