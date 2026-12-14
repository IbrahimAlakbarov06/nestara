import { getGroupChat } from "@/lib/queries/study";
import { isActiveMember, json, parseSince, pollViewer } from "@/lib/queries/poll";

const OVERLAP_MS = 5_000; // re-read a little before the cursor; the client dedupes by id

/** Group chat poller: messages newer than `since`, for active members only. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const v = await pollViewer();
  if ("error" in v) return v.error;
  const { id } = await params;
  if (!(await isActiveMember(id, v.viewer.profileId))) return json({ error: "forbidden" }, 403);
  const since = parseSince(req.url);
  const messages = await getGroupChat(id, new Date(since.getTime() - OVERLAP_MS));
  const newest = messages.at(-1)?.createdAt;
  return json({ messages, cursor: newest && newest > since.toISOString() ? newest : since.toISOString() });
}
