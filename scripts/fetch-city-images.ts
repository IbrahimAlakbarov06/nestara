/**
 * Pick one freely licensed landscape photo per city (and per country) from Wikimedia Commons
 * and write lib/geo/photos.ts with attribution. No API key needed. Commit the result.
 *
 *   npm run geo:photos                       # places without a Wikimedia photo yet (resumable)
 *   npm run geo:photos -- --only riga,TR     # specific city slugs / country codes
 *   npm run geo:photos -- --force            # re-pick everything
 *
 * How a photo is chosen (a wrong city's photo is never acceptable):
 *  1. Wikidata: search the city name, keep only an item whose coordinates are within 30 km of
 *     ours (countries: the English Wikipedia article's item).
 *  2. Its "image" (P18), then "aerial view" (P8592), from Commons. Fallback: a Commons search for
 *     the city's skyline/panorama, accepting only files geotagged within 30 km of the city.
 *  3. Accepted only if landscape (1.2–2.6 : 1), ≥ 1280 px wide and CC0 / CC BY / CC BY-SA / public domain.
 * No match → no entry → the app shows the country photo or the gradient.
 * Progress is saved every few places, so an interrupted run just continues next time.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { CITIES, COUNTRIES, type City } from "../lib/geo";
import type { Photo } from "../lib/geo/photo";
import { CITY_PHOTOS, COUNTRY_PHOTOS } from "../lib/geo/photos";

// Wikimedia asks clients to identify themselves; a generic name, nothing about the user or project.
const UA = "city-photo-script/1.0 (Wikidata/Commons image picker)";
const WD = "https://www.wikidata.org/w/api.php";
const COMMONS = "https://commons.wikimedia.org/w/api.php";
const MAX_KM = 30;
const DELAY_MS = 1000; // between requests; Wikimedia rate-limits fast anonymous clients

const args = process.argv.slice(2);
const force = args.includes("--force");
const onlyIdx = args.findIndex((a) => a === "--only" || a.startsWith("--only="));
const only = onlyIdx >= 0 ? new Set((args[onlyIdx]!.includes("=") ? args[onlyIdx]!.split("=")[1]! : (args[onlyIdx + 1] ?? "")).split(",").filter(Boolean)) : null;

/** English Wikipedia titles where they differ from our country names. */
const COUNTRY_TITLES: Record<string, string> = { TR: "Turkey", CZ: "Czech Republic", GE: "Georgia (country)", US: "United States" };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api<T>(base: string, params: Record<string, string>): Promise<T> {
  const url = `${base}?${new URLSearchParams({ format: "json", formatversion: "2", maxlag: "5", ...params })}`;
  let wait = DELAY_MS;
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(wait);
    const res = await fetch(url, { headers: { "User-Agent": UA, "Api-User-Agent": UA } });
    if (res.status === 429 || res.status >= 500) {
      // Back off: the server's Retry-After, or doubling from 5 s.
      const retry = Number(res.headers.get("retry-after"));
      wait = Number.isFinite(retry) && retry > 0 ? retry * 1000 : Math.max(5000, wait * 2);
      continue;
    }
    const json = (await res.json()) as T & { error?: { code: string } };
    if (json.error?.code === "maxlag") {
      wait = 5000;
      continue;
    }
    if (!res.ok || json.error) throw new Error(`${base} ${res.status} ${json.error?.code ?? ""}`);
    return json;
  }
  throw new Error(`${base}: rate-limited, gave up after retries`);
}

type Claims = Record<string, { mainsnak: { datavalue?: { value: unknown } } }[]>;

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

const coordOf = (claims: Claims) => {
  const v = claims.P625?.[0]?.mainsnak.datavalue?.value as { latitude: number; longitude: number } | undefined;
  return v ? { lat: v.latitude, lng: v.longitude } : null;
};
const filesOf = (claims: Claims) =>
  ["P18", "P8592"].flatMap((p) => (claims[p] ?? []).map((c) => c.mainsnak.datavalue?.value).filter((v): v is string => typeof v === "string"));

/** The Wikidata item for a city: a name match whose coordinates are within MAX_KM of ours. */
async function cityItem(city: City): Promise<Claims | null> {
  const names = [...new Set([city.name, city.az])];
  for (const name of names) {
    const s = await api<{ search: { id: string }[] }>(WD, { action: "wbsearchentities", search: name, language: "en", type: "item", limit: "10" });
    if (!s.search.length) continue;
    const e = await api<{ entities: Record<string, { claims?: Claims }> }>(WD, { action: "wbgetentities", ids: s.search.map((x) => x.id).join("|"), props: "claims" });
    for (const { id } of s.search) {
      const claims = e.entities[id]?.claims;
      const at = claims && coordOf(claims);
      if (claims && at && km(at, city) <= MAX_KM && filesOf(claims).length) return claims;
    }
  }
  return null;
}

async function countryItem(code: string, name: string): Promise<Claims | null> {
  const e = await api<{ entities: Record<string, { claims?: Claims; missing?: string }> }>(WD, {
    action: "wbgetentities",
    sites: "enwiki",
    titles: COUNTRY_TITLES[code] ?? name,
    props: "claims",
  });
  const item = Object.values(e.entities)[0];
  return item && !item.missing ? (item.claims ?? null) : null;
}

const FREE = /^(cc0|cc[ -]by(-sa)?[ -]\d(\.\d)?|cc[ -]by(-sa)?|public domain|pd\b)/i;
const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const firstHref = (html: string) => {
  const m = /href="([^"]+)"/.exec(html);
  return m ? (m[1]!.startsWith("//") ? `https:${m[1]}` : m[1]!.startsWith("/") ? `https://commons.wikimedia.org${m[1]}` : m[1]!) : null;
};

interface ImageInfo {
  width: number;
  height: number;
  thumburl?: string;
  descriptionurl: string;
  extmetadata?: Record<string, { value: string }>;
}

/** A Photo if the file is landscape (1.2–2.6 : 1), ≥ 1280 px wide and freely licensed. */
function toPhoto(info: ImageInfo | undefined): Photo | null {
  // Only resized thumbnails ("…/1920px-…"): an original can be many MB on a small card.
  if (!info?.thumburl || !/\/\d+px-[^/]+$/.test(info.thumburl)) return null;
  const ratio = info.width / info.height;
  const m = info.extmetadata ?? {};
  const license = stripHtml(m.LicenseShortName?.value ?? "");
  if (info.width < 1280 || ratio < 1.2 || ratio > 2.6 || !FREE.test(license)) return null;
  const artist = m.Artist?.value ?? "";
  return {
    source: "wikimedia",
    src: info.thumburl,
    author: stripHtml(artist).slice(0, 80) || null,
    authorUrl: firstHref(artist),
    license,
    licenseUrl: m.LicenseUrl?.value || null,
    pageUrl: info.descriptionurl,
  };
}

type FilePage = { title: string; imageinfo?: ImageInfo[]; coordinates?: { lat: number; lon: number }[] };

/** The first usable file from a list of Commons file names (the Wikidata item's images). */
async function pickFile(files: string[]): Promise<Photo | null> {
  for (const file of files) {
    const r = await api<{ query: { pages: FilePage[] } }>(COMMONS, {
      action: "query",
      titles: `File:${file}`,
      prop: "imageinfo",
      iiprop: "url|size|extmetadata",
      iiurlwidth: "1920",
    });
    const photo = toPhoto(r.query.pages[0]?.imageinfo?.[0]);
    if (photo) return photo;
  }
  return null;
}

/**
 * Fallback when the item's own image doesn't fit: search Commons for the city's skyline /
 * panorama photos and accept only a file whose own coordinates are within MAX_KM of the city.
 */
async function searchCommons(city: City): Promise<Photo | null> {
  for (const q of [`${city.name} skyline`, `${city.name} panorama`, `${city.name} cityscape`]) {
    const r = await api<{ query?: { pages?: FilePage[] } }>(COMMONS, {
      action: "query",
      generator: "search",
      gsrsearch: `${q} filetype:bitmap`,
      gsrnamespace: "6",
      gsrlimit: "20",
      prop: "imageinfo|coordinates",
      iiprop: "url|size|extmetadata",
      iiurlwidth: "1920",
      colimit: "max",
    });
    for (const page of r.query?.pages ?? []) {
      const at = page.coordinates?.[0];
      if (!at || km({ lat: at.lat, lng: at.lon }, city) > MAX_KM) continue;
      const photo = toPhoto(page.imageinfo?.[0]);
      if (photo) return photo;
    }
  }
  return null;
}

const needs = (key: string, existing: Photo | undefined) => (only ? only.has(key) : force || existing?.source !== "wikimedia");

async function main() {
  const cities: Record<string, Photo> = { ...CITY_PHOTOS };
  const countries: Record<string, Photo> = { ...COUNTRY_PHOTOS };
  const missing: string[] = [];
  let done = 0;
  const save = () => writePhotos(cities, countries);

  for (const city of CITIES) {
    if (!needs(city.slug, cities[city.slug])) continue;
    try {
      const claims = await cityItem(city);
      const photo = (claims ? await pickFile(filesOf(claims)) : null) ?? (await searchCommons(city));
      if (photo) {
        cities[city.slug] = photo;
        console.log(`✓ ${city.slug.padEnd(18)} ${photo.license} · ${photo.author ?? "unknown author"}`);
      } else {
        missing.push(city.slug);
        console.log(`– ${city.slug.padEnd(18)} no suitable photo${cities[city.slug] ? " (keeping the existing one)" : " → country photo / gradient"}`);
      }
    } catch (e) {
      console.log(`! ${city.slug.padEnd(18)} ${e instanceof Error ? e.message : e} (will retry next run)`);
    }
    if (++done % 10 === 0) await save();
  }

  for (const c of COUNTRIES) {
    if (!needs(c.code, countries[c.code])) continue;
    try {
      const claims = await countryItem(c.code, c.name);
      const photo = claims ? await pickFile(filesOf(claims)) : null;
      if (photo) {
        countries[c.code] = photo;
        console.log(`✓ ${c.code.padEnd(18)} ${photo.license} · ${photo.author ?? "unknown author"}`);
      } else console.log(`– ${c.code.padEnd(18)} no suitable photo`);
    } catch (e) {
      console.log(`! ${c.code.padEnd(18)} ${e instanceof Error ? e.message : e} (will retry next run)`);
    }
    if (++done % 10 === 0) await save();
  }

  await save();
  const wm = Object.values(cities).filter((p) => p.source === "wikimedia").length;
  console.log(`\nWrote lib/geo/photos.ts: ${Object.keys(cities).length} cities (${wm} Wikimedia), ${Object.keys(countries).length} countries.`);
  if (missing.length) console.log(`No suitable photo (${missing.length}): ${missing.join(", ")}`);
}

const entry = (k: string, p: Photo) => `  ${JSON.stringify(k)}: ${JSON.stringify(p).replace(/"(\w+)":/g, "$1: ")},`;

async function writePhotos(cities: Record<string, Photo>, countries: Record<string, Photo>) {
  const sorted = (o: Record<string, Photo>) =>
    Object.keys(o)
      .sort()
      .map((k) => entry(k, o[k]!))
      .join("\n");
  await writeFile(
    path.join(process.cwd(), "lib/geo/photos.ts"),
    `/**
 * One landscape photo per city (and a fallback per country), with attribution.
 *
 * GENERATED by \`npm run geo:photos\` (scripts/fetch-city-images.ts, Wikidata + Wikimedia Commons), then committed.
 * \`npm run geo:check-photos\` verifies every URL still answers 200.
 */
import type { Photo } from "./photo";

export type { Photo };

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
