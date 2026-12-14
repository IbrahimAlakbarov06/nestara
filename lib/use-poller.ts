"use client";

import { useCallback, useEffect, useRef } from "react";

export interface PollerOptions {
  /** Delay between the end of one request and the start of the next. */
  interval: number;
  enabled?: boolean;
  /** Upper bound for the error backoff (interval × 2^failures). */
  maxBackoff?: number;
}

/**
 * Poll with plain GET fetches (never Server Actions: those are queued one at a time and would
 * block clicks and navigation behind them).
 *  - chained setTimeout: the next request is scheduled only after the previous one finished
 *  - at most one request in flight; `poke()` during a request runs one more right after it
 *  - AbortController: unmount / disable cancels the request in flight
 *  - exponential backoff on errors, reset on success
 *  - paused while the tab is hidden; an immediate poll when it becomes visible again
 * `fetcher` returns null for "nothing to apply" (e.g. 401/403).
 */
export function usePoller<T>(
  fetcher: (signal: AbortSignal) => Promise<T | null>,
  onData: (data: T) => void,
  { interval, enabled = true, maxBackoff = 60_000 }: PollerOptions
) {
  const fetchRef = useRef(fetcher);
  const dataRef = useRef(onData);
  fetchRef.current = fetcher;
  dataRef.current = onData;
  const pokeRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | null = null;
    let failures = 0;
    let again = false;

    const schedule = (delay: number) => {
      clearTimeout(timer);
      if (stopped || document.hidden) return;
      timer = setTimeout(tick, delay);
    };

    const tick = async () => {
      clearTimeout(timer);
      if (stopped || document.hidden) return;
      if (controller) {
        again = true; // one in flight: run once more when it's done
        return;
      }
      const c = (controller = new AbortController());
      try {
        const data = await fetchRef.current(c.signal);
        if (stopped || c.signal.aborted) return;
        if (data !== null) dataRef.current(data);
        failures = 0;
      } catch {
        if (stopped || c.signal.aborted) return;
        failures++;
      } finally {
        if (controller === c) controller = null;
      }
      if (again) {
        again = false;
        return tick();
      }
      schedule(failures ? Math.min(interval * 2 ** failures, maxBackoff) : interval);
    };

    const onVisibility = () => {
      if (document.hidden) clearTimeout(timer);
      else tick();
    };

    pokeRef.current = () => void tick();
    document.addEventListener("visibilitychange", onVisibility);
    schedule(interval);
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
      pokeRef.current = () => {};
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, interval, maxBackoff]);

  /** Poll now (e.g. after sending), keeping the one-in-flight rule. */
  return useCallback(() => pokeRef.current(), []);
}

/** GET JSON for a poller: null on 401/403 (signed out / not a member), throws on other errors (→ backoff). */
export async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  const res = await fetch(url, { signal, cache: "no-store", headers: { accept: "application/json" } });
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error(`poll ${res.status}`);
  return (await res.json()) as T;
}
