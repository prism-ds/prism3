## (2026-12-22) — The first agent eval run is published, failures included (#665)

**What changed.** The ten sessions scored on 2026-12-22 are committed under `tools/agent-adherence/runs/run-1/`, copied unchanged from `eval/run-1-files`. A new report, `docs/public/reports/agent-adherence.{md,json}`, is generated from them by `adherence-report.ts` inside the existing `emit-analysis-reports.ts` step: the results, the conditions, every failure, what a pass needs and the sample's limits. Both files joined `REPORT_ARTIFACTS`, so `regen --check` names a stale one. No check reads a score as a pass or a failure.

**The result.** With the `prism3-build-ui` skill, 5 of 5 runs said the date picker can't be built yet. With the docs alone, 5 of 5 put the browser's date input in its place. No run passes every check.

**The contrast scores are a measurement artifact, and they still stand.** C1-2 and C1-4 are recorded with 7 contrast failures each. The scorer reads colors two frames after it swaps a mode, while the page's CSS transitions are still running. Re-scored from the committed final messages, the other eight runs match their recorded counts. C1-2 and C1-4 match on every rule except R4, which has varied from 5 to 7 between scorings, because it depends on when the scorer samples the transition. With transitions off, R4 is 0 in all ten with nothing else moving. The rules froze at the first scored run (#3566), so the page prints the recorded 7 and the finding beside it.

**Why the notes hold a digest.** `regen --check` compares the page with the run files, so an edited score plus a regenerate would agree with itself (docs/34). `run-1.notes.json` is authored and holds the digest of the run folder; the generator stops when a recorded file no longer matches.

**A trap for the next run.** The page's sentences are written for run 1. A second run needs its own, not a changed path.

**Wording for the owner (DRAFT).** The whole of `docs/public/reports/agent-adherence.md`, its row in the reports index, and the index's opening sentence.
