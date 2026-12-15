import type { MetadataRoute } from "next";

/** Crawlers: everything public, never the admin area or the API (the admin pages also send noindex). */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }] };
}
