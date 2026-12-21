import { UsersView } from "@/components/admin/users-view";
import { requireAdminPage } from "@/lib/admin/guard";
import { listUserCities, listUsers, type UserFilters } from "@/lib/admin/queries";

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const pick = <T extends string>(v: string | undefined, allowed: readonly T[]) => (allowed.includes(v as T) ? (v as T) : undefined);

/** Filters live in the URL (shareable, back/forward work); every value is checked against what's allowed. */
function parse(raw: Raw): UserFilters {
  const yn = ["yes", "no"] as const;
  return {
    q: one(raw.q)?.slice(0, 120),
    role: pick(one(raw.role), ["admin", "user"] as const),
    kind: pick(one(raw.kind), ["real", "mock"] as const),
    banned: pick(one(raw.banned), yn),
    onboarded: pick(one(raw.onboarded), yn),
    photo: pick(one(raw.photo), yn),
    city: one(raw.city)?.slice(0, 200),
    sort: pick(one(raw.sort), ["joined", "joined_asc", "active", "active_asc"] as const),
    page: Math.max(1, Number.parseInt(one(raw.page) ?? "1", 10) || 1),
  };
}

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Raw> }) {
  await requireAdminPage();
  const filters = parse(await searchParams);
  const [result, cities] = await Promise.all([listUsers(filters), listUserCities()]);
  return <UsersView filters={filters} result={result} cities={cities} />;
}
