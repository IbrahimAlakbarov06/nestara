import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_AZ = ["Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek"];

/** "2027-09" → "Sep 2027" */
export function formatMonth(ym: string, lang: "en" | "az" = "en") {
  if (!/^\d{4}-\d{2}$/.test(ym)) return "—";
  const [y, m] = ym.split("-").map(Number);
  return `${(lang === "az" ? MONTHS_AZ : MONTHS_EN)[m - 1]} ${y}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function euro(n: number) {
  return `€${n.toLocaleString("en-US")}`;
}

export const unique = <T,>(arr: T[]) => Array.from(new Set(arr.filter((x) => x !== "" && x != null))).sort() as T[];

/** "3h", "2d", "just now" — compact relative time for feeds (no Intl dependency: AZ data is missing in some browsers). */
const UNITS = { en: { m: "m", h: "h", d: "d" }, az: { m: " dəq", h: " saat", d: " gün" } } as const;
export function timeAgo(iso: string, lang: "en" | "az", justNow: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  const u = UNITS[lang];
  if (s < 45) return justNow;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}${u.m}`;
  if (s < 86400) return `${Math.round(s / 3600)}${u.h}`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)}${u.d}`;
  return new Date(iso).toLocaleDateString(lang, { day: "numeric", month: "short" });
}

/** Chat timestamp: "18:05" today, otherwise weekday / date. */
export function chatTime(iso: string, lang: "en" | "az") {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  if (now.getTime() - d.getTime() < 6 * 86400_000) return d.toLocaleDateString(lang, { weekday: "short" });
  return d.toLocaleDateString(lang, { day: "numeric", month: "short" });
}
