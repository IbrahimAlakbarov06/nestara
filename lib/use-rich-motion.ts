"use client";

import { useSyncExternalStore } from "react";

/**
 * Desktop-class device that wants motion: a fine pointer that can hover, a wide screen and no reduced motion.
 * False on the server and on phones/tablets — there we render the static version (no scroll/pointer parallax,
 * no endless SVG animations), which is what phones paint and scroll smoothly.
 */
const QUERY = "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useRichMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}
