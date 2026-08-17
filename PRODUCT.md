# Pick Your Brain

A free, real-time Q&A board for team meetings and AMAs: the audience scans a code,
asks questions, and upvotes and reacts with emoji; everything appears live on the big
screen for the host to answer. No app, no login.

## Sources

No external URLs were provided by the user. Design references and the resolved design
system are the only sources:

- **Kahoot!** — design reference. Taken: the playful, energetic big-screen presence,
  oversized type, and game-show "alive" feeling.
- **Slido** — design + functional reference. Taken: the clarity of Q&A + upvote mechanics
  and the host/big-screen vs. audience split. Left its skin (corporate, dry, dull).
- **Mentimeter** — design reference. Taken: the polish of live interaction transitions.
- **ui-ux-pro-max `--design-system`** — resolved palette, typography, spacing, motion
  posture. Persisted at `design-system/pick-your-brain/MASTER.md` (style: Vibrant &
  Block-based).

## Who it's for

A team lead who runs recurring all-hands, AMAs, or team meetings and today takes questions
in the Zoom/Meet chat or a shared doc — where they get ignored, arrive out of order, and
are dominated by the loudest people in the room.

## Job to be done

Collect and surface my team's questions live during a meeting so the best ones rise to the
top and I can answer them in front of everyone — without anyone needing an account.

## Core entities

- **Room** — a Q&A space for one meeting (or a recurring series), identified by a short
  code and join link, owned by a host secret link. State: live, paused, or archived.
- **Host** — the person who created the room and drives the big-screen view; reads and
  answers questions. Identified by possession of the host URL (no account in v1).
- **Participant** — an audience member who joins a room via QR code or link; asks questions
  and reacts. Anonymous by default, optional nickname.
- **Question** — text a participant submits to a room; carries an upvote count, reactions,
  a timestamp, and a status (open / starred / answered).
- **Upvote** — a participant's single +1 on a question; drives board ordering.
- **Reaction** — an emoji burst (clap, heart, laugh, …) attached to a question or fired
  into the room; rendered as floating storms on the big screen.
- **Big-screen view** — the fullscreen, projected board the host runs live: shows top /
  featured questions and the reaction storms.

## Core flows

1. **First impression (signed out):** land on the homepage → see a "Start a room" CTA and a
   live animated preview of the big-screen board in action.
2. **Host opens a room:** create a room → receive a room code + QR + join link → open the
   fullscreen big-screen view.
3. **Participant joins & asks:** scan QR / open link → type a question (optional nickname)
   → send → the question lands on the board in real time.
4. **Reactions shape the board:** participants upvote and fire emoji reactions → the board
   re-sorts live and emoji storms float across the big screen.
5. **Answer & archive:** host reads the top question, marks it answered, moves on; after the
   meeting the room keeps a simple archive of the Q&A.

## Out of scope

Load-bearing — this is what keeps a solo build finishable:

- **No accounts or sign-in**, host or participant. v1 is link/key-based: the host URL is the
  admin credential, the join URL/QR is the participant credential.
- **No moderation / approval queue** (explicit user choice — trusted internal teams).
- **No live polls** (not selected).
- **No payments or billing** — completely free.
- **No native mobile app or PWA install prompts** — web only; the participant view is
  mobile-first in the browser.
- No AI question clustering / summaries, no video or screen sharing, no SSO or enterprise
  admin console.

## Data layer

Rooms, questions, upvotes and reactions persist in a SQLite database behind a small
`Repo` interface, so the storage engine is swappable. Live delivery to the big screen is
poll-based in v1, with a push transport (SSE at minimum) as the upgrade path if
sub-second emoji-storm fan-out is needed. Auth in v1 is link/secret-based — no accounts.
Reason: persistent server state plus real-time fan-out is the whole product.

## Delivery surfaces

Web only in v1:

- **Host big-screen view** — desktop, fullscreen projection.
- **Participant join view** — mobile-first browser (the device people scan with).

Live: web. Planned (not in v1): PWA install, native apps.

## Monetization

Completely free. A paid tier is deferred and explicitly reserved for: branded / white-label
rooms, larger room capacity, and cross-team analytics. None of these ship in v1, so the free
product is not accidentally giving away the future revenue surface.

## Look and feel

**Reference products:** Kahoot! (playful big-screen energy, oversized type), Slido (Q&A +
upvote clarity — function, not its dull corporate skin), Mentimeter (live-interaction polish).
**Anti-references:** dry corporate poll tools (plain Slido, Zoom Q&A) and dense enterprise
dashboards — must not feel like work software.
**Style:** Vibrant & Block-based (one of the 84 named styles, resolved via ui-ux-pro-max).
**Dials:** variance 7 · motion 8 · density 3.
**Signature element:** emoji reaction storms raining across the big screen as the audience
reacts — the one thing a person could describe to a friend.
**Design system:** `design-system/pick-your-brain/MASTER.md`
(Indigo `#4F46E5` + energetic orange `#EA580C` duotone on a soft indigo background; Fredoka
headings + Nunito body. The indigo+orange duotone intentionally avoids the lazy
indigo→violet→pink default.)

## Retention

Hosts reuse a permanent room link for recurring meetings (weekly all-hands, AMAs); each room
keeps a simple archive of past Q&A. The product earns the next meeting by being genuinely
useful and fun. **Off-limits:** manufactured urgency, fake streaks, guilt/nag mechanics — see
`references/ANTI-SLOP.md` in scaffold-app.

## Launch angle

"The free Q&A board that turns boring all-hands into a conversation — scan, ask, react, your
question's on the big screen."

## Proof

The big-screen live board: a featured question with a rising upvote count, and emoji reaction
storms floating across it. This is the centerpiece the launch video is built around.
