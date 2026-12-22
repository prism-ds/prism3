## (2026-12-21) — A test holds the "10 minutes" form of the unanswered-question text (#5363)

**What changed.** Test only; the text is unchanged. The bridge under test waits 4 seconds for an answer, so its timeout arms reach only the seconds form of `waitedFor`. `test-agent-bridge.ts` now also calls `waitedFor` and `overwriteRefusal` directly, with the bridge's default wait (`ELICIT_TIMEOUT_MS`), and compares the answer with the whole sentence typed in the test, and one minute with "1 minute".

**Why not run a bridge at the default.** It would take ten minutes. The two functions are pure and exported, and `elicit/timeout` already holds the path from a real timeout to the answer.

**Left alone.** `waitedFor(400)` still says "0 seconds", which needs an `--elicit-timeout-ms` under half a second.
