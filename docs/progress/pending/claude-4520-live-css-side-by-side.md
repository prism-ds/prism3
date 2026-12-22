## (2026-12-22) — The live-css accept check runs its three suites side by side (#4520)

**What changed.** `lint-live-css.mjs --accept` starts its browser suites together instead of one after another. It waits
for all of them, then judges each in the list's order: the same refusals, in the same words. A rule's witness still
names the first suite in the list that drew it, whichever finished first.

**What the log says.** The suites share one log, so each error line starts with its suite's name, and the line printed as a
suite ends says how it ended and which are still running. Every suite that failed is named before the check exits.

**Why.** Over the last 15 green runs (2026-12-22) this one step took a median 748 s of the `surfaces` job's 1057 s, on a
runner with four CPUs. Each suite already serves on a port of its own and writes a file of its own. `surfaces` was close
enough behind `chrome` that speeding up chrome alone would have saved about a minute a run. #4520 has the measurement.

**What a failure costs now.** A suite that fails no longer stops the ones after it, so a red run takes as long as its
slowest suite. A real `--accept`, which also rides `test:chrome`, starts four browsers at once.
