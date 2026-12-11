## (2026-12-03) — Agents read the plugin's Activity themselves (#4875)

Owner decision of 2026-12-03, A and B. An agent driving the plugin through the bridge kept asking the owner to paste the Activity drawer. `activity` (#3309) already returned the drawer's runs, but no agent was told it exists, and it left out what the drawer draws.

### A: agents are pointed at it (wording owner-approved 2026-12-03)

One line added to `BRIDGE_INSTRUCTIONS` (and so to the `prism3-bridge` skill, which carries the note verbatim), a sentence in `figma_status`'s description, and a bullet in `prism3-rebind` §3: after a run the owner started from the panel, or when they mention Activity or a result, run `activity` instead of asking them to paste it. The note stays well under its 1,200-character cap.

### B: `activity` returns what the drawer shows, from the drawer's own source

- **Causes and publish.** The log records a write's verdict from the very message the panel's host session reduces into the drawer's row, so it now keeps that message's `causes` and `publish` instead of dropping them. #3326's strip stays for every other envelope (`forAgent`); the owner reversed it for this command only.
- **Update file's steps.** The panel already posts the run's `activity-note`; it now carries the steps from `runReading()`, the reading the drawer draws the run from (`activitySteps`), each with state, words, lines, causes and publish. The note is now posted after the run is marked done, so a step the run never reached reads `skip`, as the drawer shows it, not `wait`. A build of several sets carries its run's causes the same way.
- **Runs in progress.** The drawer's running-row reading (`liveOf`, the bar row's `phaseOf`, the owned-by-Update check) moved out of `mountActivity` into pure exported functions (`liveReading`, `phaseReading`, `runningRows`), which the drawer now calls. The panel posts `runningRows(activityReading())` as `activity-running` each time it changes (deduplicated, on the drawer's own topics), and `activity` returns it as `running`, beside `runs`: a run in progress has no seq and no verdict yet, so it is not a run in the `since` sense.

### Tests

`test-activity-parity.ts` (new, 12 checks) holds each field the drawer draws against hand-typed literals, through the code each side reads it with: the panel's parse and reducer for a verdict, `activitySteps` for Update file's steps, `runningRows` for runs in progress, then the log. `test-build-verdict.mjs`'s `#4875` arm drives the built panel: the running row's phase and progress as drawn and as posted, then each text the ended run's row draws, read from the DOM and from the posted note. Its `#4875 stopped` case runs Theme then To add, fails Theme, and holds the posted note's steps by hand: To add reads `skip`, no step reads `running` or `wait`, and nothing is left running. Posting the note before the run is marked done fails it by name (review should-fix). `test-agent-bridge.ts` holds the new guidance sentence by hand (`instructions/activity`, `instructions/status-activity`).

### Left as it was

- A style guide's failed-tables count (`OpReading.failed`, which turns a "⚠" verdict into a failure) is the panel's own and is not in the row; the failed tables are in its `lines`. Owner decision 2026-12-03: left out for now. Runs in progress stay a separate `running` list (also owner-decided).
- C (flagging new panel runs in `figma_status`) and #3386 are out of scope; Activity stays in plugin memory only.
