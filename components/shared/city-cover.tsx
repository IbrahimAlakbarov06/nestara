"use client";

import { SmartImage } from "@/components/shared/smart-image";
import { coverPhoto } from "@/lib/geo";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const UNSPLASH_HOME = "https://unsplash.com/?utm_source=nestara&utm_medium=referral";

/**
 * A place's cover: the city's photo → the country's photo → an on-brand gradient with the
 * city name. Never another city's photo. `attribution` adds the credit Unsplash requires on
 * large images ("Photo: Name / Unsplash").
 */
export function CityCover({
  country,
  city,
  label,
  w = 1200,
  h,
  className,
  priority,
  attribution,
  showLabel = true,
}: {
  country?: string | null;
  city?: string | null;
  /** Text on the gradient fallback (default: the city). */
  label?: string;
  w?: number;
  h?: number;
  className?: string;
  priority?: boolean;
  attribution?: boolean;
  /** Off where the page already prints the city name over the cover. */
  showLabel?: boolean;
}) {
  const { t } = useI18n();
  const cover = coverPhoto(country, city);
  const name = label ?? city ?? country ?? "";
  return (
    <div className={cn("@container relative", className)} data-cover={cover ? `${cover.scope}:${cover.photo.id}` : "gradient"}>
      <SmartImage id={cover?.photo.id} alt={name} w={w} h={h} label={showLabel ? name : undefined} priority={priority} className="size-full" />
      {attribution && <CoverCredit country={country} city={city} className="absolute bottom-2 right-3 z-10" />}
    </div>
  );
}

/** "Photo: Name / Unsplash" for a place's cover; renders nothing for the gradient fallback. */
export function CoverCredit({ country, city, className }: { country?: string | null; city?: string | null; className?: string }) {
  const { t } = useI18n();
  const cover = coverPhoto(country, city);
  if (!cover) return null;
  const { author, authorUrl, pageUrl } = cover.photo;
  return (
    <p className={cn("text-[10.5px] text-white/60 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]", className)}>
      {t.common.photo}{" "}
      {author && authorUrl && (
        <>
          <a href={authorUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">
            {author}
          </a>
          {" / "}
        </>
      )}
      <a href={pageUrl ?? UNSPLASH_HOME} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">
        Unsplash
      </a>
    </p>
  );
}
