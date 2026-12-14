"use client";

import { useEffect } from "react";

/** Marks <html data-hydrated> once React has hydrated (tests wait for it instead of "network idle", which never happens with pollers). */
export function HydrationMark() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "1";
  }, []);
  return null;
}
