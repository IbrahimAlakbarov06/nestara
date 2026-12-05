"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const en = {
  nav: {
    home: "Home",
    explore: "Explore",
    roommates: "Find Roommates",
    study: "Study Buddy",
    community: "Community",
    about: "About Us",
    messages: "Messages",
    cta: "Start exploring",
  },
  hero: {
    badge: "Fall 2027 intake · 2,400+ students already planning",
    title1: "Find Your People.",
    title2: "Find Your Place.",
    subtitle:
      "Moving to a new city for university? Find compatible roommates, connect with students going to the same destination, and build your community before you arrive.",
    ctaPrimary: "Find Your Roommate",
    ctaSecondary: "Explore Community",
    trust: "Free · No sign-up needed · EN / AZ",
    cardArriving: "Arriving",
    match: "match",
    arrivingThisWeek: "students heading to Warsaw this month",
  },
  statement: {
    eyebrow: "The hard part",
    line: "Leaving home is exciting. Arriving alone isn't. Nestara makes sure you land with people who already know your name.",
  },
  features: {
    eyebrow: "One place for the whole move",
    title: "Everything you need before your flight.",
    roommates: { title: "Find Roommates", desc: "Match on budget, sleep schedule, cleanliness and vibe — not just price per square metre." },
    meet: { title: "Meet Students", desc: "See who's landing in your city, at your university, in the same month as you." },
    study: { title: "Find Study Buddies", desc: "IELTS, TOEFL, SAT, YÖS, ALES, TÖMER — prepare together and stay accountable." },
    open: "Open",
  },
  how: {
    eyebrow: "How it works",
    title: "From first search to first night, in 3 steps.",
    subtitle: "A few minutes to set up, and you'll arrive with a flatmate, friends and a study crew already waiting.",
    board: "Arrivals · Fall 2027",
    boardRight: "Nestara Intl",
    cols: ["Time", "From → To", "Students", "Status"],
    steps: [
      { title: "Tell us where you're going", desc: "Destination, university, arrival month and what you're looking for: a flatmate, friends or a study group.", bullets: ["2 minutes, no account needed", "Pick your city and university", "Add interests & lifestyle"] },
      { title: "Match with your people", desc: "We surface students heading to the same place, at the same time, with compatible habits.", bullets: ["Roommate compatibility score", "Filter by budget & sleep schedule", "Send a connection request"] },
      { title: "Arrive with a network", desc: "Chat, plan flat viewings together and join your city's community before you even pack.", bullets: ["Private messages", "Destination groups & Q&A", "Study partners for your exams"] },
    ],
    gate: "Gate",
    seat: "Seat",
  },
  destinations: {
    eyebrow: "Popular destinations",
    title: "Where students are heading.",
    students: "students",
    rent: "avg. shared room",
    discover: "Discover students",
  },
  cloud: {
    eyebrow: "And many more",
    count: "cities",
    desc: "From Istanbul to Toronto — if students are moving there, there's a Nestara community forming.",
  },
  cta: {
    title1: "Your city is waiting.",
    title2: "So are your people.",
    button: "Start exploring — it's free",
  },
  footer: {
    tagline: "Find Your People. Find Your Place.",
    product: "Product",
    company: "Company",
    resources: "Resources",
    rights: "Nestara prototype. Demo data only.",
    made: "Made for students moving abroad",
  },
  explore: {
    eyebrow: "Explore students",
    title: "Meet the people moving with you.",
    subtitle: "Browse students heading to your city, university and intake. Connect before you land.",
    search: "Search by name, city or university…",
    destination: "Destination",
    university: "University",
    arrival: "Arrival",
    interests: "Interests",
    any: "Any",
    results: "students found",
    clear: "Clear filters",
    empty: "No students match these filters yet.",
  },
  roommates: {
    eyebrow: "Find roommates",
    title: "Share a home, split the rent, gain a friend.",
    subtitle: "Filter by what actually matters when you live with someone.",
    filters: "Filters",
    country: "Country",
    city: "City",
    budget: "Monthly budget",
    accommodation: "Accommodation type",
    lifestyle: "Lifestyle",
    smoking: "Smoking",
    cleaning: "Cleaning habits",
    sleep: "Sleep schedule",
    sort: "Sort",
    bestMatch: "Best match",
    lowBudget: "Lowest budget",
    soonest: "Arriving soonest",
    showResults: "Show results",
    perMonth: "/mo",
    years: "y/o",
  },
  study: {
    eyebrow: "Study buddy",
    title: "Prepare together. Score higher.",
    subtitle: "Find partners and groups for the exam standing between you and your university.",
    all: "All exams",
    target: "Target score",
    level: "Current level",
    schedule: "Study schedule",
    mode: "Online / offline",
    groups: "Study groups",
    partners: "Study partners",
    join: "Join group",
    joined: "Joined",
    members: "members",
    next: "Next session",
    host: "Host",
  },
  community: {
    eyebrow: "Community",
    title: "Ask, share, and find your crowd.",
    subtitle: "Destination groups, housing threads, university questions and real stories from students who've done it.",
    groups: "Destination groups",
    allGroups: "All groups",
    allTopics: "All",
    compose: "Share a question or tip with students…",
    titlePlaceholder: "Title",
    post: "Post",
    comment: "Write a comment…",
    reply: "Reply",
    comments: "comments",
    trending: "Arriving soon",
    you: "You",
    guidelines: "Be kind. Never send money before seeing a flat.",
  },
  messages: {
    title: "Messages",
    search: "Search conversations",
    placeholder: "Write a message…",
    empty: "Pick a conversation to start chatting",
    demo: "Prototype chat — messages stay on this page.",
    typing: "typing…",
    say: "Say hello 👋",
  },
  about: {
    eyebrow: "About Nestara",
    title: "Nobody should arrive alone.",
    mission:
      "Nestara helps students feel less alone when moving to a new city or country. We bring accommodation discovery, student connections and study partnerships together in one place.",
    values: [
      { title: "People first", desc: "A flat is easier to find than a friend. We design for belonging, not just listings." },
      { title: "Safe by design", desc: "Verified university emails, clear guidelines and no money changing hands on the platform." },
      { title: "Built in Baku, for everywhere", desc: "Born from Azerbaijani students' own moves abroad — open to students from every country." },
    ],
    roadmapTitle: "What's next",
    roadmap: [
      { tag: "Now", title: "Interactive prototype", desc: "Explore students, roommates, study groups and community — no sign-up." },
      { tag: "Next", title: "Accounts & verification", desc: "Sign up with your university email, real profiles and saved matches." },
      { tag: "Later", title: "Real-time chat & housing", desc: "Live messaging, verified listings and group flat-hunting." },
    ],
  },
  common: {
    viewProfile: "View profile",
    connect: "Connect",
    pending: "Requested",
    connected: "Connected",
    message: "Message",
    arriving: "Arriving",
    from: "From",
    studies: "Studies",
    target: "Target",
    budget: "Budget",
    back: "Back",
    about: "About",
    languages: "Languages",
    roommatePrefs: "Roommate preferences",
    studyGoals: "Study goals",
    similar: "Also heading to",
    verified: "Verified student",
    seeAll: "See all",
  },
};

export type Dict = typeof en;

const az: Dict = {
  nav: {
    home: "Ana səhifə",
    explore: "Kəşf et",
    roommates: "Otaq yoldaşı",
    study: "Study Buddy",
    community: "İcma",
    about: "Haqqımızda",
    messages: "Mesajlar",
    cta: "Kəşfə başla",
  },
  hero: {
    badge: "Payız 2027 qəbulu · 2,400+ tələbə artıq planlayır",
    title1: "İnsanlarını tap.",
    title2: "Yerini tap.",
    subtitle:
      "Universitet üçün yeni şəhərə köçürsən? Uyğun otaq yoldaşı tap, eyni şəhərə gedən tələbələrlə tanış ol və gəlməmişdən öncə öz icmanı qur.",
    ctaPrimary: "Otaq yoldaşı tap",
    ctaSecondary: "İcmanı kəşf et",
    trust: "Pulsuz · Qeydiyyat tələb olunmur · EN / AZ",
    cardArriving: "Gəlir",
    match: "uyğunluq",
    arrivingThisWeek: "tələbə bu ay Varşavaya gedir",
  },
  statement: {
    eyebrow: "Ən çətin hissə",
    line: "Evdən ayrılmaq həyəcanlıdır. Tək çatmaq isə yox. Nestara ilə adını artıq bilən insanların yanına enirsən.",
  },
  features: {
    eyebrow: "Bütün köç bir yerdə",
    title: "Uçuşdan əvvəl lazım olan hər şey.",
    roommates: { title: "Otaq yoldaşı tap", desc: "Büdcə, yuxu rejimi, təmizlik və xarakterə görə uyğunlaş — təkcə kirayə qiymətinə görə yox." },
    meet: { title: "Tələbələrlə tanış ol", desc: "Sənin şəhərinə, universitetinə və eyni ayda kimin gəldiyini gör." },
    study: { title: "Study Buddy tap", desc: "IELTS, TOEFL, SAT, YÖS, ALES, TÖMER — birlikdə hazırlaş, motivasiyanı qoru." },
    open: "Aç",
  },
  how: {
    eyebrow: "Necə işləyir",
    title: "İlk axtarışdan ilk gecəyə — 3 addımda.",
    subtitle: "Bir neçə dəqiqəlik quraşdırma və artıq səni gözləyən otaq yoldaşı, dostlar və study qrupu ilə gəlirsən.",
    board: "Gələnlər · Payız 2027",
    boardRight: "Nestara Intl",
    cols: ["Vaxt", "Haradan → Haraya", "Tələbə", "Status"],
    steps: [
      { title: "Hara getdiyini de", desc: "Şəhər, universitet, gəliş ayı və nə axtardığın: otaq yoldaşı, dostlar və ya study qrupu.", bullets: ["2 dəqiqə, hesab lazım deyil", "Şəhər və universitet seç", "Maraq və həyat tərzini əlavə et"] },
      { title: "İnsanlarınla uyğunlaş", desc: "Eyni yerə, eyni vaxtda gedən və vərdişləri uyğun olan tələbələri göstəririk.", bullets: ["Otaq yoldaşı uyğunluq balı", "Büdcə və yuxu rejiminə görə filtr", "Əlaqə sorğusu göndər"] },
      { title: "Şəbəkə ilə çat", desc: "Yazış, mənzil baxışlarını birlikdə planla və çantanı yığmamış şəhər icmana qoşul.", bullets: ["Şəxsi mesajlar", "Şəhər qrupları və sual-cavab", "İmtahanın üçün study partnyorlar"] },
    ],
    gate: "Qapı",
    seat: "Yer",
  },
  destinations: {
    eyebrow: "Populyar istiqamətlər",
    title: "Tələbələr hara gedir.",
    students: "tələbə",
    rent: "orta paylaşılan otaq",
    discover: "Tələbələri gör",
  },
  cloud: {
    eyebrow: "Və daha çoxu",
    count: "şəhər",
    desc: "İstanbuldan Torontoya — tələbələr hara köçürsə, orada Nestara icması formalaşır.",
  },
  cta: {
    title1: "Şəhərin səni gözləyir.",
    title2: "İnsanların da.",
    button: "Kəşfə başla — pulsuzdur",
  },
  footer: {
    tagline: "İnsanlarını tap. Yerini tap.",
    product: "Məhsul",
    company: "Şirkət",
    resources: "Resurslar",
    rights: "Nestara prototipi. Yalnız demo məlumat.",
    made: "Xaricə köçən tələbələr üçün",
  },
  explore: {
    eyebrow: "Tələbələri kəşf et",
    title: "Səninlə köçən insanlarla tanış ol.",
    subtitle: "Şəhərinə, universitetinə və qəbul dövrünə gedən tələbələrə bax. Enməzdən əvvəl əlaqə qur.",
    search: "Ad, şəhər və ya universitet axtar…",
    destination: "İstiqamət",
    university: "Universitet",
    arrival: "Gəliş",
    interests: "Maraqlar",
    any: "Hamısı",
    results: "tələbə tapıldı",
    clear: "Filtrləri sıfırla",
    empty: "Bu filtrlərə uyğun tələbə hələ yoxdur.",
  },
  roommates: {
    eyebrow: "Otaq yoldaşı tap",
    title: "Ev paylaş, kirayəni böl, dost qazan.",
    subtitle: "Biri ilə yaşayanda həqiqətən vacib olanlara görə filtrlə.",
    filters: "Filtrlər",
    country: "Ölkə",
    city: "Şəhər",
    budget: "Aylıq büdcə",
    accommodation: "Yaşayış növü",
    lifestyle: "Həyat tərzi",
    smoking: "Siqaret",
    cleaning: "Təmizlik vərdişləri",
    sleep: "Yuxu rejimi",
    sort: "Sırala",
    bestMatch: "Ən uyğun",
    lowBudget: "Ən aşağı büdcə",
    soonest: "Ən tez gələn",
    showResults: "Nəticələri göstər",
    perMonth: "/ay",
    years: "yaş",
  },
  study: {
    eyebrow: "Study buddy",
    title: "Birlikdə hazırlaş. Daha yüksək bal yığ.",
    subtitle: "Səninlə universitet arasında dayanan imtahan üçün partnyor və qrup tap.",
    all: "Bütün imtahanlar",
    target: "Hədəf bal",
    level: "Hazırkı səviyyə",
    schedule: "Dərs qrafiki",
    mode: "Onlayn / oflayn",
    groups: "Study qrupları",
    partners: "Study partnyorları",
    join: "Qoşul",
    joined: "Qoşuldun",
    members: "üzv",
    next: "Növbəti dərs",
    host: "Aparıcı",
  },
  community: {
    eyebrow: "İcma",
    title: "Soruş, paylaş, öz insanlarını tap.",
    subtitle: "Şəhər qrupları, mənzil müzakirələri, universitet sualları və bunu yaşamış tələbələrin real hekayələri.",
    groups: "Şəhər qrupları",
    allGroups: "Bütün qruplar",
    allTopics: "Hamısı",
    compose: "Tələbələrlə sual və ya məsləhət paylaş…",
    titlePlaceholder: "Başlıq",
    post: "Paylaş",
    comment: "Şərh yaz…",
    reply: "Cavab ver",
    comments: "şərh",
    trending: "Tezliklə gələnlər",
    you: "Sən",
    guidelines: "Mehriban ol. Mənzili görmədən heç vaxt pul göndərmə.",
  },
  messages: {
    title: "Mesajlar",
    search: "Söhbətləri axtar",
    placeholder: "Mesaj yaz…",
    empty: "Yazışmağa başlamaq üçün söhbət seç",
    demo: "Prototip çat — mesajlar bu səhifədə qalır.",
    typing: "yazır…",
    say: "Salam de 👋",
  },
  about: {
    eyebrow: "Nestara haqqında",
    title: "Heç kim tək çatmamalıdır.",
    mission:
      "Nestara yeni şəhərə və ya ölkəyə köçən tələbələrin özlərini daha az tək hiss etməsinə kömək edir. Yaşayış axtarışını, tələbə əlaqələrini və study partnyorluğunu bir yerdə birləşdiririk.",
    values: [
      { title: "Əvvəlcə insanlar", desc: "Mənzil tapmaq dost tapmaqdan asandır. Biz sadəcə elanlar üçün yox, aidiyyət hissi üçün dizayn edirik." },
      { title: "Təhlükəsizlik əsasdır", desc: "Təsdiqlənmiş universitet e-poçtları, aydın qaydalar və platformada pul dövriyyəsi yoxdur." },
      { title: "Bakıda quruldu, hər yer üçün", desc: "Azərbaycanlı tələbələrin öz xaricə köç təcrübəsindən doğuldu — bütün ölkələrin tələbələrinə açıqdır." },
    ],
    roadmapTitle: "Növbəti addımlar",
    roadmap: [
      { tag: "İndi", title: "İnteraktiv prototip", desc: "Tələbələri, otaq yoldaşlarını, study qruplarını və icmanı kəşf et — qeydiyyatsız." },
      { tag: "Sonra", title: "Hesablar və təsdiq", desc: "Universitet e-poçtu ilə qeydiyyat, real profillər və saxlanmış uyğunluqlar." },
      { tag: "Daha sonra", title: "Canlı çat və mənzillər", desc: "Real vaxtda mesajlaşma, təsdiqlənmiş elanlar və qrup halında mənzil axtarışı." },
    ],
  },
  common: {
    viewProfile: "Profilə bax",
    connect: "Əlaqə qur",
    pending: "Göndərildi",
    connected: "Əlaqədə",
    message: "Mesaj yaz",
    arriving: "Gəliş",
    from: "Haradan",
    studies: "Təhsil",
    target: "Hədəf",
    budget: "Büdcə",
    back: "Geri",
    about: "Haqqında",
    languages: "Dillər",
    roommatePrefs: "Otaq yoldaşı seçimləri",
    studyGoals: "Study hədəfləri",
    similar: "Bu şəhərə gedənlər",
    verified: "Təsdiqlənmiş tələbə",
    seeAll: "Hamısına bax",
  },
};

export type Lang = "en" | "az";
const DICTS: Record<Lang, Dict> = { en, az };

const I18nCtx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void }>({
  lang: "en",
  t: en,
  setLang: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nestara-lang");
      if (saved === "en" || saved === "az") setLangState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("nestara-lang", l);
    } catch {}
  };

  return <I18nCtx.Provider value={{ lang, t: DICTS[lang], setLang }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
