import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_AZ = ["Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek"];

/** "2027-09" → "Sep 2027" */
export function formatMonth(ym: string, lang: "en" | "az" = "en") {
  const [y, m] = ym.split("-").map(Number);
  return `${(lang === "az" ? MONTHS_AZ : MONTHS_EN)[m - 1]} ${y}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function euro(n: number) {
  return `€${n.toLocaleString("en-US")}`;
}
