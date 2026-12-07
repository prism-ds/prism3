## (2026-12-07) — Seven load- and clock-sensitive checks made deterministic, and plugin-test declares its browser (#5030)

Batch #5030 plus #4914. Each fix removes a race or a wall-clock dependency from a check without changing what the check
proves. No engine, studio or plugin source changed: only suites, a test script and one gate declaration.

### What each fix does

- **#4914, `test:chrome` section 32's flick.** The drawer reads a flick's speed from `PointerEvent.timeStamp` over a
  100 ms window. The check drove the gesture with `page.mouse`, so each move got its timestamp when it arrived. On a
  loaded machine the moves fell outside the window and the release counted as no flick. The flick's press, 8 moves and
  release are now dispatched on the handle in one bounded `page.evaluate`, each with its `timeStamp` set 8 ms after the
  last. The first attempt used CDP `Input.dispatchMouseEvent`'s own `timestamp`. It fixed the flake, but CI's
  `lint-chrome-bounds` (#4342, #4649) and the #4647 CDP-domain self-check keep raw CDP input out of `test-chrome.mjs`,
  so it was replaced.
- **#4069, `test.ts`'s #3843 arm.** The late reader slept a fixed second. Under load, `npx tsx` took longer than that to
  start, so the reader kept up and all 4000 lines arrived. Each child now writes a marker once its writes are issued,
  and the reader reads nothing before the marker, so the reader is late by construction. After the marker, `old` runs
  only synchronous code to its exit, so nothing it queued can flush. The wait is bounded at 120 s.
- **#5118, `verify.ts plugin-test`.** The gate declares `chromiumPrecondition`, because `test-agent-bridge.ts` launches
  Chromium. On a machine with no browser it now gets the #935 preflight guidance rather than a FAIL. The cost is that
  its non-browser cases are skipped there too, and a skip still isn't a pass. Splitting the suite would need a new CI
  step.
- **#4816, `test:plays-the-data`.** The Compare arm counted transitions still running when it read, after Replay. Under
  load, a short transition could finish before the read. The suite now logs `transitionstart` from just before the
  press, and waits, bounded, until each side has one. A transition cancelled before it starts never fires
  `transitionstart`, so it doesn't count. The Motion-edit and reduced-fade reads had the same race and use the same
  helper. A first attempt used `transitionrun` and dropped cancelled transitions by target and property. That marked
  the reduced fades' new transitions cancelled, because the old transition's cancel can arrive after the new one's run.
  It failed 7 checks on a correct tree and was discarded.
- **#4438, `test:verdict`'s #2281 arm.** The page clock is pinned at midday on a fixed day, as #3537 did for
  `test:chrome`. A run from an earlier day shows its date, so a run that crossed midnight broke the bare-time head.
- **#4429, `test-install-chromium.sh`.** The stall stand-in started its lock holder inside the 2 s bound, so a slow
  interpreter start let `timeout` kill it first. `run` now starts the holder, and waits for its lock, before the subject
  runs. Attempt 1 never checks the lock, so a holder that is already there is the world a stalled attempt 1 leaves.

- **#5142, `test-docs-route.ts` (found by this lane's own verify).** `get` used Node's keep-alive agent. The site build
  is a `spawnSync`, which blocks the server too. When the build outlasted the 5 s keep-alive timeout, the server closed
  the pooled socket as the next GET went out on it, and the suite died with ECONNRESET (2 of 4 runs here). Requests now
  open a fresh connection each (`agent: false`).

### Closed without a change

- **#3827.** #3843's `printListing` already fixed it. `lint-schema-classification.ts` run 6 at a time, twice, passed
  12 of 12 (the issue measured 4 of 6 failing).
- **#2849.** #4254 removed the `title-floor-16` chip, so the click sequence it describes no longer exists. The stall
  shape it may have shared is #2629's.

### Measured, not fixed

- **#4924.** Two `check:live-css-accept` dry runs under load agreed key for key (332 live, 99 drawn by no page). The
  rule that varied between CI and a local run didn't vary here, so it isn't named yet.
- **#4523.** The same two dry runs took 22 and 28 minutes on a loaded 4-core container, with no stall. They cover only
  the three suites the dry run names, not the whole accept.
- **#3687.** The stall is inside "performing click action", which is #2629's no-frame stall. It is left for that
  redesign.
