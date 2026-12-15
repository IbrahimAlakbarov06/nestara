"use client";

import { useState } from "react";
import { unsplash } from "@/lib/images";
import { cn, initials } from "@/lib/utils";

const PALETTES = [
  ["#312e81", "#7c3aed"],
  ["#1e1b4b", "#a855f7"],
  ["#172554", "#6366f1"],
  ["#2e1065", "#c026d3"],
  ["#0f172a", "#8b5cf6"],
];

/** Widths offered per screen class. Phones never get more than 800px wide. */
export interface ImageWidths {
  mobile: number[];
  desktop: number[];
}

const srcSet = (widths: number[], at: (w: number) => string) => widths.map((x) => `${at(x)} ${x}w`).join(", ");

/**
 * <img> with a graceful, on-brand fallback (gradient + label) if the photo
 * can't load — keeps layouts intact offline or behind strict CSPs.
 * Large photos are responsive: a <picture> serves phones at most 800px (by `sizes`), desktops up to `w`.
 * The hosts (Unsplash, Wikimedia) resize themselves, so no image optimiser sits in between.
 */
export function SmartImage({
  id,
  src,
  alt,
  w = 800,
  h,
  className,
  label,
  priority,
  srcFor,
  widths,
  sizes,
}: {
  id?: string | null; // Unsplash id; no id/src → on-brand gradient + label
  /** A full image URL (Wikimedia, uploaded avatars). Takes precedence over `id`. */
  src?: string | null;
  alt: string;
  w?: number;
  h?: number;
  className?: string;
  label?: string;
  priority?: boolean;
  /** URL of this image at a given width (enables the responsive <picture>). Unsplash ids get one automatically. */
  srcFor?: (w: number) => string;
  widths?: ImageWidths;
  /** Rendered width, as for <img sizes>. Default: full width on phones, `w` px above. */
  sizes?: string;
}) {
  // A full/relative URL (uploaded photo, local preview `blob:`) is used as is; anything else is an Unsplash id.
  const isUnsplashId = !src && !!id && !/^(https?:\/\/|blob:|data:image\/|\/)/.test(id);
  const url = src || (id ? (isUnsplashId ? unsplash(id, w, h) : id) : null);
  const at = srcFor ?? (isUnsplashId ? (x: number) => unsplash(id!, x, h ? Math.round((h * x) / w) : undefined) : null);
  // Only worth it for large images (avatars and thumbnails stay a single small file).
  const responsive = at && w > 400;
  const mobile = (widths?.mobile ?? [400, 800]).filter((x) => x <= Math.max(w, 400));
  const desktop = [...new Set([...(widths?.desktop ?? [800, 1200, 1600]).filter((x) => x < w), w])];
  const [failed, setFailed] = useState(!url);
  const [loaded, setLoaded] = useState(false);
  // A new image (e.g. a freshly uploaded avatar) starts over.
  const [last, setLast] = useState(url);
  if (last !== url) {
    setLast(url);
    setFailed(!url);
    setLoaded(false);
  }
  const p = PALETTES[(alt.charCodeAt(0) + alt.length) % PALETTES.length];

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        aria-hidden
        className="absolute inset-0 grid place-items-center"
        style={{
          background: `radial-gradient(rgba(196,181,253,0.10) 1px, transparent 1.4px) 0 0 / 14px 14px, radial-gradient(120% 90% at 20% 10%, ${p[1]}66, transparent 60%), linear-gradient(140deg, ${p[0]}, #070a1f)`,
        }}
      >
        {(failed || !loaded) && label && (
          <span className="display select-none text-[clamp(1.2rem,30cqw,4rem)] text-white/40">{label}</span>
        )}
      </div>
      {!failed && url && (
        <picture>
          {responsive && <source media="(max-width: 767px)" srcSet={srcSet(mobile, at)} sizes="100vw" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            srcSet={responsive ? srcSet(desktop, at) : undefined}
            sizes={responsive ? (sizes ?? `${w}px`) : undefined}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700",
              loaded ? "opacity-100" : "opacity-0"
            )}
          />
        </picture>
      )}
    </div>
  );
}

export function Avatar({ id, name, className }: { id?: string | null; name: string; className?: string }) {
  return (
    <div className={cn("@container shrink-0 rounded-full ring-2 ring-white/10", className)}>
      <SmartImage id={id} alt={name} w={200} h={200} label={initials(name)} className="size-full rounded-full" />
    </div>
  );
}
