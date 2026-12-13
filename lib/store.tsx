"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import type { ConnectionState, Viewer } from "@/lib/types";

/**
 * Client cache for the signed-in chrome. The server is the source of truth
 * (Server Actions in lib/actions/*); this store only keeps interactions instant
 * (optimistic updates) and holds a little UI state.
 *
 * One store per <NestaraProvider>, seeded from the server render — never a
 * module-level singleton, so nothing leaks between users during SSR.
 */
export interface NestaraState {
  viewer: Viewer | null;
  connections: Record<string, ConnectionState>;
  unread: number;
  presetDestination: string | null;

  setPresetDestination: (city: string | null) => void;
  setConnection: (profileId: string, state: ConnectionState | null) => void;
  setConnections: (map: Record<string, ConnectionState>) => void;
  setUnread: (n: number) => void;
  /** Optimistic avatar change (null = removed). */
  setViewerPhoto: (photo: string | null) => void;
  hydrate: (s: { viewer: Viewer | null; connections: Record<string, ConnectionState>; unread: number }) => void;
}

type Initial = Pick<NestaraState, "viewer" | "connections" | "unread">;

const makeStore = (init: Initial) =>
  createStore<NestaraState>((set) => ({
    ...init,
    presetDestination: null,
    setPresetDestination: (city) => set({ presetDestination: city }),
    setConnection: (id, state) =>
      set((s) => {
        const next = { ...s.connections };
        if (state) next[id] = state;
        else delete next[id];
        return { connections: next };
      }),
    setConnections: (connections) => set({ connections }),
    setUnread: (unread) => set({ unread }),
    setViewerPhoto: (photo) => set((s) => (s.viewer ? { viewer: { ...s.viewer, photo } } : {})),
    hydrate: (x) => set(x),
  }));

const Ctx = createContext<StoreApi<NestaraState> | null>(null);

export function NestaraProvider({ initial, children }: { initial: Initial; children: ReactNode }) {
  const [store] = useState(() => makeStore(initial));
  // Re-sync when the server sends fresh data (router.refresh(), navigation after login/logout).
  const [last, setLast] = useState(initial);
  if (last !== initial) {
    setLast(initial);
    store.getState().hydrate(initial);
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useNestara<T>(selector: (s: NestaraState) => T): T {
  const store = useContext(Ctx);
  if (!store) throw new Error("useNestara must be used inside <NestaraProvider>");
  return useStore(store, selector);
}

export const useViewer = () => useNestara((s) => s.viewer);
