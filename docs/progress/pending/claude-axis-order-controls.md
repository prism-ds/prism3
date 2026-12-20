## (2026-12-20) — Checkbox, Radio and Switch control list their axes in the shell's order (#5577)

**What changed.** The three control atoms declared `variants` as `size, selection, status` while `figmaProperties.variantAxes` (the order Figma lists them) is `selection, size, status`. The defs now declare `variants` in the shell's order, and `regen` carried it into `out/components/{checkbox,radio,switch}-control.md`, `components.ai.json` and `component-comparison.json`. This is audit PR 3 (finding N5) of #5577.

**Direction, from evidence.** The shell's order is the one placed Figma sets already carry, and Update never reorders properties (Q5476.5 A), so it must not move. `out/figma/**` is byte-identical after regen; only the docs and `.ai.json` projection changed. Nothing else read the `variants` key order for these three defs: `EXECUTOR_REVISION`, `component-surface.json`, `component-axes.json` and `token-contract.json` do not move.

**Proof.** Swapping `selection` and `size` back in one def fails the gate named in the PR's Ready comment.
