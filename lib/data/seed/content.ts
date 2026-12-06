// Seed data only (scripts/seed.ts). The app reads groups and posts from the database.
import type { Exam, Level, Schedule, StudyMode, Topic } from "@/lib/types";

export interface SeedGroup {
  id: string; title: string; exam: Exam; target: string; level: Level; schedule: Schedule; mode: StudyMode;
  city?: string; members: number; capacity: number; next: string; description: string; hostId: string;
}
export interface SeedComment { id: string; authorId: string; text: string; time: string }
export interface SeedPost { id: string; authorId: string; group: string; topic: Topic; title: string; body: string; time: string; likes: number; comments: SeedComment[] }

export const STUDY_GROUPS: SeedGroup[] = [
  { id: "g-ielts-7", title: "IELTS 7.5+ Speaking Club", exam: "IELTS", target: "7.5", level: "Upper-intermediate", schedule: "Evenings", mode: "Online", members: 18, capacity: 24, next: "Tue · 20:00", description: "Mock speaking parts 1–3 in pairs, with band-descriptor feedback after every round.", hostId: "aylin-karimova" },
  { id: "g-yos-math", title: "YÖS Maths Sprint", exam: "YÖS", target: "85+", level: "Intermediate", schedule: "Weekends", mode: "Both", city: "Baku", members: 11, capacity: 15, next: "Sat · 11:00", description: "Timed problem sets and IQ-section drills. We meet at a café in Baku and stream for remote members.", hostId: "nigar-hasanova" },
  { id: "g-sat-1450", title: "SAT 1450 Club", exam: "SAT", target: "1450", level: "Intermediate", schedule: "Weekends", mode: "Offline", city: "Baku", members: 9, capacity: 12, next: "Sun · 14:00", description: "Full Bluebook practice tests every other week, error-log reviews in between.", hostId: "rauf-ismayilov" },
  { id: "g-toefl-100", title: "TOEFL 100 Morning Crew", exam: "TOEFL", target: "100", level: "Advanced", schedule: "Mornings", mode: "Online", members: 14, capacity: 20, next: "Mon · 08:00", description: "Integrated writing templates and 45-minute listening drills before class.", hostId: "leyla-guliyeva" },
  { id: "g-det-125", title: "Duolingo 125 Fast Track", exam: "Duolingo", target: "125", level: "Intermediate", schedule: "Flexible", mode: "Online", members: 22, capacity: 30, next: "Wed · 19:30", description: "Read-and-select, interactive writing and video interview practice with weekly score checks.", hostId: "zahra-ahmadi" },
  { id: "g-ales", title: "ALES Quant & Verbal", exam: "ALES", target: "80+", level: "Intermediate", schedule: "Evenings", mode: "Online", members: 7, capacity: 12, next: "Thu · 21:00", description: "For master's applicants to Turkish universities. Past papers every week.", hostId: "kenan-huseynov" },
  { id: "g-tomer", title: "Türkçe Konuşalım · TÖMER B2", exam: "TÖMER", target: "B2", level: "Beginner", schedule: "Evenings", mode: "Both", city: "Istanbul", members: 16, capacity: 20, next: "Fri · 18:30", description: "Conversation-first Turkish practice with native-speaker volunteers. Çay is on us.", hostId: "elena-rossi" },
  { id: "g-gre", title: "GRE Verbal Vocabulary Lab", exam: "Other", target: "320+", level: "Advanced", schedule: "Mornings", mode: "Online", members: 6, capacity: 10, next: "Sat · 09:00", description: "Spaced-repetition vocab battles and reading-comprehension debriefs.", hostId: "aysel-mirzayeva" },
];

export const POSTS: SeedPost[] = [
  {
    id: "p1", authorId: "aylin-karimova", group: "berlin", topic: "housing", time: "2h",
    title: "Anmeldung without a lease — is it actually possible?",
    body: "Landlords ask for Anmeldung, the Bürgeramt asks for a lease. Did anyone break this loop before September? Any WG-Gesucht tips for first-timers are welcome too.",
    likes: 42,
    comments: [
      { id: "c1", authorId: "arjun-mehta", text: "Temporary sublet with a Wohnungsgeberbestätigung worked for me — even for 1 month. Then you can register and keep hunting.", time: "1h" },
      { id: "c2", authorId: "sofia-novak", text: "Studierendenwerk dorms also give you the form. Apply early, the waitlist is long!", time: "48m" },
    ],
  },
  {
    id: "p2", authorId: "nigar-hasanova", group: "istanbul", topic: "qa", time: "5h",
    title: "Kadıköy or Beşiktaş for a first year at Boğaziçi?",
    body: "Kadıköy feels cheaper and cosier, but the commute across the Bosphorus every day scares me a bit. People who've done it — ferry life worth it?",
    likes: 31,
    comments: [
      { id: "c3", authorId: "elena-rossi", text: "Ferry life is the best part of my day honestly. 20 minutes with çay and the sea. Just avoid 8am rush.", time: "3h" },
    ],
  },
  {
    id: "p3", authorId: "murad-aliyev", group: "warsaw", topic: "tips", time: "1d",
    title: "My first-week checklist for Warsaw (from someone who forgot half of it)",
    body: "1) PESEL number at the city office  2) Student ID for 50% transport discount  3) Get a Polish SIM — Play has student plans  4) Revolut works everywhere  5) Milk bars (bar mleczny) for cheap lunches.",
    likes: 88,
    comments: [
      { id: "c4", authorId: "zahra-ahmadi", text: "Saving this! Do you need the PESEL for opening a bank account?", time: "20h" },
      { id: "c5", authorId: "murad-aliyev", text: "Not strictly, but it makes everything faster. Get it in week one.", time: "19h" },
    ],
  },
  {
    id: "p4", authorId: "leyla-guliyeva", group: "budapest", topic: "university", time: "1d",
    title: "Semmelweis entrance interview — what did they ask you?",
    body: "My biology/chemistry interview is next month. Would love to hear real experiences, especially from Stipendium Hungaricum applicants.",
    likes: 24,
    comments: [],
  },
  {
    id: "p5", authorId: "emil-rzayev", group: "london", topic: "experience", time: "2d",
    title: "I visited 9 flats in 2 days in London. Here's what I learned.",
    body: "Zone 2 is the sweet spot. Always ask about council tax (students are exempt — make sure the landlord knows). Never send a deposit before a viewing, video call at minimum.",
    likes: 117,
    comments: [
      { id: "c6", authorId: "aysel-mirzayeva", text: "The deposit advice should be pinned everywhere. Thanks Emil!", time: "1d" },
    ],
  },
  {
    id: "p6", authorId: "tural-mammadov", group: "milan", topic: "housing", time: "3d",
    title: "Looking for 2 flatmates near Città Studi from September",
    body: "Found a bright 3-bedroom, €720 each incl. bills, 8 min walk from PoliMi Leonardo campus. Quiet-ish, tidy, architecture and design people very welcome.",
    likes: 19,
    comments: [],
  },
  {
    id: "p7", authorId: "aysel-mirzayeva", group: "general", topic: "tips", time: "4d",
    title: "Things nobody tells you about the first month abroad",
    body: "Loneliness hits around week 3, not week 1. Plan something social for that week on purpose. And call home — but not every day.",
    likes: 203,
    comments: [
      { id: "c7", authorId: "mina-park", text: "Week 3 is so real. Joining a club saved me.", time: "3d" },
    ],
  },
];

