"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { refreshAdminStats } from "@/lib/actions/admin";
import { useAdminT } from "@/lib/admin/i18n";
import type { Overview } from "@/lib/admin/queries";
import { cityLabel } from "@/lib/geo";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BarChart } from "./bar-chart";
import { AdminButton, Panel, Tip, num, panel } from "./ui";

function Kpi({ label, value, def, sub, lang }: { label: string; value: number; def: string; sub?: string; lang: string }) {
  return (
    <div className="bg-[#0a0e2a] px-4 py-3.5" data-testid="kpi">
      <div className="flex items-center gap-1.5 text-[12px] text-muted">
        <span>{label}</span>
        <Tip text={def} />
      </div>
      <p className={cn(num, "mt-1.5 text-[26px] font-bold leading-none text-foreground")}>{value.toLocaleString(lang)}</p>
      {sub && <p className={cn(num, "mt-1.5 text-[11.5px] text-muted-2")}>{sub}</p>}
    </div>
  );
}

function Breakdown({ rows, lang, empty }: { rows: { label: string; n: number }[]; lang: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="px-4 py-6 text-[13px] text-muted-2">{empty}</p>;
  return (
    <ol className="divide-y divide-white/[0.05]">
      {rows.map((r, i) => (
        <li key={r.label} className="relative flex items-center gap-3 px-4 py-2.5 text-[13px]">
          <span className={cn(num, "w-4 text-right text-[11px] text-muted-2")}>{i + 1}</span>
          <span className="min-w-0 flex-1 truncate">{r.label}</span>
          <span className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.06] sm:block">
            <span className="block h-full rounded-full bg-lavender/60" style={{ width: `${(r.n / max) * 100}%` }} />
          </span>
          <span className={cn(num, "w-10 text-right text-muted")}>{r.n.toLocaleString(lang)}</span>
        </li>
      ))}
    </ol>
  );
}

export function OverviewView({ data }: { data: Overview }) {
  const { a, lang } = useAdminT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const o = a.overview;
  const pct = (part: number) => (data.total ? `${Math.round((part / data.total) * 100)}%` : "—");
  const time = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(data.at));

  // The 60 s cache refills on its own: pick up fresh numbers while the page stays open.
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [router]);

  const refresh = async () => {
    setBusy(true);
    const r = await refreshAdminStats().catch(() => null);
    setBusy(false);
    if (!r?.ok) return void toast.error(a.errors.generic);
    startTransition(() => router.refresh());
  };

  const signups30 = data.signups.reduce((s, d) => s + d.n, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{o.title}</h1>
          <p className="mt-1 text-[12.5px] text-muted-2">
            <span data-testid="updated-at">{fmt(o.updated, { time })}</span> · {o.cacheNote}
          </p>
        </div>
        <AdminButton onClick={refresh} busy={busy || pending}>
          {!(busy || pending) && <RefreshCw />} {busy || pending ? o.refreshing : o.refresh}
        </AdminButton>
      </div>

      {/* KPI grid: 1px gaps on a border colour make one framed sheet of cells. */}
      <div className={cn(panel, "grid grid-cols-2 gap-px overflow-hidden bg-white/[0.07] sm:grid-cols-3 lg:grid-cols-6")}>
        <Kpi lang={lang} label={o.registered} value={data.total} def={o.defs.registered} />
        <Kpi lang={lang} label={o.newToday} value={data.newToday} def={o.defs.newToday} />
        <Kpi lang={lang} label={o.new7} value={data.new7} def={o.defs.new7} />
        <Kpi lang={lang} label={o.new30} value={data.new30} def={o.defs.new30} />
        <Kpi lang={lang} label={o.online} value={data.online} def={o.defs.online} />
        <Kpi lang={lang} label={o.sessions} value={data.sessions} def={o.defs.sessions} />
        <Kpi lang={lang} label={o.dau} value={data.dau} def={o.defs.dau} />
        <Kpi lang={lang} label={o.wau} value={data.wau} def={o.defs.wau} />
        <Kpi lang={lang} label={o.mau} value={data.mau} def={o.defs.mau} />
        <Kpi lang={lang} label={o.onboarded} value={data.onboarded} def={o.defs.onboarded} sub={`${pct(data.onboarded)} · ${fmt(o.ofTotal, { n: data.onboarded.toLocaleString(lang), total: data.total.toLocaleString(lang) })}`} />
        <Kpi lang={lang} label={o.withPhoto} value={data.withPhoto} def={o.defs.withPhoto} sub={`${pct(data.withPhoto)} · ${fmt(o.ofTotal, { n: data.withPhoto.toLocaleString(lang), total: data.total.toLocaleString(lang) })}`} />
        <div className="hidden bg-[#0a0e2a] lg:block" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={o.signupsChart} aside={`${o.last30} · ${fmt(o.total30, { n: signups30.toLocaleString(lang) })}`}>
          <BarChart data={data.signups} lang={lang} label={o.signupsChart} />
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-1.5">
              {o.activeChart} <Tip text={`${o.defs.active} ${o.activeSince}`} />
            </span>
          }
          aside={o.last30}
        >
          <BarChart data={data.active} lang={lang} label={o.activeChart} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={o.topCities}>
          <Breakdown lang={lang} empty={o.none} rows={data.cities.map((c) => ({ label: cityLabel(c.country, c.city, lang), n: c.n }))} />
        </Panel>
        <Panel title={o.topExams}>
          <Breakdown lang={lang} empty={o.none} rows={data.exams.map((e) => ({ label: e.exam, n: e.n }))} />
        </Panel>
      </div>
    </div>
  );
}
