import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { communityGroup, communityMembership, post, studentProfile } from "@/lib/db/schema";
import { findCity } from "@/lib/geo";

/** The always-there group for everyone (no city, no membership rows). */
export const GENERAL_GROUP = "general";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Db = typeof db | Tx;

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/** The city group of a destination: the lib/geo slug, or "x-<city>-<country>" for a typed-in city. Null without a city. */
export function cityGroupId(country: string | null | undefined, city: string | null | undefined): string | null {
  if (!city?.trim()) return null;
  const known = findCity(country, city);
  if (known) return known.slug;
  const id = `x-${slug(city)}-${slug(country ?? "")}`.replace(/-+$/, "");
  return id.length > 2 ? id : null;
}

/**
 * Put the profile in its destination's city group ("auto"), leaving the previous auto group.
 * Manually joined groups are kept. Call inside the transaction that saved the destination.
 */
export async function syncCityGroup(tx: Db, profileId: string, country: string | null | undefined, city: string | null | undefined) {
  const id = cityGroupId(country, city);
  // Leave the old destination's group (auto only; a manual join of the same city is kept).
  await tx
    .delete(communityMembership)
    .where(and(eq(communityMembership.profileId, profileId), eq(communityMembership.source, "auto"), id ? ne(communityMembership.groupId, id) : undefined));
  if (!id) return;
  const known = findCity(country, city);
  await tx
    .insert(communityGroup)
    .values({ id, city: known?.name ?? city!.trim(), country: (country ?? "").trim() })
    .onConflictDoNothing();
  // Already a manual member of the new city: it becomes the auto (destination) membership.
  await tx
    .insert(communityMembership)
    .values({ groupId: id, profileId, source: "auto" })
    .onConflictDoUpdate({ target: [communityMembership.groupId, communityMembership.profileId], set: { source: "auto" } });
}

export interface CommunityGroupInfo {
  id: string;
  city: string;
  country: string;
  /** Real member count (shown publicly only from 10 up). */
  members: number;
  posts: number;
  /** The viewer's relation: their destination ("auto"), joined by hand, or none. */
  mine: "auto" | "manual" | null;
}

/**
 * City groups with at least one member or post: the viewer's city first, then by real member count.
 * "general" isn't in the list (the UI always shows it).
 */
export async function listCommunityGroups(viewerProfileId: string | null): Promise<CommunityGroupInfo[]> {
  // Correlated subqueries: the outer column is written out in full (Drizzle renders `communityGroup.id` as a bare "id"
  // in a single-table select, which inside the subquery would bind to an inner table's column instead).
  const outer = sql.raw(`"community_group"."id"`);
  const members = sql<number>`(select count(*)::int from ${communityMembership} m join ${studentProfile} p on p.id = m.profile_id where m.group_id = ${outer} and p.basics_completed_at is not null)`;
  const posts = sql<number>`(select count(*)::int from ${post} po where po."group" = ${outer})`;
  const mine = viewerProfileId
    ? sql<"auto" | "manual" | null>`(select m.source from ${communityMembership} m where m.group_id = ${outer} and m.profile_id = ${viewerProfileId})`
    : sql<null>`null`;
  const rows = await db
    .select({ id: communityGroup.id, city: communityGroup.city, country: communityGroup.country, members, posts, mine })
    .from(communityGroup);
  const rank = (g: CommunityGroupInfo) => (g.mine === "auto" ? 0 : 1);
  return rows
    .map((r) => ({ ...r, members: Number(r.members), posts: Number(r.posts) }))
    .filter((g) => g.members > 0 || g.posts > 0 || g.mine)
    .sort((a, b) => rank(a) - rank(b) || b.members - a.members || b.posts - a.posts || a.city.localeCompare(b.city));
}

/** Whether a post may go to this group: "general" or an existing city group. */
export async function groupExists(id: string): Promise<boolean> {
  if (id === GENERAL_GROUP) return true;
  const [g] = await db.select({ id: communityGroup.id }).from(communityGroup).where(eq(communityGroup.id, id)).limit(1);
  return !!g;
}
