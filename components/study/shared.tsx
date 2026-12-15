"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { m as motion } from "motion/react";
import { ArrowRight, CalendarClock, Check, Clock, Loader2, Lock, MapPin, Plus, Target, Users, Wifi } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EASE } from "@/components/shared/reveal";
import { useRequireAuth } from "@/components/auth/auth-prompt";
import { useServerAction } from "@/components/auth/use-action";
import { joinGroup, leaveGroup } from "@/lib/actions/study";
import { EXAMS } from "@/lib/data/content";
import { cityLabel } from "@/lib/geo";
import { fmt, useI18n } from "@/lib/i18n";
import type { Exam, MembershipStatus, StudyGroup, StudyMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export const EXAM_GRADIENT: Record<Exam, string> = {
  IELTS: "from-indigo to-violet",
  TOEFL: "from-violet to-orchid",
  Duolingo: "from-emerald-400/80 to-indigo",
  SAT: "from-sky-400/80 to-violet",
  YÖS: "from-rose-400/80 to-violet",
  ALES: "from-amber-300/80 to-orchid",
  TÖMER: "from-red-400/80 to-indigo",
  Other: "from-slate-400/70 to-violet",
};

/** Short badge text: "DET" for Duolingo, the custom name for "Other". */
export const examShort = (g: { exam: Exam; examName?: string | null }) => (g.exam === "Other" ? g.examName || "Other" : g.exam === "Duolingo" ? "DET" : g.exam);
export const examLong = (g: { exam: Exam; examName?: string | null }) =>
  g.exam === "Other" ? g.examName || EXAMS.find((e) => e.id === "Other")!.label : EXAMS.find((e) => e.id === g.exam)!.label;

export function ExamBadge({ g, className }: { g: { exam: Exam; examName?: string | null }; className?: string }) {
  return (
    <span className={cn("max-w-[14rem] truncate rounded-xl bg-gradient-to-br px-3 py-1.5 font-mono text-[12px] font-bold text-white", EXAM_GRADIENT[g.exam], className)}>
      {examShort(g)}
    </span>
  );
}

export function useModeLabel() {
  const { t } = useI18n();
  return (m: StudyMode) => t.study.modes[m];
}

/** "Tue, 9 Dec · 20:00" in the viewer's time zone and language. */
export function useSessionTime() {
  const { lang } = useI18n();
  const locale = lang === "az" ? "az-AZ" : "en-GB";
  return (iso: string, opts: { withYear?: boolean } = {}) => {
    const d = new Date(iso);
    const day = d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", ...(opts.withYear && { year: "numeric" }) });
    const time = d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
    return `${day} · ${time}`;
  };
}

type Membership = { status: MembershipStatus; members: number };

/**
 * Join / request / leave, with optimistic UI. Persists through Server Actions and reconciles
 * with the server's answer (member count, "full").
 */
export function useMembership(g: StudyGroup, onChange?: (m: Membership) => void) {
  const { t } = useI18n();
  const requireAuth = useRequireAuth();
  const call = useServerAction();
  const router = useRouter();
  const [state, setState] = useState<Membership>({ status: g.viewer.status, members: g.members });
  const [busy, setBusy] = useState(false);
  // Fresh server data (router.refresh / navigation) wins over local optimistic state.
  const [last, setLast] = useState(g);
  if (last !== g) {
    setLast(g);
    setState({ status: g.viewer.status, members: g.members });
  }
  /** Optimistic or rolled-back state (local only). */
  const set = (m: Membership) => setState(m);
  /** The server's answer: also tell the parent (e.g. to refresh the group page). */
  const commit = (m: Membership) => {
    setState(m);
    onChange?.(m);
  };

  const join = async () => {
    if (!requireAuth({ kind: "join", title: g.title })) return;
    if (state.members >= g.capacity) return void toast.message(t.toast.groupFull);
    const prev = state;
    const priv = g.visibility === "private";
    set({ status: priv ? "requested" : "active", members: state.members + (priv ? 0 : 1) });
    setBusy(true);
    const r = await call(joinGroup(g.id), { kind: "join", title: g.title });
    setBusy(false);
    if (!r) {
      set(prev);
      return router.refresh(); // e.g. it just filled up: show the real state
    }
    commit(r);
    if (r.status === "active") toast.success(fmt(t.toast.joined, { title: g.title }));
    else if (r.status === "requested") toast.success(t.study.toasts.requestSent);
  };

  const leave = async () => {
    const prev = state;
    set({ status: "none", members: state.members - (state.status === "active" ? 1 : 0) });
    setBusy(true);
    const r = await call(leaveGroup(g.id));
    setBusy(false);
    if (!r) {
      set(prev);
      return router.refresh();
    }
    commit(r);
    toast.message(prev.status === "requested" ? t.study.toasts.requestCancelled : fmt(t.toast.left, { title: g.title }));
  };

  /** The member count changed for another reason (owner approved / removed someone). */
  const setMembers = (members: number) => setState((s) => ({ ...s, members }));

  return { ...state, busy, join, leave, setMembers, full: state.members >= g.capacity };
}

export function MemberBar({ members, capacity, className }: { members: number; capacity: number; className?: string }) {
  const { t } = useI18n();
  const pct = Math.min(100, (members / capacity) * 100);
  const left = Math.max(0, capacity - members);
  return (
    <div className={className}>
      <div className="flex justify-between text-[11.5px] text-muted">
        <span>
          {members}/{capacity} {t.study.members}
        </span>
        <span className={cn(left === 0 && "text-orchid")}>{left === 0 ? t.study.full : fmt(t.study.spotsLeft, { n: left })}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={members} aria-label={`${members}/${capacity}`}>
        <motion.div className="h-full rounded-full bg-gradient-to-r from-violet to-orchid" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: EASE }} />
      </div>
    </div>
  );
}

/** The main membership button for a group (card + group page). */
export function MembershipButton({ m, g, size = "sm", className, showLeave }: { m: ReturnType<typeof useMembership>; g: StudyGroup; size?: "sm" | "default"; className?: string; showLeave?: boolean }) {
  const { t } = useI18n();
  if (g.viewer.role === "owner" && m.status === "active") return null;
  if (m.status === "active") {
    return showLeave ? (
      <Button variant="secondary" size={size} className={className} onClick={m.leave} disabled={m.busy}>
        {m.busy ? <Loader2 className="animate-spin" /> : null} {t.study.leave}
      </Button>
    ) : (
      <Button asChild variant="success" size={size} className={className}>
        <Link href={`/study-buddy/${g.id}`}>
          <Check /> {t.study.joined}
        </Link>
      </Button>
    );
  }
  if (m.status === "requested") {
    return (
      <Button variant="secondary" size={size} className={className} onClick={showLeave ? m.leave : undefined} disabled={m.busy || !showLeave}>
        <Clock /> {showLeave ? t.study.cancelRequest : t.study.requested}
      </Button>
    );
  }
  if (m.full) {
    return (
      <Button variant="secondary" size={size} className={className} disabled>
        {t.study.full}
      </Button>
    );
  }
  return (
    <Button size={size} className={className} onClick={m.join} disabled={m.busy}>
      {m.busy ? <Loader2 className="animate-spin" /> : g.visibility === "private" ? <Lock /> : <Plus />}
      {g.visibility === "private" ? t.study.requestJoin : t.study.join}
    </Button>
  );
}

export function GroupCard({ g, i }: { g: StudyGroup; i: number }) {
  const { t, lang } = useI18n();
  const mode = useModeLabel();
  const when = useSessionTime();
  const m = useMembership(g);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, delay: Math.min(i, 6) * 0.05, ease: EASE }}
      className={cn("card group relative flex flex-col overflow-hidden rounded-[26px] p-5 transition-colors", m.status === "active" ? "border-lavender/40" : "hover:border-lavender/25")}
      data-testid="group-card"
    >
      <div className={cn("pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity group-hover:opacity-50", EXAM_GRADIENT[g.exam])} />
      <div className="relative flex items-start justify-between gap-2">
        <ExamBadge g={g} />
        <div className="flex shrink-0 items-center gap-1.5">
          {g.visibility === "private" && (
            <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px]" title={t.study.visibility.private}>
              <Lock className="size-3 text-orchid" /> {t.study.visibility.private}
            </span>
          )}
          <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px]">
            <Target className="size-3 text-lavender" /> {g.target}
          </span>
        </div>
      </div>
      <h3 className="relative mt-4 text-xl font-bold tracking-tight">
        <Link href={`/study-buddy/${g.id}`} className="after:absolute after:inset-0 hover:text-lavender-2">
          {g.title}
        </Link>
      </h3>
      <p className="relative mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-muted">{g.description}</p>

      <div className="relative mt-4 grid grid-cols-2 gap-2 text-[12.5px] text-muted">
        <span className="col-span-2 flex items-center gap-1.5">
          <CalendarClock className="size-3.5 shrink-0 text-lavender" /> {g.nextSession ? when(g.nextSession.startsAt) : t.study.noSessions}
        </span>
        <span className="col-span-2 flex items-center gap-1.5 truncate">
          {g.city ? <MapPin className="size-3.5 shrink-0 text-lavender" /> : <Wifi className="size-3.5 shrink-0 text-lavender" />}
          {mode(g.mode)}
          {g.city ? ` · ${cityLabel(g.country, g.city, lang)}` : ""}
        </span>
        <span className="flex items-center gap-1.5">
          <Users className="size-3.5 text-lavender" /> {g.level}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5 text-lavender" /> {g.schedule}
        </span>
      </div>

      <MemberBar members={m.members} capacity={g.capacity} className="relative mt-5" />

      <div className="relative z-10 mt-5 flex gap-2">
        <MembershipButton m={m} g={g} className="flex-1" />
        <Button asChild variant="ghost" size="sm" className={cn(g.viewer.role === "owner" && m.status === "active" && "flex-1")}>
          <Link href={`/study-buddy/${g.id}`}>
            {t.study.open} <ArrowRight />
          </Link>
        </Button>
      </div>
    </motion.article>
  );
}
