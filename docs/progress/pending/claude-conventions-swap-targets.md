## (2026-12-20) — Conventions reference projects with the shell's swap target (#5577 N2)

`emit-figma-conventions.ts` called `figmaAnatomySet(def)` with no swap target, while the shell (plugin, `component-specs.ts`, `lint-component-renames.ts`) projects with `{ swapTarget: 'placeholder' }`. Without a target the projector drops every icon swap, so `figma-conventions.json` omitted `↳ swap leading icon` (and its siblings) in 21 sets and listed Card number field's `card mark` before `leading icon`, where the shell lists `leading icon` first. An agent reading the reference could not see the property it had to set.

The emitter now passes the same nomination and the reference was regenerated through `regen.ts`. The change is confined to `docs/public/reference/figma-conventions.json`: no def changed, so no `EXECUTOR_REVISION` move, no contract name moved, and no change note applies. The independent gate for this class (authored `figmaProperties` names must appear in the artifact) is audit PR 2 and follows after this merges.

- Fix @ review CHANGES: the emitter now takes its swap target from `ICON_PLACEHOLDER` (`icon/placeholder`), not a second literal; `figma-conventions.json` regenerated (25 rows). `test-as-built-ledger.ts` §9 reads the file against the plugin's own `SWAP_TARGET`.
