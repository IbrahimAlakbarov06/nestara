import { getInboxDelta } from "@/lib/queries/social";
import { json, parseSince, pollViewer } from "@/lib/queries/poll";

/** /messages poller: conversation summaries + messages newer than `since`. Read-only (marking read is an action). */
export async function GET(req: Request) {
  const v = await pollViewer();
  if ("error" in v) return v.error;
  return json(await getInboxDelta(v.viewer.profileId, parseSince(req.url)));
}
