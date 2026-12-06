import type { Exam } from "@/lib/types";

// Static product config (not user data). People, groups, posts and messages live in the database.

/* ───────── Destinations ───────── */
/**
 * Hand-written notes for popular destinations (keyed by lib/geo city slug). Everything else on
 * the homepage carousel (which cities, how many students) comes from the database.
 */
export const DESTINATION_NOTES: Record<string, { rent: number; tagline: string }> = {
  istanbul: { rent: 380, tagline: "Two continents, one campus life" },
  berlin: { rent: 640, tagline: "Free tuition, endless culture" },
  warsaw: { rent: 430, tagline: "Affordable, fast and fun" },
  budapest: { rent: 450, tagline: "Stipendium Hungaricum's capital" },
  milan: { rent: 720, tagline: "Design, fashion and aperitivo" },
  prague: { rent: 520, tagline: "A fairytale with a student budget" },
  vienna: { rent: 590, tagline: "Most liveable, most musical" },
  london: { rent: 1050, tagline: "Big city, bigger network" },
  ankara: { rent: 260, tagline: "Türkiye's student capital" },
  toronto: { rent: 980, tagline: "Multicultural to the core" },
  seoul: { rent: 600, tagline: "Night markets and neon" },
  rome: { rent: 610, tagline: "Study among the ruins" },
};

/** Ticker under the hero. */
export const HERO_TICKER: { city: string; country: string }[] = [
  { city: "Istanbul", country: "Türkiye" },
  { city: "Berlin", country: "Germany" },
  { city: "Warsaw", country: "Poland" },
  { city: "Budapest", country: "Hungary" },
  { city: "Milan", country: "Italy" },
  { city: "Prague", country: "Czechia" },
  { city: "Vienna", country: "Austria" },
  { city: "London", country: "United Kingdom" },
  { city: "Riga", country: "Latvia" },
  { city: "Toronto", country: "Canada" },
  { city: "Seoul", country: "South Korea" },
  { city: "Tbilisi", country: "Georgia" },
];

export const CITY_CLOUD = [
  "Istanbul", "Berlin", "Warsaw", "Budapest", "Milan", "Prague", "Vienna", "London", "Ankara", "Toronto",
  "Seoul", "Rome", "Kraków", "Munich", "Izmir", "Bologna", "Debrecen", "Lisbon", "Madrid", "Paris",
  "Amsterdam", "Tbilisi", "Riga", "Vilnius", "Tallinn", "Brno", "Pécs", "Turin", "Hamburg", "Dresden",
  "Eskişehir", "Bursa", "Wrocław", "Gdańsk", "Leipzig", "Graz", "Salzburg", "Manchester", "Edinburgh",
  "Dublin", "Montreal", "Vancouver", "Busan", "Tokyo", "Kuala Lumpur", "Dubai", "Doha", "Almaty",
];

/* ───────── Study ───────── */
export const EXAMS: { id: Exam; label: string }[] = [
  { id: "IELTS", label: "IELTS" },
  { id: "TOEFL", label: "TOEFL" },
  { id: "Duolingo", label: "Duolingo English Test" },
  { id: "SAT", label: "SAT" },
  { id: "YÖS", label: "YÖS" },
  { id: "ALES", label: "ALES" },
  { id: "TÖMER", label: "Turkish proficiency (TÖMER)" },
  { id: "Other", label: "Other exams" },
];

/* ───────── Community ───────── */
export const COMMUNITY_GROUPS = [
  { id: "istanbul", name: "Istanbul Newcomers", members: 2140, emoji: "🌉" },
  { id: "berlin", name: "Berlin Students", members: 1580, emoji: "🐻" },
  { id: "warsaw", name: "Warsaw Starters", members: 980, emoji: "🧜‍♀️" },
  { id: "budapest", name: "Budapest Med & More", members: 760, emoji: "🛁" },
  { id: "milan", name: "Milan Design Crew", members: 540, emoji: "🏛️" },
  { id: "london", name: "London on a Budget", members: 1210, emoji: "🚇" },
  { id: "general", name: "Moving Abroad 101", members: 4320, emoji: "✈️" },
];

export const COMMUNITY_GROUP_IDS = COMMUNITY_GROUPS.map((g) => g.id);

export const TOPICS = [
  { id: "qa", label: "Q&A" },
  { id: "housing", label: "Housing" },
  { id: "university", label: "Universities" },
  { id: "tips", label: "Moving tips" },
  { id: "experience", label: "Experiences" },
] as const;

/* ───────── Messages ───────── */
/** Demo students reply with one of these (server-side, lib/actions/messages.ts). */
export const AUTO_REPLIES = [
  "That sounds great! 🙌",
  "Haha yes, totally agree.",
  "Let me check and get back to you tonight.",
  "Nice — want to jump on a quick call this week?",
  "Perfect, I'll send you the details.",
  "Can't wait to finally meet in person! ✈️",
];
