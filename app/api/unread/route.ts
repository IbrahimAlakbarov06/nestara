import { getUnreadCount } from "@/lib/queries/viewer";
import { json, pollViewer } from "@/lib/queries/poll";

/** The navbar's unread badge (one global poll, ~every 25 s). */
export async function GET() {
  const v = await pollViewer();
  if ("error" in v) return v.error;
  return json({ unread: await getUnreadCount(v.viewer.profileId) });
}
