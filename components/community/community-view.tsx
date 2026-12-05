"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, MessageSquare, Send, ShieldCheck, Sparkles, User } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EASE } from "@/components/shared/reveal";
import { COMMUNITY_GROUPS, TOPICS } from "@/lib/data/content";
import { getStudent, STUDENTS } from "@/lib/data/students";
import { useI18n } from "@/lib/i18n";
import { useNestara } from "@/lib/store";
import { cn, formatMonth } from "@/lib/utils";
import type { Post, Topic } from "@/lib/types";

const TOPIC_COLOR: Record<Topic, string> = {
  qa: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  housing: "bg-orchid/10 text-orchid border-orchid/20",
  university: "bg-lavender/10 text-lavender border-lavender/20",
  tips: "bg-mint/10 text-mint border-mint/20",
  experience: "bg-amber/10 text-amber border-amber/20",
};

function Author({ id, size = "size-10" }: { id: string; size?: string }) {
  const { t } = useI18n();
  if (id === "me")
    return (
      <span title={t.community.you} className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid", size)}>
        <User className="size-1/2 text-white" />
      </span>
    );
  const s = getStudent(id);
  return s ? <Avatar id={s.photo} name={s.name} className={size} /> : null;
}
const authorName = (id: string, you: string) => (id === "me" ? you : getStudent(id)?.name ?? "Student");

export function CommunityView() {
  const { t, lang } = useI18n();
  const posts = useNestara((s) => s.posts);
  const [group, setGroup] = useState<string>("all");
  const [topic, setTopic] = useState<Topic | "all">("all");

  const filtered = posts.filter((p) => (group === "all" || p.group === group) && (topic === "all" || p.topic === topic));
  const upcoming = [...STUDENTS].sort((a, b) => a.arrival.localeCompare(b.arrival)).slice(0, 5);
  const topicLabel = (id: Topic) => TOPICS.find((x) => x.id === id)!.label;

  return (
    <>
      <PageHeader eyebrow={t.community.eyebrow} title={t.community.title} subtitle={t.community.subtitle} />

      <section className="mx-auto grid max-w-7xl gap-6 px-5 pb-28 md:px-8 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_300px]">
        {/* Groups */}
        <aside className="lg:sticky lg:top-[96px] lg:self-start">
          <p className="mb-3 px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.community.groups}</p>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
            {[{ id: "all", name: t.community.allGroups, emoji: "🌍", members: COMMUNITY_GROUPS.reduce((n, g) => n + g.members, 0) }, ...COMMUNITY_GROUPS].map((g) => (
              <button
                key={g.id}
                onClick={() => setGroup(g.id)}
                className={cn(
                  "relative flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer",
                  group === g.id ? "text-foreground" : "text-muted hover:bg-white/[0.04] hover:text-foreground"
                )}
              >
                {group === g.id && (
                  <motion.span layoutId="group-pill" className="absolute inset-0 rounded-2xl border border-lavender/30 bg-lavender/10" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                )}
                <span className="relative grid size-9 place-items-center rounded-xl bg-white/[0.06] text-lg">{g.emoji}</span>
                <span className="relative">
                  <span className="block whitespace-nowrap text-[13.5px] font-semibold">{g.name}</span>
                  <span className="block text-[11px] text-muted-2">{g.members.toLocaleString()} members</span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Feed */}
        <div className="min-w-0">
          <Composer defaultGroup={group === "all" ? "general" : group} />

          <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
            {[{ id: "all" as const, label: t.community.allTopics }, ...TOPICS].map((x) => (
              <button
                key={x.id}
                onClick={() => setTopic(x.id)}
                className={cn(
                  "relative h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold transition-colors cursor-pointer",
                  topic === x.id ? "text-ink" : "border border-white/10 text-muted hover:text-foreground"
                )}
              >
                {topic === x.id && <motion.span layoutId="topic-pill" className="absolute inset-0 rounded-full bg-lavender" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <span className="relative">{x.label}</span>
              </button>
            ))}
          </div>

          <motion.div layout className="mt-5 space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {filtered.map((p) => (
                <PostCard key={p.id} p={p} topicLabel={topicLabel(p.topic)} />
              ))}
            </AnimatePresence>
            {filtered.length === 0 && (
              <div className="card rounded-[26px] px-6 py-14 text-center text-muted">{t.explore.empty}</div>
            )}
          </motion.div>
        </div>

        {/* Right rail */}
        <aside className="hidden space-y-5 xl:sticky xl:top-[96px] xl:block xl:self-start">
          <div className="card rounded-[26px] p-5">
            <p className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-lavender" /> {t.community.trending}</p>
            <ul className="mt-4 space-y-3.5">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <Link href={`/profile/${s.id}`} className="group flex items-center gap-3">
                    <Avatar id={s.photo} name={s.name} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold group-hover:text-lavender">{s.name}</span>
                      <span className="block truncate text-[11.5px] text-muted-2">→ {s.destination.city}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-lavender">{formatMonth(s.arrival, lang)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-[26px] border border-mint/20 bg-mint/[0.06] p-5">
            <ShieldCheck className="size-5 text-mint" />
            <p className="mt-3 text-[13.5px] leading-relaxed text-foreground/85">{t.community.guidelines}</p>
          </div>
        </aside>
      </section>
    </>
  );
}

function Composer({ defaultGroup }: { defaultGroup: string }) {
  const { t } = useI18n();
  const addPost = useNestara((s) => s.addPost);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [group, setGroup] = useState(defaultGroup);
  const [topic, setTopic] = useState<Topic>("qa");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addPost({ title: title.trim(), body: body.trim(), group, topic });
    setTitle("");
    setBody("");
    setOpen(false);
  };

  return (
    <form onSubmit={submit} className="glass rounded-[26px] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <Author id="me" />
        <div className="flex-1">
          {!open ? (
            <button type="button" onClick={() => setOpen(true)} className="h-10 w-full rounded-full border border-white/10 bg-white/[0.04] px-4 text-left text-sm text-muted-2 transition hover:border-white/20 cursor-text">
              {t.community.compose}
            </button>
          ) : (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.4, ease: EASE }} className="space-y-3">
              <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.community.titlePlaceholder} className="rounded-2xl" />
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder={t.community.compose} />
              <div className="flex flex-wrap items-center gap-2">
                <Select value={group} onValueChange={setGroup}>
                  <SelectTrigger className="h-9 w-auto min-w-[170px] text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COMMUNITY_GROUPS.map((g) => <SelectItem key={g.id} value={g.id}>{g.emoji} {g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={topic} onValueChange={(v) => setTopic(v as Topic)}>
                  <SelectTrigger className="h-9 w-auto min-w-[140px] text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TOPICS.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>✕</Button>
                  <Button type="submit" size="sm" disabled={!title.trim() || !body.trim()}>
                    <Send /> {t.community.post}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </form>
  );
}

function PostCard({ p, topicLabel }: { p: Post; topicLabel: string }) {
  const { t } = useI18n();
  const liked = useNestara((s) => s.liked.includes(p.id));
  const toggleLike = useNestara((s) => s.toggleLike);
  const addComment = useNestara((s) => s.addComment);
  const [showComments, setShowComments] = useState(p.comments.length > 0 && p.comments.length <= 2);
  const [text, setText] = useState("");
  const group = COMMUNITY_GROUPS.find((g) => g.id === p.group);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={cn("card rounded-[26px] p-5 md:p-6", p.authorId === "me" && "border-lavender/30")}
    >
      <header className="flex items-center gap-3">
        <Author id={p.authorId} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">
            {p.authorId === "me" ? t.community.you : <Link href={`/profile/${p.authorId}`} className="hover:text-lavender">{authorName(p.authorId, t.community.you)}</Link>}
          </p>
          <p className="truncate text-[12px] text-muted-2">{group?.emoji} {group?.name} · {p.time}</p>
        </div>
        <span className={cn("rounded-full border px-2.5 py-1 text-[11px] font-semibold", TOPIC_COLOR[p.topic])}>{topicLabel}</span>
      </header>

      <h3 className="mt-4 text-lg font-bold leading-snug tracking-tight md:text-xl">{p.title}</h3>
      <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-muted">{p.body}</p>

      <div className="mt-4 flex items-center gap-1 border-t border-white/[0.06] pt-3">
        <button onClick={() => toggleLike(p.id)} className={cn("flex items-center gap-2 rounded-full px-3 py-2 text-sm transition cursor-pointer", liked ? "text-orchid" : "text-muted hover:bg-white/[0.05] hover:text-foreground")}>
          <motion.span key={String(liked)} initial={{ scale: 0.4 }} animate={{ scale: [1.35, 1] }} transition={{ duration: 0.35 }}>
            <Heart className={cn("size-[18px]", liked && "fill-orchid")} />
          </motion.span>
          <span className="tabular-nums">{p.likes}</span>
        </button>
        <button onClick={() => setShowComments((v) => !v)} className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted transition hover:bg-white/[0.05] hover:text-foreground cursor-pointer">
          <MessageSquare className="size-[18px]" /> {p.comments.length} <span className="hidden sm:inline">{t.community.comments}</span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {showComments && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="space-y-3 pt-3">
              {p.comments.map((c) => (
                <motion.div key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3">
                  <Author id={c.authorId} size="size-8" />
                  <div className="flex-1 rounded-2xl rounded-tl-md bg-white/[0.04] px-4 py-2.5">
                    <p className="text-[12.5px] font-semibold">{authorName(c.authorId, t.community.you)} <span className="font-normal text-muted-2">· {c.time}</span></p>
                    <p className="mt-0.5 text-[13.5px] text-foreground/85">{c.text}</p>
                  </div>
                </motion.div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  addComment(p.id, text.trim());
                  setText("");
                }}
                className="flex items-center gap-2 pt-1"
              >
                <Author id="me" size="size-8" />
                <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.community.comment} className="h-10" />
                <Button type="submit" size="icon" disabled={!text.trim()} aria-label={t.community.reply}>
                  <Send />
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
