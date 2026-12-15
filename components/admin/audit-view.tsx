"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAdminT } from "@/lib/admin/i18n";
import type { AuditRow } from "@/lib/admin/queries";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Panel, dateTime, num } from "./ui";

/** Details as short "key: value" pairs (the log never holds secrets). */
const describe = (d: Record<string, unknown>) =>
  Object.entries(d)
    .map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join(" · ");

export function AuditTable({ rows, empty }: { rows: AuditRow[]; empty: string }) {
  const { a, lang } = useAdminT();
  const c = a.audit.cols;
  if (!rows.length) return <p className="px-4 py-6 text-[13px] text-muted-2" data-testid="audit-empty">{empty}</p>;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-muted-2">
            <tr>
              <th className="px-4 py-2 font-medium">{c.when}</th>
              <th className="px-3 py-2 font-medium">{c.admin}</th>
              <th className="px-3 py-2 font-medium">{c.action}</th>
              <th className="px-3 py-2 font-medium">{c.target}</th>
              <th className="px-4 py-2 font-medium">{c.details}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((r) => (
              <tr key={r.id} data-testid="audit-row" data-action={r.action}>
                <td className={cn(num, "whitespace-nowrap px-4 py-2 text-[12px] text-muted")}>{dateTime(lang, r.at)}</td>
                <td className="max-w-56 truncate px-3 py-2 text-muted">{r.adminEmail ?? a.audit.deletedAdmin}</td>
                <td className="whitespace-nowrap px-3 py-2">{a.audit.actions[r.action] ?? r.action}</td>
                <td className={cn(num, "px-3 py-2 text-[12px]")}>
                  {r.targetId && r.action !== "user.deleted" ? (
                    <Link href={`/admin/users/${r.targetId}`} className="text-lavender hover:underline">{r.targetId.slice(0, 8)}</Link>
                  ) : (
                    <span className="text-muted-2">{r.targetId?.slice(0, 8) ?? "—"}</span>
                  )}
                </td>
                <td className="max-w-96 truncate px-4 py-2 text-[12px] text-muted">{describe(r.details) || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-white/[0.05] md:hidden">
        {rows.map((r) => (
          <li key={r.id} className="px-3 py-2.5 text-[13px]" data-action={r.action}>
            <p className="flex justify-between gap-3">
              <span className="font-medium">{a.audit.actions[r.action] ?? r.action}</span>
              <span className={cn(num, "text-[11.5px] text-muted-2")}>{dateTime(lang, r.at)}</span>
            </p>
            <p className="truncate text-[12px] text-muted">{r.adminEmail ?? a.audit.deletedAdmin}</p>
            {Object.keys(r.details).length > 0 && <p className="truncate text-[11.5px] text-muted-2">{describe(r.details)}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function AuditView({ data }: { data: { rows: AuditRow[]; page: number; pages: number } }) {
  const { a } = useAdminT();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{a.audit.title}</h1>
        <p className="mt-1 text-[12.5px] text-muted-2">{a.audit.subtitle}</p>
      </div>
      <Panel>
        <AuditTable rows={data.rows} empty={a.audit.empty} />
      </Panel>
      {data.pages > 1 && (
        <nav className="flex items-center justify-between" aria-label="Pagination">
          {data.page > 1 ? (
            <Link href={`/admin/audit?page=${data.page - 1}`} className="inline-flex items-center gap-1 text-[13px] text-lavender"><ChevronLeft className="size-4" /> {a.users.prev}</Link>
          ) : <span />}
          <span className={cn(num, "text-[12.5px] text-muted-2")}>{fmt(a.users.page, { page: data.page, pages: data.pages })}</span>
          {data.page < data.pages ? (
            <Link href={`/admin/audit?page=${data.page + 1}`} className="inline-flex items-center gap-1 text-[13px] text-lavender">{a.users.next} <ChevronRight className="size-4" /></Link>
          ) : <span />}
        </nav>
      )}
    </div>
  );
}
