## (2026-12-03) — PoC arm 1 scorecard re-recorded at b4310d4c: Figma geometry and source-mode ejection now pass

Every arm 1 row of `tools/poc-scorecard/` was re-recorded on a clean tree at `poc/arm-1`'s head `b4310d4c`, which carries main's stroke-in-layout executor (#4845), the re-captured Figma geometry record (#4861), the ejection fixes (#4819, #4821) and the tokens README faces (#4860). The card is in `docs/poc/arm-1-journal.md`. Records stay uncommitted, as the tool's README says. Compared with the last card (#4651 at `43f713ac`, with its Figma row from #4623 at `bd2366b0`), row by row:

- **KPI 2, geometry against Figma:** FAIL, 122 of 809 comparisons in 4 findings → **809 comparisons, code equal to Figma to 0.01px**.
- **Ejection, source mode:** FAIL, 5 references back into the repo → **0** (#4819). Count (b) is 48 occurrences of 3 `@prism3` names.
- **Ejection, package mode:** 0 references, unchanged. Count (b) went from 19 to 20 occurrences of 3 names.
- **KPI 3, keyboard:** 448 → 492 checks, from #4821's forced-state step.
- **KPI 1, CLI:** from scratch 18.5s → 17.7s, update 3.4s → 3.7s. That is timing noise: the commands, hand edits, fixes and errors are the same (5/0/0/0 and 2/1/0/0).
- **Unchanged:** token parity 1,926 and 1,822 bindings, API parity 57 props, API mismatches against Figma 4, geometry between the forms 360, axe 960, accessibility tree 1,852, right to left 810, one edit 16 readings.
- **Still not measured:** `kpi1-agent`, which waits on D2 (plan item 5). Arm 2 has no records yet.
