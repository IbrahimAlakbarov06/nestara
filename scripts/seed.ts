/**
 * Idempotent demo seed: inserts the demo students (profiles without an account),
 * study groups, posts and comments. Re-running never duplicates rows (fixed ids +
 * ON CONFLICT DO NOTHING) and never touches real users' data.
 *
 *   npm run db:seed      (reads .env.local)
 */
import { db } from "../lib/db";
import { comment, conversation, groupMembership, message, post, studentProfile, studyGroup, studySession } from "../lib/db/schema";
import { COUNTRIES, findCity } from "../lib/geo";
import { STUDENTS } from "../lib/data/seed/students";
import { POSTS, STUDY_GROUPS } from "../lib/data/seed/content";

const countryOfCity = (city?: string) => {
  const c = city ? findCity(null, city) : null;
  return c ? COUNTRIES.find((x) => x.code === c.country)!.name : null;
};

const hashOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** "Tue · 20:00" (Baku time, UTC+4) → the next such moment. */
function nextOccurrence(label: string, now = new Date()): Date {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const m = /^(\w{3})\s*·\s*(\d{1,2}):(\d{2})$/.exec(label.trim());
  const day = m ? days.indexOf(m[1]!) : 2;
  const [h, min] = m ? [Number(m[2]), Number(m[3])] : [19, 0];
  const d = new Date(now);
  d.setUTCHours(h - 4, min, 0, 0);
  while (d.getUTCDay() !== day || d <= now) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

/** "2h" / "48m" / "1d" → a Date that far in the past. */
function ago(rel: string, now = Date.now()) {
  const m = /^(\d+)\s*(m|h|d)$/.exec(rel.trim());
  if (!m) return new Date(now);
  const n = Number(m[1]);
  const ms = m[2] === "m" ? 60_000 : m[2] === "h" ? 3_600_000 : 86_400_000;
  return new Date(now - n * ms);
}

async function main() {
  const base = Date.now() - 60 * 86_400_000; // seeded students "joined" 60 days ago, in list order

  const profiles = await db
    .insert(studentProfile)
    .values(
      STUDENTS.map((s, i) => {
        const [fromCity, ...rest] = s.from.split(",").map((x) => x.trim());
        return {
          id: s.id,
          userId: null,
          name: s.name,
          age: s.age ?? null,
          gender: s.gender ?? null,
          photo: s.photo ?? null,
          fromCity: fromCity || null,
          fromCountry: rest.join(", ") || null,
          status: s.status || null,
          destCity: s.destination.city,
          destCountry: s.destination.country,
          university: s.university,
          arrival: s.arrival,
          interests: s.interests,
          bio: s.bio,
          languages: s.languages,
          verified: !!s.verified,
          isDemo: true,
          budget: s.roommate?.budget ?? null,
          accommodation: s.roommate?.accommodation ?? null,
          lifestyle: s.roommate?.lifestyle ?? [],
          smoking: s.roommate?.smoking ?? null,
          cleaning: s.roommate?.cleaning ?? null,
          sleep: s.roommate?.sleep ?? null,
          roommateGender: s.roommate?.genderPref ?? null,
          exam: s.study?.exam ?? null,
          examTarget: s.study?.target ?? null,
          examLevel: s.study?.level ?? null,
          examSchedule: s.study?.schedule ?? null,
          examMode: s.study?.mode ?? null,
          onboardedAt: new Date(base + i * 60_000),
          basicsCompletedAt: new Date(base + i * 60_000),
          onboardingStep: "done" as const,
          createdAt: new Date(base + i * 60_000),
        };
      })
    )
    .onConflictDoNothing({ target: studentProfile.id })
    .returning({ id: studentProfile.id });

  const groups = await db
    .insert(studyGroup)
    .values(
      STUDY_GROUPS.map((g, i) => ({
        id: g.id,
        title: g.title,
        exam: g.exam,
        target: g.target,
        level: g.level,
        schedule: g.schedule,
        mode: g.mode,
        city: g.city ?? null,
        country: countryOfCity(g.city),
        baseMembers: 0,
        capacity: g.capacity,
        isDemo: true,
        description: g.description,
        hostId: g.hostId,
        createdAt: new Date(base + i * 60_000),
      }))
    )
    .onConflictDoNothing({ target: studyGroup.id })
    .returning({ id: studyGroup.id });

  // Newly inserted demo groups: owner + demo members (the old headcount, within capacity),
  // a chat with a welcome message, and two upcoming sessions.
  const created = new Set(groups.map((g) => g.id));
  const demoIds = STUDENTS.map((s) => s.id);
  for (const g of STUDY_GROUPS.filter((x) => created.has(x.id))) {
    const others = demoIds.filter((id) => id !== g.hostId).sort((a, b) => hashOf(g.id + a) - hashOf(g.id + b));
    const members = others.slice(0, Math.max(0, Math.min(g.members, g.capacity) - 1));
    await db
      .insert(groupMembership)
      .values([{ groupId: g.id, profileId: g.hostId, role: "owner" as const }, ...members.map((profileId) => ({ groupId: g.id, profileId }))])
      .onConflictDoNothing();
    const [conv] = await db.insert(conversation).values({ type: "group", groupId: g.id }).onConflictDoNothing().returning({ id: conversation.id });
    if (conv) {
      await db.insert(message).values([
        { conversationId: conv.id, senderId: g.hostId, body: "Welcome to the group! Introduce yourself and tell us your exam date. 👋", createdAt: new Date(Date.now() - 2 * 86_400_000) },
        ...(members[0] ? [{ conversationId: conv.id, senderId: members[0], body: "Hi all! Aiming for the same target — see you at the next session.", createdAt: new Date(Date.now() - 86_400_000) }] : []),
      ]);
    }
    const first = nextOccurrence(g.next);
    await db.insert(studySession).values(
      [0, 7].map((days) => ({
        groupId: g.id,
        startsAt: new Date(first.getTime() + days * 86_400_000),
        durationMinutes: 90,
        topic: days === 0 ? "Warm-up + timed practice" : "Mock test review",
        location: g.mode !== "Online" && g.city ? `${g.city} · café (address in chat)` : null,
      }))
    );
  }

  const posts = await db
    .insert(post)
    .values(
      POSTS.map((p) => ({
        id: p.id,
        authorId: p.authorId,
        group: p.group,
        topic: p.topic,
        title: p.title,
        body: p.body,
        baseLikes: p.likes,
        isDemo: true,
        createdAt: ago(p.time),
      }))
    )
    .onConflictDoNothing({ target: post.id })
    .returning({ id: post.id });

  const allComments = POSTS.flatMap((p) => p.comments.map((c) => ({ id: c.id, postId: p.id, authorId: c.authorId, body: c.text, createdAt: ago(c.time) })));
  const comments = allComments.length
    ? await db.insert(comment).values(allComments).onConflictDoNothing({ target: comment.id }).returning({ id: comment.id })
    : [];

  console.log(
    `Seed complete — inserted ${profiles.length}/${STUDENTS.length} students, ${groups.length}/${STUDY_GROUPS.length} groups, ` +
      `${posts.length}/${POSTS.length} posts, ${comments.length}/${allComments.length} comments (existing rows were left untouched).`
  );
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Seed failed:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
