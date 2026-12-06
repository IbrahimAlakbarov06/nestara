"use client";

import { useEffect, useRef } from "react";
import { setLocale } from "@/lib/actions/account";
import { useI18n } from "@/lib/i18n";
import { useViewer } from "@/lib/store";

/** Stores the UI language on the signed-in user whenever it differs (emails are sent in it). */
export function LocaleSync() {
  const { lang } = useI18n();
  const viewer = useViewer();
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (!viewer || viewer.locale === lang || synced.current === `${viewer.userId}:${lang}`) return;
    synced.current = `${viewer.userId}:${lang}`;
    // Best effort and silent: the language still works locally if this fails.
    setLocale(lang).catch(() => {});
  }, [lang, viewer]);
  return null;
}
