import "server-only";
import { and, asc, desc, eq, gt, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { demoFilter, showDemoData } from "@/lib/demo";
import { conversation, groupMembership, message, studentProfile, studyGroup, studySession } from "@/lib/db/schema";
import type { GroupChatMessage, GroupDetail, GroupMember, GroupSession, MembershipStatus, MemberRole, StudyGroup } from "@/lib/types";
import type { GroupFilters, GroupInput } from "@/lib/validation/study";
import { toStudent } from "./students";

type GroupRow = typeof studyGroup.$inferSelect;

/** Active members (incl. the owner). */
const memberCount = sql<number>`(select count(*)::int from ${groupMembership} where ${groupMembership.groupId} = ${studyGroup.id} and ${groupMembership.status} = 'active')`;
/** Soonest upcoming session (a session counts as upcoming until it has ended). */
const nextSession = sql<{ startsAt: string; topic: string } | null>`(
  select json_build_object('startsAt', to_char(s.starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'topic', s.topic)
  from ${studySession} s
  where s.group_id = ${studyGroup.id} and s.starts_at + make_interval(mins => s.duration_minutes) > now()
  order by s.starts_at asc limit 1
)`;

function viewerColumns(viewerProfileId: string | null) {
  if (!viewerProfileId) return { vStatus: sql<string | null>`null`, vRole: sql<string | null>`null` };
  const mine = (col: SQL) =>
    sql`(select ${col} from ${groupMembership} m where m.group_id = ${studyGroup.id} and m.profile_id = ${viewerProfileId})`;
  return { vStatus: sql<string | null>`${mine(sql`m.status`)}`, vRole: sql<string | null>`${mine(sql`m.role`)}` };
}

function toGroup(r: { g: GroupRow; members: number; next: { startsAt: string; topic: string } | null; demo: boolean | null; vStatus: string | null; vRole: string | null }): StudyGroup {
  return {
    id: r.g.id,
    title: r.g.title,
    description: r.g.description,
    exam: r.g.exam,
    examName: r.g.examName,
    target: r.g.target,
    level: r.g.level,
    schedule: r.g.schedule,
    mode: r.g.mode,
    city: r.g.city,
    country: r.g.country,
    capacity: r.g.capacity,
    members: r.members,
    visibility: r.g.visibility,
    ownerId: r.g.hostId,
    isDemo: !!r.demo,
    createdAt: r.g.createdAt.toISOString(),
    nextSession: r.next,
    viewer: { status: (r.vStatus as MembershipStatus | null) ?? "none", role: (r.vRole as MemberRole | null) ?? null },
  };
}

const selectGroup = (viewerProfileId: string | null) => ({
  g: studyGroup,
  members: memberCount,
  next: nextSession,
  demo: studyGroup.isDemo,
  ...viewerColumns(viewerProfileId),
});

/** Same matching rules as the old client filters: "Flexible" fits any schedule, "Both" fits any mode. */
function filterWhere(f: Partial<GroupFilters>): SQL[] {
  const w: SQL[] = [];
  if (f.exam) w.push(eq(studyGroup.exam, f.exam));
  if (f.target) w.push(eq(studyGroup.target, f.target));
  if (f.level) w.push(eq(studyGroup.level, f.level));
  if (f.schedule) w.push(or(eq(studyGroup.schedule, f.schedule), eq(studyGroup.schedule, "Flexible"))!);
  if (f.mode) w.push(or(eq(studyGroup.mode, f.mode), eq(studyGroup.mode, "Both"))!);
  if (f.city) w.push(eq(studyGroup.city, f.city));
  return w;
}

/**
 * Discover (every group) or "My groups" (member or pending request). Groups owned by real
 * users come before demo groups, newest first.
 */
export async function listGroups(opts: { filters: Partial<GroupFilters>; viewerProfileId: string | null; mine?: boolean }): Promise<StudyGroup[]> {
  const where = filterWhere(opts.filters);
  const hideDemo = await demoFilter(studyGroup.isDemo);
  if (hideDemo) where.push(hideDemo);
  if (opts.mine) {
    if (!opts.viewerProfileId) return [];
    where.push(
      sql`exists (select 1 from ${groupMembership} m where m.group_id = ${studyGroup.id} and m.profile_id = ${opts.viewerProfileId})`
    );
  }
  const rows = await db
    .select(selectGroup(opts.viewerProfileId))
    .from(studyGroup)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(studyGroup.isDemo), desc(studyGroup.createdAt))
    .limit(120);
  return rows.map(toGroup);
}

/** Values that actually occur, for the Target and City filters. */
export async function groupFilterValues(): Promise<{ targets: { exam: string; target: string }[]; cities: { city: string; country: string }[] }> {
  const [targets, cities] = await Promise.all([
    db.selectDistinct({ exam: studyGroup.exam, target: studyGroup.target }).from(studyGroup).where(await demoFilter(studyGroup.isDemo)),
    db
      .selectDistinct({ city: studyGroup.city, country: studyGroup.country })
      .from(studyGroup)
      .where(and(sql`${studyGroup.city} is not null`, await demoFilter(studyGroup.isDemo))),
  ]);
  return { targets, cities: cities.map((c) => ({ city: c.city!, country: c.country ?? "" })) };
}

export async function getGroupChat(groupId: string, after?: Date): Promise<GroupChatMessage[]> {
  const rows = await db
    .select({ m: message, name: studentProfile.name, photo: studentProfile.photo })
    .from(message)
    .innerJoin(conversation, eq(conversation.id, message.conversationId))
    .innerJoin(studentProfile, eq(studentProfile.id, message.senderId))
    .where(and(eq(conversation.groupId, groupId), sql`${message.createdAt} <= now()`, after ? gt(message.createdAt, after) : undefined))
    .orderBy(desc(message.createdAt))
    .limit(100);
  return rows.reverse().map(({ m, name, photo }) => ({
    id: m.id,
    senderId: m.senderId,
    senderName: name,
    senderPhoto: photo,
    text: m.body,
    createdAt: m.createdAt.toISOString(),
  }));
}

/** The group page. Meeting link, session links and chat are for active members; requests for the owner; a private group's member list for members. */
export async function getGroupDetail(id: string, viewerProfileId: string | null): Promise<GroupDetail | null> {
  const [row] = await db.select(selectGroup(viewerProfileId)).from(studyGroup).where(eq(studyGroup.id, id)).limit(1);
  if (!row || (row.g.isDemo && !(await showDemoData()))) return null;
  const group = toGroup(row);
  const hideDemoPeople = !(await showDemoData());
  const isMember = group.viewer.status === "active";
  const isOwner = group.viewer.role === "owner" && isMember;

  const [people, sessions, chat] = await Promise.all([
    db
      .select({ m: groupMembership, p: studentProfile })
      .from(groupMembership)
      .innerJoin(studentProfile, eq(studentProfile.id, groupMembership.profileId))
      .where(
        and(
          eq(groupMembership.groupId, id),
          isOwner ? undefined : eq(groupMembership.status, "active"),
          hideDemoPeople ? eq(studentProfile.isDemo, false) : undefined
        )
      )
      .orderBy(sql`${groupMembership.role} = 'owner' desc`, asc(groupMembership.createdAt)),
    db
      .select()
      .from(studySession)
      .where(and(eq(studySession.groupId, id), sql`${studySession.startsAt} + make_interval(mins => ${studySession.durationMinutes}) > now()`))
      .orderBy(asc(studySession.startsAt))
      .limit(30),
    isMember ? getGroupChat(id) : Promise.resolve(null),
  ]);

  const toMember = (x: (typeof people)[number]): GroupMember => ({ student: toStudent(x.p), role: x.m.role, since: x.m.createdAt.toISOString() });
  return {
    ...group,
    meetingLink: isMember ? row.g.meetingLink : null,
    // Private groups only show their members to members (and the owner always shows).
    memberList: people.filter((x) => x.m.status === "active" && (isMember || group.visibility === "public" || x.m.role === "owner")).map(toMember),
    requests: isOwner ? people.filter((x) => x.m.status === "requested").map(toMember) : [],
    sessions: sessions.map(
      (s): GroupSession => ({
        id: s.id,
        startsAt: s.startsAt.toISOString(),
        durationMinutes: s.durationMinutes,
        topic: s.topic,
        location: s.location,
        link: isMember ? s.link : null,
      })
    ),
    chat,
  };
}

/** Group counts for the homepage and profiles. */
export async function countGroups(): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(studyGroup).where(await demoFilter(studyGroup.isDemo));
  return r?.n ?? 0;
}

/** Groups a profile is an active member of (public groups only, unless it's the viewer's own profile). */
export async function listProfileGroups(profileId: string, viewerProfileId: string | null): Promise<StudyGroup[]> {
  const own = profileId === viewerProfileId;
  const rows = await db
    .select(selectGroup(viewerProfileId))
    .from(studyGroup)
    .where(
      and(
        inArray(
          studyGroup.id,
          db
            .select({ id: groupMembership.groupId })
            .from(groupMembership)
            .where(and(eq(groupMembership.profileId, profileId), eq(groupMembership.status, "active")))
        ),
        own ? undefined : eq(studyGroup.visibility, "public"),
        await demoFilter(studyGroup.isDemo)
      )
    )
    .orderBy(desc(studyGroup.createdAt))
    .limit(12);
  return rows.map(toGroup);
}

/** Owner check used by actions and the edit page. */
export async function isGroupOwner(groupId: string, profileId: string): Promise<boolean> {
  const [r] = await db
    .select({ id: studyGroup.id })
    .from(studyGroup)
    .where(and(eq(studyGroup.id, groupId), eq(studyGroup.hostId, profileId)))
    .limit(1);
  return !!r;
}

/** The owner's editable copy of a group (null if it doesn't exist or isn't theirs). */
export async function getGroupForEdit(groupId: string, profileId: string): Promise<GroupInput | null> {
  const [g] = await db
    .select()
    .from(studyGroup)
    .where(and(eq(studyGroup.id, groupId), eq(studyGroup.hostId, profileId)))
    .limit(1);
  if (!g) return null;
  return {
    title: g.title,
    description: g.description,
    exam: g.exam,
    examName: g.examName ?? "",
    target: g.target,
    level: g.level,
    schedule: g.schedule,
    mode: g.mode,
    country: g.country ?? "",
    city: g.city ?? "",
    meetingLink: g.meetingLink ?? "",
    capacity: g.capacity,
    visibility: g.visibility,
  };
}
