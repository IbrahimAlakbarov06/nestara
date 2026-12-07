import { unsplash } from "@/lib/images";

/** A place's cover photo with the attribution its licence requires. */
export interface Photo {
  source: "wikimedia" | "unsplash";
  /** Wikimedia: a Commons thumbnail URL (…/1920px-File.jpg). Unsplash: the "photo-…" token. */
  src: string;
  author: string | null;
  authorUrl: string | null;
  /** e.g. "CC BY-SA 4.0", "CC0", "Public domain" (Wikimedia); null for Unsplash. */
  license: string | null;
  licenseUrl: string | null;
  /** The file page on Commons / the photo page on Unsplash. */
  pageUrl: string | null;
}

/** Wikimedia serves thumbnails in fixed steps; ask for the smallest one at least `w` wide. */
const WIKIMEDIA_WIDTHS = [330, 500, 960, 1280, 1920];

/** An image URL for `photo` that is about `w` px wide. */
export function photoUrl(photo: Photo, w = 1200, h?: number): string {
  if (photo.source === "unsplash") return unsplash(photo.src, w, h);
  const step = WIKIMEDIA_WIDTHS.find((x) => x >= w) ?? 1920;
  return photo.src.replace(/\/\d+px-([^/]+)$/, `/${step}px-$1`);
}
