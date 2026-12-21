---
engine: minor
---
A new CLI command, `cli.ts score-consumption <design.md> <folder> [--json]` (#5163), checks a folder of a consumer's source for invented token names. It reads `var(--<root>-…)`, `var(--pds3-…)` and `{<root>.…}` references, scores them with `scoreConsumption`, names each invented token with its file and line and the closest real token when one is near, and exits 1 on any invented token (0 clean, 2 when the check could not run). It is a new public surface; the name is DRAFT until the owner approves it. `CONTRACT_VERSION`, the component contract and `EXECUTOR_REVISION` are unchanged.
