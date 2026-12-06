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

The app fails fast with a readable list if one is missing (`lib/env.ts`).

> ⚠️ Development, Preview and Production currently share **one** Neon database. Anything you do locally
> (sign-ups, posts, seeding) lands in production data. Use a Neon branch for Development/Preview to separate them.

## Local setup
```bash
npm install
vercel link                  # once
vercel env pull .env.local   # DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_*
npm run db:migrate           # apply drizzle/*.sql
npm run db:seed              # demo students, study groups, posts (idempotent)
npm run dev                  # http://localhost:3000
```

## Scripts
| Script | What it does |
| --- | --- |
| `dev` / `build` / `start` | Next.js |
| `typecheck` | `tsc --noEmit` |
| `db:generate` | Generate a new SQL migration from `lib/db/*.ts` into `drizzle/` (commit it) |
| `db:migrate` | Apply pending migrations using `DATABASE_URL_UNPOOLED` |
| `db:seed` | Insert demo data from `lib/data/seed/*` — safe to re-run, never touches real users |
| `db:studio` | Drizzle Studio |
| `auth:generate` | Regenerate `lib/db/auth-schema.ts` with the Better Auth CLI after changing auth plugins |

Never use `drizzle-kit push` against production — always generate + commit + migrate.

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
  (pages)                 / · /explore · /roommates · /profile/[id] · /study-buddy · /community · /about
  login, register         email + password auth (split layout)
  onboarding, account     profile wizard; edit profile, requests, password, delete account
  messages                inbox (polls every ~4s)
  api/auth/[...all]       Better Auth handler
proxy.ts                  route guard: /messages, /onboarding, /account need a session; signed-in users skip /login
components/
  auth/                   forms, fields + strength meter, AuthPrompt + useRequireAuth(), useServerAction(), banner
  profile/                onboarding wizard, account page, shared profile fields
  layout/ home/ students/ roommates/ study/ community/ messages/ about/ shared/ ui/
lib/
  db/                     drizzle client, auth-schema (generated), app-schema, schema entry
  auth.ts, auth-client.ts Better Auth server / browser
  session.ts              getSession(), requireUser()
  queries/                server-side reads (students, viewer state, community, groups, inbox)
  actions/                Server Actions (Zod → requireViewer → authorization → DB)
  validation/             shared Zod schemas (auth, profile)
  store.tsx               per-request Zustand store: viewer, connection states, unread count
  data/content.ts         static product config (destinations, community groups, topics)
  data/seed/              demo data used only by scripts/seed.ts
  i18n.tsx                EN / AZ dictionaries
drizzle/                  committed SQL migrations
scripts/seed.ts           idempotent demo seed
```

## How it behaves
- **Accounts:** register with email + password + confirmation; the display name is derived from the email and
  editable in onboarding. Login errors are always the generic "Invalid email or password". Sign-up, sign-in,
  password change and account deletion are rate-limited (stored in Postgres so it works on serverless).
- **Guests** can browse everything. Connect / Message / Join / Like / Comment / Post open the auth prompt and
  return to the same page after signing up or logging in.
- **Demo students** (seeded profiles without an account) accept connection requests after ~3 seconds and
  reply to messages — implemented without timers: the accept happens on the next read, and replies are stored
  with a slightly future timestamp that polling reveals.
- **Real users** must accept requests (navbar badge, `/account#requests`). Only accepted connections can message.
- Deleting an account removes the user, profile, connections, posts, likes, comments, memberships and their
  conversations.

## Later
Email verification, password reset and social login plug into `lib/auth.ts` (`emailVerification`,
`sendResetPassword`, `socialProviders`) — the forms have marked spots for the extra links/buttons.

## Design tokens
Defined in `app/globals.css` (`:root` + `@theme`): deep navy base `#05071a`, lavender `#c4b5fd`,
violet `#a78bfa`, purple `#8b5cf6`, orchid accent `#e879f9`. Display type: Plus Jakarta Sans 800; mono: JetBrains Mono.
