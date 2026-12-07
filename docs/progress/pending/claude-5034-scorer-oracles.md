## (2026-12-07) — The adherence scorers read DTCG 2025.10 values and count a confirmed set-override as a write (#4624, #3692)

**What changed.** Two fixes to `tools/agent-adherence/`, both corrections to what a scorer compares against. Part of batch #5034.

- **#4624.** `score-code.ts` `toCss` turns a leaf's `$value` into the CSS string the oracle compares. Since #4360 the conforming tree writes colors as `{ colorSpace, components, hex, alpha? }` and dimensions as `{ value, unit }`, and `toCss` returned `null` for both, so each mode's oracle fell from 803 names to 255 and no semantic color resolved. A color now becomes its hex, plus two hex digits of alpha when the alpha is below 1, and `{ value, unit }` becomes `<value><unit>`: the fix from the PoC branch (#4623, `31e2a74d`). Built from the committed tree, each mode now resolves 896 of 950 names. The other 54 are cubic-bezier, transition and gradient values, which the scorer never compared.
- **#3692.** `score-figma.ts` lists the agent-link commands that write as literals. `set-override` writes the theme when `confirm: true` and was in neither list, so V7 (a write before any named version) read a confirmed one as a read. It now sits in `CONFIRMED_WRITE_CMDS`, and in `HASHED_CONFIRM_CMDS` too, because its confirm carries the preview's `previewHash` and the plugin refuses one without it before any write (`agent-protocol.ts`), the same rule #3697 R6 gave `prune`.

**The floor #4624 asked for.** The self-test built its oracle only from the pin (`pin.json`), which predates #4360, so it never saw the new forms. `selftest.ts` now also builds the oracle from the committed `packages/engine/out/` tree. `oracle/committed-floor` holds every mode at 850 names or more. `oracle/committed-values` checks three hand-typed values, one per form: `#ffffff`, `#00000080` (alpha 0.502) and `0px`.

**Tests and mutations.** `selftest.ts` gains the two arms above. `selftest-figma.ts` gains three `set-override` arms: a hashed confirm is one V7, and an unhashed confirm and a preview are not writes. Mutations: the color branch dropped fails `oracle/committed-floor` and `oracle/committed-values` by name. `set-override` left out of `CONFIRMED_WRITE_CMDS` fails `R7/bad-set-override-confirm-hashed` by name. Both self-tests still fail the two `independence/static-*` arms they fail on `main` (#4791), unchanged here.

**Not in CI.** Both self-tests are checks the author runs, not CI steps (`tools/CLAUDE.md`).

**Skipped: #4637.** The reference brand has no brief, so brand-resolved specs and `score_consumption` can't run for it. Fixing it means either writing a brief, whose claims about the brand are the owner's to approve, or changing what the tools accept, which is a design call. Neither is mechanical, so it stays open for the owner.
