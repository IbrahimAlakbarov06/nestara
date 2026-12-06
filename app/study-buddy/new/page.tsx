import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GroupForm } from "@/components/study/group-form";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";
import { EMPTY_GROUP } from "@/lib/validation/study";

export const metadata: Metadata = { title: "Create a study group · Nestara" };

export default async function NewGroupPage() {
  await requireUser({ next: "/study-buddy/new" });
  const viewer = (await getViewer())!;
  if (!viewer.basics) redirect("/onboarding?next=/study-buddy/new");
  return <GroupForm initial={EMPTY_GROUP} />;
}
