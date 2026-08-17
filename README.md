<div align="center">

# Pick Your Brain

**Free, no-login live Q&A for team meetings and AMAs.**

Your team scans a QR code, asks anonymous questions, upvotes the ones that matter
and fires emoji reactions — everything lands live on a big screen you project.

### [→ Try it free at pickyourbrain.aifanatic.pro](https://pickyourbrain.aifanatic.pro)

No account. No setup. No catch.

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](https://www.typescriptlang.org)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

</div>

---

## The hosted app is free — and always will be

You do **not** need to clone or build anything to use Pick Your Brain. The public
instance is live and free for anyone:

### **<https://pickyourbrain.aifanatic.pro>**

Click **Start a room**, put the QR code on the projector, and you're running.
This repo exists so you can read the code, trust it, and improve it.

## How it works

1. **Put the code on screen.** One click gives you a QR code and a join link.
   Your team scans it from their phone — nothing to install, no account to make.
2. **They ask & react.** Anonymous questions pour in. People upvote the ones they
   care about and fire emoji reactions that storm across the big screen.
3. **You answer live.** Star the question you're taking and it jumps to the top,
   big and readable. Mark it answered, move on. The whole room follows along.

### Three views, one room

| Route | Who opens it | What it does |
|---|---|---|
| `/r/[code]` | Participants | Ask, upvote, react, filter to "my questions" |
| `/r/[code]/screen` | The projector | Big-screen board, spotlight mode, emoji storm, expandable QR |
| `/r/[code]/host?h=…` | The host | Queue control, star/answer, reveal switch, exports |

### Features

- **Anonymous questions** with client-deduped upvoting (no accounts, no tracking logins)
- **Emoji reaction storms** with real physics — gravity, wall bounces, cursor-reactive drift
- **Big-screen reveal switch** — let every question through, or hold a curtain and reveal one at a time
- **Spotlight mode** — the starred question takes the whole screen in huge type
- **Presenter keyboard shortcuts** — `J`/`K` navigate, `S` star, `A` answer, `R` reveal next, `?` cheat sheet
- **Scheduled rooms** — open a room up to 30 days early to collect questions before the event
- **Exports** — one-click Markdown Q&A summary for Slack/Notion, plus a styled PDF report
- **Host link recovery** — rooms you host are remembered in this browser, with an `.ics` calendar export carrying the host link

## Tech stack

- **[Next.js 16](https://nextjs.org)** (App Router, React 19) + TypeScript in strict mode
- **[Tailwind CSS v4](https://tailwindcss.com)** — CSS-first config, tokens in `src/app/globals.css`
- **[lucide-react](https://lucide.dev)** for icons, **[nanoid](https://github.com/ai/nanoid)** for IDs
- **SQLite** for storage, behind a small `Repo` interface (`src/lib/db/`)

Real-time is **polling**, not websockets — 2s for participant/host, 1.5s for the big
screen, with optimistic UI on upvotes. It's honest about being v1; a push-based
transport is the documented upgrade path.

## Run it locally

```bash
git clone https://github.com/1aifanatic/pick-your-brain.git
cd pick-your-brain
npm install
npm run dev
```

Open <http://localhost:3000>. **No database or account setup is needed for local dev** —
with no database binding present the app transparently falls back to an in-memory
repository (`src/lib/db/memRepo.ts`), so every feature works offline. Data resets when
you restart the server.

```bash
npm run dev        # local dev (in-memory storage)
npm run build      # type-check + production build
npm test           # vitest
npx tsc --noEmit   # type-check only
npm run lint       # eslint
```

## Project layout

```
src/app/
  page.tsx              homepage (hero, sandbox, open-source band)
  r/[code]/             participant view
  r/[code]/screen/      big-screen view — signature emoji storm
  r/[code]/host/        host control (?h= hostToken)
  api/rooms/...         route handlers (create, state, question, upvote,
                        status, reaction, reveal)
src/components/         QuestionCard, EmojiStorm, ReactionBar, QrPanel, …
src/lib/
  types.ts              SHARED API contract — backend + frontend both import it
  db/                   Repo interface + a production repo + memRepo (dev)
db/schema.sql           database schema
```

## Security model, stated plainly

There are no accounts. **A room's host link is its only credential** — the `?h=` token
in the URL is the password. That means:

- Anyone with the host link can control the room. Don't screen-share the raw URL
  (the host dashboard masks it for exactly this reason).
- Lose the link on a device with no local storage and the room is unrecoverable.
- There is currently no way to rotate a leaked host token.

Questions are anonymous by design — no IPs or identities are stored against them.
Found a security issue? See [SECURITY.md](./SECURITY.md).

## Contributing

**Contributions are genuinely welcome — this is a small, friendly codebase and a good
place to make your first open-source pull request.** Bug reports, design critiques,
accessibility fixes and new features are all fair game.

Read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started, and check the
[good first issues](https://github.com/1aifanatic/pick-your-brain/labels/good%20first%20issue).

If the project is useful to you, a ⭐ genuinely helps other people find it.

## License

[MIT](./LICENSE) — use it, fork it, ship it commercially. No strings.
