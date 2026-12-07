/**
 * Verify every stored city/country photo still loads (HTTP 200), at the sizes the app requests.
 *   npm run geo:check-photos
 */
import { photoUrl } from "../lib/geo/photo";
import { CITY_PHOTOS, COUNTRY_PHOTOS } from "../lib/geo/photos";

const UA = "city-photo-script/1.0 (image check)";

async function status(url: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { method: "HEAD", headers: { "User-Agent": UA } }).catch(() => null);
    if (res && res.status !== 429) return res.status;
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  return 0;
}

async function main() {
  const all = [
    ...Object.entries(CITY_PHOTOS).map(([k, p]) => [`city ${k}`, p] as const),
    ...Object.entries(COUNTRY_PHOTOS).map(([k, p]) => [`country ${k}`, p] as const),
  ];
  const failed: string[] = [];
  let i = 0;
  // A few at a time, to be polite to the CDNs.
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (i < all.length) {
        const [name, photo] = all[i++]!;
        for (const url of new Set([photoUrl(photo, 700), photoUrl(photo, 1800)])) {
          const s = await status(url);
          if (s !== 200) failed.push(`${name}: ${s || "network error"} ${url}`);
        }
      }
    })
  );
  const credited = all.filter(([, p]) => p.author).length;
  console.log(`Checked ${all.length} photos (${credited} with an author credit).`);
  if (failed.length) {
    console.error(`\n${failed.length} failed:\n${failed.join("\n")}`);
    process.exit(1);
  }
  console.log("All photos load (200).");
}

main();
