import type { Metadata } from "next";
import { MessagesView } from "@/components/messages/messages-view";
import { listConversations } from "@/lib/queries/social";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Messages · Nestara" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  await requireUser({ next: c ? `/messages?c=${c}` : "/messages" });
  const viewer = (await getViewer())!;
  const { conversations, people } = await listConversations(viewer.profileId);
  return <MessagesView initialConversations={conversations} initialPeople={people} initialActiveId={c ?? null} />;
}
