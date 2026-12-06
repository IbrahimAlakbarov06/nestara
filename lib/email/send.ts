// Server-only module (also loaded by lib/auth.ts in the Better Auth CLI, so no "server-only" marker here).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { env } from "@/lib/env";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/** Local e2e build only (never on Vercel): emails go to files the tests read. */
const outbox = process.env.E2E === "1" && !process.env.VERCEL ? process.env.E2E_OUTBOX : undefined;

/**
 * Send an email with Resend.
 *  - e2e: written to E2E_OUTBOX/<to>.json
 *  - no RESEND_API_KEY in development: printed to the server console (incl. links)
 *  - no RESEND_API_KEY in production: logged as a configuration error, nothing is sent
 * Throws only when Resend itself rejects the email.
 */
export async function sendEmail(email: Email): Promise<void> {
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    await writeFile(path.join(outbox, `${email.to.toLowerCase()}.json`), JSON.stringify({ ...email, sentAt: new Date().toISOString() }));
    return;
  }
  if (!resend) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`\n[email] RESEND_API_KEY is not set, so this email was not sent.\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    } else {
      console.error("[email] RESEND_API_KEY is not set; email not sent.");
    }
    return;
  }
  const { error } = await resend.emails.send({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, html: email.html, text: email.text });
  if (error) throw new Error(`Resend: ${error.name}: ${error.message}`);
}
