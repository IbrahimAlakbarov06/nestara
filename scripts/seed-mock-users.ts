/**
 * 20 mock users for a populated-looking admin dashboard, Explore, Community and Connections.
 *
 *   npm run db:seed:mock -- --dry-run   print what would be inserted
 *   npm run db:seed:mock                insert (idempotent: users are keyed by email, existing ones are skipped)
 *   npm run db:seed:mock -- --remove    delete every mock user (user.is_mock) and all their data
 *
 * Mock users cannot sign in (no account / session rows), are never emailed (lib/email/send.ts) and are
 * replaced by a real sign-up with the same address (lib/auth.ts). They have no photos (initials avatar).
 * Uses DATABASE_URL from the environment, else .env.local (the shared database): check the endpoint it prints.
 */
import "./load-env";
import { randomUUID } from "node:crypto";
import { and, count, eq, inArray, notExists, or, sql } from "drizzle-orm";
import { completeness } from "@/lib/completeness";
import { db } from "@/lib/db";
import { communityGroup, communityMembership, connection, post, studentProfile, user, userActivityDay } from "@/lib/db/schema";
import { CITIES, COUNTRIES } from "@/lib/geo";
import { isMockUser, mockUserSql } from "@/lib/mock-user";
import { removeUserCompletely } from "@/lib/purge-user";
import { syncCityGroup } from "@/lib/queries/community";
import type { Accommodation, Cleaning, Exam, Gender, Level, Lifestyle, OnboardingStep, RoommateGender, Schedule, Sleep, Smoking, StudyMode } from "@/lib/types";

const OWNER_EMAIL = "ibosshy@gmail.com";

/* ───────────────────────────── The people ───────────────────────────── */

interface Roommate {
  budget: number;
  accommodation: Accommodation;
  lifestyle: Lifestyle[];
  smoking: Smoking;
  cleaning: Cleaning;
  sleep: Sleep;
  pref: RoommateGender;
}
interface Study {
  exam: Exam;
  target: string;
  level: Level;
  schedule: Schedule;
  mode: StudyMode;
}
interface Mock {
  key: string; // short handle used by the connection plan
  name: string;
  email: string;
  gender: Gender;
  age: number;
  from: [city: string, country: string];
  /** Destination: a lib/geo city slug (the university is the n-th listed one). Active users only. */
  dest?: [slug: string, university: number, arrival: string];
  kind: "full" | "basic" | "onboarding";
  /** Onboarding users only: "destination" = step 1 saved, "basics" = only name + gender. */
  stoppedAt?: "basics" | "destination";
  interests?: string[];
  bio?: string;
  roommate?: Roommate;
  study?: Study;
}

const PEOPLE: Mock[] = [
  /* ── Berlin ── */
  { key: "aylin", name: "Aylin Karimova", email: "aylin_k2005@gmail.com", gender: "female", age: 21, from: ["Baku", "Azerbaijan"], dest: ["berlin", 0, "2027-09"], kind: "full",
    interests: ["Photography", "Coffee", "Travel", "Books"], bio: "Third-year economics student from Baku. Looking for a calm flat near campus and people to explore Berlin's cafés with.",
    roommate: { budget: 550, accommodation: "Shared apartment", lifestyle: ["Quiet", "Loves cooking"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", pref: "same" },
    study: { exam: "IELTS", target: "7.0", level: "Upper-intermediate", schedule: "Evenings", mode: "Online" } },
  { key: "emre", name: "Emre Yıldırım", email: "yildirim.emre03@gmail.com", gender: "male", age: 23, from: ["Ankara", "Türkiye"], dest: ["berlin", 1, "2027-10"], kind: "full",
    interests: ["Football", "Tech", "Startups", "Music"], bio: "Computer engineering master's, starting in October. I play football on weekends and always up for a game.",
    roommate: { budget: 650, accommodation: "Shared apartment", lifestyle: ["Sporty", "Social", "Gamer"], smoking: "Outside only", cleaning: "Relaxed", sleep: "Night owl", pref: "any" },
    study: { exam: "TOEFL", target: "100", level: "Advanced", schedule: "Weekends", mode: "Both" } },
  { key: "arjun", name: "Arjun Mehta", email: "arjunmehta2004@gmail.com", gender: "male", age: 22, from: ["Pune", "India"], dest: ["berlin", 0, "2027-09"], kind: "basic" },
  { key: "sara", name: "Sara Ahmadi", email: "sara.ahm04@gmail.com", gender: "female", age: 20, from: ["Tehran", "Iran"], dest: ["berlin", 2, "2027-10"], kind: "full",
    interests: ["Art", "Film", "Languages", "Hiking"], bio: "Architecture student, I sketch everywhere. Happy to share a place with someone who likes plants and quiet evenings.",
    roommate: { budget: 480, accommodation: "Student dorm", lifestyle: ["Quiet", "Homebody"], smoking: "Non-smoker", cleaning: "Very tidy", sleep: "Early bird", pref: "same" } },
  { key: "zhou", name: "Zhou Meilin", email: "zhoumeilin2007@gmail.com", gender: "female", age: 19, from: ["Chengdu", "China"], dest: ["berlin", 1, "2027-09"], kind: "full",
    interests: ["Dance", "Music", "Cooking", "Fitness"], bio: "First time in Europe! I love cooking hotpot for friends, so you'll never go hungry in my flat.",
    roommate: { budget: 600, accommodation: "Private room", lifestyle: ["Social", "Loves cooking", "Music"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", pref: "any" } },
  /* ── Warsaw ── */
  { key: "oksana", name: "Oksana Melnyk", email: "o.melnyk04@gmail.com", gender: "female", age: 22, from: ["Lviv", "Ukraine"], dest: ["warsaw", 0, "2027-09"], kind: "full",
    interests: ["Books", "Languages", "Coffee", "Hiking"], bio: "Linguistics graduate moving to Warsaw for a master's. Polish is slowly coming together. Language exchange, anyone?",
    roommate: { budget: 420, accommodation: "Shared apartment", lifestyle: ["Quiet", "Pet-friendly"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Early bird", pref: "same" },
    study: { exam: "IELTS", target: "6.5", level: "Intermediate", schedule: "Mornings", mode: "Online" } },
  { key: "dilnoza", name: "Dilnoza Rakhimova", email: "dilnoza.rkh@gmail.com", gender: "female", age: 20, from: ["Samarkand", "Uzbekistan"], dest: ["warsaw", 1, "2027-11"], kind: "basic" },
  /* ── One person each ── */
  { key: "nurlan", name: "Nurlan Abenov", email: "nurlan_a2005@gmail.com", gender: "male", age: 21, from: ["Almaty", "Kazakhstan"], dest: ["istanbul", 0, "2027-09"], kind: "full",
    interests: ["Gaming", "Tech", "Football", "Travel"], bio: "Studying international relations. I'd like a flatmate who doesn't mind a late-night gaming session now and then.",
    roommate: { budget: 500, accommodation: "Shared apartment", lifestyle: ["Gamer", "Social"], smoking: "Outside only", cleaning: "Relaxed", sleep: "Night owl", pref: "any" } },
  { key: "marco", name: "Marco Bellini", email: "mbellini.official@gmail.com", gender: "male", age: 24, from: ["Bologna", "Italy"], dest: ["budapest", 0, "2027-02"], kind: "basic" },
  { key: "sofia", name: "Sofía Navarro", email: "sofisunny02@gmail.com", gender: "female", age: 23, from: ["Valencia", "Spain"], dest: ["vienna", 0, "2027-03"], kind: "full",
    interests: ["Dance", "Film", "Cooking", "Languages"], bio: "Erasmus semester in Vienna. Paella on Sundays is a promise, not a threat.",
    roommate: { budget: 580, accommodation: "Studio share", lifestyle: ["Social", "Loves cooking", "Music"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Flexible", pref: "any" } },
  { key: "nino", name: "Nino Beridze", email: "nberidze_06@gmail.com", gender: "female", age: 20, from: ["Kutaisi", "Georgia"], dest: ["prague", 0, "2027-01"], kind: "basic" },
  { key: "lukas", name: "Lukas Hoffmann", email: "hoffmann.lukas01@gmail.com", gender: "male", age: 22, from: ["Leipzig", "Germany"], dest: ["milan", 0, "2027-04"], kind: "basic" },
  { key: "diego", name: "Diego Ramírez", email: "dieguito.rz01@gmail.com", gender: "male", age: 25, from: ["Guadalajara", "Mexico"], dest: ["madrid", 0, "2027-09"], kind: "full",
    interests: ["Music", "Football", "Cooking", "Photography"], bio: "Design master's in Madrid. I bring the tacos and the speakers (headphones after 11, promise).",
    roommate: { budget: 520, accommodation: "Shared apartment", lifestyle: ["Social", "Music", "Loves cooking"], smoking: "Non-smoker", cleaning: "Tidy", sleep: "Night owl", pref: "any" },
    study: { exam: "Duolingo", target: "120", level: "Intermediate", schedule: "Flexible", mode: "Online" } },
  { key: "mateusz", name: "Mateusz Kowalczyk", email: "m.kowalczyk06@gmail.com", gender: "male", age: 19, from: ["Gdańsk", "Poland"], dest: ["tbilisi", 0, "2027-06"], kind: "basic" },
  { key: "jiwoo", name: "Ji-woo Park", email: "jiwoo.pk03@gmail.com", gender: "female", age: 21, from: ["Daegu", "South Korea"], dest: ["riga", 0, "2027-08"], kind: "basic" },
  /* ── Still in onboarding ── */
  { key: "chinedu", name: "Chinedu Okafor", email: "cokafor.real@gmail.com", gender: "male", age: 23, from: ["Lagos", "Nigeria"], kind: "onboarding", stoppedAt: "destination" },
  { key: "omar", name: "Omar Hassan", email: "hassan.omar2002@gmail.com", gender: "male", age: 24, from: ["Cairo", "Egypt"], kind: "onboarding", stoppedAt: "destination" },
  { key: "camila", name: "Camila Rocha", email: "camibrasil08@gmail.com", gender: "female", age: 18, from: ["São Paulo", "Brazil"], kind: "onboarding", stoppedAt: "destination" },
  { key: "linh", name: "Linh Tran", email: "linhtran.2005@gmail.com", gender: "female", age: 21, from: ["Hanoi", "Vietnam"], kind: "onboarding", stoppedAt: "basics" },
  { key: "hira", name: "Hira Malik", email: "h.malik02@gmail.com", gender: "female", age: 24, from: ["Lahore", "Pakistan"], kind: "onboarding", stoppedAt: "basics" },
];

// Same-city (or same-university) pairs only, between active users. Berlin has five people, Warsaw two.
const ACCEPTED: [string, string][] = [
  ["aylin", "sara"], ["aylin", "zhou"], ["emre", "arjun"], ["emre", "sara"], ["arjun", "zhou"], ["sara", "zhou"], // Berlin
  ["oksana", "dilnoza"], // Warsaw
  ["aylin", "emre"], // Berlin
]; // 8
const PENDING: [from: string, to: string][] = [["arjun", "aylin"], ["zhou", "emre"], ["sara", "arjun"]]; // Berlin, requester → addressee
// With the owner: full profiles only. Incoming = the mock user asked, the owner hasn't answered.
const OWNER_ACCEPTED = ["oksana", "nurlan"];
const OWNER_INCOMING = ["diego", "sofia"];

/* ───────────────────────────── Deterministic randomness ───────────────────────────── */

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20270901);
const between = (a: number, b: number) => a + rand() * (b - a);
const shuffle = <T,>(xs: T[]): T[] => xs.map((x) => [rand(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x);
const HOUR = 3_600_000;
const day = (d: Date) => d.toISOString().slice(0, 10);

/* ───────────────────────────── The plan (pure: no database) ───────────────────────────── */

interface Planned extends Mock {
  createdAt: Date;
  lastActiveAt: Date;
  basicsAt: Date | null;
  profileDoneAt: Date | null;
  step: OnboardingStep;
  activityDays: string[];
  university: string | null;
  destCity: string | null;
  destCountry: string | null;
  percent: number;
}

function plan(now: number): Planned[] {
  const actives = PEOPLE.filter((p) => p.kind !== "onboarding");
  const onboarding = PEOPLE.filter((p) => p.kind === "onboarding");

  // Active users: signed up 2–29 days ago, last seen within 7 days (5 of them within 24 h).
  const seen = shuffle([2, 5, 9, 14, 21, 30, 40, 52, 64, 76, 90, 110, 130, 150, 160]); // hours ago
  const joined = shuffle([29, 27, 25, 23, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3, 2]); // days ago
  const out: Planned[] = actives.map((p, i) => {
    const lastAgo = seen[i]! + between(0, 0.9);
    let createdAgo = joined[i]! * 24 + between(0, 20);
    if (createdAgo < lastAgo + 3) createdAgo = lastAgo + 3 + between(0, 30);
    const createdAt = new Date(now - createdAgo * HOUR);
    const lastActiveAt = new Date(now - lastAgo * HOUR);
    const basicsAt = new Date(createdAt.getTime() + between(6, 14) * 60_000);
    const city = p.dest ? CITY(p.dest[0]) : null;
    const extras = {
      interests: p.interests ?? [],
      bio: p.bio ?? null,
      hasRoommate: !!p.roommate,
      hasStudy: !!p.study,
    };
    const c = completeness({ basics: true, interests: extras.interests, bio: extras.bio, hasRoommate: extras.hasRoommate, hasStudy: extras.hasStudy });

    // Active days: signup day, last-seen day and a few days in between.
    const first = day(createdAt);
    const last = day(lastActiveAt);
    const span: string[] = [];
    for (let d = Date.parse(first) + 86_400_000; d < Date.parse(last); d += 86_400_000) span.push(new Date(d).toISOString().slice(0, 10));
    const extra = shuffle(span).slice(0, Math.min(span.length, 2 + Math.floor(rand() * 5)));
    const days = [...new Set([first, last, ...extra])].sort();

    return {
      ...p,
      createdAt,
      lastActiveAt,
      basicsAt,
      profileDoneAt: c.percent === 100 ? new Date(basicsAt.getTime() + 5 * 60_000) : null,
      step: "done",
      activityDays: days,
      university: city ? (city.universities[p.dest![1]] ?? city.universities[0] ?? null) : null,
      destCity: city?.name ?? null,
      destCountry: city ? COUNTRY(city.country) : null,
      percent: c.percent,
    };
  });

  // Onboarding users: signed up within the last 3 days, one short visit, never finished the basics.
  const ago = shuffle([70, 50, 30, 12, 4]);
  for (const [i, p] of onboarding.entries()) {
    const createdAt = new Date(now - ago[i]! * HOUR);
    const lastActiveAt = new Date(createdAt.getTime() + between(4, 45) * 60_000);
    out.push({
      ...p,
      createdAt,
      lastActiveAt,
      basicsAt: null,
      profileDoneAt: null,
      step: p.stoppedAt === "destination" ? "destination" : "basics",
      activityDays: [day(lastActiveAt)],
      university: null,
      destCity: null,
      destCountry: null,
      percent: 0,
    });
  }
  return out;
}

function CITY(slug: string) {
  const c = CITIES.find((x) => x.slug === slug);
  if (!c) throw new Error(`Unknown city slug: ${slug}`);
  return c;
}
function COUNTRY(code: string) {
  const c = COUNTRIES.find((x) => x.code === code);
  if (!c) throw new Error(`Unknown country code: ${code}`);
  return c.name;
}

/* ───────────────────────────── Checks on the data itself ───────────────────────────── */

function validate(rows: Planned[]) {
  const emails = rows.map((r) => r.email.toLowerCase());
  if (new Set(emails).size !== rows.length) throw new Error("Duplicate mock emails");
  for (const e of emails) if (!/^[a-z0-9._]+@gmail\.com$/.test(e)) throw new Error("Invalid mock email");
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const need = (k: string) => {
    const r = byKey.get(k);
    if (!r) throw new Error(`Unknown key ${k}`);
    return r;
  };
  for (const [a, b] of [...ACCEPTED, ...PENDING]) {
    const x = need(a), y = need(b);
    if (x.kind === "onboarding" || y.kind === "onboarding") throw new Error("Connections are for active users only");
    if (x.destCity !== y.destCity || x.destCountry !== y.destCountry) throw new Error(`${a}/${b} share no destination`);
  }
  const pairs = [...ACCEPTED, ...PENDING].map(([a, b]) => [a, b].sort().join("|"));
  if (new Set(pairs).size !== pairs.length) throw new Error("A pair appears twice in the connection plan");
  for (const k of [...OWNER_ACCEPTED, ...OWNER_INCOMING]) if (need(k).kind !== "full") throw new Error("Owner connections need full profiles");
}

/* ───────────────────────────── Run ───────────────────────────── */

const args = new Set(process.argv.slice(2));
const mode = args.has("--remove") ? "remove" : args.has("--dry-run") ? "dry-run" : "insert";
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "";
// Only the Neon endpoint id is printed, never the URL or credentials.
const endpoint = url ? new URL(url).hostname.split(".")[0]!.replace(/-pooler$/, "") : "unknown";
const log = (s = "") => console.log(s);

async function counts(ids?: string[]) {
  const scope = ids?.length ? inArray(user.id, ids) : mockUserSql();
  const users = await db.select({ id: user.id, step: studentProfile.onboardingStep, basics: studentProfile.basicsCompletedAt, pct: studentProfile.profileCompletedAt, interests: studentProfile.interests, bio: studentProfile.bio, budget: studentProfile.budget, exam: studentProfile.exam, profileId: studentProfile.id })
    .from(user).leftJoin(studentProfile, eq(studentProfile.userId, user.id)).where(scope);
  const profileIds = users.map((u) => u.profileId).filter((x): x is string => !!x);
  const userIds = users.map((u) => u.id);
  const none = [""]; // inArray([]) is invalid SQL in some drivers
  const conns = await db.select({ status: connection.status, n: count() }).from(connection)
    .where(or(inArray(connection.requesterId, profileIds.length ? profileIds : none), inArray(connection.addresseeId, profileIds.length ? profileIds : none)))
    .groupBy(connection.status);
  const [act] = await db.select({ n: count() }).from(userActivityDay).where(inArray(userActivityDay.userId, userIds.length ? userIds : none));
  const groups = await db.selectDistinct({ id: communityMembership.groupId }).from(communityMembership).where(inArray(communityMembership.profileId, profileIds.length ? profileIds : none));
  const done = users.filter((u) => u.basics);
  const full = done.filter((u) => u.interests && u.interests.length > 0 && u.bio && u.budget !== null);
  return {
    users: users.length,
    active: done.length,
    onboarding: users.length - done.length,
    fullProfiles: full.length,
    withStudy: done.filter((u) => u.exam).length,
    basicsOnly: done.length - full.length,
    connections: Object.fromEntries(conns.map((c) => [c.status, c.n])),
    activityRows: act?.n ?? 0,
    cityGroups: groups.length,
  };
}

/** The dry run must work before the is_mock migration is applied (production preview). */
async function hasMockColumn(): Promise<boolean> {
  const r = await db.execute(sql`select 1 from information_schema.columns where table_schema = 'public' and table_name = 'user' and column_name = 'is_mock'`);
  return r.rows.length > 0;
}

async function dryRunWithoutColumn() {
  log("the user.is_mock column does not exist here yet (apply the migration first): previewing against emails only");
  const rows = plan(Date.now());
  validate(rows);
  const taken = await db.select({ email: user.email }).from(user).where(inArray(sql`lower(${user.email})`, rows.map((r) => r.email.toLowerCase())));
  const [owner] = await db.select({ id: user.id }).from(user).innerJoin(studentProfile, eq(studentProfile.userId, user.id)).where(sql`lower(${user.email}) = ${OWNER_EMAIL}`).limit(1);
  const active = rows.filter((r) => r.kind !== "onboarding");
  const cities = new Set(active.map((r) => r.destCity));
  log(`owner account: ${owner ? "found" : "not found (owner connections skipped)"}`);
  log(`${rows.length - taken.length} to insert (${taken.length} addresses already used by real accounts: skipped)`);
  log(`  active ${active.length} (full ${rows.filter((r) => r.kind === "full").length}: ${rows.filter((r) => r.study).length} with study goals; basics only ${rows.filter((r) => r.kind === "basic").length}), onboarding ${rows.length - active.length}`);
  log(`  connections: ${ACCEPTED.length} accepted + ${PENDING.length} pending between mock users` + (owner ? `, ${OWNER_ACCEPTED.length} accepted + ${OWNER_INCOMING.length} incoming pending with the owner` : ""));
  log(`  activity rows: ${rows.reduce((n, r) => n + r.activityDays.length, 0)}`);
  log(`  destinations: ${cities.size} cities (${[...cities].join(", ")}); city groups touched: ${cities.size}`);
  log("dry run: nothing written");
}

async function main() {
  log(`[${endpoint}] mode: ${mode}`);
  if (!(await hasMockColumn())) {
    if (mode === "dry-run") return dryRunWithoutColumn();
    log(mode === "remove" ? "no is_mock column: no mock users exist here" : "the user.is_mock migration has not been applied here: run `npm run db:migrate` first");
    if (mode === "insert") process.exitCode = 1;
    return;
  }

  if (mode === "remove") {
    const mocks = await db.select({ id: user.id, isMock: user.isMock, profileId: studentProfile.id }).from(user).leftJoin(studentProfile, eq(studentProfile.userId, user.id)).where(mockUserSql());
    const rows = mocks.filter((m) => isMockUser(m));
    const before = await counts();
    // City groups the mock users were in: dropped afterwards when nobody (and no post) is left in them.
    const profileIds = rows.map((r) => r.profileId).filter((x): x is string => !!x);
    const groupIds = profileIds.length
      ? (await db.selectDistinct({ id: communityMembership.groupId }).from(communityMembership).where(inArray(communityMembership.profileId, profileIds))).map((g) => g.id)
      : [];
    for (const r of rows) await removeUserCompletely(r.id); // conversations, user row + cascades, Blob avatar
    if (groupIds.length) {
      await db.delete(communityGroup).where(
        and(
          inArray(communityGroup.id, groupIds),
          notExists(db.select({ x: sql`1` }).from(communityMembership).where(eq(communityMembership.groupId, communityGroup.id))),
          notExists(db.select({ x: sql`1` }).from(post).where(eq(post.group, communityGroup.id)))
        )
      );
    }
    const [left] = await db.select({ n: count() }).from(user).where(mockUserSql());
    log(`removed ${rows.length} mock users (had ${JSON.stringify(before)})`);
    log(`mock users left: ${left?.n ?? "?"}`);
    return;
  }

  const rows = plan(Date.now());
  validate(rows);

  const existing = await db.select({ email: user.email, isMock: user.isMock }).from(user).where(inArray(sql`lower(${user.email})`, rows.map((r) => r.email.toLowerCase())));
  const taken = new Map(existing.map((e) => [e.email.toLowerCase(), e.isMock]));
  const fresh = rows.filter((r) => !taken.has(r.email.toLowerCase()));
  const clash = rows.filter((r) => taken.get(r.email.toLowerCase()) === false);
  for (const r of clash) log(`! ${r.key}: the address belongs to a REAL account: skipped, nothing touched`);
  const skipped = rows.length - fresh.length - clash.length;

  const [owner] = await db.select({ id: user.id, profileId: studentProfile.id }).from(user).innerJoin(studentProfile, eq(studentProfile.userId, user.id)).where(sql`lower(${user.email}) = ${OWNER_EMAIL}`).limit(1);
  log(`owner account: ${owner ? "found" : "not found (owner connections skipped)"}`);
  log(`${fresh.length} to insert, ${skipped} already there${clash.length ? `, ${clash.length} blocked by real accounts` : ""}`);

  const fmtDate = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");
  for (const r of fresh) {
    const where = r.destCity ? `${r.destCity} · ${r.university} · ${r.dest![2]}` : `onboarding: stopped at "${r.step}"`;
    log(`  ${r.kind.padEnd(10)} ${r.name.padEnd(18)} ${r.email.padEnd(32)} ${r.age} ${r.gender[0]} ${r.from[1].padEnd(12)} ${where}`);
    log(`             created ${fmtDate(r.createdAt)}  last active ${fmtDate(r.lastActiveAt)}  ${r.activityDays.length} activity day(s)${r.kind === "full" ? `  ${r.percent}% complete` : ""}`);
  }
  log(`connections planned: ${ACCEPTED.length} accepted + ${PENDING.length} pending between mock users` + (owner ? `, ${OWNER_ACCEPTED.length} accepted + ${OWNER_INCOMING.length} incoming pending with the owner` : ""));
  const cities = new Set(rows.filter((r) => r.destCity).map((r) => r.destCity));
  log(`destinations: ${cities.size} cities (${[...cities].join(", ")})`);
  const dbAfter = await counts();
  log(`mock rows now in the database: ${JSON.stringify(dbAfter)}`);

  if (mode === "dry-run") {
    log("dry run: nothing written");
    return;
  }

  const ids = new Map<string, { userId: string; profileId: string }>();
  for (const r of fresh) {
    const userId = randomUUID().replace(/-/g, "");
    await db.transaction(async (tx) => {
      // No account (credential) and no session rows: these users can never sign in.
      await tx.insert(user).values({
        id: userId,
        name: r.name,
        email: r.email.toLowerCase(),
        emailVerified: false,
        image: null,
        role: "user",
        banned: false,
        twoFactorEnabled: false,
        locale: "en",
        isMock: true,
        createdAt: r.createdAt,
        updatedAt: r.lastActiveAt,
        lastActiveAt: r.lastActiveAt,
      });
      const withFrom = r.kind !== "onboarding" || r.stoppedAt === "destination";
      const [p] = await tx.insert(studentProfile).values({
        userId,
        name: r.name,
        age: r.age,
        gender: r.gender,
        fromCity: withFrom ? r.from[0] : null,
        fromCountry: withFrom ? r.from[1] : null,
        destCity: r.destCity,
        destCountry: r.destCountry,
        university: r.university,
        arrival: r.dest?.[2] ?? null,
        interests: r.interests ?? [],
        bio: r.bio ?? null,
        budget: r.roommate?.budget ?? null,
        accommodation: r.roommate?.accommodation ?? null,
        lifestyle: r.roommate?.lifestyle ?? [],
        smoking: r.roommate?.smoking ?? null,
        cleaning: r.roommate?.cleaning ?? null,
        sleep: r.roommate?.sleep ?? null,
        roommateGender: r.roommate?.pref ?? null,
        exam: r.study?.exam ?? null,
        examTarget: r.study?.target ?? null,
        examLevel: r.study?.level ?? null,
        examSchedule: r.study?.schedule ?? null,
        examMode: r.study?.mode ?? null,
        basicsCompletedAt: r.basicsAt,
        profileCompletedAt: r.profileDoneAt,
        onboardingStep: r.step,
        createdAt: r.createdAt,
        updatedAt: r.lastActiveAt,
      }).returning({ id: studentProfile.id });
      ids.set(r.key, { userId, profileId: p!.id });
      await tx.insert(userActivityDay).values(r.activityDays.map((d) => ({ userId, day: d }))).onConflictDoNothing();
      if (r.kind !== "onboarding") await syncCityGroup(tx, p!.id, r.destCountry, r.destCity); // same call the onboarding action makes
    });
  }

  // Connections: by profile, through the unique-pair index (a pair that exists is left alone).
  const profileOf = async (key: string) => {
    const known = ids.get(key)?.profileId;
    if (known) return known;
    const r = rows.find((x) => x.key === key)!;
    const [p] = await db.select({ id: studentProfile.id }).from(studentProfile).innerJoin(user, eq(user.id, studentProfile.userId)).where(and(sql`lower(${user.email}) = ${r.email.toLowerCase()}`, mockUserSql())).limit(1);
    return p?.id;
  };
  let made = 0;
  const link = async (a: string | undefined, b: string | undefined, status: "accepted" | "pending", at: Date) => {
    if (!a || !b) return;
    const res = await db.insert(connection).values({ requesterId: a, addresseeId: b, status, createdAt: at, respondedAt: status === "accepted" ? new Date(at.getTime() + between(1, 20) * HOUR) : null }).onConflictDoNothing().returning({ id: connection.id });
    made += res.length;
  };
  const when = (a: string, b: string) => {
    const x = rows.find((r) => r.key === a)!, y = rows.find((r) => r.key === b)!;
    const from = Math.max(x.basicsAt!.getTime(), y.basicsAt!.getTime());
    return new Date(from + between(0.2, 0.9) * (Date.now() - 3 * HOUR - from)); // after both finished onboarding, before now
  };
  for (const [a, b] of ACCEPTED) if (fresh.some((r) => r.key === a || r.key === b)) await link(await profileOf(a), await profileOf(b), "accepted", when(a, b));
  for (const [a, b] of PENDING) if (fresh.some((r) => r.key === a || r.key === b)) await link(await profileOf(a), await profileOf(b), "pending", when(a, b));
  if (owner) {
    for (const k of OWNER_ACCEPTED) if (fresh.some((r) => r.key === k)) await link(await profileOf(k), owner.profileId, "accepted", new Date(Date.now() - between(30, 120) * HOUR));
    for (const k of OWNER_INCOMING) if (fresh.some((r) => r.key === k)) await link(await profileOf(k), owner.profileId, "pending", new Date(Date.now() - between(2, 40) * HOUR));
  }

  log(`inserted ${fresh.length} users, ${made} connections`);
  log(`mock rows now in the database: ${JSON.stringify(await counts())}`);
}

main()
  .catch((e) => {
    console.error("Failed:", e instanceof Error ? e.message : "unknown error");
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
