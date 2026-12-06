/**
 * Find one landscape Unsplash photo per city (and a fallback per country) and write
 * lib/geo/photos.ts with attribution. Commit the result.
 *
 *   npm run geo:photos                    # cities/countries without an attributed photo yet
 *   npm run geo:photos -- --only riga,tallinn
 *   npm run geo:photos -- --force         # re-pick everything
 *
 * Needs UNSPLASH_ACCESS_KEY (.env.local). Demo apps get 50 requests/hour: the script stops
 * cleanly when the limit is close and saves what it has, so just run it again later.
 *
 * A photo is only accepted when its tags/description/slug name the city (or country):
 * a missing photo falls back to a gradient, but a wrong city's photo is never acceptable.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { CITIES, COUNTRIES, norm } from "../lib/geo";
import { CITY_PHOTOS, COUNTRY_PHOTOS, type Photo } from "../lib/geo/photos";

const KEY = process.env.UNSPLASH_ACCESS_KEY;
if (!KEY) {
  console.error("UNSPLASH_ACCESS_KEY is missing (add it to .env.local).");
  process.exit(1);
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const onlyArg = args.find((a) => a.startsWith("--only"))?.split("=")[1] ?? args[args.indexOf("--only") + 1];
const only = args.includes("--only") || args.some((a) => a.startsWith("--only=")) ? new Set((onlyArg ?? "").split(",").filter(Boolean)) : null;

const UTM = "utm_source=nestara&utm_medium=referral";
const API = "https://api.unsplash.com";
let remaining = Infinity;

interface UnsplashPhoto {
  id: string;
  slug?: string;
  width: number;
  height: number;
  likes: number;
  premium?: boolean;
  plus?: boolean;
  description: string | null;
  alt_description: string | null;
  tags?: { title: string }[];
  urls: { raw: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

async function api<T>(url: string): Promise<T | null> {
  if (remaining < 3) return null;
  const res = await fetch(url, { headers: { Authorization: `Client-ID ${KEY}`, "Accept-Version": "v1" } });
  remaining = Number(res.headers.get("x-ratelimit-remaining") ?? remaining);
  if (res.status === 403 || res.status === 429) {
    remaining = 0;
    return null;
  }
  if (!res.ok) throw new Error(`Unsplash ${res.status} for ${url.replace(API, "")}`);
  return (await res.json()) as T;
}

const textOf = (p: UnsplashPhoto) => norm([p.slug, p.description, p.alt_description, ...(p.tags ?? []).map((t) => t.title)].filter(Boolean).join(" "));

async function pick(query: string, names: string[]): Promise<UnsplashPhoto | null> {
  const r = await api<{ results: UnsplashPhoto[] }>(
    `${API}/search/photos?${new URLSearchParams({ query, orientation: "landscape", per_page: "20", content_filter: "high", order_by: "relevant" })}`
  );
  if (!r) return null;
  const wanted = names.map(norm).filter(Boolean);
  const ok = r.results.filter(
    (p) =>
      !p.premium &&
      !p.plus &&
      /^https:\/\/images\.unsplash\.com\/photo-/.test(p.urls.raw) &&
      p.width >= 1600 &&
      p.width > p.height &&
      wanted.some((w) => ` ${textOf(p)} `.includes(` ${w} `))
  );
  return ok.sort((a, b) => b.likes - a.likes)[0] ?? null;
}

function toPhoto(p: UnsplashPhoto): Photo {
  return {
    id: /images\.unsplash\.com\/photo-([\w-]+)/.exec(p.urls.raw)![1]!,
    author: p.user.name,
    authorUrl: `${p.user.links.html}?${UTM}`,
    pageUrl: `${p.links.html}?${UTM}`,
  };
}

/** Unsplash API guideline: register a download when a photo is used. */
const trackDownload = (p: UnsplashPhoto) => api(p.links.download_location);

const needs = (existing: Photo | undefined, key: string) => (only ? only.has(key) : force || !existing?.author);

async function main() {
  const cities = { ...CITY_PHOTOS };
  const countries = { ...COUNTRY_PHOTOS };
  const missing: string[] = [];
  let stoppedEarly = false;

  for (const city of CITIES) {
    if (!needs(cities[city.slug], city.slug)) continue;
    const country = COUNTRIES.find((c) => c.code === city.country)!;
    const names = [city.name, city.az, city.slug.replace(/-/g, " ")];
    const found = (await pick(`${city.name} ${country.name} city skyline`, names)) ?? (await pick(`${city.name} architecture`, names));
    if (remaining < 3) {
      stoppedEarly = true;
      break;
    }
    if (found) {
      cities[city.slug] = toPhoto(found);
      await trackDownload(found);
      console.log(`✓ ${city.slug.padEnd(18)} ${found.user.name}`);
    } else {
      delete cities[city.slug]; // an unverified older pick is not kept when forced
      missing.push(city.slug);
      console.log(`– ${city.slug.padEnd(18)} no photo that names the city → gradient`);
    }
  }

  if (!stoppedEarly) {
    for (const country of COUNTRIES) {
      if (!needs(countries[country.code], country.code)) continue;
      const found = await pick(`${country.name} landscape`, [country.name]);
      if (remaining < 3) {
        stoppedEarly = true;
        break;
      }
      if (found) {
        countries[country.code] = toPhoto(found);
        await trackDownload(found);
        console.log(`✓ ${country.code.padEnd(18)} ${found.user.name}`);
      } else console.log(`– ${country.code.padEnd(18)} no matching photo`);
    }
  }

  await writePhotos(cities, countries);
  console.log(`\nWrote lib/geo/photos.ts: ${Object.keys(cities).length} cities, ${Object.keys(countries).length} countries.`);
  if (missing.length) console.log(`Gradient covers (no verified photo): ${missing.join(", ")}`);
  if (stoppedEarly) console.log("Stopped: Unsplash rate limit is nearly used up. Run the script again in an hour to continue.");
}

const entry = (k: string, p: Photo) => `  ${JSON.stringify(k)}: ${JSON.stringify(p).replace(/"(\w+)":/g, "$1: ")},`;

async function writePhotos(cities: Record<string, Photo>, countries: Record<string, Photo>) {
  const file = path.join(process.cwd(), "lib/geo/photos.ts");
  const sorted = (o: Record<string, Photo>) => Object.keys(o).sort().map((k) => entry(k, o[k]!)).join("\n");
  await writeFile(
    file,
    `/**
 * One landscape photo per city (and a fallback per country), from Unsplash.
 *
 * GENERATED by \`npm run geo:photos\` (scripts/fetch-city-images.ts), then committed.
 * \`npm run geo:check-photos\` verifies every URL still answers 200.
 *
 * Entries without an author are older picks from before the script existed; the next
 * run replaces them with properly attributed photos.
 */
export interface Photo {
  /** The "photo-…" token of an images.unsplash.com URL. */
  id: string;
  author: string | null;
  /** Photographer profile (with Unsplash referral params). */
  authorUrl: string | null;
  /** The photo's page on Unsplash (with referral params). */
  pageUrl: string | null;
}

export const CITY_PHOTOS: Record<string, Photo> = {
${sorted(cities)}
};

export const COUNTRY_PHOTOS: Record<string, Photo> = {
${sorted(countries)}
};
`
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
