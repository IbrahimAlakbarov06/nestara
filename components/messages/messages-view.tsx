"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { ArrowLeft, Info, MessagesSquare, Search, Send } from "lucide-react";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServerAction } from "@/components/auth/use-action";
import { markRead, sendMessage } from "@/lib/actions/social";
import type { InboxDelta } from "@/lib/queries/social";
import { getJson, usePoller } from "@/lib/use-poller";
import { fmt, useI18n } from "@/lib/i18n";
import { useNestara, useViewer } from "@/lib/store";
import { chatTime, cn } from "@/lib/utils";
import type { Conversation, Message, Student } from "@/lib/types";

const POLL_MS = 4000;

export function MessagesView({
  initialConversations,
  initialPeople,
  initialActiveId,
}: {
  initialConversations: Conversation[];
  initialPeople: Student[];
  initialActiveId: string | null;
}) {
  const { t, lang } = useI18n();
  const viewer = useViewer();
  const setUnread = useNestara((s) => s.setUnread);
  const unreadTotal = useNestara((s) => s.unread);
  const call = useServerAction();
  const [conversations, setConversations] = useState(initialConversations);
  const [people, setPeople] = useState(() => new Map(initialPeople.map((p) => [p.id, p])));
  const [activeId, setActiveId] = useState<string | null>(
    initialActiveId && initialConversations.some((c) => c.id === initialActiveId) ? initialActiveId : null
  );
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const activeRef = useRef(activeId);
  activeRef.current = activeId;
  const me = viewer?.profileId;

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const other = active ? people.get(active.withId) : null;

  // Cursor for the poller: the newest message we already have.
  const cursor = useRef(
    initialConversations.flatMap((c) => c.messages.map((m) => m.createdAt)).sort().at(-1) ?? new Date().toISOString()
  );
  const reading = useRef<string | null>(null);

  /** Tell the server the open thread is read (fire and forget; the next poll corrects the badge). */
  const read = useCallback((convId: string) => {
    if (reading.current === convId) return;
    reading.current = convId;
    markRead(convId)
      .catch(() => null)
      .finally(() => (reading.current = null));
  }, []);

  /** Merge a poll: summaries + new messages, keeping optimistic (temp-) messages until confirmed. */
  const apply = useCallback(
    (d: InboxDelta) => {
      cursor.current = d.cursor;
      const open = activeRef.current;
      if (d.people.length)
        setPeople((prev) => {
          const next = new Map(prev);
          d.people.forEach((p) => next.set(p.id, p));
          return next;
        });
      setConversations((prev) => {
        const byId = new Map(prev.map((c) => [c.id, c]));
        const out = d.summaries.map((s) => {
          const old = byId.get(s.id);
          const seen = new Set(old?.messages.map((m) => m.id));
          const fresh = d.messages.filter((m) => m.conversationId === s.id && !seen.has(m.id)).map(({ conversationId: _, ...m }) => m);
          const kept = (old?.messages ?? []).filter((m) => !(m.id.startsWith("temp-") && fresh.some((f) => f.senderId === m.senderId && f.text === m.text)));
          const messages = fresh.length ? [...kept, ...fresh].sort((x, y) => (x.id.startsWith("temp-") ? 1 : 0) - (y.id.startsWith("temp-") ? 1 : 0) || x.createdAt.localeCompare(y.createdAt)) : kept;
          if (!fresh.length && old && old.unread === (s.id === open ? 0 : s.unread) && old.lastMessageAt === s.lastMessageAt) return old;
          return { ...s, messages, unread: s.id === open ? 0 : s.unread };
        });
        return out;
      });
      const openUnread = d.summaries.find((s) => s.id === open)?.unread ?? 0;
      setUnread(Math.max(0, d.unread - openUnread));
      if (open && openUnread > 0) read(open); // new messages arrived in the open thread
    },
    [read, setUnread]
  );

  const pollNow = usePoller(
    (signal) => getJson<InboxDelta>(`/api/inbox?since=${encodeURIComponent(cursor.current)}`, signal),
    apply,
    { interval: POLL_MS }
  );

  // Opened from a link (?c=): mark that thread read right away.
  useEffect(() => {
    const c = initialConversations.find((x) => x.id === initialActiveId);
    if (c?.unread) {
      setUnread(Math.max(0, unreadTotal - c.unread));
      read(c.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Desktop: open the most recent conversation by default
  useEffect(() => {
    if (!activeId && window.innerWidth >= 1024 && conversations[0]) select(conversations[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages.length, activeId]);

  const select = (id: string | null) => {
    setActiveId(id);
    if (id) {
      const had = conversations.find((c) => c.id === id)?.unread ?? 0;
      setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
      if (had) {
        setUnread(Math.max(0, unreadTotal - had));
        read(id);
      }
    }
    window.history.replaceState(null, "", id ? `/messages?c=${id}` : "/messages");
  };

  const list = useMemo(
    () => conversations.filter((c) => !q || people.get(c.withId)?.name.toLowerCase().includes(q.toLowerCase())),
    [conversations, people, q]
  );

  const submit = async (msg: string) => {
    const body = msg.trim();
    if (!active || !body || !me) return;
    const convId = active.id;
    const temp: Message = { id: `temp-${Date.now()}`, senderId: me, text: body, createdAt: new Date().toISOString() };
    const patch = (fn: (ms: Message[]) => Message[]) =>
      setConversations((cs) => cs.map((c) => (c.id === convId ? { ...c, messages: fn(c.messages), lastMessageAt: new Date().toISOString() } : c)));
    patch((ms) => [...ms, temp]); // optimistic
    setText("");
    const r = await call(sendMessage(convId, body), { kind: "message", name: other?.name ?? "" });
    if (!r) {
      patch((ms) => ms.filter((m) => m.id !== temp.id));
      setText(body);
      return;
    }
    // A poll may already have delivered it: never show it twice.
    patch((ms) => (ms.some((m) => m.id === r.message.id) ? ms.filter((m) => m.id !== temp.id) : ms.map((m) => (m.id === temp.id ? r.message : m))));
    pollNow();
  };

  return (
    <section className="mx-auto max-w-7xl px-3 pb-10 pt-24 md:px-8 md:pt-28">
      <div className="glass glass-strong grid h-[calc(100svh-130px)] min-h-[520px] grid-cols-1 overflow-hidden rounded-[30px] lg:grid-cols-[340px_1fr]">
        {/* List */}
        <aside className={cn("flex min-h-0 min-w-0 flex-col border-white/[0.07] lg:border-r", active && "hidden lg:flex")}>
          <div className="p-5 pb-3">
            <h1 className="display text-3xl">{t.messages.title}</h1>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-2" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.messages.search} className="h-10 pl-11" />
            </div>
          </div>
          <ul data-lenis-prevent className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
            {list.map((c) => {
              const s = people.get(c.withId);
              if (!s) return null;
              const last = c.messages[c.messages.length - 1];
              return (
                <li key={c.id}>
                  <button
                    onClick={() => select(c.id)}
                    className={cn(
                      "relative flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors cursor-pointer",
                      c.id === activeId ? "bg-lavender/10" : "hover:bg-white/[0.04]"
                    )}
                  >
                    <Avatar id={s.photo} name={s.name} className="size-12" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold">{s.name}</span>
                        <span className="shrink-0 text-[11px] text-muted-2">{last ? chatTime(last.createdAt, lang) : ""}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[12.5px]", c.unread ? "text-foreground" : "text-muted-2")}>
                          {last ? (
                            `${last.senderId === me ? t.common.youPrefix : ""}${last.text}`
                          ) : (
                            t.messages.say
                          )}
                        </span>
                        {c.unread > 0 && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-orchid text-[10px] font-bold">{c.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {conversations.length === 0 && (
              <li className="px-3 py-10 text-center text-sm text-muted" data-testid="messages-empty">
                {t.messages.noConversations}
                <div className="mt-4">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/explore">{t.nav.explore}</Link>
                  </Button>
                </div>
              </li>
            )}
          </ul>
          <p className="border-t border-white/[0.07] px-5 py-3 text-[11px] text-muted-2">{t.messages.footer}</p>
        </aside>

        {/* Thread */}
        <div className={cn("flex min-h-0 min-w-0 flex-col", !active && "hidden lg:flex")}>
          {active && other ? (
            <>
              <header className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3 md:px-6">
                <button onClick={() => select(null)} className="grid size-9 place-items-center rounded-full bg-white/5 lg:hidden cursor-pointer" aria-label={t.common.back}>
                  <ArrowLeft className="size-4" />
                </button>
                <Avatar id={other.photo} name={other.name} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{other.name}</p>
                  <p className="truncate text-xs text-muted">
                    {[other.from.split(",")[0], other.destination.city].filter(Boolean).join(" → ")}
                    {other.university ? ` · ${other.university}` : ""}
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/profile/${other.id}`}><Info /> <span className="hidden sm:inline">{t.common.viewProfile}</span></Link>
                </Button>
              </header>

              <div ref={scroller} data-lenis-prevent className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto bg-[radial-gradient(60%_50%_at_50%_100%,rgba(139,92,246,0.10),transparent)] px-4 py-6 md:px-8">
                {active.messages.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Avatar id={other.photo} name={other.name} className="size-20" />
                    <p className="mt-4 font-semibold">{other.name}</p>
                    {other.bio && <p className="mt-1 max-w-xs text-sm text-muted">{other.bio}</p>}
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {t.common.starters
                        .map((x) => fmt(x, { name: other.name.split(" ")[0]!, city: other.destination.city }))
                        .filter((x) => !x.includes("{"))
                        .map((x) => (
                          <button key={x} onClick={() => submit(x)} className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13px] transition hover:border-lavender/40 cursor-pointer">
                            {x}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {active.messages.map((m) => {
                    const mine = m.senderId === me;
                    return (
                      <motion.div
                        key={m.id}
                        layout
                        initial={{ opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className={cn("flex", mine ? "justify-end" : "justify-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[78%] break-words rounded-3xl px-4 py-2.5 text-[14.5px] leading-relaxed md:max-w-[62%]",
                            mine
                              ? "rounded-br-lg bg-gradient-to-br from-violet to-purple text-white shadow-[0_10px_30px_-12px_rgba(139,92,246,0.8)]"
                              : "rounded-bl-lg bg-white/[0.07] text-foreground",
                            m.id.startsWith("temp-") && "opacity-70"
                          )}
                        >
                          {m.text}
                          <span className={cn("ml-2 inline-block translate-y-0.5 text-[10px]", mine ? "text-white/60" : "text-muted-2")}>{chatTime(m.createdAt, lang)}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(text);
                }}
                className="flex items-center gap-2 border-t border-white/[0.07] p-3 md:p-4"
              >
                <Input value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder={t.messages.placeholder} className="h-12" />
                <Button type="submit" size="icon" className="size-12" disabled={!text.trim()} aria-label={t.common.send}>
                  <Send />
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <span className="grid size-16 place-items-center rounded-3xl bg-lavender/10"><MessagesSquare className="size-7 text-lavender" /></span>
              <p className="mt-4 text-muted">{t.messages.empty}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
