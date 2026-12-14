# Nestara — notes for Claude Code

@AGENTS.md

- Real product: **Neon Postgres + Drizzle + Better Auth** (self-hosted, email/password). No Supabase, NextAuth,
  Clerk or hosted auth UIs. See README for env vars, migrate/seed, e2e and deploy.
- Dev, Preview and Production share ONE Neon database — local testing writes production data. Clean up test users.
  Automated tests use the separate Neon branch in `.env.test.local` (`TEST_DATABASE_URL`) and never production.
- Env vars (all in README + `.env.example`, validated in `lib/env.ts`): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
  `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SMTP_USER`/`SMTP_PASSWORD` (Gmail SMTP; `RESEND_API_KEY` instead when
  set; with neither, dev prints emails to the console; logs carry provider codes only, never addresses),
  `EMAIL_FROM`, `BLOB_READ_WRITE_TOKEN` (photo uploads), `UNSPLASH_ACCESS_KEY` (only `npm run geo:photos`).
- Reads: `lib/queries/*` (server-only). Writes: Server Actions in `lib/actions/*` — always Zod-validate,
  call `requireMember()` (signed in + required basics; `requireViewer()` only for profile/onboarding/account)
  first, authorize, and wrap in `run()` so a missing session returns `unauthorized` / missing basics `onboarding`.
- Action success data is never `null` (`ok(true)` when there's nothing to return): `useServerAction()` returns
  null for failure. Field errors come back as `fieldErrors` — forms that need them read the raw result.
- Client: gate actions with `useRequireAuth()` (opens the single AuthPrompt) and await results with
  `useServerAction()`; keep UI instant with optimistic updates, and only refresh from the server after the
  action has answered. `lib/store.tsx` is a per-request client cache (viewer, connection states, unread),
  seeded by the root layout — never a module singleton.
- Social tables point at `student_profile` (not `user`). There is no mock data: never hardcode people, avatars,
  counts, prices or scores in the UI. Public counters go through `publicCount()` (hidden below 10); without real
  people show the illustrative card (`ProfileTeaser` with `null`); every list needs an empty state.
- Profiles are listed once `basics_completed_at` is set (required basics); optional extras only affect the
  Roommates / Study partners lists and the completeness meter (`lib/completeness.ts`).
- Places: store the English name from `lib/geo` (or the user's free text); show `cityLabel()`/`countryLabel()`.
  Covers go through `CityCover` (city photo → country photo → gradient). Never fall back to another city's photo.
- Community: city groups in `community_group` / `community_membership` (`lib/queries/community.ts`); call
  `syncCityGroup()` in every transaction that saves a destination. "general" has no row.
- Polling: GET routes + `usePoller()` only, never Server Actions or `router.refresh()` on a timer. In correlated
  subqueries write outer columns as `sql.raw('"table"."column"')` (Drizzle renders bare names there).
- Study groups: `host_id` is the owner (also a member with role "owner"). Group chats are `conversation.type =
  'group'` without participant rows — access is checked through active membership.
- Schema changes: edit `lib/db/app-schema.ts` → `npm run db:generate` → commit `drizzle/` → `npm run db:migrate`.
  Never `drizzle-kit push` to production. The live build reads the shared DB, so only additive migrations go in
  before a deploy; drop columns after the code that stops reading them is live. `lib/db/auth-schema.ts` is
  generated (`npm run auth:generate`; keep its 2-line header).
- `proxy.ts` (not middleware.ts) guards /messages, /onboarding, /account, /study-buddy/new and sends signed-in
  users without the basics to /onboarding; pages still call `requireUser()` and check `viewer.basics`.
- UI strings go through `useI18n()` (`lib/i18n.tsx`) — add every new string to BOTH `en` and `az`; use `fmt()` for `{vars}`.
- Visual language: deep navy + lavender/violet/orchid, `.glass`, `.card`, `.display`, `.eyebrow`, `.text-gradient`
  utilities in `app/globals.css`. Motion: use `Reveal` / `EASE` from `components/shared/reveal.tsx`.
- Overlays: Lenis ignores `[data-lenis-prevent]`, Radix popper content, listboxes, dialogs and `[cmdk-list]`;
  add `data-lenis-prevent` to any new scrollable overlay. Keep all `@radix-ui/*` packages on one release
  (duplicated `dismissable-layer` breaks popovers inside dialogs). Long lists: `Combobox`; months: `MonthYearPicker`.
- Profile photos: `uploadPhoto` / `removePhoto` (`lib/actions/photo.ts`) → `lib/photo.ts` (magic-byte sniff, sharp →
  512×512 WebP, metadata stripped) → `lib/blob.ts`. e2e stores them in `E2E_BLOB_DIR`, never the real Blob store.
- Images: `SmartImage` / `Avatar` with Unsplash ids (`lib/images.ts`, city/country photos in `lib/geo/photos.ts`
  with attribution); a missing id renders the gradient + initials.
- Never log or return password hashes, session tokens or secrets.
- Verify with `rm -f tsconfig.tsbuildinfo && npx tsc --noEmit --incremental false` (the incremental cache can
  hide errors), `npm run build` and `npm run test:e2e` (all specs must pass before a change is done).
