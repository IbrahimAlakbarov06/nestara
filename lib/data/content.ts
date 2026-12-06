import type { Exam } from "@/lib/types";

// Static product config (not user data). People, groups, posts and messages live in the database.

/* ───────── Destinations ───────── */
export interface Destination {
  city: string;
  country: string;
  flag: string;
  students: number;
  rent: number; // avg shared room €/mo
  universities: string[];
  tagline: string;
}

export const DESTINATIONS: Destination[] = [
  { city: "Istanbul", country: "Türkiye", flag: "🇹🇷", students: 1840, rent: 380, universities: ["Boğaziçi", "ITU", "Koç"], tagline: "Two continents, one campus life" },
  { city: "Berlin", country: "Germany", flag: "🇩🇪", students: 1260, rent: 640, universities: ["TU Berlin", "Humboldt", "FU Berlin"], tagline: "Free tuition, endless culture" },
  { city: "Warsaw", country: "Poland", flag: "🇵🇱", students: 940, rent: 430, universities: ["UW", "Warsaw Tech", "SGH"], tagline: "Affordable, fast and fun" },
  { city: "Budapest", country: "Hungary", flag: "🇭🇺", students: 720, rent: 450, universities: ["Semmelweis", "ELTE", "BME"], tagline: "Stipendium Hungaricum's capital" },
  { city: "Milan", country: "Italy", flag: "🇮🇹", students: 610, rent: 720, universities: ["PoliMi", "Bocconi", "UniMi"], tagline: "Design, fashion and aperitivo" },
  { city: "Prague", country: "Czechia", flag: "🇨🇿", students: 540, rent: 520, universities: ["Charles", "CTU", "VŠE"], tagline: "A fairytale with a student budget" },
  { city: "Vienna", country: "Austria", flag: "🇦🇹", students: 480, rent: 590, universities: ["UniWien", "TU Wien", "WU"], tagline: "Most liveable, most musical" },
  { city: "London", country: "United Kingdom", flag: "🇬🇧", students: 870, rent: 1050, universities: ["KCL", "UCL", "LSE"], tagline: "Big city, bigger network" },
  { city: "Ankara", country: "Türkiye", flag: "🇹🇷", students: 690, rent: 260, universities: ["METU", "Bilkent", "Hacettepe"], tagline: "Türkiye's student capital" },
  { city: "Toronto", country: "Canada", flag: "🇨🇦", students: 430, rent: 980, universities: ["UofT", "TMU", "York"], tagline: "Multicultural to the core" },
  { city: "Seoul", country: "South Korea", flag: "🇰🇷", students: 310, rent: 600, universities: ["Yonsei", "SNU", "Korea Univ."], tagline: "Night markets and neon" },
  { city: "Rome", country: "Italy", flag: "🇮🇹", students: 280, rent: 610, universities: ["Sapienza", "LUISS", "Tor Vergata"], tagline: "Study among the ruins" },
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
