"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { Heart, LogOut, MapPin, MessageSquare, Plus, Search, Send, ShieldCheck, Sparkles, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EASE } from "@/components/shared/reveal";
import { useStudentLookup, useStudents } from "@/components/students/students-context";
import { useRequireAuth } from "@/components/auth/auth-prompt";
import { useServerAction } from "@/components/auth/use-action";
import { addComment, createPost, deleteComment, deletePost, joinCommunityGroup, leaveCommunityGroup, togglePostLike } from "@/lib/actions/social";
import { TOPICS } from "@/lib/data/content";
import { fmt, useI18n } from "@/lib/i18n";
import { cityLabel } from "@/lib/geo";
import { useViewer } from "@/lib/store";
import { cn, formatMonth, timeAgo } from "@/lib/utils";
import type { Comment, Post, Topic } from "@/lib/types";

const TOPIC_COLOR: Record<Topic, string> = {
  qa: "bg-sky-400/10 text-sky-300 border-sky-400/20",
  housing: "bg-orchid/10 text-orchid border-orchid/20",
  university: "bg-lavender/10 text-lavender border-lavender/20",
  tips: "bg-mint/10 text-mint border-mint/20",
  experience: "bg-amber/10 text-amber border-amber/20",
};

/** Profile lookup that also knows the signed-in viewer (whose new posts may not be in the page's list yet). */
function useAuthor() {
  const lookup = useStudentLookup();
  const viewer = useViewer();
  return (id: string) => {
    const s = lookup(id);
    if (s) return { name: s.name, photo: s.photo ?? null, listed: true };
    if (viewer && id === viewer.profileId) return { name: viewer.name, photo: viewer.photo, listed: viewer.basics };
    return null;
  };
}

/** A community group as the page sends it: "general" or a city (members already hidden below 10). */
export interface CommunityGroupView {
  id: string;
  city: string | null;
  country: string | null;
  members: number | null;
  mine: "auto" | "manual" | null;
}

interface GroupMeta extends CommunityGroupView {
  name: string;
  emoji: string;
}

const GroupsCtx = createContext<Map<string, GroupMeta>>(new Map());

function useGroupMeta(groups: CommunityGroupView[]) {
  const { t, lang } = useI18n();
  return useMemo(
    () =>
      groups.map(
        (g): GroupMeta =>
          g.city
            ? { ...g, name: fmt(t.community.cityGroup, { city: cityLabel(g.country, g.city, lang) }), emoji: "📍" }
            : { ...g, name: t.community.general, emoji: "✈️" }
      ),
    [groups, t, lang]
  );
}

function Author({ id, size = "size-10" }: { id: string | null; size?: string }) {
  const author = useAuthor();
  const a = id ? author(id) : null;
  if (!a)
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-orchid", size)}>
        <User className="size-1/2 text-white" />
      </span>
    );
  return <Avatar id={a.photo} name={a.name} className={size} />;
}

/** Re-render relative times every minute. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** `groups`: "general" + city groups with a member or a post, the viewer's city first. `allMembers`: listed students (null below 10). */
export function CommunityView({ initialPosts, groups: initialGroups, allMembers }: { initialPosts: Post[]; groups: CommunityGroupView[]; allMembers: number | null }) {
  const { t, lang } = useI18n();
  const students = useStudents();
  const viewer = useViewer();
  const call = useServerAction();
  const requireAuth = useRequireAuth();
  const [posts, setPosts] = useState(initialPosts);
  const [groupList, setGroupList] = useState(initialGroups);
  const groups = useGroupMeta(groupList);
  const byId = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const [group, setGroup] = useState<string>("all");
  const [q, setQ] = useState("");
  const current = byId.get(group) ?? null;
  const shown = groups.filter((g) => !q.trim() || g.name.toLowerCase().includes(q.trim().toLowerCase()) || g.id === group);

  /** Join / leave a city group by hand (optimistic). */
  const toggleJoin = async (g: GroupMeta) => {
    if (!requireAuth({ kind: "post" })) return;
    const joining = g.mine === null;
    const patch = (mine: GroupMeta["mine"], delta: number) =>
      setGroupList((list) => list.map((x) => (x.id === g.id ? { ...x, mine, members: x.members == null ? null : x.members + delta } : x)));
    patch(joining ? "manual" : null, joining ? 1 : -1);
    const ok = await call(joining ? joinCommunityGroup(g.id) : leaveCommunityGroup(g.id));
    if (!ok) return patch(g.mine, 0);
    toast.success(fmt(joining ? t.community.joined : t.community.left, { group: g.name }));
  };
  const [topic, setTopic] = useState<Topic | "all">("all");

  const filtered = posts.filter((p) => (group === "all" || p.group === group) && (topic === "all" || p.topic === topic));
  const upcoming = useMemo(
    () =>
      students
        .filter((s) => s.arrival)
        .sort((a, b) => a.arrival.localeCompare(b.arrival))
        .slice(0, 5),
    [students]
  );
  const topicLabel = (id: Topic) => TOPICS.find((x) => x.id === id)!.label;
  const update = (id: string, fn: (p: Post) => Post | null) =>
    setPosts((ps) => ps.flatMap((p) => (p.id === id ? (fn(p) ?? []) : [p])));

  return (
    <GroupsCtx.Provider value={byId}>
      <PageHeader eyebrow={t.community.eyebrow} title={t.community.title} subtitle={t.community.subtitle} />

      <section className="mx-auto grid max-w-7xl gap-6 px-5 pb-28 md:px-8 lg:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_300px]">
        {/* Groups */}
        <aside className="min-w-0 lg:sticky lg:top-[96px] lg:self-start">
          <p className="mb-3 px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-2">{t.community.groups}</p>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-2" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.community.searchGroups} aria-label={t.community.searchGroups} className="h-10 pl-10 text-[13px]" />
          </div>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0" data-testid="community-groups">
            {[{ id: "all", name: t.community.allGroups, emoji: "🌍", members: allMembers, mine: null }, ...shown].map((g) => (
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
                  {g.mine === "auto" ? (
                    <span className="block text-[11px] font-semibold text-lavender">{t.community.myCity}</span>
                  ) : g.members != null ? (
                    <span className="block text-[11px] text-muted-2">{g.members.toLocaleString(lang)} {t.common.members}</span>
                  ) : g.mine === "manual" ? (
                    <span className="block text-[11px] text-muted-2">{t.community.member}</span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Feed */}
        <div className="min-w-0">
          {current?.city && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
              <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                <MapPin className="size-4 shrink-0 text-lavender" /> <span className="truncate">{current.name}</span>
              </p>
              {current.mine === "auto" ? (
                <span className="shrink-0 rounded-full bg-lavender/15 px-3 py-1 text-[12px] font-semibold text-lavender">{t.community.myCity}</span>
              ) : viewer?.basics ? (
                <Button size="sm" variant={current.mine ? "ghost" : "secondary"} onClick={() => toggleJoin(current)}>
                  {current.mine ? <LogOut /> : <Plus />} {current.mine ? t.community.leaveGroup : t.community.joinGroup}
                </Button>
              ) : null}
            </div>
          )}
          <Composer defaultGroup={group === "all" ? (groups.find((g) => g.mine === "auto")?.id ?? "general") : group} onPosted={(p) => setPosts((ps) => [p, ...ps])} />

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
                <PostCard key={p.id} p={p} topicLabel={topicLabel(p.topic)} update={update} />
              ))}
            </AnimatePresence>
            {filtered.length === 0 && (
              <div className="card rounded-[26px] px-6 py-14 text-center text-muted" data-testid="community-empty">
                {posts.length > 0 && topic !== "all"
                  ? t.explore.empty
                  : current?.city
                    ? fmt(t.community.emptyCity, { city: cityLabel(current.country, current.city, lang) })
                    : t.community.emptyAll}
              </div>
            )}
          </motion.div>
        </div>

        {/* Right rail */}
        <aside className="hidden space-y-5 xl:sticky xl:top-[96px] xl:block xl:self-start">
          <div className="card rounded-[26px] p-5">
            <p className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-lavender" /> {t.community.trending}</p>
            {upcoming.length === 0 && <p className="mt-4 text-[13px] text-muted-2">{t.community.noArrivals}</p>}
            <ul className="mt-4 space-y-3.5">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <Link href={`/profile/${s.id}`} className="group flex items-center gap-3">
                    <Avatar id={s.photo} name={s.name} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold group-hover:text-lavender">{s.name}</span>
                      <span className="block truncate text-[11.5px] text-muted-2">→ {cityLabel(s.destination.country, s.destination.city, lang)}</span>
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
    </GroupsCtx.Provider>
  );
}

function Composer({ defaultGroup, onPosted }: { defaultGroup: string; onPosted: (p: Post) => void }) {
  const { t } = useI18n();
  const viewer = useViewer();
  const requireAuth = useRequireAuth();
  const call = useServerAction();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const groupsById = useContext(GroupsCtx);
  const [group, setGroup] = useState(defaultGroup);
  const [topic, setTopic] = useState<Topic>("qa");

  useEffect(() => setGroup(defaultGroup), [defaultGroup]);

  const valid = title.trim().length >= 3 && body.trim().length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || !requireAuth({ kind: "post" })) return;
    setPending(true);
    const p = await call(createPost({ title: title.trim(), body: body.trim(), group, topic }), { kind: "post" });
    setPending(false);
    if (!p) return;
    onPosted(p);
    toast.success(t.toast.posted);
    setTitle("");
    setBody("");
    setOpen(false);
  };

  return (
    <form onSubmit={submit} className="glass rounded-[26px] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <Author id={viewer?.profileId ?? null} />
        <div className="flex-1">
          {!open ? (
            <button
              type="button"
              onClick={() => requireAuth({ kind: "post" }) && setOpen(true)}
              className="h-10 w-full rounded-full border border-white/10 bg-white/[0.04] px-4 text-left text-sm text-muted-2 transition hover:border-white/20 cursor-text"
            >
              {t.community.compose}
            </button>
          ) : (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.4, ease: EASE }} className="space-y-3">
              <Input autoFocus value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder={t.community.titlePlaceholder} className="rounded-2xl" />
              <Textarea value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} rows={3} placeholder={t.community.compose} />
              <div className="flex flex-wrap items-center gap-2">
                <Select value={group} onValueChange={setGroup}>
                  <SelectTrigger className="h-9 w-auto min-w-[170px] text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[...groupsById.values()].map((g) => <SelectItem key={g.id} value={g.id}>{g.emoji} {g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={topic} onValueChange={(v) => setTopic(v as Topic)}>
                  <SelectTrigger className="h-9 w-auto min-w-[140px] text-[13px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TOPICS.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} aria-label="Close">✕</Button>
                  <Button type="submit" size="sm" disabled={!valid || pending}>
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

function PostCard({ p, topicLabel, update }: { p: Post; topicLabel: string; update: (id: string, fn: (p: Post) => Post | null) => void }) {
  const { t, lang } = useI18n();
  const viewer = useViewer();
  const author = useAuthor();
  const requireAuth = useRequireAuth();
  const call = useServerAction();
  const now = useNow();
  const [showComments, setShowComments] = useState(p.comments.length > 0 && p.comments.length <= 2);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const group = useContext(GroupsCtx).get(p.group);
  const mine = !!viewer && p.authorId === viewer.profileId;
  const a = author(p.authorId);

  const like = async () => {
    if (!requireAuth({ kind: "like" })) return;
    const before = { liked: p.liked, likes: p.likes };
    update(p.id, (x) => ({ ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) })); // optimistic
    const r = await call(togglePostLike(p.id), { kind: "like" });
    update(p.id, (x) => ({ ...x, ...(r ?? before) }));
  };

  const comment = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || !requireAuth({ kind: "comment" }) || !viewer) return;
    const temp: Comment = { id: `temp-${Date.now()}`, authorId: viewer.profileId, text: body, createdAt: new Date().toISOString() };
    update(p.id, (x) => ({ ...x, comments: [...x.comments, temp] })); // optimistic
    setText("");
    setSending(true);
    const c = await call(addComment(p.id, body), { kind: "comment" });
    setSending(false);
    update(p.id, (x) => ({ ...x, comments: x.comments.flatMap((y) => (y.id === temp.id ? (c ? [c] : []) : [y])) }));
    if (!c) setText(body);
  };

  const removePost = async () => {
    update(p.id, () => null);
    if (await call(deletePost(p.id))) toast.message(t.toast.deleted);
    else update(p.id, () => p);
  };

  const removeComment = async (c: Comment) => {
    update(p.id, (x) => ({ ...x, comments: x.comments.filter((y) => y.id !== c.id) }));
    if (!(await call(deleteComment(c.id)))) update(p.id, (x) => ({ ...x, comments: [...x.comments, c].sort((m, n) => m.createdAt.localeCompare(n.createdAt)) }));
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5, ease: EASE }}
      className={cn("card rounded-[26px] p-5 md:p-6", mine && "border-lavender/30")}
    >
      <header className="flex items-center gap-3">
        <Author id={p.authorId} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">
            {mine ? (
              t.common.you
            ) : a?.listed ? (
              <Link href={`/profile/${p.authorId}`} className="hover:text-lavender">{a.name}</Link>
            ) : (
              a?.name ?? "Student"
            )}
          </p>
          <p className="truncate text-[12px] text-muted-2">{group?.emoji} {group?.name} · {timeAgo(p.createdAt, lang, t.common.justNow, now)}</p>
        </div>
        <span className={cn("rounded-full border px-2.5 py-1 text-[11px] font-semibold", TOPIC_COLOR[p.topic])}>{topicLabel}</span>
        {mine && (
          <Button variant="ghost" size="icon-sm" onClick={removePost} aria-label={t.common.delete} title={t.common.delete}>
            <Trash2 />
          </Button>
        )}
      </header>

      <h3 className="mt-4 text-lg font-bold leading-snug tracking-tight md:text-xl">{p.title}</h3>
      <p className="mt-2 whitespace-pre-line break-words text-[14.5px] leading-relaxed text-muted">{p.body}</p>

      <div className="mt-4 flex items-center gap-1 border-t border-white/[0.06] pt-3">
        <button onClick={like} aria-pressed={p.liked} className={cn("flex items-center gap-2 rounded-full px-3 py-2 text-sm transition cursor-pointer", p.liked ? "text-orchid" : "text-muted hover:bg-white/[0.05] hover:text-foreground")}>
          <motion.span key={String(p.liked)} initial={{ scale: 0.4 }} animate={{ scale: [1.35, 1] }} transition={{ duration: 0.35 }}>
            <Heart className={cn("size-[18px]", p.liked && "fill-orchid")} />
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
              {p.comments.map((c) => {
                const ca = author(c.authorId);
                const own = !!viewer && c.authorId === viewer.profileId;
                return (
                  <motion.div key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="group/c flex gap-3">
                    <Author id={c.authorId} size="size-8" />
                    <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-white/[0.04] px-4 py-2.5">
                      <p className="text-[12.5px] font-semibold">
                        {own ? t.common.you : ca?.name ?? "Student"}{" "}
                        <span className="font-normal text-muted-2">· {timeAgo(c.createdAt, lang, t.common.justNow, now)}</span>
                      </p>
                      <p className="mt-0.5 break-words text-[13.5px] text-foreground/85">{c.text}</p>
                    </div>
                    {own && !c.id.startsWith("temp-") && (
                      <Button variant="ghost" size="icon-sm" onClick={() => removeComment(c)} aria-label={t.common.delete} className="self-center opacity-60 hover:opacity-100">
                        <Trash2 />
                      </Button>
                    )}
                  </motion.div>
                );
              })}
              <form onSubmit={comment} className="flex items-center gap-2 pt-1">
                <Author id={viewer?.profileId ?? null} size="size-8" />
                <Input
                  value={text}
                  maxLength={1000}
                  onChange={(e) => setText(e.target.value)}
                  onFocus={() => requireAuth({ kind: "comment" })}
                  placeholder={t.community.comment}
                  className="h-10"
                />
                <Button type="submit" size="icon" disabled={!text.trim() || sending} aria-label={t.community.reply}>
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
