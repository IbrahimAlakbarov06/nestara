import type { Conversation, Post, StudyGroup, Exam } from "@/lib/types";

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

export const STUDY_GROUPS: StudyGroup[] = [
  { id: "g-ielts-7", title: "IELTS 7.5+ Speaking Club", exam: "IELTS", target: "7.5", level: "Upper-intermediate", schedule: "Evenings", mode: "Online", members: 18, capacity: 24, next: "Tue · 20:00", description: "Mock speaking parts 1–3 in pairs, with band-descriptor feedback after every round.", hostId: "aylin-karimova" },
  { id: "g-yos-math", title: "YÖS Maths Sprint", exam: "YÖS", target: "85+", level: "Intermediate", schedule: "Weekends", mode: "Both", city: "Baku", members: 11, capacity: 15, next: "Sat · 11:00", description: "Timed problem sets and IQ-section drills. We meet at a café in Baku and stream for remote members.", hostId: "nigar-hasanova" },
  { id: "g-sat-1450", title: "SAT 1450 Club", exam: "SAT", target: "1450", level: "Intermediate", schedule: "Weekends", mode: "Offline", city: "Baku", members: 9, capacity: 12, next: "Sun · 14:00", description: "Full Bluebook practice tests every other week, error-log reviews in between.", hostId: "rauf-ismayilov" },
  { id: "g-toefl-100", title: "TOEFL 100 Morning Crew", exam: "TOEFL", target: "100", level: "Advanced", schedule: "Mornings", mode: "Online", members: 14, capacity: 20, next: "Mon · 08:00", description: "Integrated writing templates and 45-minute listening drills before class.", hostId: "leyla-guliyeva" },
  { id: "g-det-125", title: "Duolingo 125 Fast Track", exam: "Duolingo", target: "125", level: "Intermediate", schedule: "Flexible", mode: "Online", members: 22, capacity: 30, next: "Wed · 19:30", description: "Read-and-select, interactive writing and video interview practice with weekly score checks.", hostId: "zahra-ahmadi" },
  { id: "g-ales", title: "ALES Quant & Verbal", exam: "ALES", target: "80+", level: "Intermediate", schedule: "Evenings", mode: "Online", members: 7, capacity: 12, next: "Thu · 21:00", description: "For master's applicants to Turkish universities. Past papers every week.", hostId: "kenan-huseynov" },
  { id: "g-tomer", title: "Türkçe Konuşalım · TÖMER B2", exam: "TÖMER", target: "B2", level: "Beginner", schedule: "Evenings", mode: "Both", city: "Istanbul", members: 16, capacity: 20, next: "Fri · 18:30", description: "Conversation-first Turkish practice with native-speaker volunteers. Çay is on us.", hostId: "elena-rossi" },
  { id: "g-gre", title: "GRE Verbal Vocabulary Lab", exam: "Other", target: "320+", level: "Advanced", schedule: "Mornings", mode: "Online", members: 6, capacity: 10, next: "Sat · 09:00", description: "Spaced-repetition vocab battles and reading-comprehension debriefs.", hostId: "aysel-mirzayeva" },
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

export const TOPICS = [
  { id: "qa", label: "Q&A" },
  { id: "housing", label: "Housing" },
  { id: "university", label: "Universities" },
  { id: "tips", label: "Moving tips" },
  { id: "experience", label: "Experiences" },
] as const;

export const POSTS: Post[] = [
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

/* ───────── Messages ───────── */
export const CONVERSATIONS: Conversation[] = [
  {
    id: "conv-aylin", withId: "aylin-karimova", unread: 2,
    messages: [
      { id: "m1", from: "them", text: "Hey! Saw you're also landing in Berlin in September 👋", time: "18:02" },
      { id: "m2", from: "me", text: "Yes!! TU Berlin too? Which programme?", time: "18:05" },
      { id: "m3", from: "them", text: "Computer Science. I found a 2-room flat in Neukölln, €640 each. Want to see it?", time: "18:07" },
      { id: "m4", from: "them", text: "I can share the listing link here 🙂", time: "18:07" },
    ],
  },
  {
    id: "conv-murad", withId: "murad-aliyev", unread: 0,
    messages: [
      { id: "m1", from: "me", text: "Salam Murad! Are you still looking for a flatmate in Warsaw?", time: "Yesterday" },
      { id: "m2", from: "them", text: "Salam! Yes, still looking. Budget around €450, close to the centre.", time: "Yesterday" },
      { id: "m3", from: "me", text: "Perfect, that's my range too. Let's do a call this week?", time: "Yesterday" },
    ],
  },
  {
    id: "conv-elena", withId: "elena-rossi", unread: 1,
    messages: [
      { id: "m1", from: "them", text: "Merhaba! Want to practise Turkish together on Fridays?", time: "Mon" },
    ],
  },
  {
    id: "conv-leyla", withId: "leyla-guliyeva", unread: 0,
    messages: [
      { id: "m1", from: "them", text: "Thanks for the TOEFL tips! Our group starts Monday at 8.", time: "Sun" },
      { id: "m2", from: "me", text: "Amazing, see you there ☕", time: "Sun" },
    ],
  },
];

export const AUTO_REPLIES = [
  "That sounds great! 🙌",
  "Haha yes, totally agree.",
  "Let me check and get back to you tonight.",
  "Nice — want to jump on a quick call this week?",
  "Perfect, I'll send you the details.",
  "Can't wait to finally meet in person! ✈️",
];
