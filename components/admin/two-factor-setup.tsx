"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { Check, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { recordTwoFactorEnabled } from "@/lib/actions/admin";
import { useAdminT } from "@/lib/admin/i18n";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { AdminButton, field, num, panel } from "./ui";

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP" for typing it into an app by hand. */
const group = (s: string) => s.replace(/(.{4})/g, "$1 ").trim();

/**
 * Required before any other admin page: password → authenticator key → first code → backup codes.
 * The key is shown as a QR code (Google Authenticator etc.), as text and as an otpauth:// link (phones).
 */
export function TwoFactorSetup() {
  const { a } = useAdminT();
  const t = a.twoFactor;
  const router = useRouter();
  const [step, setStep] = useState<"password" | "verify" | "backup">("password");
  const [password, setPassword] = useState("");
  const [uri, setUri] = useState("");
  const [backup, setBackup] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Rendered locally from the otpauth:// URI: the secret never goes to a third-party QR service.
  const qr = useMemo(() => (uri ? renderSVG(uri, { ecc: "M", border: 2 }) : ""), [uri]);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const secret = uri ? (new URL(uri).searchParams.get("secret") ?? "") : "";

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await authClient.twoFactor.enable({ password });
    setBusy(false);
    setPassword("");
    if (error || !data || !("totpURI" in data) || !data.totpURI) return setError(t.badPassword);
    setUri(data.totpURI);
    setBackup(data.backupCodes ?? []);
    setStep("verify");
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code: code.trim() });
    if (error) {
      setBusy(false);
      return setError(t.badCode);
    }
    await recordTwoFactorEnabled().catch(() => null);
    setBusy(false);
    toast.success(t.done);
    setStep("backup");
  };

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="mx-auto max-w-md">
      <div className={cn(panel, "p-5 md:p-6")}>
        <div className="flex items-center gap-2.5">
          <KeyRound className="size-5 text-lavender" />
          <h1 className="text-lg font-bold tracking-tight">{t.title}</h1>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{t.intro}</p>

        {error && (
          <p role="alert" className="mt-4 rounded-[6px] border border-red-400/30 bg-red-500/10 px-3 py-2 text-[13px] text-red-200">
            {error}
          </p>
        )}

        {step === "password" && (
          <form onSubmit={start} className="mt-5 space-y-3">
            <label className="block text-[12px] text-muted">
              {t.password}
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cn(field, "mt-1")} required autoFocus />
            </label>
            <AdminButton type="submit" tone="primary" busy={busy} className="w-full">
              {busy ? t.working : t.start}
            </AdminButton>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={verify} className="mt-5 space-y-4">
            <p className="text-[13px] text-muted">{t.scan}</p>
            {qr && (
              <div
                data-testid="totp-qr"
                role="img"
                aria-label="QR code"
                className="mx-auto w-[200px] rounded-[6px] bg-white p-2 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qr }}
              />
            )}
            <div className="rounded-[6px] border border-white/10 bg-[#070a22] p-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-2">{t.key}</p>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <code className={cn(num, "break-all text-[14px] text-foreground")} data-testid="totp-secret" data-secret={secret}>
                  {group(secret)}
                </code>
                <AdminButton type="button" onClick={copyKey} className="h-8 px-2.5">
                  {copied ? <Check /> : <Copy />} {copied ? t.copied : t.copy}
                </AdminButton>
              </div>
              <a href={uri} className="mt-2 inline-block text-[12.5px] text-lavender underline-offset-4 hover:underline">
                otpauth://…
              </a>
            </div>
            <label className="block text-[12px] text-muted">
              {t.code}
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={cn(field, num, "mt-1 tracking-[0.3em]")}
                required
                autoFocus
              />
            </label>
            <AdminButton type="submit" tone="primary" busy={busy} disabled={code.length !== 6} className="w-full">
              {busy ? t.working : t.verify}
            </AdminButton>
          </form>
        )}

        {step === "backup" && (
          <div className="mt-5 space-y-4">
            <div>
              <p className="text-[13px] font-semibold">{t.backupTitle}</p>
              <p className="mt-1 text-[12.5px] text-muted">{t.backupHint}</p>
            </div>
            <ol className={cn(num, "grid grid-cols-2 gap-1.5 rounded-[6px] border border-white/10 bg-[#070a22] p-3 text-[13px]")} data-testid="backup-codes">
              {backup.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
            <label className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-4 accent-[#c4b5fd]" />
              {t.saved}
            </label>
            <AdminButton
              tone="primary"
              disabled={!saved}
              className="w-full"
              onClick={() => {
                router.replace("/admin");
                router.refresh();
              }}
            >
              {a.nav.overview}
            </AdminButton>
          </div>
        )}
      </div>
    </div>
  );
}
