## (2027-01-01) — An agent's `style-guide` follows the file's choice (#5410, #4882)

Owner decision, 2026-12-31 (A): an agent's `style-guide` refuses tables Docs › Style guides leaves out, as `draw-specs` does.
`agentStyleGuide` in `main.ts` reads the catalog and the choice before `runStyleGuide` starts, so a refusal saves no version and
writes nothing. The answer holds the `style-guide-select` request that adds the tables. With no table, collection or type named,
the command draws the kept ones.

Trap: `style-guide-select`'s add keeps the selected tables in view and drops the others in view. A request with only the missing
table would lose the rest of the list, so the answer names the kept ones too, with `"view": null`.
