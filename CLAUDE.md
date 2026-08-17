# Pick Your Brain — CLAUDE.md

## What this is
Free, no-login live Q&A for team meetings & AMAs. Audience scans a QR code, asks
anonymous questions, upvotes and fires emoji reactions; everything lands live on a
big-screen view the host projects. Fun and interactive. See `PRODUCT.md` for the brief.

## Stack
- Next.js 16 (App Router, React 19) + TypeScript (strict)
- SQLite storage behind the `Repo` interface (`DB` binding)
- Tailwind CSS v4 (CSS-first config, tokens in `src/app/globals.css` via `@theme inline`)

> Hosting and release details are intentionally NOT in this repo. They live in
> `DEPLOY.md` and `STATE.md`, which are gitignored and stay on the maintainer's
> machine. Never reintroduce hosting/deployment specifics into tracked files.
- Icons: `lucide-react` (NEVER emoji as UI icons — emojis are reaction content only)
- IDs: `nanoid` (`src/lib/ids.ts` → `newRoomCode`, `newId`, `newToken`)

## Layout
```
src/app/
  page.tsx                 homepage (asymmetric hero + LiveBoardPreview)
  layout.tsx               fonts (Fredoka + Nunito), metadata
  globals.css              design tokens (Vibrant & Block-based: indigo + orange)
  r/[code]/                participant view (RoomView)
  r/[code]/screen/         big-screen view (ScreenView) — signature emoji storm
  r/[code]/host/           host control (HostView, ?h= hostToken)
  api/rooms/...            7 route handlers (create, state, question, upvote, status,
                           reaction, reveal)
src/components/            QuestionCard, EmojiStorm (signature), ReactionBar, QrPanel,
                           LiveBoardPreview, RoomView, HostView, ScreenView
src/lib/
  types.ts                 SHARED API contract — backend + frontend both import
  client.ts                useClientId(), api() fetch wrapper
  ids.ts, cn.ts
  db/                      Repo interface + d1Repo (prod) + memRepo (dev) + getRepo()
db/schema.sql              database schema (mirrored in src/lib/db/schema.ts)
design-system/pick-your-brain/MASTER.md   resolved design system (ui-ux-pro-max)
```

## Conventions
- **Contract is code, not prose.** Any change to request/response shapes goes in
  `src/lib/types.ts` first; backend and frontend must match it.
- **Real-time = polling** (participant/host 2s, screen 1.5s). Optimistic UI for upvote.
- **Database queries are always parameterized.** No string interpolation of user values.
- **Auth = link-based.** Host actions require `x-host-token` header == `rooms.host_token`.
  No accounts in v1.
- **Anti-slop floor** (see `references/ANTI-SLOP.md` in the scaffold-app skill): no
  centered indigo-gradient hero, no gradient text/blobs, no emoji-as-icon, pair Fredoka +
  Nunito, one signature element (emoji storm), designed empty states.

## Commands
```bash
npm run dev       # local (in-memory repo)
npm run build     # type-check + build
npm test          # vitest (add tests here)
npx tsc --noEmit  # type-check only
# release/hosting commands: see the gitignored DEPLOY.md
```

## Out of scope for v1 (per PRODUCT.md)
accounts/sign-in, moderation queue, live polls, payments, native/PWA, AI summaries,
video/screen-share, SSO/enterprise admin.
