// Server-only module (also loaded by lib/auth.ts in the Better Auth CLI, so no "server-only" marker here).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { findUserByEmail, isMockUser } from "@/lib/mock-user";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

let smtp: Transporter | null | undefined;
/** Gmail SMTP over TLS (465). Created on first use; null when SMTP_USER / SMTP_PASSWORD are missing. */
function smtpTransport(): Transporter | null {
  if (smtp !== undefined) return smtp;
  smtp =
    env.SMTP_USER && env.SMTP_PASSWORD
      ? nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }, // whitespace already stripped (lib/env.ts)
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 20_000,
        })
      : null;
  return smtp;
}

/** Local e2e build only (never on Vercel): emails go to files the tests read. */
const outbox = process.env.E2E === "1" && !process.env.VERCEL ? process.env.E2E_OUTBOX : undefined;

/** A delivery error safe to log: provider error codes only, never addresses, links or tokens. */
export class EmailError extends Error {
  constructor(provider: string, code: string) {
    super(`${provider} rejected the email (${code})`);
    this.name = "EmailError";
  }
}

const codeOf = (e: unknown) => {
  const x = e as { code?: unknown; responseCode?: unknown; name?: unknown };
  return [x.code, x.responseCode].filter((v) => typeof v === "string" || typeof v === "number").join("/") || (typeof x.name === "string" ? x.name : "unknown");
};

/**
 * Send an email and wait for the provider's answer. Mock users (user.is_mock) are skipped silently.
 *  - e2e: written to E2E_OUTBOX/<to>.json
 *  - RESEND_API_KEY set: Resend
 *  - otherwise SMTP (SMTP_USER + SMTP_PASSWORD; Gmail on 465 by default)
 *  - neither: development prints the email to the console; production logs a configuration error
 * Throws EmailError (no addresses in the message) when the provider rejects it.
 */
export async function sendEmail(email: Email): Promise<void> {
  // Seeded mock accounts never receive mail (and the log never carries the address).
  if (isMockUser(await findUserByEmail(email.to))) {
    console.info("[email] skipped mock user");
    return;
  }
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    await writeFile(path.join(outbox, `${email.to.toLowerCase()}.json`), JSON.stringify({ ...email, sentAt: new Date().toISOString() }));
    return;
  }
  if (resend) {
    const { error } = await resend.emails.send({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, html: email.html, text: email.text });
    if (error) throw new EmailError("Resend", error.name);
    return;
  }
  const transport = smtpTransport();
  if (transport) {
    try {
      await transport.sendMail({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, html: email.html, text: email.text });
    } catch (e) {
      throw new EmailError("SMTP", codeOf(e));
    }
    return;
  }
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[email] No email provider is configured, so this email was not sent.\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
  } else {
    console.error("[email] No email provider configured (SMTP_USER/SMTP_PASSWORD or RESEND_API_KEY); email not sent.");
  }
}
