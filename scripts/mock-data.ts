/**
 * The data behind scripts/seed-mock-users.ts: 20 young Azerbaijanis going abroad to study, their
 * connections, and the study groups they run. Names are invented; nobody here is a real person.
 */
import type { Accommodation, Cleaning, DegreeLevel, Exam, Gender, Level, Lifestyle, RoommateGender, Schedule, Sleep, Smoking, StudyMode } from "@/lib/types";

export interface Roommate {
  budget: number;
  accommodation: Accommodation;
  lifestyle: Lifestyle[];
  smoking: Smoking;
  cleaning: Cleaning;
  sleep: Sleep;
  pref: RoommateGender;
}
export interface Study {
  exam: Exam;
  target: string;
  level: Level;
  schedule: Schedule;
  mode: StudyMode;
}
export interface Mock {
  key: string; // stable handle: connections, groups and the in-place update match on it
  /** The address this slot had before the Azerbaijani refresh; used once to find the existing row. */
  legacy: string;
  name: string;
  email: string;
  gender: Gender;
  age: number;
  degree: DegreeLevel;
  status: string;
  languages: string[];
  from: [city: string, country: string];
  /** lib/geo city slug, index into that city's universities, arrival month (2027-01 … 2027-09). Active users only. */
  dest?: [slug: string, university: number, arrival: string];
  kind: "full" | "basic" | "onboarding";
  /** Onboarding users only: "destination" = step 1 saved, "basics" = only name + gender. */
  stoppedAt?: "basics" | "destination";
  interests?: string[];
  bio?: string;
  roommate?: Roommate;
  study?: Study;
}

const AZ = "Azerbaijan";
const grad = (uni: string, field: string) => `${uni} graduate · MSc ${field}`;
const school = (field: string) => `School graduate · BSc ${field}`;

export const PEOPLE: Mock[] = [
  /* ── Berlin (five people, bachelors and masters) ── */
  { key: "aylin", legacy: "aylin_k2005@gmail.com", name: "Nigar Aliyeva", email: "nigar.aliyeva95@gmail.com", gender: "female", age: 24, degree: "master", status: grad("ADA University", "Data Science"), languages: ["Azerbaijani", "English", "Russian", "German (learning)"],
    from: ["Baku", AZ], dest: ["berlin", 0, "2027-09"], kind: "full",
    interests: ["Tech", "Books", "Coffee", "Travel"], bio: "DAAD scholarship, MSc Data Science in Berlin. First time living abroad, so I'd love to share a flat with another girl from Azerbaijan.",
    roommate: { budget: 550, accommodation: "Shared apartment", lifestyle: ["Quiet", "Loves cooking"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Early bird", pref: "same" },
    study: { exam: "IELTS", target: "7.5", level: "Advanced", schedule: "Evenings", mode: "Both" } },
  { key: "emre", legacy: "yildirim.emre03@gmail.com", name: "Rəşad Məmmədov", email: "resad.m.2007@gmail.com", gender: "male", age: 19, degree: "bachelor", status: school("Computer Science"), languages: ["Azerbaijani", "English", "Turkish", "Russian"],
    from: ["Baku", AZ], dest: ["berlin", 1, "2027-09"], kind: "full",
    interests: ["Gaming", "Tech", "Football", "Music"], bio: "Just finished school in Baku. Starting Computer Science in Berlin, looking for a flatmate from Azerbaijan or Türkiye. I play football on weekends.",
    roommate: { budget: 500, accommodation: "Shared apartment", lifestyle: ["Sporty", "Social", "Gamer"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Night owl", pref: "any" },
    study: { exam: "SAT", target: "1450", level: "Upper-intermediate", schedule: "Weekends", mode: "Both" } },
  { key: "arjun", legacy: "arjunmehta2004@gmail.com", name: "Tural Quliyev", email: "tural.quliyev.sg@gmail.com", gender: "male", age: 18, degree: "bachelor", status: school("Mechanical Engineering"), languages: ["Azerbaijani", "English", "Russian"],
    from: ["Sumgait", AZ], dest: ["berlin", 0, "2027-09"], kind: "basic",
    study: { exam: "IELTS", target: "6.5", level: "Intermediate", schedule: "Evenings", mode: "Online" } },
  { key: "sara", legacy: "sara.ahm04@gmail.com", name: "Aysel Hüseynova", email: "aysel_huseynova@gmail.com", gender: "female", age: 23, degree: "master", status: grad("UNEC", "Public Policy"), languages: ["Azerbaijani", "English", "Turkish", "German (learning)"],
    from: ["Ganja", AZ], dest: ["berlin", 2, "2027-04"], kind: "full",
    interests: ["Books", "Languages", "Art", "Hiking"], bio: "UNEC graduate, heading to Berlin for a master's in Public Policy. I'm learning German and drinking too much tea.",
    roommate: { budget: 480, accommodation: "Student dorm", lifestyle: ["Quiet", "Homebody"], smoking: "Non-smoker", cleaning: "Very tidy", sleep: "Early bird", pref: "same" },
    study: { exam: "Other", target: "Goethe B2", level: "Intermediate", schedule: "Evenings", mode: "Online" } },
  { key: "zhou", legacy: "zhoumeilin2007@gmail.com", name: "Leyla Əhmədova", email: "leylaahmadova.official@gmail.com", gender: "female", age: 18, degree: "bachelor", status: school("Business"), languages: ["Azerbaijani", "English", "Russian"],
    from: ["Baku", AZ], dest: ["berlin", 1, "2027-09"], kind: "full",
    interests: ["Dance", "Music", "Cooking", "Fitness"], bio: "Birinci dəfə xaricdə yaşayacağam! Berlində biznes oxuyacağam, Azərbaycandan olan bir qız yataq yoldaşı axtarıram.",
    roommate: { budget: 600, accommodation: "Private room", lifestyle: ["Social", "Loves cooking", "Music"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", pref: "same" },
    study: { exam: "IELTS", target: "7.0", level: "Upper-intermediate", schedule: "Mornings", mode: "Both" } },
  /* ── Warsaw ── */
  { key: "oksana", legacy: "o.melnyk04@gmail.com", name: "Gülnar Rəhimova", email: "gulnar.rahimova03@gmail.com", gender: "female", age: 19, degree: "bachelor", status: school("Medicine"), languages: ["Azerbaijani", "English", "Russian", "Polish (learning)"],
    from: ["Shaki", AZ], dest: ["warsaw", 0, "2027-09"], kind: "full",
    interests: ["Books", "Languages", "Coffee", "Hiking"], bio: "Şəkidən Varşavaya, tibb təhsili üçün. Polşa dilini öyrənirəm. Azərbaycanlı yataq yoldaşı axtarıram.",
    roommate: { budget: 380, accommodation: "Shared apartment", lifestyle: ["Quiet", "Pet-friendly"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Early bird", pref: "same" },
    study: { exam: "Duolingo", target: "125", level: "Intermediate", schedule: "Flexible", mode: "Online" } },
  { key: "dilnoza", legacy: "dilnoza.rkh@gmail.com", name: "Elvin Cəfərov", email: "elvincaferov.petro@gmail.com", gender: "male", age: 25, degree: "master", status: grad("Baku Higher Oil School", "Software Engineering"), languages: ["Azerbaijani", "English", "Russian", "Polish (learning)"],
    from: ["Baku", AZ], dest: ["warsaw", 1, "2027-02"], kind: "basic",
    study: { exam: "Other", target: "GRE 320", level: "Advanced", schedule: "Weekends", mode: "Online" } },
  /* ── One or two people each ── */
  { key: "nurlan", legacy: "nurlan_a2005@gmail.com", name: "Kamran Babayev", email: "kamran_b94@gmail.com", gender: "male", age: 26, degree: "master", status: grad("BDU", "International Relations"), languages: ["Azerbaijani", "English", "Turkish", "Russian"],
    from: ["Baku", AZ], dest: ["istanbul", 0, "2027-02"], kind: "full",
    interests: ["Football", "Travel", "Books", "Film"], bio: "Türkiye Bursları scholar, MA in International Relations in Istanbul. Happy to help other Azerbaijanis with the application and moving.",
    roommate: { budget: 350, accommodation: "Shared apartment", lifestyle: ["Social", "Sporty"], smoking: "Outside only", cleaning: "Relaxed", sleep: "Flexible", pref: "any" },
    study: { exam: "TÖMER", target: "C1", level: "Upper-intermediate", schedule: "Mornings", mode: "Both" } },
  { key: "marco", legacy: "mbellini.official@gmail.com", name: "Fidan Nəbiyeva", email: "fidan.nabiyeva.mgc@gmail.com", gender: "female", age: 18, degree: "bachelor", status: school("Medicine"), languages: ["Azerbaijani", "English", "Russian"],
    from: ["Mingachevir", AZ], dest: ["budapest", 0, "2027-08"], kind: "basic",
    study: { exam: "IELTS", target: "6.5", level: "Intermediate", schedule: "Evenings", mode: "Online" } },
  { key: "sofia", legacy: "sofisunny02@gmail.com", name: "Səbinə Qasımova", email: "sabina_q.finance@gmail.com", gender: "female", age: 25, degree: "master", status: grad("ASOIU", "Finance"), languages: ["Azerbaijani", "English", "Turkish"],
    from: ["Baku", AZ], dest: ["ankara", 0, "2027-09"], kind: "full",
    interests: ["Dance", "Film", "Cooking", "Languages"], bio: "Maliyyə üzrə magistr, Ankara. Türkiye Bursları ilə gedirəm. Bakıdan olan başqa qızlarla tanış olmaq istərdim.",
    roommate: { budget: 280, accommodation: "Studio share", lifestyle: ["Social", "Loves cooking", "Music"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", pref: "same" },
    study: { exam: "ALES", target: "80", level: "Upper-intermediate", schedule: "Flexible", mode: "Both" } },
  { key: "nino", legacy: "nberidze_06@gmail.com", name: "Ülvi Sadıqov", email: "ulvi.s.lenkeran@gmail.com", gender: "male", age: 19, degree: "bachelor", status: school("Computer Science"), languages: ["Azerbaijani", "English", "Turkish"],
    from: ["Lankaran", AZ], dest: ["debrecen", 0, "2027-09"], kind: "basic" },
  { key: "lukas", legacy: "hoffmann.lukas01@gmail.com", name: "Orxan İsmayılov", email: "orxan.ismayilov@gmail.com", gender: "male", age: 22, degree: "master", status: grad("Khazar University", "Software Engineering"), languages: ["Azerbaijani", "English", "Russian", "German (learning)"],
    from: ["Baku", AZ], dest: ["munich", 0, "2027-04"], kind: "basic",
    study: { exam: "TOEFL", target: "105", level: "Advanced", schedule: "Evenings", mode: "Online" } },
  { key: "diego", legacy: "dieguito.rz01@gmail.com", name: "Nərmin Zeynalova", email: "narminzeynalova_az@gmail.com", gender: "female", age: 23, degree: "master", status: grad("ADU", "Public Policy"), languages: ["Azerbaijani", "English", "Russian"],
    from: ["Baku", AZ], dest: ["london", 0, "2027-09"], kind: "full",
    interests: ["Photography", "Coffee", "Music", "Travel"], bio: "Chevening scholar, MSc Public Policy in London. Looking for a room near the university, ideally with another Azerbaijani student.",
    roommate: { budget: 850, accommodation: "Shared apartment", lifestyle: ["Quiet", "Music"], smoking: "Non-smoker", cleaning: "Very tidy", sleep: "Early bird", pref: "same" },
    study: { exam: "IELTS", target: "7.0", level: "Advanced", schedule: "Mornings", mode: "Online" } },
  { key: "mateusz", legacy: "m.kowalczyk06@gmail.com", name: "Əli Rzayev", email: "ali.rzayev.nax@gmail.com", gender: "male", age: 18, degree: "bachelor", status: school("Architecture"), languages: ["Azerbaijani", "English", "Turkish"],
    from: ["Nakhchivan", AZ], dest: ["istanbul", 1, "2027-09"], kind: "basic",
    study: { exam: "YÖS", target: "85", level: "Intermediate", schedule: "Weekends", mode: "Both" } },
  { key: "jiwoo", legacy: "jiwoo.pk03@gmail.com", name: "Zəhra Mustafayeva", email: "zehra.mustafayeva07@gmail.com", gender: "female", age: 19, degree: "bachelor", status: school("Business"), languages: ["Azerbaijani", "English", "Russian"],
    from: ["Shamakhi", AZ], dest: ["riga", 0, "2027-08"], kind: "basic",
    study: { exam: "TOEFL", target: "90", level: "Intermediate", schedule: "Mornings", mode: "Online" } },
  /* ── Still in onboarding ── */
  { key: "chinedu", legacy: "cokafor.real@gmail.com", name: "Rüstəm Orucov", email: "rustam.orucov.baku@gmail.com", gender: "male", age: 18, degree: "bachelor", status: "", languages: ["Azerbaijani", "English"], from: ["Baku", AZ], kind: "onboarding", stoppedAt: "destination" },
  { key: "omar", legacy: "hassan.omar2002@gmail.com", name: "Murad Nağıyev", email: "murad.naghiyev@gmail.com", gender: "male", age: 24, degree: "master", status: "", languages: ["Azerbaijani", "English", "Russian"], from: ["Ganja", AZ], kind: "onboarding", stoppedAt: "destination" },
  { key: "camila", legacy: "camibrasil08@gmail.com", name: "Ləman Abbasova", email: "leman.abbasova08@gmail.com", gender: "female", age: 18, degree: "bachelor", status: "", languages: ["Azerbaijani", "English"], from: ["Baku", AZ], kind: "onboarding", stoppedAt: "destination" },
  { key: "linh", legacy: "linhtran.2005@gmail.com", name: "Aynur Səfərova", email: "aynur.safarova.quba@gmail.com", gender: "female", age: 22, degree: "master", status: "", languages: ["Azerbaijani", "English", "Turkish"], from: ["Quba", AZ], kind: "onboarding", stoppedAt: "basics" },
  { key: "hira", legacy: "h.malik02@gmail.com", name: "Rövşən Bağırov", email: "rovshan_bagirov01@gmail.com", gender: "male", age: 18, degree: "bachelor", status: "", languages: ["Azerbaijani", "English"], from: ["Sumgait", AZ], kind: "onboarding", stoppedAt: "basics" },
];

// Same-city (or same-university) pairs only, between active users. Berlin has five people, Warsaw two.
export const ACCEPTED: [string, string][] = [
  ["aylin", "sara"], ["aylin", "zhou"], ["emre", "arjun"], ["emre", "sara"], ["arjun", "zhou"], ["sara", "zhou"], ["oksana", "dilnoza"], ["aylin", "emre"],
];
export const PENDING: [from: string, to: string][] = [["arjun", "aylin"], ["zhou", "emre"], ["sara", "arjun"]];
// With the owner: full profiles only. Incoming = the mock user asked, the owner hasn't answered.
export const OWNER_ACCEPTED = ["oksana", "nurlan"];
export const OWNER_INCOMING = ["diego", "sofia"];
export const OWNER_EMAIL = "ibosshy@gmail.com";
/** The IELTS group the owner is a (non-owner) member of. */
export const OWNER_GROUP = "ielts-speaking";

/* ───────────────────────────── Study groups ───────────────────────────── */

export interface GroupSessionPlan {
  day: number; // days from today (negative = past), Baku calendar day
  hour: number; // Baku time (UTC+4)
  minutes: number;
  topic: string;
  location?: string;
}
/** [sender key, days ago (≥1), hour in Baku, text] */
export type ChatPlan = [string, number, number, string];
export interface GroupPlan {
  key: string;
  title: string;
  description: string;
  exam: Exam;
  examName?: string;
  target: string;
  level: Level;
  schedule: Schedule;
  mode: StudyMode;
  city?: [string, string]; // English name from lib/geo + country, for offline / hybrid groups
  capacity: number;
  visibility: "public" | "private";
  host: string;
  members: string[]; // includes the host
  sessions: GroupSessionPlan[];
  chat: ChatPlan[];
}

const BAKU_PLACE = "Bakı (şəhər mərkəzi, dəqiq ünvan qrupda)";

export const GROUPS: GroupPlan[] = [
  { key: "ielts-speaking", title: "IELTS 7+ Speaking Club — Bakı", exam: "IELTS", target: "7.0", level: "Upper-intermediate", schedule: "Evenings", mode: "Offline", city: ["Baku", "Azerbaijan"], capacity: 12, visibility: "public", host: "aylin",
    description: "Həftədə iki dəfə speaking məşqi: Part 2 cue card-lar, qarşılıqlı feedback və tam mock test. 6.5+ səviyyəsi olanlar üçün.",
    members: ["aylin", "zhou", "arjun", "marco", "oksana", "jiwoo", "diego", "sara"],
    sessions: [
      { day: -4, hour: 20, minutes: 90, topic: "Tanışlıq + Part 1 warm-up", location: BAKU_PLACE },
      { day: 2, hour: 20, minutes: 90, topic: "Part 2 cue cards + peer feedback", location: BAKU_PLACE },
      { day: 9, hour: 20, minutes: 90, topic: "Part 3: technology & education", location: BAKU_PLACE },
      { day: 16, hour: 20, minutes: 120, topic: "Full mock speaking test", location: BAKU_PLACE },
    ],
    chat: [
      ["aylin", 13, 20, "Salam hamıya! Çərşənbə axşamı 20:00-da ilk görüşümüz var. Part 2 üçün cue card-ları mən hazırlayıram."],
      ["zhou", 13, 21, "Super, mən gələcəyəm. Speaking-də ən çox fillers ilə problemim var 😅"],
      ["arjun", 11, 19, "Salam! Offline olacaq, yoxsa online?"],
      ["aylin", 11, 19, "Bakıda offline, qrupda ünvanı yazacam. Qeydlər burada paylaşılacaq."],
      ["diego", 9, 22, "Dünən Part 3-də 'technology and education' mövzusunu məşq etdim. Kim cüt olmaq istəyər?"],
      ["oksana", 9, 22, "Mən hazıram! Cümə axşamı axşam uyğundur?"],
      ["marco", 6, 18, "Xatırlatma: bu gün 20:00. Cue card: 'Describe a place you want to visit'."],
      ["sara", 5, 23, "Dünənki sessiyaya görə sağ olun, feedback çox faydalı idi. Linking words-ə daha çox diqqət edəcəm."],
      ["jiwoo", 3, 20, "Can we do one session in English-only mode? I'd like to practise the full test format."],
      ["aylin", 3, 20, "Of course! Next Saturday will be the full mock test format."],
    ] },
  { key: "sat-math", title: "SAT Math Sprint", exam: "SAT", target: "1450", level: "Upper-intermediate", schedule: "Weekends", mode: "Online", capacity: 10, visibility: "public", host: "emre",
    description: "Hər həftə 20 suallıq Math sprint və Bluebook practice testlərin birgə təhlili. Hədəf: 1400+.",
    members: ["emre", "arjun", "zhou", "oksana", "mateusz", "jiwoo"],
    sessions: [
      { day: -5, hour: 21, minutes: 60, topic: "Algebra warm-up set" },
      { day: 3, hour: 21, minutes: 90, topic: "Practice test #3 review" },
      { day: 10, hour: 21, minutes: 90, topic: "Geometry & trigonometry" },
    ],
    chat: [
      ["emre", 12, 21, "Salam! SAT Math üçün həftəlik 20 sual sprint edirik. İlk set bazar ertəsi paylaşılacaq."],
      ["arjun", 12, 22, "Hansı mənbədən? Khan Academy yoxsa Bluebook?"],
      ["emre", 12, 22, "Bluebook-dakı practice testlərdən. Hər kəs hesab açsın."],
      ["zhou", 8, 19, "Geometry hissəsi çox çətin gəldi. Kim izah edə bilər?"],
      ["oksana", 8, 20, "Mən Reading-i daha yaxşı bilirəm, Math-da qarşılıqlı kömək edə bilərik."],
      ["mateusz", 4, 21, "Practice test #2: 1380. Hədəf 1450-dir, getdikcə yaxşılaşır 💪"],
      ["emre", 2, 20, "Əla! Cümə günü Zoom-da səhvlər üzərində işləyəcəyik."],
    ] },
  { key: "yos-turkiye", title: "Türkiye Bursları + YÖS hazırlıq", exam: "YÖS", target: "85", level: "Intermediate", schedule: "Weekends", mode: "Both", city: ["Baku", "Azerbaijan"], capacity: 20, visibility: "public", host: "mateusz",
    description: "Türkiye Bursları müraciəti (sənədlər, motivasiya məktubu) və YÖS deneme sınavları. Bakıda offline, qalan vaxt online.",
    members: ["mateusz", "nurlan", "emre", "marco", "jiwoo", "arjun", "zhou"],
    sessions: [
      { day: -3, hour: 18, minutes: 90, topic: "Burs müraciəti: sənəd siyahısı", location: BAKU_PLACE },
      { day: 4, hour: 18, minutes: 120, topic: "YÖS deneme sınavı #1", location: BAKU_PLACE },
      { day: 11, hour: 18, minutes: 120, topic: "YÖS Geometri strategiyası", location: BAKU_PLACE },
    ],
    chat: [
      ["mateusz", 14, 17, "Salam arkadaşlar! Türkiye Bursları son tarih Şubat'ta, başvuru evraklarını birlikte kontrol edelim."],
      ["nurlan", 13, 18, "Ben geçen yıl başvurdum, motivasyon mektubu için yardımcı olabilirim."],
      ["marco", 10, 20, "Motivasiya məktubunu neçə sözlə yazmaq lazımdır?"],
      ["nurlan", 10, 20, "Maksimum 1 səhifə, konkret məqsədlər yaz. Şablon paylaşıram."],
      ["emre", 7, 21, "YÖS-də Geometri hissəsində vaxt çatmır, strategiya necədir?"],
      ["mateusz", 6, 21, "Önce kolay soruları çöz, geometriyi sona bırak. Cumartesi deneme sınavı var."],
      ["jiwoo", 3, 19, "Cumartesi deneme için kayıt oldum. Teşekkürler!"],
      ["arjun", 1, 22, "Salam, mən də qoşuldum, bu həftə sonu görüşərik."],
    ] },
  { key: "toefl-writing", title: "TOEFL iBT 100+ Writing Lab", exam: "TOEFL", target: "100", level: "Advanced", schedule: "Evenings", mode: "Online", capacity: 8, visibility: "private", host: "lukas",
    description: "Small private group. One Independent Writing essay a week, swapped and reviewed within the group. Members are accepted by the host.",
    members: ["lukas", "aylin", "sara", "diego", "dilnoza"],
    sessions: [
      { day: -6, hour: 20, minutes: 60, topic: "Intro + essay format" },
      { day: 1, hour: 20, minutes: 75, topic: "Essay #2 peer review" },
      { day: 8, hour: 20, minutes: 75, topic: "Integrated writing templates" },
    ],
    chat: [
      ["lukas", 12, 20, "Welcome everyone! Writing Lab: every Tuesday we swap one Independent Writing essay and give feedback."],
      ["aylin", 12, 21, "Great idea. Should we keep to the 20-minute time limit?"],
      ["lukas", 12, 21, "Yes, strictly. Then 10 minutes of peer review."],
      ["diego", 7, 22, "Essay #1 is in the doc. Topic: remote work vs office. Feedback please!"],
      ["sara", 6, 19, "Oxudum, struktur çox yaxşıdır, amma conclusion bir az qısa idi."],
      ["dilnoza", 2, 20, "Mən də yazdım, bu gecə paylaşacam."],
    ] },
  { key: "gre-quant", title: "GRE Quant Bootcamp", exam: "Other", examName: "GRE", target: "GRE 320", level: "Advanced", schedule: "Mornings", mode: "Online", capacity: 15, visibility: "public", host: "dilnoza",
    description: "Hər gün 15 Quant sualı, həftədə bir mock section və şənbə günləri Verbal. Magistr üçün 320+ hədəfləyənlər üçün.",
    members: ["dilnoza", "aylin", "sara", "nurlan", "diego", "lukas", "sofia"],
    sessions: [
      { day: -5, hour: 21, minutes: 60, topic: "Quant plan + diagnostic" },
      { day: 3, hour: 21, minutes: 90, topic: "Probability & combinatorics" },
      { day: 10, hour: 21, minutes: 90, topic: "Verbal: reading comprehension" },
    ],
    chat: [
      ["dilnoza", 13, 21, "Salam! GRE Quant: hər gün 15 sual, həftədə bir mock section. Sabah ilk plan paylaşılacaq."],
      ["nurlan", 12, 22, "Verbal-a da vaxt ayıraq? Vocabulary mənim üçün problemdir."],
      ["dilnoza", 12, 22, "Bəli, şənbə günləri Verbal olacaq."],
      ["aylin", 8, 20, "Quant-da percent və ratio mövzularını bitirdim. Növbəti: probability."],
      ["sofia", 5, 21, "Mock section: 158/170 Quant. Hədəf 165-dir."],
      ["lukas", 3, 22, "Güclü nəticədir! Hansı kitabı istifadə edirsən? Manhattan Prep?"],
      ["sofia", 3, 22, "Bəli, Manhattan Prep + official guide."],
    ] },
  { key: "ales", title: "ALES Sayısal və Sözel hazırlığı", exam: "ALES", target: "80", level: "Upper-intermediate", schedule: "Flexible", mode: "Online", capacity: 10, visibility: "public", host: "sofia",
    description: "Türkiyədə magistr üçün ALES: Sayısal və Sözel bölmələr üçün həftəlik qrafik, vaxtlı məşqlər və səhvlərin təhlili.",
    members: ["sofia", "nurlan", "dilnoza", "lukas", "diego"],
    sessions: [
      { day: -4, hour: 20, minutes: 60, topic: "Sayısal strategiyası" },
      { day: 5, hour: 20, minutes: 90, topic: "Sözel: paragraf sualları" },
    ],
    chat: [
      ["sofia", 14, 19, "Salam! ALES hazırlığı: Sayısal və Sözel bölmələr üçün qrafik hazırladım."],
      ["nurlan", 10, 20, "ALES'te Sözel kısmında paragraf soruları çok vakit alıyor. Siz nasıl çalışıyorsunuz?"],
      ["sofia", 10, 21, "Hər gün 2 paragraf, vaxt ölçməklə. Əvvəl suallara bax, sonra mətni oxu."],
      ["dilnoza", 6, 20, "Dünən 60 sualı 48 dəqiqəyə həll etdim, Sayısal 85% oldu."],
      ["diego", 2, 21, "Təşəkkürlər, bu üsulu sınayıram."],
    ] },
  { key: "tomer", title: "TÖMER C1 — Türkçe Konuşma Kulübü", exam: "TÖMER", target: "C1", level: "Upper-intermediate", schedule: "Mornings", mode: "Both", city: ["Istanbul", "Türkiye"], capacity: 8, visibility: "public", host: "nurlan",
    description: "Haftada iki kez Türkçe konuşma pratiği: üniversite hayatı, burs mülakatı, günlük konular. TÖMER C1 hedefi olanlar için. Grup şu an dolu.",
    members: ["nurlan", "sofia", "mateusz", "marco", "jiwoo", "oksana", "zhou", "arjun"],
    sessions: [
      { day: -3, hour: 19, minutes: 60, topic: "Tanışma ve konuşma" },
      { day: 3, hour: 19, minutes: 60, topic: "Konu: burs mülakatı" },
      { day: 10, hour: 19, minutes: 60, topic: "Konu: üniversite hayatı" },
    ],
    chat: [
      ["nurlan", 13, 19, "Merhaba! TÖMER C1 için haftada iki kez Türkçe konuşma kulübü yapıyoruz. Konu: üniversite hayatı."],
      ["sofia", 12, 20, "Çok güzel olur. Ben yazma kısmında zorlanıyorum."],
      ["oksana", 9, 21, "Salam, mən yeni qoşulmuşam. Türkcəm B2 səviyyəsindədir, problem olmaz?"],
      ["nurlan", 9, 21, "Hiç sorun değil, birlikte gelişiriz 🙂"],
      ["marco", 6, 20, "Bugünkü konu çok eğlenceliydi, 'burs mülakatı' simülasyonu yapalım mı?"],
      ["mateusz", 6, 20, "Bence harika fikir."],
      ["zhou", 3, 21, "Qrup artıq doludur? Mən də qoşulmaq istəyirdim."],
      ["nurlan", 3, 21, "Evet, 8 kişi doldu. Yer açılırsa haber veririm."],
    ] },
  { key: "det", title: "Duolingo English Test 120+ Daily", exam: "Duolingo", target: "120", level: "Intermediate", schedule: "Flexible", mode: "Online", capacity: 12, visibility: "private", host: "oksana",
    description: "Private group for a daily DET routine: one Read and Select set, one Interactive Reading set, short feedback. Ask to join.",
    members: ["oksana", "jiwoo", "marco", "zhou", "mateusz", "nino"],
    sessions: [
      { day: -2, hour: 20, minutes: 45, topic: "DET format walkthrough" },
      { day: 1, hour: 20, minutes: 45, topic: "Interactive Reading" },
      { day: 7, hour: 20, minutes: 45, topic: "Listen and Type drills" },
    ],
    chat: [
      ["oksana", 11, 20, "Hello everyone! Daily DET practice: one 'Read and Select' + one 'Interactive Reading' set."],
      ["jiwoo", 10, 19, "Thanks for creating this. I keep running out of time in 'Listen and Type'."],
      ["oksana", 10, 19, "Try typing as you listen, don't wait for the end of the sentence."],
      ["marco", 5, 22, "Bu gün practice-də 125 aldım! 🎉"],
      ["mateusz", 4, 21, "Əla! Mənim də hədəfim 120-dir."],
      ["zhou", 1, 20, "Salam, sabahkı sessiya saat neçədədir?"],
    ] },
];
