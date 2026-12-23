/**
 * 43 more mock users (the 20 in mock-data.ts + these = 63; with the real accounts the site passes 100).
 * About 80% Azerbaijani, the rest from Georgia, Kazakhstan, Uzbekistan and Türkiye. Names are invented.
 * The people are listed by hand; bios, interests, roommate and study details are generated from a fixed seed,
 * so every run produces the same data (the script is idempotent).
 */
import { LIFESTYLE, SUGGESTED_INTERESTS } from "@/lib/options";
import type { Accommodation, Cleaning, Exam, Level, Schedule, Sleep, Smoking, StudyMode } from "@/lib/types";
import type { Mock, Roommate, Study } from "./mock-data";

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r = rng(104104);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
const shuffle = <T,>(xs: T[]): T[] => xs.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const between = (a: number, b: number) => Math.round(a + r() * (b - a));

/** [name, F|M, B|M, age, hometown, country, destination slug, university index, arrival, field, graduated from (masters), email, stopped (onboarding)] */
type Row = [string, "F" | "M", "B" | "M", number, string, string, string, number, string, string, string, string, ("basics" | "destination")?];
const AZ = "Azerbaijan";
const ROWS: Row[] = [
  // Berlin
  ["Günel Rzayeva", "F", "B", 18, "Baku", AZ, "berlin", 1, "2027-09", "Psychology", "", "gunel.rzayeva2007@gmail.com"],
  ["Vüsal Hacıyev", "M", "M", 24, "Baku", AZ, "berlin", 0, "2027-04", "Energy Engineering", "Baku Higher Oil School", "vusal.hajiyev.energy@gmail.com"],
  ["Pərvin Əsgərova", "F", "M", 25, "Ganja", AZ, "berlin", 2, "2027-09", "Political Science", "ADU", "parvin_asgarova@gmail.com"],
  ["Cavid Nəsirov", "M", "B", 19, "Sumgait", AZ, "berlin", 0, "2027-09", "Computer Science", "", "cavidnasirov_04@gmail.com"],
  ["Ruxsarə Bayramova", "F", "B", 18, "Baku", AZ, "", 0, "", "Architecture", "", "ruxsare.bayramova08@gmail.com", "basics"],
  ["Anar Süleymanov", "M", "M", 23, "Baku", AZ, "berlin", 1, "2027-04", "Economics", "UNEC", "a.suleymanov.unec@gmail.com"],
  ["Tamar Kapanadze", "F", "M", 24, "Tbilisi", "Georgia", "berlin", 2, "2027-03", "Public Policy", "Ilia State University", "tamar.kapanadze.ge@gmail.com"],
  // Istanbul
  ["Samirə Kərimli", "F", "B", 18, "Shaki", AZ, "istanbul", 1, "2027-09", "Architecture", "", "samira.kerimli07@gmail.com"],
  ["Ramin Mirzəyev", "M", "B", 19, "Baku", AZ, "istanbul", 0, "2027-09", "Computer Engineering", "", "raminmirzayev19@gmail.com"],
  ["Nicat Şükürov", "M", "M", 25, "Baku", AZ, "istanbul", 2, "2027-02", "International Relations", "BANM", "nijat.shukurov@gmail.com"],
  ["Xədicə Rüstəmova", "F", "M", 23, "Lankaran", AZ, "istanbul", 4, "2027-09", "Public Law", "BDU", "khadija.rustamova99@gmail.com"],
  ["Aigerim Sarsenova", "F", "B", 18, "Almaty", "Kazakhstan", "istanbul", 3, "2027-09", "Business", "", "aigerim.sarsenova@gmail.com"],
  // Budapest
  ["Ülkər Hüseynli", "F", "B", 18, "Mingachevir", AZ, "budapest", 0, "2027-08", "Medicine", "", "ulker_huseynli@gmail.com"],
  ["Fuad Qurbanov", "M", "B", 19, "Baku", AZ, "budapest", 2, "2027-08", "Mechanical Engineering", "", "fuadqurbanov.bme@gmail.com"],
  ["Emin Abdullayev", "M", "M", 24, "Baku", AZ, "budapest", 3, "2027-09", "Finance", "ASOIU", "emin.abdullayev.finance@gmail.com"],
  ["Madina Yusupova", "F", "B", 18, "Tashkent", "Uzbekistan", "budapest", 1, "2027-09", "Psychology", "", "madina.yusupova.uz@gmail.com"],
  // Warsaw
  ["Lalə İbrahimova", "F", "B", 19, "Shamakhi", AZ, "warsaw", 2, "2027-09", "Business", "", "lale.ibrahimova06@gmail.com"],
  ["Samir Tağıyev", "M", "M", 26, "Baku", AZ, "warsaw", 1, "2027-02", "Software Engineering", "UNEC", "samir_taghiyev@gmail.com"],
  ["Aytən Orucova", "F", "B", 18, "Zagatala", AZ, "", 0, "", "Medicine", "", "ayten.orucova2008@gmail.com", "destination"],
  ["Jasur Rakhmonov", "M", "M", 24, "Samarkand", "Uzbekistan", "warsaw", 0, "2027-04", "Data Science", "Westminster International University in Tashkent", "jasur.rakhmonov95@gmail.com"],
  // Munich
  ["Rauf Allahverdiyev", "M", "M", 25, "Baku", AZ, "munich", 0, "2027-04", "Data Science", "ADA University", "rauf.allahverdiyev@gmail.com"],
  ["Sevinc Ağayeva", "F", "B", 19, "Baku", AZ, "", 0, "", "Business Administration", "", "sevinc_agayeva07@gmail.com", "destination"],
  ["Dauren Kassymov", "M", "M", 26, "Astana", "Kazakhstan", "munich", 0, "2027-04", "Mechanical Engineering", "Nazarbayev University", "dauren.kassymov@gmail.com"],
  ["Zeynep Arslan", "F", "M", 24, "Istanbul", "Türkiye", "munich", 0, "2027-04", "Architecture", "Boğaziçi University", "zeynep.arslan95@gmail.com"],
  // London
  ["Könül Səmədova", "F", "M", 24, "Baku", AZ, "london", 3, "2027-09", "Economics", "ADA University", "konul.samadova.london@gmail.com"],
  ["Tofiq Hümbətov", "M", "M", 27, "Baku", AZ, "london", 1, "2027-09", "Banking and Finance", "BANM", "tofig.humbatov@gmail.com"],
  ["Mehriban Əliyarova", "F", "M", 22, "Ganja", AZ, "", 0, "", "Computer Science", "Khazar University", "mehriban.aliyarova@gmail.com", "destination"],
  // Vienna
  ["İlkin Kazımov", "M", "B", 19, "Baku", AZ, "vienna", 1, "2027-09", "Informatics", "", "ilkinkazimov2007@gmail.com"],
  ["Nərgiz Vəliyeva", "F", "M", 23, "Quba", AZ, "vienna", 2, "2027-02", "Marketing", "BDU", "nargiz.valiyeva03@gmail.com"],
  // Prague
  ["Zaur Quliyev", "M", "B", 18, "Baku", AZ, "prague", 1, "2027-09", "Computer Science", "", "zaur.guliyev.cs@gmail.com"],
  ["Giorgi Lomidze", "M", "M", 25, "Batumi", "Georgia", "prague", 0, "2027-02", "International Law", "Tbilisi State University", "giorgi.lomidze@gmail.com"],
  // Riga
  ["Röya Nəbiyeva", "F", "B", 18, "Baku", AZ, "", 0, "", "Economics", "", "roya.nabiyeva2008@gmail.com", "basics"],
  ["Nahid Şahbazov", "M", "M", 26, "Nakhchivan", AZ, "riga", 1, "2027-02", "Electrical Engineering", "ADU", "nahid.shahbazov@gmail.com"],
  // Tallinn, Vilnius
  ["Gülşən Məmmədova", "F", "M", 24, "Baku", AZ, "tallinn", 0, "2027-09", "Cybersecurity", "ADA University", "gulshan.mammadova@gmail.com"],
  ["Arzu Cəbrayılova", "F", "B", 18, "Sumgait", AZ, "vilnius", 0, "2027-09", "Medicine", "", "arzu_jabrayilova@gmail.com"],
  ["Mahir Ələkbərov", "M", "M", 25, "Baku", AZ, "vilnius", 3, "2027-02", "MBA", "Khazar University", "mahir.alakbarov.mba@gmail.com"],
  // Amsterdam
  ["Ayan Hacıyeva", "F", "M", 23, "Baku", AZ, "amsterdam", 0, "2027-09", "Artificial Intelligence", "ADA University", "ayan.hajiyeva@gmail.com"],
  ["Kənan Zeynalov", "M", "M", 24, "Baku", AZ, "amsterdam", 1, "2027-02", "Finance", "UNEC", "kenan.zeynalov98@gmail.com"],
  ["Elif Yalçın", "F", "M", 23, "Izmir", "Türkiye", "amsterdam", 0, "2027-09", "Media Studies", "Ege University", "elif.yalcin.izmir@gmail.com"],
  // Milan, Ankara, Vienna
  ["Ellada Tahirova", "F", "B", 19, "Ganja", AZ, "milan", 0, "2027-09", "Architecture", "", "ellada.tahirova2006@gmail.com"],
  ["Ceyhun Mustafazadə", "M", "B", 18, "Baku", AZ, "milan", 1, "2027-09", "Economics", "", "ceyhun.mustafazade@gmail.com"],
  ["Amil Rəsulov", "M", "B", 18, "Baku", AZ, "ankara", 0, "2027-09", "Electrical Engineering", "", "amil_rasulov07@gmail.com"],
  ["Burak Şahin", "M", "B", 19, "Ankara", "Türkiye", "", 0, "", "Computer Science", "", "burak.sahin2007@gmail.com", "basics"],
];

const CITY_NAME: Record<string, string> = { berlin: "Berlin", munich: "Munich", istanbul: "Istanbul", budapest: "Budapest", warsaw: "Warsaw", london: "London", vienna: "Vienna", prague: "Prague", riga: "Riga", tallinn: "Tallinn", vilnius: "Vilnius", amsterdam: "Amsterdam", milan: "Milan", ankara: "Ankara" };
const RENT: Record<string, [number, number]> = { berlin: [450, 650], munich: [600, 800], istanbul: [250, 400], budapest: [300, 420], warsaw: [300, 430], london: [800, 1100], vienna: [450, 600], prague: [380, 520], riga: [280, 380], tallinn: [330, 430], vilnius: [300, 400], amsterdam: [750, 1000], milan: [500, 700], ankara: [200, 300] };
const LEARNING: Record<string, string> = { berlin: "German", munich: "German", vienna: "German", warsaw: "Polish", budapest: "Hungarian", prague: "Czech", riga: "Latvian", vilnius: "Lithuanian", tallinn: "Estonian", istanbul: "Turkish", ankara: "Turkish", milan: "Italian", amsterdam: "Dutch" };
const COUNTRY_OF: Record<string, string> = { berlin: "DE", munich: "DE", vienna: "AT", istanbul: "TR", ankara: "TR", budapest: "HU", london: "GB", warsaw: "PL", prague: "CZ", riga: "LV", tallinn: "EE", vilnius: "LT", amsterdam: "NL", milan: "IT" };

const scholarship = (country: string, degree: "B" | "M", home: string): string | null => {
  if (home !== AZ) return null;
  if (country === "TR") return "Türkiye Bursları";
  if (country === "HU") return "Stipendium Hungaricum";
  if (country === "DE" && degree === "M") return "DAAD";
  if (country === "GB" && degree === "M") return "Chevening";
  return degree === "M" && r() < 0.3 ? "State Program" : null;
};

const bioEn = (f: string, c: string, s: string | null): string[] => [
  `Heading to ${c} for ${f}. First time living abroad, a bit nervous but mostly excited.`,
  `${f} student-to-be. Looking for a roommate from Azerbaijan, non-smoker if possible.`,
  `I like football, tea and long walks. Let's meet before we all land in ${c}.`,
  `Planning to explore ${c} on weekends. Anyone up for a good coffee or a day trip?`,
  `Studying ${f}. Open to sharing a flat and splitting the costs.`,
  ...(s ? [`Got the ${s} scholarship! Happy to share what I learned about the application.`, `${f} in ${c} with the ${s} scholarship. Ask me anything about the process.`] : []),
];
const bioAz = (f: string, c: string, s: string | null): string[] => [
  `${c}də ${f} oxuyacağam. İlk dəfə xaricdə yaşayacağam, çox həyəcanlıyam.`,
  `Azərbaycandan olan otaq yoldaşı axtarıram. Təmiz və sakit yaşamağı sevirəm.`,
  ...(s ? [`${s} təqaüdü ilə gedirəm. Müraciət barədə sualınız olsa, məmnuniyyətlə kömək edərəm.`] : []),
];

function studyFor(degree: "B" | "M", dest: string): Study {
  const country = COUNTRY_OF[dest];
  const exam: Exam =
    country === "TR"
      ? degree === "B" ? "YÖS" : pick(["ALES", "TÖMER"] as const)
      : degree === "B" ? pick(["IELTS", "IELTS", "TOEFL", "SAT", "Duolingo"] as const)
      : country === "DE" || country === "AT" ? pick(["Other", "IELTS"] as const)
      : pick(["IELTS", "IELTS", "TOEFL", "Other"] as const);
  const target =
    exam === "IELTS" ? pick(["6.5", "7.0", "7.5", "8.0"]) :
    exam === "TOEFL" ? String(between(90, 110)) :
    exam === "Duolingo" ? String(between(115, 135)) :
    exam === "SAT" ? String(Math.round(between(1300, 1500) / 10) * 10) :
    exam === "YÖS" ? String(between(75, 95)) :
    exam === "ALES" ? String(between(70, 90)) :
    exam === "TÖMER" ? pick(["B2", "C1"]) :
    country === "DE" || country === "AT" ? pick(["Goethe B1", "Goethe B2"]) : `GRE ${between(310, 330)}`;
  return { exam, target, level: pick<Level>(["Intermediate", "Upper-intermediate", "Advanced"]), schedule: pick<Schedule>(["Mornings", "Evenings", "Weekends", "Flexible"]), mode: pick<StudyMode>(["Online", "Online", "Both", "Offline"]) };
}

function roommateFor(dest: string, gender: "F" | "M"): Roommate {
  const [lo, hi] = RENT[dest]!;
  const habits = shuffle([...LIFESTYLE]).slice(0, between(1, 3));
  return {
    budget: Math.round(between(lo, hi) / 10) * 10,
    accommodation: pick<Accommodation>(["Shared apartment", "Shared apartment", "Student dorm", "Private room", "Studio share"]),
    lifestyle: habits,
    smoking: pick<Smoking>(["Non-smoker", "Non-smoker", "Non-smoker", "Outside only"]),
    cleaning: pick<Cleaning>(["Very tidy", "Tidy", "Tidy", "Relaxed"]),
    sleep: pick<Sleep>(["Early bird", "Flexible", "Flexible", "Night owl"]),
    pref: gender && r() < 0.5 ? "same" : "any",
  };
}

const LANG_HOME: Record<string, string[]> = { Azerbaijan: ["Azerbaijani"], Georgia: ["Georgian"], Kazakhstan: ["Kazakh", "Russian"], Uzbekistan: ["Uzbek", "Russian"], "Türkiye": ["Turkish"] };

function build(): Mock[] {
  const done = ROWS.map((row, i) => [row, i] as const).filter(([row]) => !row[12]).map(([, i]) => i);
  const flag = (n: number) => new Set(shuffle([...done]).slice(0, n));
  const roommate = flag(17), study = flag(13), bio = flag(24);
  return ROWS.map((row, i): Mock => {
    const [name, g, d, age, home, country, dest, uni, month, field, grad, email, stopped] = row;
    const degree = d === "B" ? "bachelor" : "master";
    const gender = g === "F" ? "female" : "male";
    const key = `x${String(i + 1).padStart(2, "0")}`;
    const status = degree === "bachelor" ? `School graduate · BSc ${field}` : `${grad} graduate · MSc ${field}`;
    const langs = [...LANG_HOME[country]!];
    if (country === AZ) langs.push("English", ...(r() < 0.5 ? ["Russian"] : []), ...(r() < 0.5 ? ["Turkish"] : []));
    else langs.push("English");
    const base: Mock = { key, legacy: "", name, email, gender, age, degree, status: stopped ? "" : status, languages: langs, from: [home, country], kind: "basic" };
    if (stopped) return { ...base, kind: "onboarding", stoppedAt: stopped, status: "", languages: [...langs] };

    const cityName = CITY_NAME[dest]!;
    if (LEARNING[dest] && country === AZ && r() < 0.5) langs.push(`${LEARNING[dest]} (learning)`);
    const out: Mock = { ...base, languages: langs, dest: [dest, uni, month] };
    if (bio.has(i)) {
      const s = scholarship(COUNTRY_OF[dest]!, d, country);
      out.kind = "full";
      out.interests = shuffle([...SUGGESTED_INTERESTS]).slice(0, between(3, 4));
      out.bio = pick(country === AZ && r() < 0.25 ? bioAz(field, cityName, s) : bioEn(field, cityName, s));
    }
    if (roommate.has(i)) out.roommate = roommateFor(dest, g);
    if (study.has(i)) out.study = studyFor(d, dest);
    return out;
  });
}

export const EXTRA: Mock[] = build();

/** The study group (mock-data GROUPS key) a study-goal user may join, by exam; null when there is none. */
export const GROUP_FOR_EXAM = (s: Study): string | null => {
  switch (s.exam) {
    case "IELTS": return "ielts-speaking";
    case "SAT": return "sat-math";
    case "YÖS": return "yos-turkiye";
    case "TOEFL": return "toefl-writing";
    case "ALES": return "ales";
    case "Duolingo": return "det";
    case "Other": return s.target.startsWith("GRE") ? "gre-quant" : null;
    default: return null; // TÖMER: that group is full
  }
};
