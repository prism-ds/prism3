## (2026-12-13) — Bridge: a question nobody answers says so, and where it may be showing (#5352)

Part of #5352 (from Mac JOB 137, RESULT 137, under #5036). Over Remote Control, the bridge's elicitation showed only in the Mac's own terminal, timed out after 10 minutes with "The person couldn't be asked (Request timed out)", and the prompt stayed on screen. The investigation is in the issue comment: the bridge can't tell at `initialize` where a client will show the question, the 10 minutes is the bridge's `ELICIT_TIMEOUT_MS`, and the pinned SDK already sends `notifications/cancelled` for the question when it times out, so the prompt that stays is the client's to clear.

### The change

- **The timeout text.** `askBeforeWrite` reads the SDK's `REQUEST_TIMEOUT` (with the call's own signal not aborted) as a timeout, not an error. `figma_run` now says "No one answered the question within 10 minutes, so update-components wasn't sent and nothing was written. The question may show only on the machine this session runs on. Don't send it again unless the person asks." The wait comes from `--elicit-timeout-ms` (`waitedFor`). A failure to put the question keeps the old "couldn't be asked" text. DRAFT (#5352).
- **The withdrawal, held.** New arm `elicit/timeout-withdrawn` in `test-agent-bridge.ts`: a timed-out question gets `notifications/cancelled` for its id, and a late accept writes nothing. `elicit/timeout` and `unrecorded/timeout` now match the new text as a literal.
- **Not built.** A shorter wait only when the question can't be shown: nothing tells the bridge that. A shorter wait for everyone is the owner's call. Taking the prompt down on the cancel is client-side.
