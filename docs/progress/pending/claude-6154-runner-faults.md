## (2026-12-23) — The gate runners are tested for reporting a pass over a failure (#6154)

**What was missing.** Review 5 on #5976 changed one line at a time in `verify.ts`, `run-suites.ts` and the `CLAUDE.md` freshness hook, and five changes that make a failure read as a pass left every check green. None is a live bug. Each now fails a check by name:

- `verify.ts` reading an exit of 1 as PASS: self-check arms for exits 0, 1 and 2, with and without `advisory`, and a real process that exits 3. Only the time-out and signal outcomes had arms.
- `verify.ts` accepting a prefix of a gate id, then running no gates and printing "every SELECTED gate passed": the selection moved into `selectGates`, which the run and the self-check both call. `verdictOf` also refuses a table with no rows, so no future selection bug can end that way.
- `run-suites.ts` dropping a suite's defect: the #4197 fixture app in `test.ts` was empty, so nothing reached the loop that runs suites. It now runs one that exits 1 and one below its floor, each beside a healthy suite.
- the freshness hook calling your own edit stale, and never comparing a `CLAUDE.md` that `main` deleted: two assertions on arm M1 and a new arm, GONE, in `tools/claude-md-freshness/mutations.sh`.

**One behavior change.** `verify.ts` refuses a flag it does not know, before anything runs. `npx tsx verify.ts --help` used to start the full run.

**Trap.** The fixture suites are run through `npx tsx`, and in a temporary directory with no `node_modules` npx would fetch `tsx` from the registry. The app links this repo's `node_modules`, so it uses the installed copy.

**Not covered.** `fold.ts` and `fold-stamps.ts`: the one test that runs the real fold skips on a shallow checkout, as the issue says.

No emitted token moves. `docs/public/reference/commands.json` gains the usage line added to `verify.ts`'s header. No engine version change: under `packages/engine/` only the test and its arm registry moved.
