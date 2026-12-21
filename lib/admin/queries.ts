import "server-only";
import { unstable_cache } from "next/cache";
import { and, asc, count, desc, eq, gt, ilike, isNotNull, isNull, ne, not, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { adminAuditLog, groupMembership, message, post, session, studentProfile, user } from "@/lib/db/schema";
import { ACTIVITY_WINDOW_MIN } from "@/lib/activity";
import { mockUserSql } from "@/lib/mock-user";
import { describeUserAgent, truncateIp } from "./ua";

/** Cache tag of every dashboard aggregate (60 s, or on demand from the Refresh button). */
export const ADMIN_STATS_TAG = "admin-stats";
export const PAGE_SIZE = 25;

const n = (v: unknown) => Number(v ?? 0);

/* ───────────────────────────── Overview ───────────────────────────── */

export interface DayCount {
  day: string; // YYYY-MM-DD (UTC)
  n: number;
}

export interface Overview {
  at: string; // when these numbers were computed (ISO)
  total: number;
  newToday: number;
  new7: number;
  new30: number;
  online: number;
  dau: number;
  wau: number;
  mau: number;
  sessions: number;
  onboarded: number;
  withPhoto: number;
  signups: DayCount[];
  active: DayCount[];
  cities: { city: string; country: string; n: number }[];
  exams: { exam: string; n: number }[];
}

async function computeOverview(): Promise<Overview> {
  // One round trip for the counters. "Today" for sign-ups is the UTC calendar day; activity windows are rolling.
  const kpis = db.execute(sql`
    select
      (select count(*) from "user") as total,
      (select count(*) from "user" where created_at >= date_trunc('day', now() at time zone 'utc')) as new_today,
      (select count(*) from "user" where created_at >= (now() at time zone 'utc') - interval '7 days') as new_7,
      (select count(*) from "user" where created_at >= (now() at time zone 'utc') - interval '30 days') as new_30,
      (select count(*) from "user" where last_active_at >= now() - make_interval(mins => ${ACTIVITY_WINDOW_MIN})) as online,
      (select count(*) from "user" where last_active_at >= now() - interval '1 day') as dau,
      (select count(*) from "user" where last_active_at >= now() - interval '7 days') as wau,
      (select count(*) from "user" where last_active_at >= now() - interval '30 days') as mau,
      (select count(*) from "session" where expires_at > now()) as sessions,
      (select count(*) from student_profile where basics_completed_at is not null) as onboarded,
      (select count(*) from student_profile where photo is not null) as with_photo`);

  // Last 30 UTC days, zero-filled.
  const series = (from: SQL) => db.execute(sql`
    with days as (
      select generate_series((now() at time zone 'utc')::date - 29, (now() at time zone 'utc')::date, interval '1 day')::date as day
    )
    select to_char(days.day, 'YYYY-MM-DD') as day, coalesce(c.n, 0) as n
    from days left join (${from}) c on c.day = days.day
    order by days.day`);
  const signups = series(sql`select (created_at)::date as day, count(*) as n from "user" group by 1`);
  const active = series(sql`select day, count(*) as n from user_activity_day group by 1`);

  const cities = db
    .select({ city: studentProfile.destCity, country: studentProfile.destCountry, n: count() })
    .from(studentProfile)
    .where(and(isNotNull(studentProfile.basicsCompletedAt), isNotNull(studentProfile.destCity)))
    .groupBy(studentProfile.destCity, studentProfile.destCountry)
    .orderBy(desc(count()), asc(studentProfile.destCity))
    .limit(8);
  const exams = db
    .select({ exam: studentProfile.exam, n: count() })
    .from(studentProfile)
    .where(isNotNull(studentProfile.exam))
    .groupBy(studentProfile.exam)
    .orderBy(desc(count()))
    .limit(8);

  const [k, s, a, c, e] = await Promise.all([kpis, signups, active, cities, exams]);
  const r = k.rows[0] as Record<string, unknown>;
  const days = (rows: unknown[]) => (rows as { day: string; n: unknown }[]).map((x) => ({ day: x.day, n: n(x.n) }));
  return {
    at: new Date().toISOString(),
    total: n(r.total),
    newToday: n(r.new_today),
    new7: n(r.new_7),
    new30: n(r.new_30),
    online: n(r.online),
    dau: n(r.dau),
    wau: n(r.wau),
    mau: n(r.mau),
    sessions: n(r.sessions),
    onboarded: n(r.onboarded),
    withPhoto: n(r.with_photo),
    signups: days(s.rows),
    active: days(a.rows),
    cities: c.map((x) => ({ city: x.city ?? "", country: x.country ?? "", n: x.n })),
    exams: e.map((x) => ({ exam: x.exam ?? "", n: x.n })),
  };
}

/** Real aggregates, cached for 60 s (shared by all admins). */
export const getOverview = unstable_cache(computeOverview, ["admin-overview-v1"], { revalidate: 60, tags: [ADMIN_STATS_TAG] });

/* ───────────────────────────── Users ───────────────────────────── */

export interface UserFilters {
  q?: string;
  role?: "admin" | "user";
  /** Seeded mock accounts: only them, or none of them (default: all). */
  kind?: "real" | "mock";
  banned?: "yes" | "no";
  onboarded?: "yes" | "no";
  photo?: "yes" | "no";
  city?: string; // "Country::City"
  sort?: "joined" | "joined_asc" | "active" | "active_asc";
  page?: number;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  photo: string | null;
  city: string | null;
  country: string | null;
  joined: string;
  lastActive: string | null;
  sessions: number;
  role: "admin" | "user";
  banned: boolean;
  onboarded: boolean;
}

const like = (q: string) => `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

export async function listUsers(f: UserFilters): Promise<{ rows: UserRow[]; total: number; page: number; pages: number }> {
  const where: (SQL | undefined)[] = [];
  const q = f.q?.trim();
  if (q) where.push(or(ilike(user.email, like(q)), ilike(user.name, like(q)), ilike(studentProfile.name, like(q))));
  if (f.role === "admin") where.push(eq(user.role, "admin"));
  if (f.role === "user") where.push(or(isNull(user.role), ne(user.role, "admin")));
  if (f.kind === "mock") where.push(mockUserSql());
  if (f.kind === "real") where.push(not(mockUserSql()));
  if (f.banned === "yes") where.push(eq(user.banned, true));
  if (f.banned === "no") where.push(or(isNull(user.banned), eq(user.banned, false)));
  if (f.onboarded === "yes") where.push(isNotNull(studentProfile.basicsCompletedAt));
  if (f.onboarded === "no") where.push(isNull(studentProfile.basicsCompletedAt));
  if (f.photo === "yes") where.push(isNotNull(studentProfile.photo));
  if (f.photo === "no") where.push(isNull(studentProfile.photo));
  if (f.city) {
    const [country, city] = f.city.split("::");
    if (country && city) where.push(and(eq(studentProfile.destCountry, country), eq(studentProfile.destCity, city)));
  }
  const cond = and(...where);

  const order =
    f.sort === "joined_asc"
      ? [asc(user.createdAt)]
      : f.sort === "active"
        ? [sql`${user.lastActiveAt} desc nulls last`, desc(user.createdAt)]
        : f.sort === "active_asc"
          ? [sql`${user.lastActiveAt} asc nulls first`, desc(user.createdAt)]
          : [desc(user.createdAt)];

  const [{ total }] = (await db
    .select({ total: count() })
    .from(user)
    .leftJoin(studentProfile, eq(studentProfile.userId, user.id))
    .where(cond)) as [{ total: number }];
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page ?? 1), pages);

  const rows = await db
    .select({
      id: user.id,
      userName: user.name,
      profileName: studentProfile.name,
      email: user.email,
      photo: studentProfile.photo,
      city: studentProfile.destCity,
      country: studentProfile.destCountry,
      joined: user.createdAt,
      lastActive: user.lastActiveAt,
      role: user.role,
      banned: user.banned,
      basics: studentProfile.basicsCompletedAt,
      // Correlated subquery: the outer column must be written raw (Drizzle renders bare names here).
      sessions: sql<number>`(select count(*)::int from "session" s where s.user_id = ${sql.raw('"user"."id"')} and s.expires_at > now())`,
    })
    .from(user)
    .leftJoin(studentProfile, eq(studentProfile.userId, user.id))
    .where(cond)
    .orderBy(...order)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return {
    total,
    page,
    pages,
    rows: rows.map((r) => ({
      id: r.id,
      name: r.profileName || r.userName,
      email: r.email,
      photo: r.photo,
      city: r.city,
      country: r.country,
      joined: r.joined.toISOString(),
      lastActive: r.lastActive?.toISOString() ?? null,
      sessions: n(r.sessions),
      role: r.role === "admin" ? "admin" : "user",
      banned: !!r.banned,
      onboarded: r.basics !== null,
    })),
  };
}

/** Destination cities that have at least one profile, for the users filter. */
export async function listUserCities(): Promise<{ city: string; country: string }[]> {
  const rows = await db
    .selectDistinct({ city: studentProfile.destCity, country: studentProfile.destCountry })
    .from(studentProfile)
    .where(and(isNotNull(studentProfile.destCity), isNotNull(studentProfile.destCountry)))
    .orderBy(asc(studentProfile.destCity))
    .limit(500);
  return rows.map((r) => ({ city: r.city!, country: r.country! }));
}

/* ───────────────────────────── User detail ───────────────────────────── */

export interface UserDetail {
  id: string;
  name: string;
  email: string;
  photo: string | null;
  role: "admin" | "user";
  banned: boolean;
  banReason: string | null;
  twoFactor: boolean;
  joined: string;
  lastActive: string | null;
  profile: {
    onboarded: boolean;
    fromCity: string | null;
    fromCountry: string | null;
    destCity: string | null;
    destCountry: string | null;
    university: string | null;
    arrival: string | null;
    exam: string | null;
  } | null;
  sessions: { id: string; browser: string; os: string; mobile: boolean; ip: string; created: string; expires: string }[];
  counts: { posts: number; messages: number; groups: number };
  audit: AuditRow[];
}

export async function getUserDetail(id: string): Promise<UserDetail | null> {
  const [u] = await db.select().from(user).where(eq(user.id, id)).limit(1);
  if (!u) return null;
  const [p] = await db.select().from(studentProfile).where(eq(studentProfile.userId, id)).limit(1);
  const [sessions, counts, audit] = await Promise.all([
    db
      .select({ id: session.id, ua: session.userAgent, ip: session.ipAddress, created: session.createdAt, expires: session.expiresAt })
      .from(session)
      .where(and(eq(session.userId, id), gt(session.expiresAt, new Date())))
      .orderBy(desc(session.createdAt)),
    p
      ? Promise.all([
          db.select({ n: count() }).from(post).where(eq(post.authorId, p.id)),
          db.select({ n: count() }).from(message).where(eq(message.senderId, p.id)),
          db
            .select({ n: count() })
            .from(groupMembership)
            .where(and(eq(groupMembership.profileId, p.id), eq(groupMembership.status, "active"))),
        ])
      : Promise.resolve(null),
    listAudit({ targetId: id, limit: 10 }).then((r) => r.rows),
  ]);
  return {
    id: u.id,
    name: p?.name || u.name,
    email: u.email,
    photo: p?.photo ?? null,
    role: u.role === "admin" ? "admin" : "user",
    banned: !!u.banned,
    banReason: u.banReason ?? null,
    twoFactor: !!u.twoFactorEnabled,
    joined: u.createdAt.toISOString(),
    lastActive: u.lastActiveAt?.toISOString() ?? null,
    profile: p
      ? {
          onboarded: p.basicsCompletedAt !== null,
          fromCity: p.fromCity,
          fromCountry: p.fromCountry,
          destCity: p.destCity,
          destCountry: p.destCountry,
          university: p.university,
          arrival: p.arrival,
          exam: p.exam,
        }
      : null,
    sessions: sessions.map((s) => ({
      id: s.id,
      ...describeUserAgent(s.ua),
      ip: truncateIp(s.ip),
      created: s.created.toISOString(),
      expires: s.expires.toISOString(),
    })),
    counts: counts
      ? { posts: counts[0][0]?.n ?? 0, messages: counts[1][0]?.n ?? 0, groups: counts[2][0]?.n ?? 0 }
      : { posts: 0, messages: 0, groups: 0 },
    audit,
  };
}

/* ───────────────────────────── Audit log ───────────────────────────── */

export interface AuditRow {
  id: string;
  adminId: string | null;
  adminEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  details: Record<string, unknown>;
  at: string;
}

export async function listAudit(opts: { page?: number; targetId?: string; limit?: number } = {}): Promise<{ rows: AuditRow[]; page: number; pages: number }> {
  const limit = opts.limit ?? 50;
  const cond = opts.targetId ? eq(adminAuditLog.targetId, opts.targetId) : undefined;
  const [{ total }] = (await db.select({ total: count() }).from(adminAuditLog).where(cond)) as [{ total: number }];
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);
  const rows = await db
    .select({
      id: adminAuditLog.id,
      adminId: adminAuditLog.adminId,
      adminEmail: user.email,
      action: adminAuditLog.action,
      targetType: adminAuditLog.targetType,
      targetId: adminAuditLog.targetId,
      details: adminAuditLog.details,
      at: adminAuditLog.createdAt,
    })
    .from(adminAuditLog)
    .leftJoin(user, eq(user.id, adminAuditLog.adminId))
    .where(cond)
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);
  return { page, pages, rows: rows.map((r) => ({ ...r, at: r.at.toISOString() })) };
}
