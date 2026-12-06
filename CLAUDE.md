# Nestara — notes for Claude Code

@AGENTS.md

- Real product: **Neon Postgres + Drizzle + Better Auth** (self-hosted, email/password). No Supabase, NextAuth,
  Clerk or hosted auth UIs. See README for env vars, migrate/seed and deploy.
- Dev, Preview and Production share ONE Neon database — local testing writes production data. Clean up test users.
- Reads: `lib/queries/*` (server-only). Writes: Server Actions in `lib/actions/*` — always Zod-validate,
  call `requireViewer()` first, authorize, and wrap in `run()` so a missing session returns `unauthorized`.
- Client: gate actions with `useRequireAuth()` (opens the single AuthPrompt) and await results with
  `useServerAction()`; keep UI instant with optimistic updates. `lib/store.tsx` is a per-request client cache
  (viewer, connection states, unread), seeded by the root layout — never a module singleton.
- Social tables point at `student_profile` (not `user`); demo students are profiles with `user_id = NULL`.
- Schema changes: edit `lib/db/app-schema.ts` → `npm run db:generate` → commit `drizzle/` → `npm run db:migrate`.
  Never `drizzle-kit push` to production. `lib/db/auth-schema.ts` is generated (`npm run auth:generate`).
- `proxy.ts` (not middleware.ts) guards /messages, /onboarding, /account; pages still call `requireUser()`.
- UI strings go through `useI18n()` (`lib/i18n.tsx`) — add every new string to BOTH `en` and `az`; use `fmt()` for `{vars}`.
- Visual language: deep navy + lavender/violet/orchid, `.glass`, `.card`, `.display`, `.eyebrow`, `.text-gradient`
  utilities in `app/globals.css`. Motion: use `Reveal` / `EASE` from `components/shared/reveal.tsx`.
- Images: `SmartImage` / `Avatar` with Unsplash ids from `lib/images.ts`; a missing id renders the gradient + initials.
- Never log or return password hashes, session tokens or secrets.
- Verify with `rm -f tsconfig.tsbuildinfo && npx tsc --noEmit --incremental false` (the incremental cache can
  hide errors) and `npm run build`.
