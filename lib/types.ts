// Shared domain types used by the UI. Rows from lib/db/app-schema.ts are mapped
// into these shapes in lib/queries/*.

export type Gender = "female" | "male" | "prefer_not_to_say";
/** Who someone wants to live with. "same" needs the user's own gender to be female or male. */
export type RoommateGender = "same" | "any";

/** Onboarding progress: two required steps, then optional ones. */
export type OnboardingStep = "basics" | "destination" | "interests" | "roommate" | "study" | "done";
/** Optional profile sections counted by the completeness meter. */
export type ExtraSection = "interests" | "bio" | "roommate" | "study";
export type Accommodation = "Shared apartment" | "Student dorm" | "Private room" | "Studio share";
export type Smoking = "Non-smoker" | "Outside only" | "Smoker";
export type Cleaning = "Very tidy" | "Tidy" | "Relaxed";
export type Sleep = "Early bird" | "Flexible" | "Night owl";
export type Lifestyle =
  | "Quiet"
  | "Social"
  | "Sporty"
  | "Loves cooking"
  | "Gamer"
  | "Music"
  | "Pet-friendly"
  | "Homebody";

export type Exam = "IELTS" | "TOEFL" | "Duolingo" | "SAT" | "YÖS" | "ALES" | "TÖMER" | "Other";
export type StudyMode = "Online" | "Offline" | "Both";
export type Schedule = "Mornings" | "Evenings" | "Weekends" | "Flexible";
export type Level = "Beginner" | "Intermediate" | "Upper-intermediate" | "Advanced";

export interface Student {
  id: string; // student_profile.id (slug for seeded students, uuid for real users)
  name: string;
  age?: number | null;
  gender?: Gender | null;
  photo?: string | null; // unsplash id; null → gradient + initials
  from: string; // "Baku, Azerbaijan" (may be empty)
  status: string; // current education status (may be empty)
  destination: { city: string; country: string };
  university: string; // target university
  arrival: string; // "2027-09"
  interests: string[];
  bio: string;
  languages: string[];
  verified?: boolean;
  isDemo?: boolean; // seeded profile without an account (auto-accepts, auto-replies)
  roommate?: {
    budget: number; // EUR / month
    accommodation: Accommodation;
    lifestyle: Lifestyle[];
    smoking: Smoking;
    cleaning: Cleaning;
    sleep: Sleep;
    genderPref: RoommateGender;
  };
  study?: {
    exam: Exam;
    target: string;
    level: Level;
    schedule: Schedule;
    mode: StudyMode;
  };
}

export interface StudyGroup {
  id: string;
  title: string;
  exam: Exam;
  target: string;
  level: Level;
  schedule: Schedule;
  mode: StudyMode;
  city?: string;
  members: number; // seeded headcount + real memberships
  capacity: number;
  next: string; // "Tue · 19:00"
  description: string;
  hostId: string;
}

export type Topic = "qa" | "housing" | "university" | "tips" | "experience";

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string; // ISO
}

export interface Post {
  id: string;
  authorId: string;
  group: string; // community group id
  topic: Topic;
  title: string;
  body: string;
  createdAt: string; // ISO
  likes: number;
  liked: boolean; // by the current viewer
  comments: Comment[];
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: string; // ISO
}

export interface Conversation {
  id: string;
  withId: string; // the other participant's profile id
  messages: Message[];
  unread: number;
  lastMessageAt: string;
}

/** Connection state from the viewer's point of view. */
export type ConnectionState = "pending" | "incoming" | "connected";

/** The signed-in user, as the UI sees them. */
export interface Viewer {
  userId: string;
  email: string;
  profileId: string;
  name: string;
  photo: string | null;
  /** Stored UI language (emails); kept in sync with the language switch. */
  locale: "en" | "az";
  gender: Gender | null;
  /** The viewer's roommate gender preference (null = not looking for a roommate). */
  roommateGender: RoommateGender | null;
  /** Required basics saved → listed everywhere and allowed to act. */
  basics: boolean;
  /** 0–100, see lib/completeness.ts */
  completeness: number;
  missing: ExtraSection[];
}
