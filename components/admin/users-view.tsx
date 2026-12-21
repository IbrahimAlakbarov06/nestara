"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Avatar } from "@/components/shared/smart-image";
import { useAdminT } from "@/lib/admin/i18n";
import type { UserFilters, UserRow } from "@/lib/admin/queries";
import { cityLabel } from "@/lib/geo";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AdminButton, Pill, Select, field, num, panel, useRelative } from "./ui";

type Result = { rows: UserRow[]; total: number; page: number; pages: number };

function Status({ u }: { u: UserRow }) {
  const { a } = useAdminT();
  if (u.banned) return <Pill tone="danger">{a.users.statusBanned}</Pill>;
  if (!u.onboarded) return <Pill>{a.users.statusPending}</Pill>;
  return <Pill tone="ok">{a.users.statusActive}</Pill>;
}

export function UsersView({ filters, result, cities }: { filters: UserFilters; result: Result; cities: { city: string; country: string }[] }) {
  const { a, lang } = useAdminT();
  const u = a.users;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");
  const rel = useRelative(lang);
  const date = new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", day: "numeric" });

  /** Every filter change rewrites the URL (and goes back to page 1); the server renders the result. */
  const set = (patch: Record<string, string | undefined>, keepPage = false) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k);
    if (!keepPage) next.delete("page");
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  // Search as you type, debounced.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const id = setTimeout(() => set({ q: q.trim() || undefined }), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtered = !!(filters.q || filters.role || filters.kind || filters.banned || filters.onboarded || filters.photo || filters.city);
  const place = (r: UserRow) => (r.city ? cityLabel(r.country, r.city, lang) : "—");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight">{u.title}</h1>
        <p className={cn(num, "text-[12.5px] text-muted-2")} data-testid="users-count">
          {fmt(u.count, { n: result.total.toLocaleString(lang) })}
        </p>
      </div>

      <div className={cn(panel, "grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-[minmax(220px,1.6fr)_repeat(7,minmax(0,1fr))_auto]")}>
        <label className="relative col-span-2 sm:col-span-3 lg:col-span-1">
          <span className="sr-only">{u.search}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-2" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={u.search} className={cn(field, "pl-9")} />
        </label>
        <Select label={u.kindLabel} value={filters.kind ?? ""} onChange={(e) => set({ kind: e.target.value || undefined })}>
          <option value="">{u.allKinds}</option>
          <option value="real">{u.realOnly}</option>
          <option value="mock">{u.mockOnly}</option>
        </Select>
        <Select label={u.cols.role} value={filters.role ?? ""} onChange={(e) => set({ role: e.target.value || undefined })}>
          <option value="">{u.allRoles}</option>
          <option value="admin">{u.admins}</option>
          <option value="user">{u.members}</option>
        </Select>
        <Select label={u.cols.status} value={filters.banned ?? ""} onChange={(e) => set({ banned: e.target.value || undefined })}>
          <option value="">{u.anyStatus}</option>
          <option value="yes">{u.bannedOnly}</option>
          <option value="no">{u.notBanned}</option>
        </Select>
        <Select label={a.detail.onboarded} value={filters.onboarded ?? ""} onChange={(e) => set({ onboarded: e.target.value || undefined })}>
          <option value="">{u.anyOnboarding}</option>
          <option value="yes">{u.onboardedYes}</option>
          <option value="no">{u.onboardedNo}</option>
        </Select>
        <Select label={u.photoYes} value={filters.photo ?? ""} onChange={(e) => set({ photo: e.target.value || undefined })}>
          <option value="">{u.anyPhoto}</option>
          <option value="yes">{u.photoYes}</option>
          <option value="no">{u.photoNo}</option>
        </Select>
        <Select label={u.cols.city} value={filters.city ?? ""} onChange={(e) => set({ city: e.target.value || undefined })}>
          <option value="">{u.anyCity}</option>
          {cities.map((c) => (
            <option key={`${c.country}::${c.city}`} value={`${c.country}::${c.city}`}>
              {cityLabel(c.country, c.city, lang)}
            </option>
          ))}
        </Select>
        <Select label={u.sort} value={filters.sort ?? "joined"} onChange={(e) => set({ sort: e.target.value === "joined" ? undefined : e.target.value })}>
          <option value="joined">{u.sortJoined}</option>
          <option value="joined_asc">{u.sortJoinedAsc}</option>
          <option value="active">{u.sortActive}</option>
          <option value="active_asc">{u.sortActiveAsc}</option>
        </Select>
        <AdminButton
          disabled={!filtered}
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
        >
          {u.clear}
        </AdminButton>
      </div>

      <div className={cn(panel, "overflow-hidden transition-opacity", pending && "opacity-60")} aria-busy={pending}>
        {result.rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-muted" data-testid="users-empty">
            {u.empty}
          </p>
        ) : (
          <>
            {/* Desktop: a dense table. */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-muted-2">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">{u.cols.user}</th>
                    <th className="px-3 py-2.5 font-medium">{u.cols.email}</th>
                    <th className="px-3 py-2.5 font-medium">{u.cols.city}</th>
                    <th className="px-3 py-2.5 font-medium">{u.cols.joined}</th>
                    <th className="px-3 py-2.5 font-medium">{u.cols.lastActive}</th>
                    <th className="px-3 py-2.5 text-right font-medium">{u.cols.sessions}</th>
                    <th className="px-3 py-2.5 font-medium">{u.cols.role}</th>
                    <th className="px-4 py-2.5 font-medium">{u.cols.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {result.rows.map((r) => (
                    <tr key={r.id} className="group relative hover:bg-white/[0.025]" data-testid="user-row">
                      <td className="px-4 py-2">
                        <Link href={`/admin/users/${r.id}`} className="flex items-center gap-2.5 font-medium after:absolute after:inset-0">
                          <Avatar id={r.photo} name={r.name} className="size-7 ring-1" />
                          <span className="max-w-48 truncate">{r.name}</span>
                        </Link>
                      </td>
                      <td className="max-w-64 truncate px-3 py-2 text-muted">{r.email}</td>
                      <td className="max-w-40 truncate px-3 py-2 text-muted">{place(r)}</td>
                      <td className={cn(num, "whitespace-nowrap px-3 py-2 text-[12px] text-muted")}>{date.format(new Date(r.joined))}</td>
                      <td className={cn(num, "whitespace-nowrap px-3 py-2 text-[12px] text-muted")}>{rel(r.lastActive, u.never)}</td>
                      <td className={cn(num, "px-3 py-2 text-right text-muted")}>{r.sessions}</td>
                      <td className="px-3 py-2">{r.role === "admin" ? <Pill tone="accent">{u.roleAdmin}</Pill> : <span className="text-[12px] text-muted-2">{u.roleUser}</span>}</td>
                      <td className="px-4 py-2">
                        <Status u={r} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: one compact row per user. */}
            <ul className="divide-y divide-white/[0.05] md:hidden">
              {result.rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/users/${r.id}`} className="flex items-center gap-3 px-3 py-3 active:bg-white/[0.04]">
                    <Avatar id={r.photo} name={r.name} className="size-9 ring-1" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13.5px] font-medium">
                        <span className="truncate">{r.name}</span>
                        {r.role === "admin" && <Pill tone="accent">{u.roleAdmin}</Pill>}
                      </p>
                      <p className="truncate text-[12px] text-muted">{r.email}</p>
                      <p className={cn(num, "mt-0.5 truncate text-[11.5px] text-muted-2")}>
                        {place(r)} · {rel(r.lastActive, u.never)} · {r.sessions} {u.cols.sessions.toLowerCase()}
                      </p>
                    </div>
                    <Status u={r} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {result.pages > 1 && (
        <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
          <AdminButton disabled={result.page <= 1} onClick={() => set({ page: String(result.page - 1) }, true)}>
            <ChevronLeft /> {u.prev}
          </AdminButton>
          <span className={cn(num, "text-[12.5px] text-muted-2")}>{fmt(u.page, { page: result.page, pages: result.pages })}</span>
          <AdminButton disabled={result.page >= result.pages} onClick={() => set({ page: String(result.page + 1) }, true)}>
            {u.next} <ChevronRight />
          </AdminButton>
        </nav>
      )}
    </div>
  );
}
