# Security Policy

## Reporting a vulnerability

Please **do not open a public GitHub issue** for security vulnerabilities.

Report privately by either:

- Opening a [private security advisory](https://github.com/1aifanatic/pick-your-brain/security/advisories/new) (preferred), or
- Emailing **naveen.aifanatic@gmail.com** with `[SECURITY]` in the subject.

Please include: what the issue is, the steps to reproduce it, and what an attacker
could achieve with it. A proof of concept helps a lot.

You can expect an acknowledgement within a few days. Please give a reasonable window
to ship a fix before disclosing publicly. There's no bug bounty — this is a free
hobby project — but you'll be credited in the fix unless you'd rather not be.

## The security model, up front

Pick Your Brain has **no accounts**. A room's host link is its only credential: the
`?h=` token in the host URL *is* the password. This is a deliberate v1 trade-off for a
no-login product, and it has known consequences:

- Anyone holding a host link has full control of that room. The host dashboard masks
  the token on screen so the page is safe to screen-share, but the URL itself is not.
- A host token cannot currently be rotated. If one leaks, the room should be abandoned.
- Lose the host link on a device with no local storage and the room is unrecoverable.

Reports pointing out the above are already known and documented here, so they aren't
treated as vulnerabilities. Reports of anything that **escapes** this model very much
are, for example:

- Controlling or mutating a room **without** its host token
- Reading or guessing another room's host token
- SQL injection, or any way to reach data across rooms
- Stored or reflected XSS via question text, nicknames or room titles
- De-anonymising the author of an anonymous question

## What we store

Rooms, questions, upvotes and ephemeral reactions, in a SQLite database. Questions are
anonymous by design — no identity is stored against them. Upvote de-duplication uses a
random client ID generated in the browser and kept in `localStorage`; it is not tied to
a person and is not an identifier we can trace back to anyone.

## Supported versions

This project ships from `main`. Fixes land there and reach the hosted instance from
there; there are no long-lived release branches to backport to.
