# Nestara — notes for Claude Code

@AGENTS.md

- Prototype with **no authentication** (by design). Don't add login/register/Supabase unless asked.
- All interactive state is client-side in `lib/store.ts` (Zustand). Demo data in `lib/data/`.
- UI strings go through `useI18n()` (`lib/i18n.tsx`) — add every new string to BOTH `en` and `az`.
- Visual language: deep navy + lavender/violet/orchid, `.glass`, `.card`, `.display`, `.eyebrow`, `.text-gradient`
  utilities in `app/globals.css`. Motion: use `Reveal` / `EASE` from `components/shared/reveal.tsx`.
- Images: `SmartImage` with Unsplash ids from `lib/images.ts` (falls back to a gradient if blocked).
- `preview/` re-bundles the same components with Vite into one HTML file; keep components free of Next-only APIs
  other than `next/link` and `next/navigation` (`usePathname`, `useRouter`), which are shimmed there.
- Verify with `npx tsc --noEmit` and `npm run build`.
