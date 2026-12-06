/**
 * Idempotent demo seed: inserts the demo students (profiles without an account),
 * study groups, posts and comments. Re-running never duplicates rows (fixed ids +
 * ON CONFLICT DO NOTHING) and never touches real users' data.
 *
 *   npm run db:seed      (reads .env.local)
 */
import { db } from "../lib/db";
import { comment, post, studentProfile, studyGroup } from "../lib/db/schema";
import { STUDENTS } from "../lib/data/seed/students";
import { POSTS, STUDY_GROUPS } from "../lib/data/seed/content";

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
        baseMembers: g.members,
        capacity: g.capacity,
        nextSession: g.next,
        description: g.description,
        hostId: g.hostId,
        createdAt: new Date(base + i * 60_000),
      }))
    )
    .onConflictDoNothing({ target: studyGroup.id })
    .returning({ id: studyGroup.id });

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
