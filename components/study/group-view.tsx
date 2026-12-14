"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Check,
  Clock,
  Crown,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Target,
  Trash2,
  UserMinus,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useServerAction } from "@/components/auth/use-action";
import { EASE, Reveal } from "@/components/shared/reveal";
import { Avatar } from "@/components/shared/smart-image";
import { tight } from "@/components/shared/tight";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { approveRequest, deleteGroup, deleteSession, removeMember, transferOwnership } from "@/lib/actions/study";
import { cityLabel, countryLabel } from "@/lib/geo";
import { fmt, useI18n } from "@/lib/i18n";
import { buildIcs, downloadIcs } from "@/lib/ics";
import { useViewer } from "@/lib/store";
import type { GroupDetail, GroupMember, GroupSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GroupChat } from "./group-chat";
import { SessionDialog } from "./session-dialog";
import { ExamBadge, MemberBar, MembershipButton, examLong, useMembership, useModeLabel, useSessionTime } from "./shared";

type Confirm = { title: string; desc?: string; action: string; run: () => Promise<void> } | null;

export function GroupView({ group: g }: { group: GroupDetail }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const viewer = useViewer();
  const call = useServerAction();
  const mode = useModeLabel();
  const when = useSessionTime();
  // Joining/leaving changes what the server shows (chat, meeting link, members): reload the group then.
  const m = useMembership(g, () => router.refresh());
  // Owner actions update these lists locally instead of reloading the whole page.
  const [lists, setLists] = useState({ sessions: g.sessions, members: g.memberList, requests: g.requests });
  const [lastG, setLastG] = useState(g);
  if (lastG !== g) {
    setLastG(g);
    setLists({ sessions: g.sessions, members: g.memberList, requests: g.requests });
  }
  const isOwner = g.viewer.role === "owner" && m.status === "active";
  const isMember = m.status === "active";
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [confirming, setConfirming] = useState(false);
  const [sessionDialog, setSessionDialog] = useState<{ open: boolean; session: GroupSession | null }>({ open: false, session: null });
  const [busyMember, setBusyMember] = useState<string | null>(null);
  const place = g.city ? `${cityLabel(g.country, g.city, lang)}${g.country ? `, ${countryLabel(g.country, lang)}` : ""}` : null;

  const runConfirm = async () => {
    if (!confirm) return;
    setConfirming(true);
    await confirm.run();
    setConfirming(false);
    setConfirm(null);
  };

  const memberAction = async (p: GroupMember, kind: "approve" | "decline" | "remove" | "owner") => {
    const name = p.student.name.split(" ")[0]!;
    setBusyMember(p.student.id);
    const id = p.student.id;
    if (kind === "owner") {
      const ok = await call(transferOwnership(g.id, id));
      setBusyMember(null);
      if (!ok) return;
      toast.success(fmt(t.study.toasts.transferred, { name }));
      return router.refresh(); // roles and every owner control change
    }
    const r = await call(kind === "approve" ? approveRequest(g.id, id) : removeMember(g.id, id));
    setBusyMember(null);
    if (!r) return;
    setLists((l) => ({
      ...l,
      requests: l.requests.filter((x) => x.student.id !== id),
      members:
        kind === "approve"
          ? [...l.members, { ...p, role: "member", since: new Date().toISOString() }]
          : kind === "remove"
            ? l.members.filter((x) => x.student.id !== id)
            : l.members,
    }));
    m.setMembers(r.members);
    if (kind === "approve") toast.success(fmt(t.study.toasts.approved, { name }));
    else if (kind === "remove") toast.message(fmt(t.study.toasts.removed, { name }));
  };

  const addToCalendar = (s: GroupSession) => {
    const ics = buildIcs({
      uid: s.id,
      title: `${g.title}: ${s.topic}`,
      description: [g.description, s.link ?? g.meetingLink].filter(Boolean).join("\n\n"),
      start: new Date(s.startsAt),
      durationMinutes: s.durationMinutes,
      location: s.location ?? place,
      url: typeof window !== "undefined" ? `${window.location.origin}/study-buddy/${g.id}` : null,
    });
    downloadIcs(`${g.title.replace(/[^\w-]+/g, "-").slice(0, 40)}-${s.startsAt.slice(0, 10)}.ics`, ics);
  };

  return (
    <div className="pb-28">
      {/* Header */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.25),transparent)] blur-2xl" />
          <div className="bg-grid mask-fade-b absolute inset-0 opacity-50" />
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pt-28 md:px-8 md:pt-32">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/study-buddy">
              <ArrowLeft /> {t.study.backToGroups}
            </Link>
          </Button>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="mt-5 flex flex-wrap items-center gap-2">
            <ExamBadge g={g} />
            <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px]">
              <Target className="size-3.5 text-lavender" /> {examLong(g)} · {g.target}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px]">
              {g.city ? <MapPin className="size-3.5 text-lavender" /> : <Wifi className="size-3.5 text-lavender" />} {mode(g.mode)}
              {place ? ` · ${place}` : ""}
            </span>
            {g.visibility === "private" && (
              <span className="flex items-center gap-1 rounded-full bg-orchid/10 px-3 py-1.5 text-[12px] text-orchid">
                <Lock className="size-3.5" /> {t.study.visibility.private}
              </span>
            )}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.05, ease: EASE }}
            className="display mt-4 max-w-4xl text-[clamp(2.2rem,6vw,4.2rem)]"
          >
            {tight(g.title)}
          </motion.h1>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <Users className="size-4 text-lavender" /> {g.level}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4 text-lavender" /> {g.schedule}
            </span>
          </p>

          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end">
            <MemberBar members={m.members} capacity={g.capacity} className="w-full max-w-sm" />
            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <MembershipButton m={m} g={g} size="default" showLeave />
              {isOwner && (
                <>
                  <Button asChild variant="secondary">
                    <Link href={`/study-buddy/${g.id}/edit`}>
                      <Pencil /> {t.study.edit}
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-rose-300 hover:bg-rose-400/10 hover:text-rose-200"
                    onClick={() =>
                      setConfirm({
                        title: fmt(t.study.deleteConfirmTitle, { title: g.title }),
                        desc: t.study.deleteConfirmDesc,
                        action: t.study.deleteGroup,
                        run: async () => {
                          if (!(await call(deleteGroup(g.id)))) return;
                          toast.message(t.study.toasts.deleted);
                          router.push("/study-buddy?tab=mine"); // a dynamic page: fetched fresh
                        },
                      })
                    }
                  >
                    <Trash2 /> {t.study.deleteGroup}
                  </Button>
                </>
              )}
            </div>
          </div>
          {isOwner && <p className="mt-3 text-[12px] text-muted-2">{t.study.ownerLeaveHint}</p>}
        </div>
      </section>

      <div className="mx-auto mt-10 grid max-w-6xl gap-6 px-5 md:px-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <Reveal className="card rounded-[28px] p-6">
            <p className="eyebrow">✦ {t.study.about}</p>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-foreground/85">{g.description}</p>
          </Reveal>

          {/* Sessions */}
          <Reveal className="card rounded-[28px] p-6" delay={0.05}>
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">✦ {t.study.sessions}</p>
              {isOwner && (
                <Button size="sm" variant="secondary" onClick={() => setSessionDialog({ open: true, session: null })}>
                  <Plus /> {t.study.addSession}
                </Button>
              )}
            </div>
            {lists.sessions.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{isOwner ? t.study.noSessionsOwner : t.study.noSessions}</p>
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {lists.sessions.map((s) => (
                  <li key={s.id} className="flex flex-col gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center" data-testid="session">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        <CalendarClock className="size-4 shrink-0 text-lavender" />
                        <time dateTime={s.startsAt}>{when(s.startsAt)}</time>
                        <span className="text-xs font-normal text-muted-2">· {fmt(t.study.minutes, { n: s.durationMinutes })}</span>
                      </p>
                      <p className="mt-1 text-[14px] text-foreground/85">{s.topic}</p>
                      {(s.location || s.link) && (
                        <p className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-muted">
                          {s.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="size-3.5" /> {s.location}
                            </span>
                          )}
                          {s.link && (
                            <a href={s.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-lavender hover:underline">
                              <Link2 className="size-3.5" /> {new URL(s.link).hostname}
                            </a>
                          )}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => addToCalendar(s)}>
                        <CalendarPlus /> {t.study.addToCalendar}
                      </Button>
                      {isOwner && (
                        <>
                          <Button size="icon-sm" variant="ghost" aria-label={t.study.editSession} title={t.study.editSession} onClick={() => setSessionDialog({ open: true, session: s })}>
                            <Pencil />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={t.study.deleteSession}
                            title={t.study.deleteSession}
                            onClick={() =>
                              setConfirm({
                                title: t.study.deleteSession,
                                desc: `${when(s.startsAt)} · ${s.topic}`,
                                action: t.study.deleteSession,
                                run: async () => {
                                  const before = lists.sessions;
                                  setLists((l) => ({ ...l, sessions: l.sessions.filter((x) => x.id !== s.id) }));
                                  if (!(await call(deleteSession(g.id, s.id)))) return setLists((l) => ({ ...l, sessions: before }));
                                  toast.message(t.study.toasts.sessionDeleted);
                                },
                              })
                            }
                          >
                            <Trash2 />
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>

          {/* Chat */}
          <Reveal className="card rounded-[28px] p-6" delay={0.1}>
            <p className="eyebrow flex items-center gap-2">
              <MessageCircle className="size-3.5" /> {t.study.chat}
            </p>
            <div className="mt-4">
              {isMember && g.chat && viewer ? (
                <GroupChat groupId={g.id} initial={g.chat} meId={viewer.profileId} />
              ) : (
                <div className="flex flex-col items-center rounded-2xl bg-white/[0.03] px-6 py-10 text-center">
                  <Lock className="size-6 text-lavender" />
                  <p className="mt-3 max-w-sm text-sm text-muted">{m.status === "requested" ? t.study.chatPending : t.study.chatLocked}</p>
                  {m.status === "none" && <MembershipButton m={m} g={g} className="mt-5" />}
                </div>
              )}
            </div>
          </Reveal>
        </div>

        <div className="space-y-6 lg:sticky lg:top-[96px] lg:self-start">
          {isMember && g.meetingLink && (
            <Reveal className="card rounded-[28px] p-6">
              <p className="eyebrow">✦ {t.study.meetingLink}</p>
              <a href={g.meetingLink} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-2 break-all font-semibold text-lavender hover:underline">
                <ExternalLink className="size-4 shrink-0" /> {g.meetingLink}
              </a>
              <p className="mt-2 text-[12px] text-muted-2">{t.study.membersOnly}</p>
            </Reveal>
          )}

          {isOwner && lists.requests.length > 0 && (
            <Reveal className="card rounded-[28px] border-orchid/30 p-6">
              <p className="eyebrow">
                ✦ {t.study.requestsTitle} · {lists.requests.length}
              </p>
              <ul className="mt-4 space-y-3">
                {lists.requests.map((r) => (
                  <li key={r.student.id} className="flex items-center gap-3">
                    <PersonLink p={r} />
                    <div className="ml-auto flex gap-1">
                      <Button size="icon-sm" onClick={() => memberAction(r, "approve")} disabled={busyMember === r.student.id} aria-label={`${t.study.approve}: ${r.student.name}`} title={t.study.approve}>
                        {busyMember === r.student.id ? <Loader2 className="animate-spin" /> : <Check />}
                      </Button>
                      <Button size="icon-sm" variant="secondary" onClick={() => memberAction(r, "decline")} disabled={busyMember === r.student.id} aria-label={`${t.study.decline}: ${r.student.name}`} title={t.study.decline}>
                        <X />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}

          <Reveal className="card rounded-[28px] p-6">
            <p className="eyebrow">
              ✦ {t.study.membersTitle} · {m.members}
            </p>
            <ul className="mt-4 space-y-3">
              {lists.members.map((p) => (
                <li key={p.student.id} className="flex items-center gap-3" data-testid="member">
                  <PersonLink p={p} you={p.student.id === viewer?.profileId} />
                  {isOwner && p.role !== "owner" && (
                    <div className="ml-auto flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`${t.study.makeOwner}: ${p.student.name}`}
                        title={t.study.makeOwner}
                        disabled={busyMember === p.student.id}
                        onClick={() => setConfirm({ title: t.study.makeOwner, desc: fmt(t.study.transferConfirm, { name: p.student.name }), action: t.study.makeOwner, run: () => memberAction(p, "owner") })}
                      >
                        <Crown />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`${t.study.remove}: ${p.student.name}`}
                        title={t.study.remove}
                        disabled={busyMember === p.student.id}
                        onClick={() => setConfirm({ title: t.study.remove, desc: fmt(t.study.removeConfirm, { name: p.student.name }), action: t.study.remove, run: () => memberAction(p, "remove") })}
                      >
                        <UserMinus />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {g.visibility === "private" && !isMember && lists.members.length < m.members && (
              <p className="mt-4 flex items-center gap-1.5 text-[12px] text-muted-2">
                <Lock className="size-3.5" /> {t.study.membersOnly}
              </p>
            )}
          </Reveal>
        </div>
      </div>

      {sessionDialog.open && (
        <SessionDialog
          key={sessionDialog.session?.id ?? "new"}
          groupId={g.id}
          mode={g.mode}
          session={sessionDialog.session}
          open
          onOpenChange={(o) => setSessionDialog((s) => ({ ...s, open: o }))}
        />
      )}

      <Dialog open={!!confirm} onOpenChange={(o) => !o && !confirming && setConfirm(null)}>
        <DialogContent>
          <DialogTitle>{confirm?.title}</DialogTitle>
          {confirm?.desc && <DialogDescription>{confirm.desc}</DialogDescription>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(null)} disabled={confirming}>
              {t.study.cancel}
            </Button>
            <Button onClick={runConfirm} disabled={confirming} className="bg-rose-400 text-ink hover:bg-rose-300">
              {confirming && <Loader2 className="animate-spin" />} {confirm?.action}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PersonLink({ p, you }: { p: GroupMember; you?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={`/profile/${p.student.id}`} className="group flex min-w-0 items-center gap-3">
      <Avatar id={p.student.photo} name={p.student.name} className="size-10" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold group-hover:text-lavender-2">
          {p.student.name}
          {you && <span className="font-normal text-muted"> · {t.study.you}</span>}
        </span>
        {p.role === "owner" && (
          <span className={cn("flex items-center gap-1 text-[11.5px] text-amber")}>
            <Crown className="size-3" /> {t.study.owner}
          </span>
        )}
      </span>
    </Link>
  );
}
