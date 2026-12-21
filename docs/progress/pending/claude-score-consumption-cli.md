## (2026-12-21) — `score-consumption`: the token check on a consumer's own source folder (#5163)

`npx tsx packages/engine/cli.ts score-consumption <design.md> <folder> [--json]` reads the token references in a folder of source and scores them with `scoreConsumption`, which `eval.ts` still owns and this change does not touch. It names each invented token with its place (`file:line`) and the closest real token when the scorer has one within `suggestionBound`, and exits 1 on any invented token so a script can gate on it (0 clean, 2 the check could not run). `--json` prints the scorer's own result, `canonical` and `suggestions` included.

What it reads, and what it leaves alone, is the decision a later reader will want: `var(--<root>-…)`, `var(--pds3-…)` and `{<root>.…}`. A custom property with another prefix is the consumer's own, and a declaration is not a use, so neither counts. The cost is that a name with no prefix at all (`var(--color-primary)`) is not seen; the report states which prefixes it read, so a clean result is not read as more than it is.

Scope per owner decision Q-C B (#5034, 2026-12-20): wording plus this CLI check; no redirect list in `.ai.json`, no edit hook. The command name `score-consumption` and every string in `score-consumption.ts` are DRAFT until the owner approves them on the PR. A new CLI command is a public surface; `CONTRACT_VERSION`, the component contract and `EXECUTOR_REVISION` do not move.

The test arms type their expectations from the fixture files they write, not from the module. Mutation: drop the `var(…)` branch of the pattern in `scanSource`; the `var()` arm and the exit-code arm of `engine-test` fail by name.
