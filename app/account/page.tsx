import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountView } from "@/components/profile/account-view";
import { getEditableProfile } from "@/lib/queries/profile";
import { listIncomingRequests } from "@/lib/queries/requests";
import { getViewer } from "@/lib/queries/viewer";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account · Nestara" };

export default async function AccountPage() {
  await requireUser({ next: "/account" });
  const viewer = (await getViewer())!;
  if (!viewer.basics) redirect("/onboarding?next=/account");
  const [initial, requests] = await Promise.all([getEditableProfile(viewer.profileId), listIncomingRequests(viewer.profileId)]);
  return <AccountView initial={initial} requests={requests} />;
}
