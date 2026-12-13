import type { Exam } from "@/lib/types";

// Static product config (not user data). People, groups, posts and messages live in the database.

/* ───────── Destinations ───────── */
/**
 * Hand-written taglines for popular destinations (keyed by lib/geo city slug). Which cities
 * appear and how many students go there comes from the database.
 */
export const DESTINATION_NOTES: Record<string, { tagline: string }> = {
  istanbul: { tagline: "Two continents, one campus life" },
  berlin: { tagline: "Free tuition, endless culture" },
  warsaw: { tagline: "Affordable, fast and fun" },
  budapest: { tagline: "Stipendium Hungaricum's capital" },
  milan: { tagline: "Design, fashion and aperitivo" },
  prague: { tagline: "A fairytale with a student budget" },
  vienna: { tagline: "Most liveable, most musical" },
  london: { tagline: "Big city, bigger network" },
  ankara: { tagline: "Türkiye's student capital" },
  toronto: { tagline: "Multicultural to the core" },
  seoul: { tagline: "Night markets and neon" },
  rome: { tagline: "Study among the ruins" },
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
  { id: "istanbul", name: "Istanbul Newcomers", emoji: "🌉" },
  { id: "berlin", name: "Berlin Students", emoji: "🐻" },
  { id: "warsaw", name: "Warsaw Starters", emoji: "🧜‍♀️" },
  { id: "budapest", name: "Budapest Med & More", emoji: "🛁" },
  { id: "milan", name: "Milan Design Crew", emoji: "🏛️" },
  { id: "london", name: "London on a Budget", emoji: "🚇" },
  { id: "general", name: "Moving Abroad 101", emoji: "✈️" },
];

export const COMMUNITY_GROUP_IDS = COMMUNITY_GROUPS.map((g) => g.id);

/** The destination behind each city group (lib/geo names). "general" has none. */
export const COMMUNITY_CITY: Record<string, { city: string; country: string } | undefined> = {
  istanbul: { city: "Istanbul", country: "Türkiye" },
  berlin: { city: "Berlin", country: "Germany" },
  warsaw: { city: "Warsaw", country: "Poland" },
  budapest: { city: "Budapest", country: "Hungary" },
  milan: { city: "Milan", country: "Italy" },
  london: { city: "London", country: "United Kingdom" },
};

export const TOPICS = [
  { id: "qa", label: "Q&A" },
  { id: "housing", label: "Housing" },
  { id: "university", label: "Universities" },
  { id: "tips", label: "Moving tips" },
  { id: "experience", label: "Experiences" },
] as const;
