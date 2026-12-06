"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Info, MessagesSquare, Search, Send } from "lucide-react";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getStudent } from "@/lib/data/students";
import { useI18n } from "@/lib/i18n";
import { useNestara } from "@/lib/store";
import { cn } from "@/lib/utils";

export function MessagesView() {
  const { t } = useI18n();
  const conversations = useNestara((s) => s.conversations);
  const activeId = useNestara((s) => s.activeConversation);
  const setActive = useNestara((s) => s.setActiveConversation);
  const typing = useNestara((s) => s.typing);
  const send = useNestara((s) => s.sendMessage);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const other = active ? getStudent(active.withId) : null;

  // Desktop: open the first conversation by default
  useEffect(() => {
    if (!activeId && window.innerWidth >= 1024 && conversations[0]) setActive(conversations[0].id);
  }, [activeId, conversations, setActive]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages.length, typing, activeId]);

  const list = conversations.filter((c) => {
    const s = getStudent(c.withId);
    return !q || s?.name.toLowerCase().includes(q.toLowerCase());
  });

  const submit = (msg: string) => {
    if (!active || !msg.trim()) return;
    send(active.id, msg.trim());
    setText("");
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
              const s = getStudent(c.withId)!;
              const last = c.messages[c.messages.length - 1];
              return (
                <li key={c.id}>
                  <button
                    onClick={() => setActive(c.id)}
                    className={cn(
                      "relative flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors cursor-pointer",
                      c.id === activeId ? "bg-lavender/10" : "hover:bg-white/[0.04]"
                    )}
                  >
                    <span className="relative">
                      <Avatar id={s.photo} name={s.name} className="size-12" />
                      <span className="absolute bottom-0 right-0 size-3 rounded-full bg-mint ring-2 ring-[#151a45]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold">{s.name}</span>
                        <span className="shrink-0 text-[11px] text-muted-2">{last?.time}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[12.5px]", c.unread ? "text-foreground" : "text-muted-2")}>
                          {typing === c.id ? <i className="text-lavender">{t.messages.typing}</i> : last ? `${last.from === "me" ? "You: " : ""}${last.text}` : t.messages.say}
                        </span>
                        {c.unread > 0 && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-orchid text-[10px] font-bold">{c.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-white/[0.07] px-5 py-3 text-[11px] text-muted-2">{t.messages.footer}</p>
        </aside>

        {/* Thread */}
        <div className={cn("flex min-h-0 min-w-0 flex-col", !active && "hidden lg:flex")}>
          {active && other ? (
            <>
              <header className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3 md:px-6">
                <button onClick={() => setActive(null)} className="grid size-9 place-items-center rounded-full bg-white/5 lg:hidden cursor-pointer" aria-label={t.common.back}>
                  <ArrowLeft className="size-4" />
                </button>
                <Avatar id={other.photo} name={other.name} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{other.name}</p>
                  <p className="truncate text-xs text-muted">{other.from.split(",")[0]} → {other.destination.city} · {other.university}</p>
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
                    <p className="mt-1 max-w-xs text-sm text-muted">{other.bio}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {[`Salam ${other.name.split(" ")[0]}! 👋`, `Also heading to ${other.destination.city}!`, "Looking for a flatmate?"].map((x) => (
                        <button key={x} onClick={() => submit(x)} className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13px] transition hover:border-lavender/40 cursor-pointer">
                          {x}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {active.messages.map((m) => (
                    <motion.div
                      key={m.id}
                      layout
                      initial={{ opacity: 0, y: 12, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-3xl px-4 py-2.5 text-[14.5px] leading-relaxed md:max-w-[62%]",
                          m.from === "me"
                            ? "rounded-br-lg bg-gradient-to-br from-violet to-purple text-white shadow-[0_10px_30px_-12px_rgba(139,92,246,0.8)]"
                            : "rounded-bl-lg bg-white/[0.07] text-foreground"
                        )}
                      >
                        {m.text}
                        <span className={cn("ml-2 inline-block translate-y-0.5 text-[10px]", m.from === "me" ? "text-white/60" : "text-muted-2")}>{m.time}</span>
                      </div>
                    </motion.div>
                  ))}
                  {typing === active.id && (
                    <motion.div key="typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex">
                      <div className="flex gap-1 rounded-3xl rounded-bl-lg bg-white/[0.07] px-4 py-3.5">
                        {[0, 1, 2].map((i) => (
                          <motion.span key={i} className="size-1.5 rounded-full bg-lavender" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(text);
                }}
                className="flex items-center gap-2 border-t border-white/[0.07] p-3 md:p-4"
              >
                <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.messages.placeholder} className="h-12" />
                <Button type="submit" size="icon" className="size-12" disabled={!text.trim()} aria-label="Send">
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
