## (2026-12-31) — Five approved PRs that change the Figma writer land as one (#3038, #6653, #6139, #6260, #6294)

**What changed.** #7067, #7083, #7090, #7092 and #6965 land together, on one `EXECUTOR_REVISION`. Each was approved alone, and each raises that number, so landing them one at a time would have meant a new number and a full CI run for each. Their own entries say what each one does and why.

**Settled by hand.** In `write-components.ts`, `during` is #7090's, which gives a build its own watch, and `asked` is #7092's, which says which style write a wait is for. `main.ts` keeps both sides' imports. No PR's reach entry names a set, so the shared one is empty.

**One new test.** #7090, #7092 and #6965 each keep a different kind of edit, and they share the record a build leaves and the watch a run keeps. `test-edits-together.ts` makes all three on one set, and all three on a single variant, then updates it three times.
