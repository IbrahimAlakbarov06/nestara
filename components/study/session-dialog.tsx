"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, TextField } from "@/components/auth/fields";
import { useServerAction } from "@/components/auth/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createSession, updateSession } from "@/lib/actions/study";
import { fmt, useI18n } from "@/lib/i18n";
import type { GroupSession, StudyMode } from "@/lib/types";
import { sessionSchema, studyErrors, type StudyErrorCode } from "@/lib/validation/study";

/** "2027-09-14T19:30" in the browser's time zone ↔ ISO. */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Add or edit a session (owner). Times are entered and shown in the viewer's own time zone. */
export function SessionDialog({
  groupId,
  mode,
  session,
  open,
  onOpenChange,
}: {
  groupId: string;
  mode: StudyMode;
  session?: GroupSession | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const call = useServerAction();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [v, setV] = useState(() => ({
    startsAt: session ? toLocalInput(session.startsAt) : "",
    durationMinutes: session?.durationMinutes ?? 90,
    topic: session?.topic ?? "",
    location: session?.location ?? "",
    link: session?.link ?? "",
  }));
  const [errors, setErrors] = useState<Partial<Record<string, StudyErrorCode>>>({});
  const [saving, setSaving] = useState(false);
  const err = (k: string) => (errors[k] ? t.study.errors[errors[k]!] : null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = { ...v, startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : "" };
    const r = sessionSchema.safeParse(input);
    if (!r.success) return setErrors(studyErrors(r.error.issues));
    setErrors({});
    setSaving(true);
    const res = await call(session ? updateSession(groupId, session.id, input) : createSession(groupId, input));
    setSaving(false);
    if (!res) return;
    toast.success(t.study.toasts.sessionSaved);
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{session ? t.study.editSession : t.study.addSession}</DialogTitle>
        <form onSubmit={save} noValidate className="mt-5 space-y-4">
          <Field label={t.study.session.startsAt} error={err("startsAt")} htmlFor="session-starts" hint={<p className="px-1 pt-1.5 text-[11.5px] text-muted-2">{fmt(t.study.session.timezone, { tz })}</p>}>
            <Input id="session-starts" type="datetime-local" value={v.startsAt} min={toLocalInput(new Date().toISOString())} onChange={(e) => setV({ ...v, startsAt: e.target.value })} aria-invalid={!!err("startsAt")} className="[color-scheme:dark]" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <TextField label={t.study.session.duration} type="number" inputMode="numeric" min={15} max={480} step={15} value={String(v.durationMinutes)} onChange={(e) => setV({ ...v, durationMinutes: Number(e.target.value) })} error={err("durationMinutes")} />
            <TextField label={t.study.session.topic} value={v.topic} maxLength={120} placeholder={t.study.session.topicPh} onChange={(e) => setV({ ...v, topic: e.target.value })} error={err("topic")} />
          </div>
          {mode !== "Online" && (
            <TextField label={t.study.session.location} value={v.location} maxLength={200} placeholder={t.study.session.locationPh} onChange={(e) => setV({ ...v, location: e.target.value })} error={err("location")} />
          )}
          <TextField label={t.study.session.link} type="url" inputMode="url" autoCapitalize="none" value={v.link} placeholder={t.study.fields.meetingLinkPh} onChange={(e) => setV({ ...v, link: e.target.value })} error={err("link")} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t.study.cancel}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />} {t.study.session.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
