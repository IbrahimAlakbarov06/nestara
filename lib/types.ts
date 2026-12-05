// Shared domain types. These mirror what a future database schema would hold,
// so swapping demo data for a real API later is a drop-in change.

export type Gender = "female" | "male";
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
  id: string;
  name: string;
  age: number;
  gender: Gender;
  photo: string; // unsplash id
  from: string; // "Baku, Azerbaijan"
  status: string; // current education status
  destination: { city: string; country: string };
  university: string; // target university
  arrival: string; // "2027-09"
  interests: string[];
  bio: string;
  languages: string[];
  verified?: boolean;
  roommate?: {
    budget: number; // EUR / month
    accommodation: Accommodation;
    lifestyle: Lifestyle[];
    smoking: Smoking;
    cleaning: Cleaning;
    sleep: Sleep;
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
  members: number;
  capacity: number;
  next: string; // "Tue · 19:00"
  description: string;
  hostId: string;
}

export type Topic = "qa" | "housing" | "university" | "tips" | "experience";

export interface Comment {
  id: string;
  authorId: string; // "me" for the visitor
  text: string;
  time: string;
}

export interface Post {
  id: string;
  authorId: string;
  group: string; // destination group id
  topic: Topic;
  title: string;
  body: string;
  time: string;
  likes: number;
  comments: Comment[];
}

export interface Message {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  withId: string;
  messages: Message[];
  unread: number;
}
