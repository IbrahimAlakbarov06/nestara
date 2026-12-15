"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Ban, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/shared/smart-image";
import { banUser, deleteUserAccount, revokeUserSessions, unbanUser } from "@/lib/actions/admin";
import { useAdminT } from "@/lib/admin/i18n";
import type { UserDetail } from "@/lib/admin/queries";
import { cityLabel, countryLabel } from "@/lib/geo";
import { fmt } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AuditTable } from "./audit-view";
import { AdminButton, Panel, Pill, dateTime, field, num, useRelative } from "./ui";

type Result = { ok: true; data: unknown } | { ok: false; error: string; fieldErrors?: Record<string, string> };

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2 text-[13px]">
      <dt className="text-muted-2">{k}</dt>
      <dd className="min-w-0 truncate text-right">{children}</dd>
    </div>
  );
}

export function UserDetailView({ user: u, self }: { user: UserDetail; self: boolean }) {
  const { a, lang } = useAdminT();
  const d = a.detail;
  const router = useRouter();
  const rel = useRelative(lang);
  const [busy, setBusy] = useState<null | "revoke" | "ban" | "unban" | "delete">(null);
  const [mode, setMode] = useState<null | "ban" | "delete">(null);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");

  /** Run an admin action: loading state, a toast either way, then fresh server data. */
  const act = async (kind: NonNullable<typeof busy>, call: () => Promise<Result>, success: (data: unknown) => string, after?: () => void) => {
    setBusy(kind);
    let r: Result | null = null;
    try {
      r = await call();
    } catch {
      r = null;
    }
    setBusy(null);
    if (!r) return void toast.error(a.errors.generic);
    if (!r.ok) {
      const why = r.fieldErrors?.reason ?? r.fieldErrors?.confirmEmail ?? r.error;
      const msg = (a.errors as Record<string, string>)[why] ?? a.errors.generic;
      return void toast.error(msg);
    }
    toast.success(success(r.data));
    setMode(null);
    if (after) after();
    else router.refresh();
  };

  const place = (country: string | null | undefined, city: string | null | undefined) =>
    city ? `${cityLabel(country, city, lang)}${country ? `, ${countryLabel(country, lang)}` : ""}` : country ? countryLabel(country, lang) : "—";

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-foreground">
        <ArrowLeft className="size-3.5" /> {d.back}
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <Avatar id={u.photo} name={u.name} className="size-14 ring-1" />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight">
            <span className="truncate" data-testid="detail-name">{u.name}</span>
            {u.role === "admin" && <Pill tone="accent">{a.users.roleAdmin}</Pill>}
            {u.banned && <Pill tone="danger">{a.users.statusBanned}</Pill>}
          </h1>
          <p className="truncate text-[13px] text-muted">{u.email}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1.1fr]">
        <Panel title={d.profile}>
          {u.profile ? (
            <dl className="divide-y divide-white/[0.05] py-1">
              <Row k={d.onboarded}>{u.profile.onboarded ? d.done : d.notDone}</Row>
              <Row k={d.from}>{place(u.profile.fromCountry, u.profile.fromCity)}</Row>
              <Row k={d.to}>{place(u.profile.destCountry, u.profile.destCity)}</Row>
              <Row k={d.university}>{u.profile.university ?? "—"}</Row>
              <Row k={d.arrival}>{u.profile.arrival ?? "—"}</Row>
              <Row k={d.exam}>{u.profile.exam ?? "—"}</Row>
            </dl>
          ) : (
            <p className="px-4 py-4 text-[13px] text-muted-2">{d.noProfile}</p>
          )}
        </Panel>

        <Panel title={d.activity}>
          <dl className="divide-y divide-white/[0.05] py-1">
            <Row k={d.joined}><span className={num}>{dateTime(lang, u.joined)}</span></Row>
            <Row k={d.lastActive}><span className={num}>{rel(u.lastActive, a.users.never)}</span></Row>
            <Row k={d.twoFactor}>{u.twoFactor ? d.on : d.off}</Row>
            <Row k={d.posts}><span className={num} data-testid="count-posts">{u.counts.posts}</span></Row>
            <Row k={d.messages}><span className={num} data-testid="count-messages">{u.counts.messages}</span></Row>
            <Row k={d.groups}><span className={num}>{u.counts.groups}</span></Row>
            {u.banned && <Row k={d.banReason}>{u.banReason ?? "—"}</Row>}
          </dl>
        </Panel>

        <Panel title={d.actions}>
          <div className="space-y-4 p-4">
            {self && <p className="flex items-start gap-2 text-[12.5px] text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-lavender" /> {d.selfNote}</p>}

            <div>
              <AdminButton
                busy={busy === "revoke"}
                onClick={() => act("revoke", () => revokeUserSessions({ userId: u.id }), (data) => fmt(d.revoked, { n: (data as { revoked: number }).revoked }))}
              >
                {busy !== "revoke" && <LogOut />} {d.revoke}
              </AdminButton>
              <p className="mt-1.5 text-[12px] text-muted-2">{d.revokeHint}</p>
            </div>

            {!self && (
              <div className="border-t border-white/[0.07] pt-4">
                {u.banned ? (
                  <AdminButton busy={busy === "unban"} onClick={() => act("unban", () => unbanUser({ userId: u.id }), () => d.unbanned)}>
                    {d.unban}
                  </AdminButton>
                ) : mode === "ban" ? (
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (reason.trim().length < 3) return void toast.error(a.errors.reason);
                      void act("ban", () => banUser({ userId: u.id, reason }), () => d.banned);
                    }}
                  >
                    <label className="block text-[12px] text-muted">
                      {d.reason}
                      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={d.reasonPlaceholder} maxLength={300} className={cn(field, "mt-1")} autoFocus />
                    </label>
                    <div className="flex gap-2">
                      <AdminButton type="submit" tone="danger" busy={busy === "ban"}>{d.confirmBan}</AdminButton>
                      <AdminButton type="button" onClick={() => setMode(null)}>{d.cancel}</AdminButton>
                    </div>
                  </form>
                ) : (
                  <>
                    <AdminButton tone="danger" onClick={() => setMode("ban")}>
                      <Ban /> {d.ban}
                    </AdminButton>
                    <p className="mt-1.5 text-[12px] text-muted-2">{d.banHint}</p>
                  </>
                )}
              </div>
            )}

            {!self && (
              <div className="border-t border-white/[0.07] pt-4">
                {mode === "delete" ? (
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act("delete", () => deleteUserAccount({ userId: u.id, confirmEmail: confirm }), () => d.deleted, () => {
                        router.replace("/admin/users");
                        router.refresh();
                      });
                    }}
                  >
                    <p className="text-[12px] text-red-200/80">{d.deleteHint}</p>
                    <label className="block text-[12px] text-muted">
                      {fmt(d.typeEmail, { email: u.email })}
                      <input
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        className={cn(field, "mt-1")}
                        aria-label={fmt(d.typeEmail, { email: u.email })}
                        autoFocus
                      />
                    </label>
                    <div className="flex gap-2">
                      <AdminButton type="submit" tone="danger" busy={busy === "delete"} disabled={confirm.trim().toLowerCase() !== u.email.toLowerCase()}>
                        {d.confirmDelete}
                      </AdminButton>
                      <AdminButton type="button" onClick={() => setMode(null)}>{d.cancel}</AdminButton>
                    </div>
                  </form>
                ) : (
                  <>
                    <AdminButton tone="danger" onClick={() => setMode("delete")}>
                      <Trash2 /> {d.delete}
                    </AdminButton>
                    <p className="mt-1.5 text-[12px] text-muted-2">{d.deleteHint}</p>
                  </>
                )}
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel title={d.sessions} aside={<span className={num}>{u.sessions.length}</span>}>
        {u.sessions.length === 0 ? (
          <p className="px-4 py-4 text-[13px] text-muted-2">{d.noSessions}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-muted-2">
                <tr>
                  <th className="px-4 py-2 font-medium">{d.sessionCols.device}</th>
                  <th className="px-3 py-2 font-medium">{d.sessionCols.ip}</th>
                  <th className="px-3 py-2 font-medium">{d.sessionCols.created}</th>
                  <th className="px-4 py-2 font-medium">{d.sessionCols.expires}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {u.sessions.map((s) => (
                  <tr key={s.id} data-testid="session-row">
                    <td className="px-4 py-2">
                      {s.browser} · {s.os} {s.mobile && <span className="text-muted-2">({d.mobile})</span>}
                    </td>
                    <td className={cn(num, "px-3 py-2 text-muted")}>{s.ip}</td>
                    <td className={cn(num, "whitespace-nowrap px-3 py-2 text-[12px] text-muted")}>{dateTime(lang, s.created)}</td>
                    <td className={cn(num, "whitespace-nowrap px-4 py-2 text-[12px] text-muted")}>{dateTime(lang, s.expires)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={d.history}>
        <AuditTable rows={u.audit} empty={d.noHistory} />
      </Panel>
    </div>
  );
}
