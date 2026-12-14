"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServerAction } from "@/components/auth/use-action";
import { sendGroupMessage } from "@/lib/actions/study";
import { getJson, usePoller } from "@/lib/use-poller";
import { useI18n } from "@/lib/i18n";
import type { GroupChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

const POLL_MS = 4000;
const CHAT_LIMIT = 100; // like the first page: older messages drop off the top

/** Members-only group chat. Polls like /messages; sending is optimistic. */
export function GroupChat({ groupId, initial, meId }: { groupId: string; initial: GroupChatMessage[]; meId: string }) {
  const { t, lang } = useI18n();
  const call = useServerAction();
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const last = useRef(initial.at(-1)?.createdAt ?? null);

  // Poll for new messages (GET, one request at a time, paused while the tab is hidden).
  const pollNow = usePoller(
    (signal) =>
      getJson<{ messages: GroupChatMessage[]; cursor: string }>(
        `/api/groups/${groupId}/messages?since=${encodeURIComponent(last.current ?? new Date(0).toISOString())}`,
        signal
      ),
    (r) => {
      last.current = r.cursor;
      if (!r.messages.length) return;
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const fresh = r.messages.filter((m) => !seen.has(m.id));
        if (!fresh.length) return prev;
        // Drop optimistic copies of messages that just arrived for real.
        const pending = (m: GroupChatMessage) => m.id.startsWith("tmp-") && fresh.some((f) => f.senderId === m.senderId && f.text === m.text);
        return [...prev.filter((m) => !pending(m)), ...fresh].slice(-CHAT_LIMIT);
      });
    },
    { interval: POLL_MS }
  );

  // Keep the newest message in view.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    const tmp: GroupChatMessage = { id: `tmp-${Date.now()}`, senderId: meId, senderName: t.study.you, senderPhoto: null, text: body, createdAt: new Date().toISOString() };
    setMessages((m) => [...m, tmp]);
    setText("");
    setSending(true);
    const r = await call(sendGroupMessage(groupId, body));
    setSending(false);
    if (!r) {
      setMessages((m) => m.filter((x) => x.id !== tmp.id));
      setText(body);
      return;
    }
    // A poll may already have delivered it: never show it twice.
    setMessages((m) => (m.some((x) => x.id === r.id) ? m.filter((x) => x.id !== tmp.id) : m.map((x) => (x.id === tmp.id ? r : x))));
    if (!last.current || r.createdAt > last.current) last.current = r.createdAt;
    pollNow();
  };

  const time = (iso: string) => new Date(iso).toLocaleTimeString(lang === "az" ? "az-AZ" : "en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex h-[460px] flex-col">
      <div ref={list} data-lenis-prevent className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1" aria-live="polite">
        {messages.length === 0 && (
          <div className="grid h-full place-items-center text-center text-sm text-muted-2">
            <p>
              <MessageCircle className="mx-auto mb-2 size-6 text-lavender" />
              {t.study.chatEmpty}
            </p>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === meId;
          return (
            <div key={m.id} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
              {!mine && (
                <Link href={`/profile/${m.senderId}`} aria-label={m.senderName}>
                  <Avatar id={m.senderPhoto} name={m.senderName} className="size-7" />
                </Link>
              )}
              <div className={cn("max-w-[80%] rounded-3xl px-4 py-2.5 text-[14px] leading-relaxed", mine ? "rounded-br-lg bg-gradient-to-br from-violet to-purple text-white" : "rounded-bl-lg bg-white/[0.06]", m.id.startsWith("tmp-") && "opacity-70")}>
                {!mine && <p className="mb-0.5 text-[11.5px] font-semibold text-lavender-2">{m.senderName}</p>}
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={cn("mt-1 text-right text-[10.5px]", mine ? "text-white/60" : "text-muted-2")}>{time(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2 border-t border-white/[0.07] pt-3">
        <Input value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder={t.study.chatPlaceholder} aria-label={t.study.chatPlaceholder} className="h-11" />
        <Button type="submit" size="icon" className="size-11 shrink-0" disabled={!text.trim() || sending} aria-label={t.common.send}>
          {sending ? <Loader2 className="animate-spin" /> : <Send />}
        </Button>
      </form>
    </div>
  );
}
