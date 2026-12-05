"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { AUTO_REPLIES, CONVERSATIONS, POSTS, STUDY_GROUPS } from "@/lib/data/content";
import { getStudent } from "@/lib/data/students";
import type { Conversation, Post, Topic } from "@/lib/types";

/**
 * Client-side prototype state.
 * Every action here is a stand-in for a future API call — when auth and a
 * database arrive, replace the bodies with fetches and keep the signatures.
 */

type ConnectionState = "pending" | "connected";

interface NestaraState {
  connections: Record<string, ConnectionState>;
  joinedGroups: string[];
  groupMembers: Record<string, number>;
  posts: Post[];
  liked: string[];
  conversations: Conversation[];
  activeConversation: string | null;
  typing: string | null;
  presetDestination: string | null;
  setPresetDestination: (city: string | null) => void;

  connect: (studentId: string) => void;
  toggleGroup: (groupId: string) => void;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  addPost: (p: { title: string; body: string; group: string; topic: Topic }) => void;
  openConversation: (studentId: string) => string;
  setActiveConversation: (id: string | null) => void;
  sendMessage: (conversationId: string, text: string) => void;
}

const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const uid = () => Math.random().toString(36).slice(2, 9);

export const useNestara = create<NestaraState>((set, get) => ({
  connections: { "murad-aliyev": "connected", "leyla-guliyeva": "connected" },
  joinedGroups: [],
  groupMembers: Object.fromEntries(STUDY_GROUPS.map((g) => [g.id, g.members])),
  posts: POSTS,
  liked: [],
  conversations: CONVERSATIONS,
  activeConversation: null,
  typing: null,
  presetDestination: null,
  setPresetDestination: (city) => set({ presetDestination: city }),

  connect: (studentId) => {
    if (get().connections[studentId]) return;
    const s = getStudent(studentId);
    set((st) => ({ connections: { ...st.connections, [studentId]: "pending" } }));
    toast.success(`Request sent to ${s?.name.split(" ")[0] ?? "student"}`, {
      description: "They'll see your profile and destination.",
    });
    // Demo: simulate the other student accepting
    setTimeout(() => {
      set((st) => ({ connections: { ...st.connections, [studentId]: "connected" } }));
      toast(`${s?.name.split(" ")[0]} accepted your request 🎉`, {
        description: "You can now message each other.",
      });
    }, 3200);
  },

  toggleGroup: (groupId) =>
    set((st) => {
      const joined = st.joinedGroups.includes(groupId);
      const g = STUDY_GROUPS.find((x) => x.id === groupId);
      toast[joined ? "message" : "success"](joined ? `Left “${g?.title}”` : `Joined “${g?.title}”`, {
        description: joined ? undefined : `Next session: ${g?.next}`,
      });
      return {
        joinedGroups: joined ? st.joinedGroups.filter((x) => x !== groupId) : [...st.joinedGroups, groupId],
        groupMembers: { ...st.groupMembers, [groupId]: st.groupMembers[groupId] + (joined ? -1 : 1) },
      };
    }),

  toggleLike: (postId) =>
    set((st) => {
      const has = st.liked.includes(postId);
      return {
        liked: has ? st.liked.filter((x) => x !== postId) : [...st.liked, postId],
        posts: st.posts.map((p) => (p.id === postId ? { ...p, likes: p.likes + (has ? -1 : 1) } : p)),
      };
    }),

  addComment: (postId, text) =>
    set((st) => ({
      posts: st.posts.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, { id: uid(), authorId: "me", text, time: "now" }] } : p
      ),
    })),

  addPost: ({ title, body, group, topic }) => {
    set((st) => ({
      posts: [{ id: uid(), authorId: "me", title, body, group, topic, time: "now", likes: 0, comments: [] }, ...st.posts],
    }));
    toast.success("Posted to the community");
  },

  openConversation: (studentId) => {
    const existing = get().conversations.find((c) => c.withId === studentId);
    if (existing) {
      set({ activeConversation: existing.id });
      return existing.id;
    }
    const id = `conv-${studentId}`;
    set((st) => ({
      conversations: [{ id, withId: studentId, unread: 0, messages: [] }, ...st.conversations],
      activeConversation: id,
    }));
    return id;
  },

  setActiveConversation: (id) =>
    set((st) => ({
      activeConversation: id,
      conversations: st.conversations.map((c) => (c.id === id ? { ...c, unread: 0 } : c)),
    })),

  sendMessage: (conversationId, text) => {
    set((st) => ({
      conversations: st.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: [...c.messages, { id: uid(), from: "me", text, time: now() }] } : c
      ),
    }));
    // Demo auto-reply with typing indicator
    setTimeout(() => set({ typing: conversationId }), 700);
    setTimeout(() => {
      const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
      set((st) => ({
        typing: null,
        conversations: st.conversations.map((c) =>
          c.id === conversationId
            ? { ...c, messages: [...c.messages, { id: uid(), from: "them", text: reply, time: now() }] }
            : c
        ),
      }));
    }, 2200);
  },
}));
