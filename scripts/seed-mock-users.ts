/**
 * 20 mock users (young Azerbaijanis going abroad to study), their connections and study groups, for a
 * populated-looking admin dashboard, Explore, Community, Connections and Study Buddy. Data: scripts/mock-data.ts.
 *
 *   npm run db:seed:mock -- --dry-run   print what would be written
 *   npm run db:seed:mock                insert missing users, update existing mock users in place (idempotent)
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
import { communityGroup, communityMembership, connection, conversation, groupMembership, message, post, studentProfile, studyGroup, studySession, user, userActivityDay } from "@/lib/db/schema";
import { CITIES, COUNTRIES } from "@/lib/geo";
import { isMockUser, mockUserSql } from "@/lib/mock-user";
import { removeUserCompletely } from "@/lib/purge-user";
import { cityGroupId, syncCityGroup } from "@/lib/queries/community";
import type { OnboardingStep } from "@/lib/types";
import { EXTRA, GROUP_FOR_EXAM } from "./mock-data-extra";
import { ACCEPTED, GROUPS, OWNER_ACCEPTED, OWNER_EMAIL, OWNER_GROUP, OWNER_INCOMING, PEOPLE, PENDING, type Mock } from "./mock-data";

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
  return [...planPeople(now, PEOPLE, false), ...planPeople(now, EXTRA, true)];
}

function planPeople(now: number, people: Mock[], spread: boolean): Planned[] {
  const actives = people.filter((p) => p.kind !== "onboarding");
  const onboarding = people.filter((p) => p.kind === "onboarding");

  // Active users: signed up 2–29 days ago, last seen within 7 days (5 of them within 24 h).
  // The first 20 keep their fixed pattern; the later ones are spread over the whole last 30 days.
  const seen = spread
    ? actives.map(() => (rand() < 0.3 ? between(1, 23) : rand() < 0.7 ? between(24, 160) : between(170, 700))) // hours ago
    : shuffle([2, 5, 9, 14, 21, 30, 40, 52, 64, 76, 90, 110, 130, 150, 160]);
  const joined = spread ? actives.map(() => between(1, 29)) : shuffle([29, 27, 25, 23, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3, 2]); // days ago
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
  const ago = spread ? onboarding.map(() => between(3, 90)) : shuffle([70, 50, 30, 12, 4]);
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
  if (new Set(rows.map((r) => r.key)).size !== rows.length) throw new Error("Duplicate mock keys");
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
const NONE = [""]; // inArray([]) is invalid SQL

/** Counts for the mock users (or just `ids`). */
async function counts() {
  const users = await db
    .select({ id: user.id, country: studentProfile.fromCountry, basics: studentProfile.basicsCompletedAt, interests: studentProfile.interests, bio: studentProfile.bio, budget: studentProfile.budget, exam: studentProfile.exam, degree: studentProfile.degreeLevel, profileId: studentProfile.id })
    .from(user).leftJoin(studentProfile, eq(studentProfile.userId, user.id)).where(mockUserSql());
  const profileIds = users.map((u) => u.profileId).filter((x): x is string => !!x);
  const userIds = users.map((u) => u.id);
  const P = profileIds.length ? profileIds : NONE;
  const conns = await db.select({ status: connection.status, n: count() }).from(connection).where(or(inArray(connection.requesterId, P), inArray(connection.addresseeId, P))).groupBy(connection.status);
  const [act] = await db.select({ n: count() }).from(userActivityDay).where(inArray(userActivityDay.userId, userIds.length ? userIds : NONE));
  const cityGroups = await db.selectDistinct({ id: communityMembership.groupId }).from(communityMembership).where(inArray(communityMembership.profileId, P));
  const groups = await db.select({ id: studyGroup.id }).from(studyGroup).where(inArray(studyGroup.hostId, P));
  const G = groups.length ? groups.map((g) => g.id) : NONE;
  const [members] = await db.select({ n: count() }).from(groupMembership).where(inArray(groupMembership.groupId, G));
  const [sessions] = await db.select({ n: count() }).from(studySession).where(inArray(studySession.groupId, G));
  const [messages] = await db.select({ n: count() }).from(message).innerJoin(conversation, eq(conversation.id, message.conversationId)).where(inArray(conversation.groupId, G));
  const exams = await db.select({ exam: studentProfile.exam, n: count() }).from(studentProfile).where(and(inArray(studentProfile.id, P), sql`${studentProfile.exam} is not null`)).groupBy(studentProfile.exam);
  const done = users.filter((u) => u.basics);
  const [all] = await db.select({ n: count() }).from(user);
  const byCountry: Record<string, number> = {};
  for (const u of users) byCountry[u.country ?? "(not set)"] = (byCountry[u.country ?? "(not set)"] ?? 0) + 1;
  return {
    registeredTotal: all?.n ?? 0,
    users: users.length,
    byCountry,
    active: done.length,
    onboarding: users.length - done.length,
    bachelor: users.filter((u) => u.degree === "bachelor").length,
    master: users.filter((u) => u.degree === "master").length,
    withStudy: users.filter((u) => u.exam).length,
    studyByExam: Object.fromEntries(exams.map((e) => [e.exam, e.n])),
    connections: Object.fromEntries(conns.map((c) => [c.status, c.n])),
    activityRows: act?.n ?? 0,
    cityGroups: cityGroups.length,
    studyGroups: groups.length,
    groupMembers: members?.n ?? 0,
    groupSessions: sessions?.n ?? 0,
    groupMessages: messages?.n ?? 0,
  };
}

/** The dry run must work before the migrations are applied. */
async function hasColumns(): Promise<boolean> {
  const r = await db.execute(sql`select count(*)::int as n from information_schema.columns where table_schema = 'public' and ((table_name = 'user' and column_name = 'is_mock') or (table_name = 'student_profile' and column_name = 'degree_level'))`);
  return Number((r.rows[0] as { n: number }).n) === 2;
}

const sizeOfPlan = (rows: Planned[]) => ({
  active: rows.filter((r) => r.kind !== "onboarding").length,
  onboarding: rows.filter((r) => r.kind === "onboarding").length,
  bachelor: rows.filter((r) => r.degree === "bachelor").length,
  master: rows.filter((r) => r.degree === "master").length,
  withStudy: rows.filter((r) => r.study).length,
  groups: GROUPS.length,
  members: GROUPS.reduce((n, g) => n + g.members.length, 0),
  sessions: GROUPS.reduce((n, g) => n + g.sessions.length, 0),
  messages: GROUPS.reduce((n, g) => n + g.chat.length, 0),
});

async function main() {
  log(`[${endpoint}] mode: ${mode}`);
  if (!(await hasColumns())) {
    log("the is_mock / degree_level migrations are not applied here yet: run `npm run db:migrate` first");
    if (mode === "insert") process.exitCode = 1;
    return;
  }

  if (mode === "remove") {
    const rows = (await db.select({ id: user.id, isMock: user.isMock, profileId: studentProfile.id }).from(user).leftJoin(studentProfile, eq(studentProfile.userId, user.id)).where(mockUserSql())).filter((m) => isMockUser(m));
    const before = await counts();
    // City groups the mock users were in: dropped afterwards when nobody (and no post) is left in them.
    const profileIds = rows.map((r) => r.profileId).filter((x): x is string => !!x);
    const groupIds = profileIds.length ? (await db.selectDistinct({ id: communityMembership.groupId }).from(communityMembership).where(inArray(communityMembership.profileId, profileIds))).map((g) => g.id) : [];
    for (const r of rows) await removeUserCompletely(r.id); // conversations, user row + cascades (study groups, sessions, chats), Blob avatar
    await dropEmptyCityGroups(groupIds);
    const [left] = await db.select({ n: count() }).from(user).where(mockUserSql());
    log(`removed ${rows.length} mock users (had ${JSON.stringify(before)})`);
    log(`mock users left: ${left?.n ?? "?"}; after: ${JSON.stringify(await counts())}`);
    return;
  }

  const rows = plan(Date.now());
  validate(rows);
  const wanted = rows.flatMap((r) => [r.email.toLowerCase(), r.legacy.toLowerCase()]).filter(Boolean);
  const existing = await db.select({ id: user.id, email: user.email, isMock: user.isMock }).from(user).where(inArray(sql`lower(${user.email})`, wanted));
  const byEmail = new Map(existing.map((e) => [e.email.toLowerCase(), e]));
  const slot = (r: Planned) => byEmail.get(r.email.toLowerCase()) ?? (r.legacy ? byEmail.get(r.legacy.toLowerCase()) : undefined);
  const blocked = rows.filter((r) => slot(r) && !slot(r)!.isMock);
  for (const r of blocked) log(`! ${r.key}: the address belongs to a REAL account: skipped, nothing touched`);
  const todo = rows.filter((r) => !blocked.includes(r));
  const fresh = todo.filter((r) => !slot(r));
  const stale = todo.filter((r) => slot(r));

  const [owner] = await db.select({ id: user.id, profileId: studentProfile.id }).from(user).innerJoin(studentProfile, eq(studentProfile.userId, user.id)).where(sql`lower(${user.email}) = ${OWNER_EMAIL}`).limit(1);
  log(`owner account: ${owner ? "found" : "not found (owner parts skipped)"}`);
  log(`${fresh.length} users to insert, ${stale.length} existing mock users to update in place${blocked.length ? `, ${blocked.length} blocked by real accounts` : ""}`);
  log(`plan: ${JSON.stringify(sizeOfPlan(todo))}`);
  log("");
  log("name                 level     from → to                                  state");
  for (const r of rows) {
    const to = r.destCity ? `${r.destCity} (${r.dest![2]})` : `onboarding, stopped at "${r.step}"`;
    log(`${r.name.padEnd(20)} ${r.degree.padEnd(9)} ${`${r.from[0]} → ${to}`.padEnd(42)} ${r.kind === "onboarding" ? "onboarding" : "active"}${r.study ? ` · ${r.study.exam} ${r.study.target}` : ""}`);
  }
  log("");
  log(`groups: ${GROUPS.map((g) => `${g.title} [${g.visibility}, ${g.members.length}/${g.capacity}]`).join("; ")}`);
  log(`mock rows now in the database: ${JSON.stringify(await counts())}`);
  if (mode === "dry-run") return void log("dry run: nothing written");

  /* ── users and profiles ── */
  const ids = new Map<string, { userId: string; profileId: string }>();
  const oldCityGroups = new Set<string>();
  for (const r of todo) {
    const found = slot(r);
    const withFrom = r.kind !== "onboarding" || r.stoppedAt === "destination";
    const profile = {
      name: r.name,
      age: r.age,
      gender: r.gender,
      status: r.status || null,
      fromCity: withFrom ? r.from[0] : null,
      fromCountry: withFrom ? r.from[1] : null,
      destCity: r.destCity,
      destCountry: r.destCountry,
      university: r.university,
      arrival: r.dest?.[2] ?? null,
      interests: r.interests ?? [],
      bio: r.bio ?? null,
      languages: r.languages,
      degreeLevel: r.degree,
      photo: null, // never a photo of a real person: the initials avatar is used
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
    };
    await db.transaction(async (tx) => {
      if (found) {
        // Same rows, same ids: only the content changes (times, activity, connections stay).
        const [old] = await tx.select({ id: studentProfile.id, c: studentProfile.destCity, k: studentProfile.destCountry }).from(studentProfile).where(eq(studentProfile.userId, found.id));
        const oldId = cityGroupId(old?.k, old?.c);
        if (oldId) oldCityGroups.add(oldId);
        await tx.update(user).set({ name: r.name, email: r.email.toLowerCase(), image: null, updatedAt: sql`updated_at` }).where(and(eq(user.id, found.id), mockUserSql()));
        await tx.update(studentProfile).set({
          ...profile,
          profileCompletedAt: r.percent === 100 ? sql`coalesce(${studentProfile.profileCompletedAt}, ${studentProfile.basicsCompletedAt} + interval '5 minutes')` : null,
          updatedAt: sql`updated_at`,
        }).where(eq(studentProfile.userId, found.id));
        ids.set(r.key, { userId: found.id, profileId: old!.id });
        if (r.kind !== "onboarding") await syncCityGroup(tx, old!.id, r.destCountry, r.destCity);
        return;
      }
      const userId = randomUUID().replace(/-/g, "");
      // No account (credential) and no session rows: these users can never sign in.
      await tx.insert(user).values({ id: userId, name: r.name, email: r.email.toLowerCase(), emailVerified: false, image: null, role: "user", banned: false, twoFactorEnabled: false, locale: "en", isMock: true, createdAt: r.createdAt, updatedAt: r.lastActiveAt, lastActiveAt: r.lastActiveAt });
      const [p] = await tx.insert(studentProfile).values({ userId, ...profile, basicsCompletedAt: r.basicsAt, profileCompletedAt: r.profileDoneAt, onboardingStep: r.step, createdAt: r.createdAt, updatedAt: r.lastActiveAt }).returning({ id: studentProfile.id });
      ids.set(r.key, { userId, profileId: p!.id });
      await tx.insert(userActivityDay).values(r.activityDays.map((d) => ({ userId, day: d }))).onConflictDoNothing();
      if (r.kind !== "onboarding") await syncCityGroup(tx, p!.id, r.destCountry, r.destCity); // same call the onboarding action makes
    });
  }
  await dropEmptyCityGroups([...oldCityGroups]);

  /* ── connections (the unique-pair index leaves existing pairs alone) ── */
  const profileOf = (key: string) => ids.get(key)?.profileId;
  let made = 0;
  const when = (a: string, b: string) => {
    const x = rows.find((r) => r.key === a)!, y = rows.find((r) => r.key === b)!;
    const from = Math.max(x.basicsAt!.getTime(), y.basicsAt!.getTime());
    return new Date(from + between(0.2, 0.9) * (Date.now() - 3 * HOUR - from));
  };
  const link = async (a: string | undefined, b: string | undefined, status: "accepted" | "pending", at: Date) => {
    if (!a || !b) return;
    const res = await db.insert(connection).values({ requesterId: a, addresseeId: b, status, createdAt: at, respondedAt: status === "accepted" ? new Date(at.getTime() + between(1, 20) * HOUR) : null }).onConflictDoNothing().returning({ id: connection.id });
    made += res.length;
  };
  for (const [a, b] of ACCEPTED) await link(profileOf(a), profileOf(b), "accepted", when(a, b));
  for (const [a, b] of PENDING) await link(profileOf(a), profileOf(b), "pending", when(a, b));
  if (owner) {
    for (const k of OWNER_ACCEPTED) await link(profileOf(k), owner.profileId, "accepted", new Date(Date.now() - between(30, 120) * HOUR));
    for (const k of OWNER_INCOMING) await link(profileOf(k), owner.profileId, "pending", new Date(Date.now() - between(2, 40) * HOUR));
  }

  /* ── study groups: sessions, members, chat ── */
  const basics = new Map((await db.select({ id: studentProfile.id, at: studentProfile.basicsCompletedAt }).from(studentProfile).where(inArray(studentProfile.id, [...ids.values()].map((v) => v.profileId)))).map((r) => [r.id, r.at]));
  const basicsOf = (key: string) => basics.get(profileOf(key)!)?.getTime() ?? Date.now() - 14 * 24 * HOUR;
  const now = Date.now();
  const todayUtc = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const baku = (dayOffset: number, hour: number, minute = 0) => new Date(todayUtc + dayOffset * 24 * HOUR + (hour - 4) * HOUR + minute * 60_000); // Baku is UTC+4
  let groupsMade = 0;
  for (const g of GROUPS) {
    const hostId = profileOf(g.host);
    if (!hostId) continue;
    const [dupe] = await db.select({ id: studyGroup.id }).from(studyGroup).where(and(eq(studyGroup.hostId, hostId), eq(studyGroup.title, g.title))).limit(1);
    if (dupe) continue;
    const firstChat = baku(-Math.max(...g.chat.map((c) => c[1])), g.chat[0]![2]).getTime();
    const created = new Date(Math.min(now - 3 * HOUR, Math.max(basicsOf(g.host) + 30 * 60_000, firstChat - 2 * HOUR)));
    await db.transaction(async (tx) => {
      const [grp] = await tx.insert(studyGroup).values({
        title: g.title, description: g.description, exam: g.exam, examName: g.examName ?? null, target: g.target, level: g.level, schedule: g.schedule, mode: g.mode,
        city: g.city?.[0] ?? null, country: g.city?.[1] ?? null, capacity: g.capacity, visibility: g.visibility, hostId, createdAt: created, updatedAt: created,
      }).returning({ id: studyGroup.id });
      const groupId = grp!.id;
      const members = g.members.map((k) => ({ key: k, profileId: profileOf(k)! })).filter((m) => m.profileId);
      await tx.insert(groupMembership).values([
        ...members.map((m) => ({ groupId, profileId: m.profileId, role: (m.key === g.host ? "owner" : "member") as "owner" | "member", status: "active" as const, createdAt: m.key === g.host ? created : new Date(Math.min(now - HOUR, Math.max(created.getTime(), basicsOf(m.key)) + between(1, 36) * HOUR)) })),
        ...(owner && g.key === OWNER_GROUP ? [{ groupId, profileId: owner.profileId, role: "member" as const, status: "active" as const, createdAt: new Date(now - between(20, 60) * HOUR) }] : []),
      ]);
      await tx.insert(studySession).values(g.sessions.map((s) => ({ groupId, startsAt: baku(s.day, s.hour), durationMinutes: s.minutes, topic: s.topic, location: s.location ?? null, createdAt: created })));
      const [conv] = await tx.insert(conversation).values({ type: "group", groupId, createdAt: created }).returning({ id: conversation.id });
      const msgs = g.chat
        .map(([k, daysAgo, hour, text]) => ({ k, text, at: Math.min(now - 5 * 60_000, Math.max(baku(-daysAgo, hour, Math.floor(between(0, 59))).getTime(), created.getTime() + HOUR, basicsOf(k) + HOUR)) }))
        .sort((a, b) => a.at - b.at);
      await tx.insert(message).values(msgs.map((m) => ({ conversationId: conv!.id, senderId: profileOf(m.k)!, body: m.text, createdAt: new Date(m.at) })));
      await tx.update(conversation).set({ lastMessageAt: new Date(msgs[msgs.length - 1]!.at) }).where(eq(conversation.id, conv!.id));
    });
    groupsMade++;
  }

  /* ── more connections between the newer users (same city only; fixed seed, so the same pairs every run) ── */
  const rngC = rng(777);
  const cityOf = new Map(rows.filter((r) => r.kind !== "onboarding" && profileOf(r.key)).map((r) => [r.key, r.destCity!]));
  const taken = new Set([...ACCEPTED, ...PENDING].map(([a, b]) => [a, b].sort().join("|")));
  const cand: [string, string][] = [];
  const keys = [...cityOf.keys()].sort();
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = keys[i]!, b = keys[j]!;
    if (cityOf.get(a) === cityOf.get(b) && (a.startsWith("x") || b.startsWith("x")) && !taken.has([a, b].sort().join("|"))) cand.push([a, b]);
  }
  const chosen = cand.map((c) => [rngC(), c] as const).sort((p, q) => p[0] - q[0]).slice(0, 26).map(([, c]) => c);
  for (const [i, [a, b]] of chosen.entries()) {
    const [from, to] = rngC() < 0.5 ? [a, b] : [b, a];
    await link(profileOf(from), profileOf(to), i < 18 ? "accepted" : "pending", when(a, b));
  }

  /* ── some study-goal users join the existing groups (never past a group's capacity; private groups get a request) ── */
  let joined = 0;
  for (const g of GROUPS) {
    const hostId = profileOf(g.host);
    if (!hostId) continue;
    const [row] = await db.select({ id: studyGroup.id, capacity: studyGroup.capacity, visibility: studyGroup.visibility }).from(studyGroup).where(and(eq(studyGroup.hostId, hostId), eq(studyGroup.title, g.title))).limit(1);
    if (!row) continue;
    const [{ n }] = (await db.select({ n: count() }).from(groupMembership).where(and(eq(groupMembership.groupId, row.id), eq(groupMembership.status, "active")))) as [{ n: number }];
    let active = n;
    for (const r of rows.filter((x) => x.key.startsWith("x") && x.study && GROUP_FOR_EXAM(x.study) === g.key)) {
      const pid = profileOf(r.key);
      if (!pid || (Number(r.key.slice(1)) * 37) % 100 >= 60) continue; // about 60% of them
      const [mine] = await db.select({ s: groupMembership.status }).from(groupMembership).where(and(eq(groupMembership.groupId, row.id), eq(groupMembership.profileId, pid)));
      if (mine) continue;
      const status = row.visibility === "private" ? "requested" : "active";
      if (status === "active" && active >= row.capacity) continue;
      await db.insert(groupMembership).values({ groupId: row.id, profileId: pid, role: "member", status, createdAt: new Date(Math.min(Date.now() - HOUR, Math.max(r.basicsAt!.getTime(), Date.now() - 12 * 24 * HOUR) + rngC() * 5 * 24 * HOUR)) }).onConflictDoNothing();
      if (status === "active") active++;
      joined++;
    }
  }

  log(`inserted ${fresh.length} users, updated ${stale.length}, ${made} new connections, ${groupsMade} new study groups, ${joined} new group joins`);
  log(`mock rows now in the database: ${JSON.stringify(await counts())}`);
}

/** Drop city groups that nobody (and no post) belongs to any more. Recreated on demand by syncCityGroup. */
async function dropEmptyCityGroups(groupIds: string[]) {
  if (!groupIds.length) return;
  await db.delete(communityGroup).where(
    and(
      inArray(communityGroup.id, groupIds),
      notExists(db.select({ x: sql`1` }).from(communityMembership).where(eq(communityMembership.groupId, communityGroup.id))),
      notExists(db.select({ x: sql`1` }).from(post).where(eq(post.group, communityGroup.id)))
    )
  );
}

main()
  .catch((e) => {
    console.error("Failed:", e instanceof Error ? e.message : "unknown error");
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
