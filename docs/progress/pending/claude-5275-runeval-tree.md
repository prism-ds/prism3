## (2026-12-21) — runEval reads CSS-spelled pairs against the tree (#5275)

**What changed.** `runEval` (`packages/engine/eval-run.ts`) now passes its `tree` to both `scoreContractCompliance` calls, per task and aggregate, as `score_consumption` already did (#5088). Without it a pair side written as `var(--prism-…)` stayed unresolved in a consumption-eval run while the same pair resolved over MCP.

**Held by.** Two arms in `packages/engine/test.ts`, one per call, so dropping either argument fails by name. The expected side is authored CSS spellings, not the tree's own CSS names.

**Not affected.** Only the test suite imports the harness, so no committed score or artifact moves. No paid eval was run.
