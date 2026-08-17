## What does this change?

<!-- Plain language: what changed and why. Link the issue: Closes #123 -->

## How did you test it?

<!-- Which of the three views did you walk through? Host / participant / big screen -->

## Screenshots

<!-- Required for anything visual. A short screen recording is even better. -->

## Checklist

- [ ] `npx tsc --noEmit` passes
- [ ] `npm run build` passes
- [ ] `npm test` passes
- [ ] API shape changes (if any) went into `src/lib/types.ts` first
- [ ] Any new database queries are parameterized
- [ ] Schema changes are in **both** `db/schema.sql` and `ensureBootstrapped()`
- [ ] No emoji used as UI icons; colours use design tokens, not raw hex
