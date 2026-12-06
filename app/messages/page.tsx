import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MessagesView } from "@/components/messages/messages-view";
import { listConversations } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Messages · Nestara" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const here = c ? `/messages?c=${encodeURIComponent(c)}` : "/messages";
  await requireUser({ next: here });
  const viewer = (await getViewer())!;
  if (!viewer.basics) redirect(`/onboarding?next=${encodeURIComponent(here)}`);
  const { conversations, people } = await listConversations(viewer.profileId);
  return <MessagesView initialConversations={conversations} initialPeople={people} initialActiveId={c ?? null} />;
}
