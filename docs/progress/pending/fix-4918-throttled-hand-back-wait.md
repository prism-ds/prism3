## (2026-12-17) — Tighten the throttled hand-back wait bound (#4918)

`apps/plugin/test-run-progress.ts`'s `throttle/update` arm bounded the total wait of the throttled update
(`4 × work + 3 min`), and missed the mutation recorded in #4916: an extra 2 minutes on each hand-back
taken while the run is already throttled. Under the minute-aligned clock the update reads as throttled
only at its last hand-back, so no wait ever took that path.

### Change (test only)

- `throttled` now records each wait's length and returns `longest`; the new arm `#4918 throttle/update-wait`
  bounds every wait of the throttled update to one whole minute (60 s, hand-typed), not only their sum.
- The new arm `#4918 throttle/hand-back` drives `handBack` over its own injected clock (`HandBackClock`)
  with the same minute-aligned timer model: two late hand-backs (about 30 s, then 60 s) make it read as
  throttled, then 15 s of work (the throttled stretch's cap, hand-typed) lets a hand-back through. That
  hand-back, taken while already throttled, must wait at most one whole minute (60 s, hand-typed).
- Registered the new `#4918` arm in `packages/engine/test-arms/` with `lint-test-arms.ts --accept`.

### Verified by mutation

- `pace.ts`: `clock.wait((ms ?? 0) + (now ? 120_000 : 0))` (an extra 2 minutes on each hand-back taken
  while already throttled) now fails `#4918 throttle/hand-back` by name: `waited 165 s of 3 waits;
  throttled true`, exit 1, where the earlier arms stay green.
- Without the mutation: `npx tsx apps/plugin/test-run-progress.ts` passes, 77 assertions executed.
- Not run: the full `npm run verify` gate list (this session did not run `npm ci`); the test gate
  `lint-test-arms.ts` was run directly and is clean.
