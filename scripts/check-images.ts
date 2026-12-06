/**
 * Verify every stored city/country photo still loads (HTTP 200).
 *   npm run geo:check-photos
 */
import { CITY_PHOTOS, COUNTRY_PHOTOS } from "../lib/geo/photos";
import { unsplash } from "../lib/images";

async function main() {
  const all = [...Object.entries(CITY_PHOTOS).map(([k, p]) => [`city ${k}`, p] as const), ...Object.entries(COUNTRY_PHOTOS).map(([k, p]) => [`country ${k}`, p] as const)];
  const failed: string[] = [];
  let i = 0;
  // A few at a time, to be polite to the CDN.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (i < all.length) {
        const [name, photo] = all[i++]!;
        const url = unsplash(photo.id, 400);
        const res = await fetch(url, { method: "HEAD" }).catch(() => null);
        if (res?.status !== 200) failed.push(`${name}: ${res?.status ?? "network error"} ${url}`);
      }
    })
  );
  const attributed = all.filter(([, p]) => p.author).length;
  console.log(`Checked ${all.length} photos (${attributed} with photographer attribution).`);
  if (failed.length) {
    console.error(`\n${failed.length} failed:\n${failed.join("\n")}`);
    process.exit(1);
  }
  console.log("All photos load (200).");
}

main();
