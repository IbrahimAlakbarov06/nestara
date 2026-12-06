import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  Accommodation,
  Cleaning,
  Exam,
  Gender,
  Level,
  Lifestyle,
  OnboardingStep,
  RoommateGender,
  Schedule,
  Sleep,
  Smoking,
  StudyMode,
  Topic,
} from "../types";
import { user } from "./auth-schema";

const id = () => text("id").primaryKey().default(sql`gen_random_uuid()::text`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

/**
 * A student profile. 1:1 with `user` for real accounts; `user_id` is NULL for the
 * seeded demo students. Every social table points at profiles (not users) so
 * demo students can take part in connections, groups, posts and chats.
 */
export const studentProfile = pgTable(
  "student_profile",
  {
    id: id(),
    userId: text("user_id")
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    age: integer("age"),
    gender: text("gender").$type<Gender>(),
    photo: text("photo"), // Unsplash id; NULL → gradient/initials fallback
    fromCity: text("from_city"),
    fromCountry: text("from_country"),
    status: text("status"),
    destCity: text("dest_city"),
    destCountry: text("dest_country"),
    university: text("university"),
    arrival: text("arrival"), // "2027-09"
    interests: text("interests").array().notNull().default(sql`'{}'::text[]`),
    bio: text("bio"),
    languages: text("languages").array().notNull().default(sql`'{}'::text[]`),
    verified: boolean("verified").notNull().default(false),
    /** Seeded demo student (no account; auto-accepts and auto-replies). Hidden when SHOW_DEMO_DATA=false. */
    isDemo: boolean("is_demo").notNull().default(false),

    // Roommate preferences (NULL budget = not looking)
    budget: integer("budget"),
    accommodation: text("accommodation").$type<Accommodation>(),
    lifestyle: text("lifestyle").array().$type<Lifestyle[]>().notNull().default(sql`'{}'::text[]`),
    smoking: text("smoking").$type<Smoking>(),
    cleaning: text("cleaning").$type<Cleaning>(),
    sleep: text("sleep").$type<Sleep>(),
    roommateGender: text("roommate_gender").$type<RoommateGender>(), // NULL = any

    // Exam prep (NULL exam = not preparing)
    exam: text("exam").$type<Exam>(),
    examTarget: text("exam_target"),
    examLevel: text("exam_level").$type<Level>(),
    examSchedule: text("exam_schedule").$type<Schedule>(),
    examMode: text("exam_mode").$type<StudyMode>(),

    /** @deprecated Replaced by basicsCompletedAt. Still read by the deployed build; drop after the next deploy. */
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    /** Set once the required basics are saved. Profiles are only listed from then on. */
    basicsCompletedAt: timestamp("basics_completed_at", { withTimezone: true }),
    /** Set while every optional section is filled in too; cleared when one is removed. */
    profileCompletedAt: timestamp("profile_completed_at", { withTimezone: true }),
    /** Where onboarding resumes (see ONBOARDING_STEPS). */
    onboardingStep: text("onboarding_step").$type<OnboardingStep>().notNull().default("basics"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("student_profile_dest_city_idx").on(t.destCity),
    index("student_profile_university_idx").on(t.university),
    index("student_profile_arrival_idx").on(t.arrival),
    index("student_profile_onboarded_idx").on(t.onboardedAt),
    index("student_profile_basics_idx").on(t.basicsCompletedAt),
  ]
);

export const connectionStatus = pgEnum("connection_status", ["pending", "accepted", "declined"]);

export const connection = pgTable(
  "connection",
  {
    id: id(),
    requesterId: text("requester_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    addresseeId: text("addressee_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    status: connectionStatus("status").notNull().default("pending"),
    createdAt: createdAt(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (t) => [
    // One connection per pair, regardless of who asked first.
    uniqueIndex("connection_pair_uq").on(sql`least(${t.requesterId}, ${t.addresseeId})`, sql`greatest(${t.requesterId}, ${t.addresseeId})`),
    index("connection_requester_idx").on(t.requesterId, t.status),
    index("connection_addressee_idx").on(t.addresseeId, t.status),
    check("connection_not_self", sql`${t.requesterId} <> ${t.addresseeId}`),
  ]
);

export const groupVisibility = ["public", "private"] as const;
export const memberRole = ["owner", "member"] as const;
export const memberStatus = ["active", "requested"] as const;

/**
 * A study group. `host_id` is the owner (the creator, or whoever ownership was transferred to);
 * the owner is also a member (role "owner").
 */
export const studyGroup = pgTable(
  "study_group",
  {
    id: id(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    exam: text("exam").$type<Exam>().notNull(),
    examName: text("exam_name"), // custom exam name when exam = "Other"
    target: text("target").notNull(),
    level: text("level").$type<Level>().notNull(),
    schedule: text("schedule").$type<Schedule>().notNull(),
    mode: text("mode").$type<StudyMode>().notNull(), // Online | Offline | Both (hybrid)
    city: text("city"), // required when offline / hybrid (stored like profiles: English name or free text)
    country: text("country"),
    meetingLink: text("meeting_link"), // members only
    capacity: integer("capacity").notNull(),
    visibility: text("visibility").$type<(typeof groupVisibility)[number]>().notNull().default("public"),
    /** Seeded demo group (owned by a demo profile). Hidden when SHOW_DEMO_DATA=false. */
    isDemo: boolean("is_demo").notNull().default(false),
    hostId: text("host_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    /** @deprecated Fake seeded headcount; now 0 (real members only). Drop after the next deploy. */
    baseMembers: integer("base_members").notNull().default(0),
    /** @deprecated Replaced by study_session. Drop after the next deploy. */
    nextSession: text("next_session").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("study_group_exam_idx").on(t.exam),
    index("study_group_host_idx").on(t.hostId),
    check("study_group_capacity", sql`${t.capacity} between 2 and 50`),
  ]
);

/** Membership, incl. pending requests to private groups (status "requested"). */
export const groupMembership = pgTable(
  "group_membership",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => studyGroup.id, { onDelete: "cascade" }),
    profileId: text("profile_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    role: text("role").$type<(typeof memberRole)[number]>().notNull().default("member"),
    status: text("status").$type<(typeof memberStatus)[number]>().notNull().default("active"),
    createdAt: createdAt(), // joined / requested at
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.profileId] }),
    index("group_membership_profile_idx").on(t.profileId),
    index("group_membership_group_status_idx").on(t.groupId, t.status),
  ]
);

export const studySession = pgTable(
  "study_session",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => studyGroup.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    topic: text("topic").notNull(),
    location: text("location"), // offline / hybrid
    link: text("link"), // online (members only)
    createdAt: createdAt(),
  },
  (t) => [index("study_session_group_starts_idx").on(t.groupId, t.startsAt), check("study_session_duration", sql`${t.durationMinutes} between 15 and 480`)]
);

export const post = pgTable(
  "post",
  {
    id: id(),
    authorId: text("author_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    group: text("group").notNull(), // community group id (static list in lib/data/content.ts)
    topic: text("topic").$type<Topic>().notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    baseLikes: integer("base_likes").notNull().default(0),
    /** Seeded demo post. Hidden when SHOW_DEMO_DATA=false. */
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("post_created_idx").on(t.createdAt),
    index("post_group_created_idx").on(t.group, t.createdAt),
    index("post_author_idx").on(t.authorId),
  ]
);

export const postLike = pgTable(
  "post_like",
  {
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    profileId: text("profile_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.profileId] }), index("post_like_profile_idx").on(t.profileId)]
);

export const comment = pgTable(
  "comment",
  {
    id: id(),
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("comment_post_created_idx").on(t.postId, t.createdAt), index("comment_author_idx").on(t.authorId)]
);

export const conversation = pgTable(
  "conversation",
  {
    id: id(),
    /** "direct" (1:1, participants rows) or "group" (a study group's chat; access = active membership). */
    type: text("type").$type<"direct" | "group">().notNull().default("direct"),
    groupId: text("group_id").references(() => studyGroup.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("conversation_last_message_idx").on(t.lastMessageAt), uniqueIndex("conversation_group_uq").on(t.groupId)]
);

export const conversationParticipant = pgTable(
  "conversation_participant",
  {
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    profileId: text("profile_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.profileId] }),
    index("conversation_participant_profile_idx").on(t.profileId),
  ]
);

export const message = pgTable(
  "message",
  {
    id: id(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => studentProfile.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    // Demo auto-replies are written with a created_at slightly in the future and only
    // become visible once it passes — no timers needed on serverless.
    createdAt: createdAt(),
  },
  (t) => [index("message_conversation_created_idx").on(t.conversationId, t.createdAt)]
);

/* ───────── Relations (for db.query.*) ───────── */

export const studentProfileRelations = relations(studentProfile, ({ one, many }) => ({
  user: one(user, { fields: [studentProfile.userId], references: [user.id] }),
  posts: many(post),
  memberships: many(groupMembership),
}));

export const studyGroupRelations = relations(studyGroup, ({ one, many }) => ({
  host: one(studentProfile, { fields: [studyGroup.hostId], references: [studentProfile.id] }),
  memberships: many(groupMembership),
  sessions: many(studySession),
}));

export const studySessionRelations = relations(studySession, ({ one }) => ({
  group: one(studyGroup, { fields: [studySession.groupId], references: [studyGroup.id] }),
}));

export const groupMembershipRelations = relations(groupMembership, ({ one }) => ({
  group: one(studyGroup, { fields: [groupMembership.groupId], references: [studyGroup.id] }),
  profile: one(studentProfile, { fields: [groupMembership.profileId], references: [studentProfile.id] }),
}));

export const postRelations = relations(post, ({ one, many }) => ({
  author: one(studentProfile, { fields: [post.authorId], references: [studentProfile.id] }),
  likes: many(postLike),
  comments: many(comment),
}));

export const postLikeRelations = relations(postLike, ({ one }) => ({
  post: one(post, { fields: [postLike.postId], references: [post.id] }),
}));

export const commentRelations = relations(comment, ({ one }) => ({
  post: one(post, { fields: [comment.postId], references: [post.id] }),
  author: one(studentProfile, { fields: [comment.authorId], references: [studentProfile.id] }),
}));

export const conversationRelations = relations(conversation, ({ many }) => ({
  participants: many(conversationParticipant),
  messages: many(message),
}));

export const conversationParticipantRelations = relations(conversationParticipant, ({ one }) => ({
  conversation: one(conversation, { fields: [conversationParticipant.conversationId], references: [conversation.id] }),
  profile: one(studentProfile, { fields: [conversationParticipant.profileId], references: [studentProfile.id] }),
}));

export const messageRelations = relations(message, ({ one }) => ({
  conversation: one(conversation, { fields: [message.conversationId], references: [conversation.id] }),
  sender: one(studentProfile, { fields: [message.senderId], references: [studentProfile.id] }),
}));
