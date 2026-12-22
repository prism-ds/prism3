## (2026-12-22) — One published version names one surface, against the base (#3978, #5520, #4512)

**What changed.** `lint-contract-version.ts` held only `CONTRACT_VERSION` to the number at the base. It now holds `COMPONENT_CONTRACT_VERSION` and `COMPONENT_SCHEMA_VERSION` the same way, and fails if a row `schema/format-history.json` held at the base was rewritten or removed. No new gate: the base ladder, the increment rule and the CI step are the ones #2334 and #4106 built.

**This defect reached `main`.** Two PRs that raise a number from the same base write the identical line, so git merges them with no conflict. Replayed over the 29 squashes that moved one of these baselines since `format-history.json` began, the gate passes 28 and fails one: #5517's, which added three Field message props to the component contract at 5.5.0, the number its parent already had. Later raises have moved past it, so nothing on `main` needs renumbering.

**What a diff cannot show.**
- The component diff is restated coarsely on purpose. A name gone is MAJOR, a name added MINOR, any attribute PATCH. `component-contract.ts` classes some attributes higher (a prop that becomes required is MAJOR) and its `--accept` enforces that. A level here is never above the one there, so the two gates cannot demand different numbers.
- The queue cases in `lint-push-base.ts` each have a control read against `origin/main`, which passes. That is the reading that let the collision through.
- `lint-format-history.ts` still allows a branch to rewrite its own newest row before it merges; the base does not hold that row, so this gate doesn't see it.
- The refusal's own steps put the base's baseline back before the raise. Without that, `--accept` has nothing to record after a clean merge or a plain revert and refuses the raised number. `lint-push-base.ts` makes both cases, plus a number taken on `main`, and runs the steps as printed.
