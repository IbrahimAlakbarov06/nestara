"use client";

import { usePathname } from "next/navigation";
import { useNestara } from "@/lib/store";
import { getJson, usePoller } from "@/lib/use-poller";

const UNREAD_MS = 25_000;

/** The one app-wide poll: the navbar's unread badge. /messages runs its own inbox poller instead. */
export function UnreadPoller() {
  const signedIn = useNestara((s) => !!s.viewer?.basics);
  const setUnread = useNestara((s) => s.setUnread);
  const onMessages = usePathname().startsWith("/messages");
  usePoller(
    (signal) => getJson<{ unread: number }>("/api/unread", signal),
    (d) => setUnread(d.unread),
    { interval: UNREAD_MS, enabled: signedIn && !onMessages }
  );
  return null;
}
