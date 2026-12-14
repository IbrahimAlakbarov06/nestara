# Nestara — Find Your People. Find Your Place.

A student social & accommodation platform: find roommates, meet students moving to the same city and find
study partners before you arrive. Browsing is public; connecting, messaging, joining groups and posting
need a free account.

**Live:** https://nestara-seven.vercel.app

## Stack
Next.js 16 (App Router, Server Actions, `proxy.ts`) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui-style
components (Radix) · Motion · Lenis · Sonner · Zustand (client cache only)

**Data & auth:** Neon Postgres (Frankfurt) · Drizzle ORM + drizzle-kit (SQL migrations in `drizzle/`) ·
Better Auth (self-hosted, email + password, DB sessions in httpOnly cookies, DB-backed rate limiting) · Zod
(shared client/server validation) · Hosted on Vercel (`fra1`).

## Environment variables
See `.env.example`. Locally they come from Vercel: `vercel link && vercel env pull .env.local`.

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | app runtime | Neon **pooled** connection |
| `DATABASE_URL_UNPOOLED` | `db:migrate`, `db:studio` | Neon **direct** connection (DDL) |
| `BETTER_AUTH_SECRET` | auth | `openssl rand -base64 32`, different per environment |
| `BETTER_AUTH_URL` | auth | `http://localhost:3000` locally, `https://nestara-seven.vercel.app` in production. Not set on Preview — derived from `VERCEL_URL` |
| `SMTP_USER` / `SMTP_PASSWORD` | password-reset emails | Gmail SMTP (smtp.gmail.com:465, TLS). `SMTP_USER` is the full Google account address; `SMTP_PASSWORD` an app password (spaces are stripped). Optional `SMTP_HOST` / `SMTP_PORT` |
| `RESEND_API_KEY` | password-reset emails | Optional; when set, Resend is used instead of SMTP. With neither, development prints emails (with the link) to the server console; production logs a configuration error and sends nothing |
| `EMAIL_FROM` | password-reset emails | Sender on a domain verified in Resend, e.g. `Nestara <hello@yourdomain.com>`. Default `Nestara <onboarding@resend.dev>` only delivers to your own Resend address |
| `BLOB_READ_WRITE_TOKEN` | profile photo uploads | Vercel Blob store (connect it to the project, then `vercel env pull`). e2e uses a local folder instead |
| `UNSPLASH_ACCESS_KEY` | `npm run geo:photos` only | Not needed at runtime |
| `TEST_DATABASE_URL` | `npm run test:e2e` only | In **`.env.test.local`** (not `.env.local`, which `vercel env pull` overwrites). A separate Neon branch |

The app fails fast with a readable list if one is missing (`lib/env.ts`).

> ⚠️ Development, Preview and Production currently share **one** Neon database. Anything you do locally
> (sign-ups, posts) lands in production data. Use a Neon branch for Development/Preview to separate them.

## Local setup
```bash
npm install
vercel link                  # once
vercel env pull .env.local   # DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_*
npm run db:migrate           # apply drizzle/*.sql
npm run dev                  # http://localhost:3000
```

## Scripts
| Script | What it does |
| --- | --- |
| `dev` / `build` / `start` | Next.js |
| `typecheck` | `tsc --noEmit` |
| `db:generate` | Generate a new SQL migration from `lib/db/*.ts` into `drizzle/` (commit it) |
| `db:migrate` | Apply pending migrations using `DATABASE_URL_UNPOOLED` |
| `db:studio` | Drizzle Studio |
| `auth:generate` | Regenerate `lib/db/auth-schema.ts` with the Better Auth CLI after changing auth plugins/fields (keep the 2-line header) |
| `test:e2e` | Playwright end-to-end tests (see below) |
| `test:smoke` | Read-only smoke test of the deployed site (default production; `SMOKE_URL=` for a preview). Never writes |
| `geo:photos` | Pick one Unsplash photo per city/country and write `lib/geo/photos.ts` (needs `UNSPLASH_ACCESS_KEY`; resumable within the 50 req/h demo limit) |
| `geo:check-photos` | Check every stored city/country photo URL answers 200 |

Never use `drizzle-kit push` against production — always generate + commit + migrate.

## End-to-end tests
```bash
echo 'TEST_DATABASE_URL="postgresql://…e2e branch…"' > .env.test.local   # once
npx playwright install chromium                                          # once
npm run test:e2e
```
- Builds into `.next-e2e` and starts on <http://localhost:3100>, so it never clashes with `npm run dev`.
  `E2E_REUSE_BUILD=1` reuses that build (only when no source changed); 60 s per test, 10 min per run
  (`E2E_GLOBAL_TIMEOUT_MIN=20` for the full suite). Never wait for `networkidle` (pollers keep the network busy):
  use `hydrated(page)` or a specific element. While fixing, run single specs:
  `npx playwright test tests/e2e/09-photo.spec.ts`.
- **Never touches production:** `tests/e2e/env.ts` refuses the production endpoint and any URL equal to
  `DATABASE_URL`. Every run **resets** the test branch (drops the schema, runs all migrations). There is no seed: every spec creates its own users and data.
- Emails are written to `.e2e-outbox/` and uploaded photos to `.e2e-blob/` (served by `/api/e2e-blob`, 404
  elsewhere) instead of Resend/SMTP and Vercel Blob; rate limits are off. Both switches
  (`E2E=1`) are ignored on Vercel.
- Specs: onboarding & visibility, mobile onboarding, gender, password reset, places/photos/dropdowns,
  study groups, console errors, profile photos, a 2-minute two-user stress test (`STRESS_MS`), city groups; `00-real-data` runs first on the empty database (empty states, no mock people or numbers).

## Deploy
Pushing to `main` auto-deploys on Vercel. Migrations are **not** run inside `next build` (a failed or
concurrent build must never half-apply DDL); run them before pushing a change that needs them:
```bash
npm run db:generate   # if the schema changed — commit drizzle/
npm run db:migrate
git push origin main
vercel inspect <deployment-url> --logs   # watch the build
```

## Structure
```
app/
  (pages)                 / · /explore · /roommates · /profile/[id] · /community · /about
  study-buddy             discover / my groups / partners (filters in the URL); new; [id] (group page); [id]/edit
  login, register         email + password auth (split layout)
  forgot-password, reset-password   password reset (Better Auth + Resend)
  onboarding, account     profile wizard (required basics + optional extras); edit profile, requests, password, delete
  messages                inbox (polls every ~4s)
  api/auth/[...all]       Better Auth handler
proxy.ts                  route guard: /messages, /onboarding, /account, /study-buddy/new need a session;
                          signed-in users without the basics go to /onboarding; signed-in users skip /login
components/
  auth/                   forms, fields + strength meter, AuthPrompt + useRequireAuth(), useServerAction(), banner
  profile/                onboarding wizard, account page, shared profile fields
  layout/ home/ students/ roommates/ study/ community/ messages/ about/ shared/ ui/
lib/
  db/                     drizzle client, auth-schema (generated), app-schema, schema entry
  auth.ts, auth-client.ts Better Auth server / browser
  session.ts              getSession(), requireUser()
  queries/                server-side reads (students, viewer state, community, study groups, inbox)
  actions/                Server Actions (Zod → requireMember/requireViewer → authorization → DB)
  validation/             shared Zod schemas (auth, profile, study)
  geo/                    countries, cities (EN/AZ, coordinates, universities), photos (generated) + lookups
  email/                  Resend sender + branded templates
  match.ts                roommate compatibility (real answers, no randomness)
  completeness.ts         profile-completeness meter
  ics.ts                  "Add to calendar" files
  store.tsx               per-request Zustand store: viewer, connection states, unread count
  data/content.ts         static product config (destinations, community groups, topics)
  i18n.tsx                EN / AZ dictionaries
drizzle/                  committed SQL migrations
scripts/                  fetch-city-images.ts, check-images.ts
tests/e2e/                Playwright specs + global setup (test branch reset)
```

## How it behaves
- **Accounts:** register with email + password + confirmation; the display name is derived from the email and
  editable in onboarding. Login errors are always the generic "Invalid email or password". Sign-up, sign-in,
  password change and account deletion are rate-limited (stored in Postgres so it works on serverless).
- **Onboarding:** two required steps (name, gender, home city/country, destination country/city, university,
  arrival month) and optional ones (photo, interests & bio, roommate preferences, study goals) with "Skip for now".
  A profile is listed in Explore as soon as the basics are saved; Roommates / Study partners also need that
  section. Without the basics, protected pages and social actions send you to `/onboarding`.
- **Places:** country → city → university comboboxes from `lib/geo` (44 countries, ~200 cities); anything
  missing can be typed. Covers: the city's photo → the country's → a gradient with the name — never another
  city's photo.
- **Password reset:** `/forgot-password` always gives the same answer (rate-limited); the emailed link works
  once for 1 hour and signs out every session. Emails go out in the user's UI language (`user.locale`).
- **Study groups:** create (owner), join / request (private), leave, capacity limit, sessions (viewer's time
  zone, .ics), members-only chat and meeting link; owner edits, manages sessions and members, transfers
  ownership or deletes.
- **Profile photo:** optional onboarding step and /account (change / remove). The browser crops a square and
  resizes it to 512 px; the server checks the real file type (magic bytes: JPEG/PNG/WebP), re-encodes it with
  sharp to a 512×512 WebP without EXIF/GPS, stores it in Vercel Blob (`lib/blob.ts`), saves the URL in
  `student_profile.photo` and deletes the previous file (also on account deletion).
- **Community:** one group per destination city (`community_group`, id = the `lib/geo` slug or `x-<city>-<country>`)
  plus "Moving Abroad 101". Saving a destination puts you in that city's group (`auto`) and moves you when it
  changes; groups joined by hand (`manual`) stay. The sidebar lists your city first, then cities by real member
  count (only groups with a member or a post), with search. Any signed-in member can read and post anywhere.
- **Live updates:** pollers use plain GET routes (`/api/inbox?since=`, `/api/groups/[id]/messages?since=`,
  `/api/unread`) through `usePoller` (`lib/use-poller.ts`): chained timeouts, one request in flight, abort on
  unmount, backoff on errors, paused while the tab is hidden. Never poll with Server Actions (they are queued and
  block clicks/navigation). /messages keeps the last 100 messages per conversation.
- **Guests** can browse everything. Connect / Message / Join / Like / Comment / Post open the auth prompt and
  return to the same page after signing up or logging in.
- **No mock data:** every person, count and match on the site is real. Public counters are hidden below 10
  (`publicCount` in `lib/queries/landing.ts`) instead of being padded; with no real profile to show, cards
  become illustrative (no name, photo or numbers). Destinations and the arrivals board fall back to dataset
  cities without numbers. Every list has an empty state.
- **Real users** must accept requests (navbar badge, `/account#requests`). Only accepted connections can message.
- Deleting an account removes the user, profile, connections, posts, likes, comments, memberships and their
  conversations.

## Later
Email verification and social login plug into `lib/auth.ts` (`emailVerification`, `socialProviders`).

## Design tokens
Defined in `app/globals.css` (`:root` + `@theme`): deep navy base `#05071a`, lavender `#c4b5fd`,
violet `#a78bfa`, purple `#8b5cf6`, orchid accent `#e879f9`. Display type: Plus Jakarta Sans 800; mono: JetBrains Mono.
