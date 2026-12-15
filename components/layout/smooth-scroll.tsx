"use client";

import { useEffect, useRef } from "react";
import type Lenis from "lenis";
import { usePathname } from "next/navigation";

/**
 * Overlays render in portals and scroll on their own. Lenis must not swallow wheel/touch
 * events that start inside them, or their lists only scroll with the keyboard.
 */
const NATIVE_SCROLL = [
  "[data-lenis-prevent]",
  "[data-radix-popper-content-wrapper]",
  "[data-radix-select-viewport]",
  '[role="listbox"]',
  '[role="dialog"]',
  "[cmdk-list]",
].join(",");

export const allowNativeScroll = (node: HTMLElement) => !!node.closest?.(NATIVE_SCROLL);

/** Buttery inertial scrolling (Lenis) + reset to top on route change. */
export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    // Phones and tablets scroll natively (and smoothly) on their own: no rAF loop there, and Lenis isn't even downloaded.
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    let cancelled = false;
    let raf = 0;
    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        prevent: allowNativeScroll,
      });
      lenisRef.current = lenis;
      const loop = (time: number) => {
        lenis.raf(time);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
