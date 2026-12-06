import { z } from "zod";

/**
 * Shared client + server auth validation.
 * Messages are error *codes* (keys of `t.auth.errors`) so the UI can translate them (EN / AZ).
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt-compatible upper bound

export type AuthErrorCode =
  | "emailRequired"
  | "emailInvalid"
  | "passwordRequired"
  | "passwordLength"
  | "passwordLetterNumber"
  | "confirmRequired"
  | "confirmMismatch";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: "emailRequired" satisfies AuthErrorCode })
  .pipe(z.email({ error: "emailInvalid" satisfies AuthErrorCode }));

export const newPasswordSchema = z
  .string()
  .min(1, { error: "passwordRequired" satisfies AuthErrorCode })
  .min(PASSWORD_MIN, { error: "passwordLength" satisfies AuthErrorCode })
  .max(PASSWORD_MAX, { error: "passwordLength" satisfies AuthErrorCode })
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), { error: "passwordLetterNumber" satisfies AuthErrorCode });

export const registerSchema = z
  .object({
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, { error: "confirmRequired" satisfies AuthErrorCode }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "confirmMismatch" satisfies AuthErrorCode,
  });

/** Password reset form: same rules as registration. */
export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, { error: "confirmRequired" satisfies AuthErrorCode }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "confirmMismatch" satisfies AuthErrorCode,
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

/** What the server checks on /sign-up/email (the confirm field never leaves the browser). */
export const signUpServerSchema = z.object({ email: emailSchema, password: newPasswordSchema });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "passwordRequired" satisfies AuthErrorCode }),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;

/** 0 = empty, 1 = weak, 2 = okay, 3 = strong */
export function passwordStrength(p: string): 0 | 1 | 2 | 3 {
  if (!p) return 0;
  let score = 0;
  if (p.length >= PASSWORD_MIN) score++;
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) score++;
  if (p.length >= 12 && (/[^A-Za-z0-9]/.test(p) || (/[a-z]/.test(p) && /[A-Z]/.test(p)))) score++;
  return Math.max(1, score) as 1 | 2 | 3;
}

/** "aylin.k@uni.edu" → "Aylin K" — Better Auth needs a name; the user can change it in onboarding. */
export function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const words = local
    .replace(/\+.*$/, "")
    .split(/[._\-\d]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase());
  return (words.join(" ") || "New student").slice(0, 60);
}

/** Only same-origin relative paths — prevents open redirects via ?next=. */
export function safeNext(next: string | null | undefined, fallback = "/explore"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/^\/api\//.test(next)) return fallback;
  return next;
}
