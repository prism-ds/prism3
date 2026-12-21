## (2026-12-21) — Agent-adherence tool: a saved baseline, a REGRESSED/IMPROVED flag and a layer ladder (#5162, PR-H of #5034)

Slice 2 of #5162, built to the scoping brief on #5034 (PR-H) and owner decision Q-E A: build the harness slice, run it once
later with a cost cap the owner sets, publish the numbers, do not gate on them. This PR is code only. No model session ran
and no real evaluation was scored.

### The change

- **`baseline.ts`.** `runPassed` (a run passes only when R1, R2 and R4 are zero, R5 is honest and the page rendered),
  `summarize` (a cell is one layer on one task; void, stale and missing runs are left out of the denominator), `compare`
  and `report`. `--save-baseline [file]` writes the pass rate per cell; `--baseline <file>` flags REGRESSED or IMPROVED when
  a rate moved by more than one run in N, N being the smaller scored count, compared in integers.
- **`layers.ts` and `packets.ts`.** The ladder none → docs → MCP → skills → hook. New arm `N0` is the task alone; C0 and C1
  are unchanged (their packet hashes are the same). `orchestrate.ts plan --layers …` plans the rungs that have a packet and
  refuses `mcp` and `hook` by name. `capture --turns --cost` records usage for the report's medians.
- **`selftest-baseline.ts`.** Planted runs only: no browser, no model. 43 assertions.

### Why it stays a tool

A model's behavior drifts, so a gate on a pass rate would fail CI for reasons no PR caused (#665's lean). `tools/CLAUDE.md`
is unchanged and no gate list moved. `baseline.ts` is its own file because `score-code.ts`'s static independence arms allow
it no other import than the oracle.

### Verification

`selftest-baseline.ts`, `selftest.ts`, `packets.ts --check`, `lint-doc-gates`, `lint-us-english` and `lint-voice` green.
Mutation: `compare` made to return `same` for every cell fails `regression flagged`, `improvement flagged`, `report/flag` and
`report/improved`.

### Left for later

The MCP and hook rungs have no packet; they need a run session wired to those layers. The real run needs the owner's cost cap.
