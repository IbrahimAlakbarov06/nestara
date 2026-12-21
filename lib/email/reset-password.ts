import type { Email } from "./send";

type Locale = "en" | "az";

const COPY: Record<Locale, { subject: string; preheader: string; hi: string; body: string; button: string; expires: string; ignore: string; fallback: string; footer: string }> = {
  en: {
    subject: "Reset your Nestara password",
    preheader: "Use this link within 1 hour to choose a new password.",
    hi: "Hi {name},",
    body: "We got a request to reset the password for your Nestara account. Click the button below to choose a new one.",
    button: "Choose a new password",
    expires: "This link works once and expires in 1 hour. After you reset your password, you'll be signed out on all other devices.",
    ignore: "If you didn't ask for this, you can ignore this email. Your password won't change.",
    fallback: "Button not working? Copy this link into your browser:",
    footer: "Nestara · Find your people. Find your place.",
  },
  az: {
    subject: "Nestara şifrəni yenilə",
    preheader: "Yeni şifrə seçmək üçün bu linkdən 1 saat ərzində istifadə et.",
    hi: "Salam, {name}!",
    body: "Nestara hesabının şifrəsini yeniləmək üçün sorğu aldıq. Yeni şifrə seçmək üçün aşağıdakı düyməyə kliklə.",
    button: "Yeni şifrə seç",
    expires: "Bu link yalnız bir dəfə işləyir və 1 saat sonra etibarsız olur. Şifrəni yenilədikdən sonra digər cihazlardakı hesablardan çıxış ediləcək.",
    ignore: "Bu sorğunu sən göndərməmisənsə, bu məktuba əhəmiyyət vermə. Şifrən dəyişməyəcək.",
    fallback: "Düymə işləmir? Bu linki brauzerə kopyala:",
    footer: "Nestara · İnsanlarını tap. Yerini tap.",
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Branded password-reset email (dark navy + lavender), HTML + plain text, EN or AZ. */
export function resetPasswordEmail({ to, name, url, locale }: { to: string; name: string; url: string; locale?: string | null }): Email {
  const l: Locale = locale === "az" ? "az" : "en";
  const c = COPY[l];
  const first = (name.trim().split(/\s+/)[0] || (l === "az" ? "dost" : "there")).slice(0, 40);
  const hi = c.hi.replace("{name}", first);
  const u = esc(url);
  // PNG, because email clients don't render SVG; served from the same origin as the reset link.
  const logo = esc(`${new URL(url).origin}/brand/logo-email.png`);

  const html = `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(c.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#05071a;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#05071a;">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
    <tr><td style="padding:0 8px 24px;font-family:Helvetica,Arial,sans-serif;font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#f5f3ff;">
      <img src="${logo}" alt="Nestara" height="36" style="display:block;height:36px;width:auto;border:0;">
    </td></tr>
    <tr><td style="background:#0e1232;border:1px solid #262b5c;border-radius:24px;padding:36px 32px;font-family:Helvetica,Arial,sans-serif;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#a78bfa;">&#10022; ${l === "az" ? "Şifrəni yenilə" : "Password reset"}</p>
      <h1 style="margin:0 0 20px;font-size:26px;line-height:1.2;letter-spacing:-0.6px;color:#f5f3ff;">${esc(hi)}</h1>
      <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#b8b6d9;">${esc(c.body)}</p>
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:#c4b5fd;background-image:linear-gradient(135deg,#a78bfa,#c4b5fd 55%,#e879f9);">
        <a href="${u}" target="_blank" style="display:inline-block;padding:15px 30px;font-size:15px;font-weight:700;color:#0b0d2a;text-decoration:none;border-radius:999px;">${esc(c.button)} &rarr;</a>
      </td></tr></table>
      <p style="margin:28px 0 0;font-size:13px;line-height:1.6;color:#8d8bb5;">${esc(c.expires)}</p>
      <p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#8d8bb5;">${esc(c.ignore)}</p>
      <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid #262b5c;font-size:12px;line-height:1.6;color:#6f6d99;">${esc(c.fallback)}<br><a href="${u}" style="color:#c4b5fd;word-break:break-all;">${u}</a></p>
    </td></tr>
    <tr><td style="padding:20px 8px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#6f6d99;">${esc(c.footer)}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [hi, "", c.body, "", `${c.button}:`, url, "", c.expires, c.ignore, "", c.footer].join("\n");
  return { to, subject: c.subject, html, text };
}
