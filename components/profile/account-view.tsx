"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, m as motion } from "motion/react";
import { Camera, Check, ExternalLink, KeyRound, Loader2, LogOut, Save, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Reveal } from "@/components/shared/reveal";
import { Avatar } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PasswordField, StrengthMeter } from "@/components/auth/fields";
import { useServerAction } from "@/components/auth/use-action";
import { respondToRequest } from "@/lib/actions/connections";
import { saveProfile } from "@/lib/actions/profile";
import { authClient, signOut } from "@/lib/auth-client";
import { fmt, useI18n } from "@/lib/i18n";
import type { IncomingRequest } from "@/lib/queries/requests";
import { useNestara, useViewer } from "@/lib/store";
import { newPasswordSchema, type AuthErrorCode } from "@/lib/validation/auth";
import { clearErrors, profileErrors, profileSchema, type ProfileErrors, type ProfileInput } from "@/lib/validation/profile";
import { CompletenessMeter } from "./completeness-meter";
import { PhotoPicker } from "./photo-picker";
import { BasicsSection, DestinationSection, InterestsSection, RoommateSection, StudySection } from "./profile-fields";

function Card({ id, title, icon: Icon, children, delay = 0 }: { id?: string; title: string; icon: typeof Save; children: React.ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay} id={id} className="card scroll-mt-28 rounded-[28px] p-5 md:p-7">
      <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
        <Icon className="size-5 text-lavender" /> {title}
      </h2>
      <div className="mt-6">{children}</div>
    </Reveal>
  );
}

export function AccountView({ initial, requests: initialRequests }: { initial: ProfileInput; requests: IncomingRequest[] }) {
  const { t } = useI18n();
  const viewer = useViewer();
  const router = useRouter();

  const logout = async () => {
    await signOut();
    toast.message(t.account.loggedOut);
    router.push("/");
    router.refresh();
  };

  if (!viewer) return null;

  return (
    <>
      <PageHeader eyebrow={t.account.eyebrow} title={t.account.title} subtitle={t.account.subtitle}>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="glass flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-5">
            <Avatar id={viewer.photo} name={viewer.name} className="size-10" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{viewer.name}</p>
              <p className="truncate text-xs text-muted-2">{t.account.signedInAs} {viewer.email}</p>
            </div>
          </div>
          {viewer.basics && (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/profile/${viewer.profileId}`}>
                <ExternalLink /> {t.account.viewProfile}
              </Link>
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut /> {t.account.logout}
          </Button>
        </div>
      </PageHeader>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 pb-28 md:px-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card id="photo" title={t.photo.title} icon={Camera}>
            <PhotoPicker showTitle={false} />
          </Card>
          <ProfileCard initial={initial} />
        </div>
        <div className="space-y-6 lg:sticky lg:top-[96px] lg:self-start">
          <div className="card rounded-[28px] p-5 md:p-6">
            <CompletenessMeter percent={viewer.completeness} missing={viewer.missing} basics={viewer.basics} />
          </div>
          <RequestsCard initial={initialRequests} />
          <PasswordCard />
          <DangerCard />
        </div>
      </section>
    </>
  );
}

function ProfileCard({ initial }: { initial: ProfileInput }) {
  const { t } = useI18n();
  const router = useRouter();
  const call = useServerAction();
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<ProfileInput>) => {
    setValue((v) => ({ ...v, ...p }));
    setErrors((e) => clearErrors(e, p));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = profileSchema.safeParse(value);
    if (!r.success) {
      setErrors(profileErrors(r.error.issues));
      document.querySelector("[aria-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErrors({});
    setSaving(true);
    const res = await call(saveProfile(value));
    setSaving(false);
    if (!res) return;
    toast.success(t.account.saved);
    router.refresh();
  };

  const sections = [
    { id: "basics", title: t.onboarding.steps.basics, C: BasicsSection },
    { id: "destination", title: t.onboarding.steps.destination, C: DestinationSection },
    { id: "interests", title: t.onboarding.steps.interests, C: InterestsSection },
    { id: "roommate", title: t.onboarding.steps.roommate, C: RoommateSection },
    { id: "study", title: t.onboarding.steps.study, C: StudySection },
  ];

  return (
    <Card title={t.account.profile} icon={Save}>
      <form onSubmit={save} className="space-y-8">
        {sections.map(({ id, title, C }) => (
          <fieldset key={id} id={id} className="scroll-mt-28 space-y-4 border-t border-white/[0.06] pt-6 first:border-0 first:pt-0">
            <legend className="eyebrow mb-4">✦ {title}</legend>
            <C value={value} set={set} errors={errors} />
          </fieldset>
        ))}
        <div className="flex justify-end border-t border-white/[0.07] pt-5">
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} {t.account.saveProfile}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function RequestsCard({ initial }: { initial: IncomingRequest[] }) {
  const { t } = useI18n();
  const call = useServerAction();
  const setConnection = useNestara((s) => s.setConnection);
  const [requests, setRequests] = useState(initial);

  const respond = async (r: IncomingRequest, accept: boolean) => {
    setRequests((xs) => xs.filter((x) => x.id !== r.id)); // optimistic
    const res = await call(respondToRequest(r.id, accept));
    if (!res) return setRequests((xs) => [r, ...xs]);
    setConnection(r.id, res.state);
    if (accept) toast.success(fmt(t.account.accepted, { name: r.name.split(" ")[0]! }));
    else toast.message(t.account.declined);
  };

  return (
    <Card id="requests" title={t.account.requests} icon={UserPlus} delay={0.05}>
      {requests.length === 0 ? (
        <p className="text-sm text-muted">{t.account.noRequests}</p>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {requests.map((r) => (
              <motion.li key={r.id} layout exit={{ opacity: 0, x: 30 }} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
                <Avatar id={r.photo} name={r.name} className="size-11" />
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${r.id}`} className="block truncate text-sm font-semibold hover:text-lavender">{r.name}</Link>
                  <p className="truncate text-xs text-muted-2">{[r.destCity && `→ ${r.destCity}`, r.university].filter(Boolean).join(" · ")}</p>
                </div>
                <Button size="icon-sm" onClick={() => respond(r, true)} aria-label={t.account.accept} title={t.account.accept}>
                  <Check />
                </Button>
                <Button size="icon-sm" variant="secondary" onClick={() => respond(r, false)} aria-label={t.account.decline} title={t.account.decline}>
                  <X />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}

function PasswordCard() {
  const { t } = useI18n();
  const [v, setV] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!v.current) errs.current = t.auth.errors.passwordRequired;
    const n = newPasswordSchema.safeParse(v.next);
    if (!n.success) errs.next = t.auth.errors[n.error.issues[0]!.message as AuthErrorCode];
    if (!v.confirm) errs.confirm = t.auth.errors.confirmRequired;
    else if (v.confirm !== v.next) errs.confirm = t.auth.errors.confirmMismatch;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setPending(true);
    const { error } = await authClient.changePassword({ currentPassword: v.current, newPassword: v.next, revokeOtherSessions: true });
    setPending(false);
    if (error) {
      if (error.status === 429) toast.error(t.auth.errors.tooManyRequests);
      else if (error.status === 400 || error.status === 401) setErrors({ current: t.account.wrongPassword });
      else toast.error(t.toast.error);
      return;
    }
    setV({ current: "", next: "", confirm: "" });
    toast.success(t.account.passwordChanged);
  };

  return (
    <Card title={t.account.security} icon={KeyRound} delay={0.1}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <PasswordField label={t.account.currentPassword} autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} error={errors.current} />
        <PasswordField
          label={t.account.newPassword}
          autoComplete="new-password"
          value={v.next}
          onChange={(e) => setV({ ...v, next: e.target.value })}
          error={errors.next}
          hint={v.next ? <StrengthMeter password={v.next} /> : null}
        />
        <PasswordField label={t.account.confirmNewPassword} autoComplete="new-password" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} error={errors.confirm} />
        <Button type="submit" variant="secondary" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} {t.account.changePassword}
        </Button>
      </form>
    </Card>
  );
}

function DangerCard() {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return setError(t.auth.errors.passwordRequired);
    setPending(true);
    const { error: err } = await authClient.deleteUser({ password });
    setPending(false);
    if (err) {
      setError(err.status === 429 ? t.auth.errors.tooManyRequests : err.status === 400 || err.status === 401 ? t.account.wrongPassword : t.toast.error);
      return;
    }
    setOpen(false);
    toast.message(t.account.deleted);
    router.push("/");
    router.refresh();
  };

  return (
    <Reveal delay={0.15} className="relative overflow-hidden rounded-[28px] border border-rose-400/20 bg-rose-400/[0.05] p-5 md:p-7">
      <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
        <Trash2 className="size-5 text-rose-300" /> {t.account.danger}
      </h2>
      <p className="mt-3 text-sm text-muted">{t.account.dangerDesc}</p>
      <Button variant="outline" className="mt-5 w-full border-rose-400/40 text-rose-200 hover:border-rose-400/70 hover:bg-rose-400/10" onClick={() => setOpen(true)}>
        <Trash2 /> {t.account.deleteButton}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setPassword("");
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogTitle>{t.account.deleteConfirmTitle}</DialogTitle>
          <DialogDescription>{t.account.deleteConfirmDesc}</DialogDescription>
          <form onSubmit={confirm} noValidate className="mt-6 space-y-4">
            <PasswordField label={t.auth.password} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} autoFocus />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t.account.cancel}
              </Button>
              <Button type="submit" disabled={pending} className="bg-rose-400 text-ink hover:bg-rose-300 shadow-none">
                {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} {t.account.deleteConfirm}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Reveal>
  );
}
