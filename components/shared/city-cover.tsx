"use client";

import { SmartImage } from "@/components/shared/smart-image";
import { coverPhoto, photoUrl } from "@/lib/geo";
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
  sizes,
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
  /** Rendered width, as for <img sizes>. */
  sizes?: string;
}) {
  const { t } = useI18n();
  const cover = coverPhoto(country, city);
  const name = label ?? city ?? country ?? "";
  return (
    <div className={cn("@container relative", className)} data-cover={cover ? `${cover.scope}:${cover.photo.src}` : "gradient"}>
      <SmartImage
        src={cover ? photoUrl(cover.photo, w, h) : null}
        srcFor={cover ? (x) => photoUrl(cover.photo, x, h ? Math.round((h * x) / w) : undefined) : undefined}
        // Wikimedia only serves fixed thumbnail steps: phones get at most the 500px one (never above 800).
        widths={cover?.photo.source === "wikimedia" ? { mobile: [330, 500], desktop: [960, 1280, 1920] } : undefined}
        sizes={sizes}
        alt={name}
        w={w}
        h={h}
        label={showLabel ? name : undefined}
        priority={priority}
        className="size-full"
      />
      {attribution && <CoverCredit country={country} city={city} className="absolute bottom-2 right-3 z-10" />}
    </div>
  );
}

/**
 * The credit each licence asks for:
 *  - Wikimedia: "Photo: Author · CC BY-SA 4.0 · Wikimedia Commons" (author, licence and file page linked)
 *  - Unsplash:  "Photo: Name / Unsplash"
 * Renders nothing for the gradient fallback.
 */
export function CoverCredit({ country, city, className }: { country?: string | null; city?: string | null; className?: string }) {
  const { t } = useI18n();
  const cover = coverPhoto(country, city);
  if (!cover) return null;
  const { source, author, authorUrl, license, licenseUrl, pageUrl } = cover.photo;
  const A = ({ href, children }: { href?: string | null; children: React.ReactNode }) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white hover:underline">
        {children}
      </a>
    ) : (
      <>{children}</>
    );
  return (
    <p className={cn("max-w-[min(28rem,70vw)] truncate text-[10.5px] text-white/60 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]", className)} data-credit={source}>
      {t.common.photo}{" "}
      {source === "wikimedia" ? (
        <>
          {author && (
            <>
              <A href={authorUrl}>{author}</A>
              {" · "}
            </>
          )}
          {license && (
            <>
              <A href={licenseUrl}>{license}</A>
              {" · "}
            </>
          )}
          <A href={pageUrl}>Wikimedia Commons</A>
        </>
      ) : (
        <>
          {author && (
            <>
              <A href={authorUrl}>{author}</A>
              {" / "}
            </>
          )}
          <A href={pageUrl ?? UNSPLASH_HOME}>Unsplash</A>
        </>
      )}
    </p>
  );
}
