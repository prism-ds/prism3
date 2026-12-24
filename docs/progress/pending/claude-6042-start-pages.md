## (2026-12-23) — The start pages agree with each other and say search the log, not read it (#6042, #5987, #5407)

**What changed.** `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, the lane card and `.claude/commands/review-pr.md` contradicted each other, and the first two sent engine newcomers to read the progress log and the pending folder: about two million tokens. They now say to search both for your issue number, file or component.

Corrected against the code and the repository's settings:
- who runs what: every page points at `CLAUDE.md` principle 4, and no page says to run the whole list locally;
- the merge queue is on, so "until the setting is on" is gone;
- the fold has a workflow, started by hand and needing `FOLD_TOKEN` (#5987);
- contract bumps are common, not rare, and `lint-contract-version.ts` is what catches two PRs taking one number (#5987);
- the engine's CLI runs in a clone with nothing installed, but `mcp-test.ts` and `regen.ts` do not. Both were run in one to check;
- the labels: `priority:P0` to `P3`, `needs-decision` and `held` are in use, and the ranking is #2382. The page no longer states how many labels exist;
- the gate reference counts four statements of the gate list, not five, and `docs/43` marks the region that left `CLAUDE.md` (#5407).

**New in the lane card.** A table of gate ids for each kind of change, the command for one test file, and the hook that runs `regen.ts --check` before an agent's push. A test in `packages/engine/test.ts` holds the table to the ids in `verify.ts`, so a renamed gate can't leave the card pointing at nothing.

**Trap.** The table is a starting set, not a promise that nothing else applies. CI on the exact head stays the arbiter.

No emitted token moves and no engine version change.
