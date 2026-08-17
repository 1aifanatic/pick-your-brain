# Contributing to Pick Your Brain

First off — thank you. This is a small, deliberately simple codebase, which makes it a
good place to make your first open-source contribution. Bug reports, design critiques,
accessibility fixes, docs improvements and new features are all welcome.

There is no CLA, no ceremony, and no expectation that you finish what you start. If you
open a draft PR and get stuck, say so in the thread and someone will help.

## Ways to help that aren't code

- **Use it and report what breaks.** Run a real meeting on it and tell us what felt
  awkward. Genuinely the most valuable feedback there is.
- **Accessibility.** Keyboard traps, screen-reader gaps, contrast failures, motion that
  should respect `prefers-reduced-motion` — all high-value bugs.
- **Docs.** If something in the README sent you the wrong way, that's a bug in the README.

## Getting set up

You need Node 20+ and npm. You do **not** need any hosting or database account.

```bash
git clone https://github.com/1aifanatic/pick-your-brain.git
cd pick-your-brain
npm install
npm run dev
```

Open <http://localhost:3000>. With no database binding present, the app falls back to an
in-memory store (`src/lib/db/memRepo.ts`), so every feature works locally with zero
configuration. Data resets on restart — that's expected.

To exercise a room end to end, open three browser windows:

| Window | URL |
|---|---|
| Host | the `/r/CODE/host?h=…` URL you land on after clicking "Start a room" |
| Participant | `/r/CODE` |
| Big screen | `/r/CODE/screen` |

## Before you open a pull request

```bash
npx tsc --noEmit   # must pass — TypeScript is strict, and we keep it that way
npm run build      # must pass
npm test           # vitest
npm run lint       # eslint
```

Please keep PRs to the app itself — hosting and release configuration is managed
separately and isn't part of this repo.

A PR that fails type-check won't be merged, but pushing a WIP branch to get eyes on it
is fine — just mark it draft.

## House rules

These are the conventions the codebase already follows. Matching them keeps review short.

### The API contract lives in code, not prose

Any change to a request or response shape goes in **`src/lib/types.ts` first**. The
backend route handlers and the frontend components both import from it, so if those two
ever disagree, the types are the referee. Don't hand-roll a response shape in a route
handler.

### Database queries are always parameterized

No string interpolation of user values into SQL. Ever. Use bound parameters:

```ts
// yes
db.prepare("SELECT * FROM rooms WHERE code = ?").bind(code)

// no
db.prepare(`SELECT * FROM rooms WHERE code = '${code}'`)
```

### Host actions require the host token

Anything that mutates a room on behalf of the host must check the `x-host-token`
header against `rooms.host_token`. Auth is link-based; there are no accounts in v1.

### Schema changes go in two places

`db/schema.sql` **and** the idempotent bootstrap in the production repo
(`ensureBootstrapped()`), so an existing database self-heals on the next request. Adding
a column? Add the `CREATE TABLE` line and a guarded `ALTER TABLE`.

### Design floor

The UI has an intentional look and a few hard rules:

- **No emoji as UI icons.** Use [lucide-react](https://lucide.dev). Emoji are *reaction
  content* only — they belong in the storm, not in a button label. (lucide v1 dropped
  brand icons, which is why `src/components/GithubIcon.tsx` is a hand-rolled SVG.)
- **Design tokens, not raw hex.** Colours live in `src/app/globals.css` under
  `@theme inline`. Use `text-ink`, `bg-surface`, `border-border`, `text-primary` and
  friends — don't drop `#4f46e5` into a class.
- **Fonts are Fredoka (display) + Nunito (body).** `font-display` for headings.
- **No centered indigo-gradient hero, no gradient text, no gradient blobs.** The layout
  is asymmetric and block-based on purpose.
- **Design your empty states.** An empty room should look intentional, not broken.
- The emoji storm is the signature element. Keep it weird and fun.

### Real-time is polling

Participant and host views poll every 2s, the big screen every 1.5s, with optimistic UI
on upvotes. If you want to propose a push-based transport instead, open an issue to
discuss before building it — it's a welcome upgrade path but a big architectural change.

## Scope

Deliberately **out of scope for v1** (see `PRODUCT.md`): accounts and sign-in, a
moderation queue, live polls, payments, native apps/PWA, AI summaries, video or
screen-share, and SSO/enterprise admin.

If you feel strongly that one of these belongs, open an issue and make the case — the
line isn't sacred, but the default answer is "not yet, it would cost the product its
no-login simplicity."

## Commit and PR style

- Small, focused PRs review much faster than large ones.
- Write a plain-language PR description: what changed, why, and how you tested it.
- Screenshots or a screen recording for anything visual — this is a very visual app.
- Reference the issue you're closing (`Closes #12`).

## Reporting bugs

Open an issue with: what you did, what you expected, what happened, and which of the
three views (participant / host / big screen) you were in. Browser and OS help. If it's
a rendering bug, a screenshot is worth a thousand words.

## Security issues

Please don't open a public issue for a security vulnerability — see
[SECURITY.md](./SECURITY.md) for how to report it privately.

## Code of conduct

By participating you agree to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
Short version: be kind, assume good faith, and critique the code rather than the person.
