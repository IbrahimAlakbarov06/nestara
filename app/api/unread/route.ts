import { after } from "next/server";
import { touchActivity } from "@/lib/activity";
import { getUnreadCount } from "@/lib/queries/viewer";
import { json, pollViewer } from "@/lib/queries/poll";

/** The navbar's unread badge (one global poll, ~every 25 s). Also keeps `last_active_at` fresh while a tab is open. */
export async function GET() {
  const v = await pollViewer();
  if ("error" in v) return v.error;
  after(() => touchActivity(v.viewer.userId));
  return json({ unread: await getUnreadCount(v.viewer.profileId) });
}
