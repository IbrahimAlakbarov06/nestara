/**
 * One-off after migration 0008: put every profile that has a destination into its city group ("auto").
 * Only inserts (groups + memberships); safe to run again.
 *   npx tsx --conditions=react-server scripts/backfill-community.ts            # DATABASE_URL from .env.local
 *   DATABASE_URL=… npx tsx --conditions=react-server scripts/backfill-community.ts
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

async function main() {
  const { isNotNull, sql } = await import("drizzle-orm");
  const { db } = await import("../lib/db");
  const { communityGroup, communityMembership, studentProfile } = await import("../lib/db/schema");
  const { syncCityGroup } = await import("../lib/queries/community");
  const count = async () => ({
    groups: Number((await db.select({ n: sql<number>`count(*)::int` }).from(communityGroup))[0]!.n),
    memberships: Number((await db.select({ n: sql<number>`count(*)::int` }).from(communityMembership))[0]!.n),
  });
  const before = await count();
  const profiles = await db
    .select({ id: studentProfile.id, city: studentProfile.destCity, country: studentProfile.destCountry })
    .from(studentProfile)
    .where(isNotNull(studentProfile.destCity));
  for (const p of profiles) await syncCityGroup(db, p.id, p.country, p.city);
  console.log({ host: new URL(process.env.DATABASE_URL!).hostname.split(".")[0], profilesWithDestination: profiles.length, before, after: await count() });
  process.exit(0);
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
