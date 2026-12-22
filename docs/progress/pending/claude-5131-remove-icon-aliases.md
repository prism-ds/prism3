## (2026-12-21) — The 23 deprecated icon names are removed (#5131)

**What changed.** The old names from the role rename (#5123) stop resolving, by owner decision of 2026-12-21, in the same breaking release as the switch glyph removal (#5564). `ICON_ALIASES`, `resolveIconName`, `currentIconNames`, `effectiveIcons` (which only added the alias step to `withIconFallbacks`) and the `FPO-default-icon` exception in `theme-schema.json` are gone, and the component contract records no `aliases`. `COMPONENT_CONTRACT_VERSION` is 7.0.0. The migration note with all 23 names is the change note.

**An old name is refused, never ignored.** `REMOVED_ICON_NAMES` (`icon-set.ts`) pairs each old name with its successor and resolves nothing. It is read only to write the refusal: for a brand's `map` keys, `map` values and `glyphs` keys, for a def's `glyph`, `swapDefault` and nested `swaps`, and in the schema message for `FPO-default-icon`, the one old name outside the icon-name shape. The wording is DRAFT.

**The silent path this closes.** The plugin's `materializerFor` falls back to default levers when `brandTheme` fails, then applies the stored `icons` block. So refusing in `brandTheme` alone would have let Update file rebuild a file whose stored brand uses an old name with default density, weights and hover fills, and say nothing. `applyIconMap` therefore refuses such a block itself, and each set is refused with the successor named.

**A brand can't use an old name for an icon of its own.** `map: { show: eye }` with its own `eye` art is refused. It was refused before too, by another rule. The reason to keep it: Update file reads `icon/eye` as the old Prism3 icon and renames it.

**What did not change.** Update file: `component-renames.ts` keeps its 17 `value` and 6 `drop` entries, because a file may still hold the old components. The update test now covers all 23. No executor file changed, and `EXECUTOR_REVISION` did not move.

**Traps for whoever re-verifies.** `classifyContract` still classes an alias removed, retargeted or added, though no def has one: the removal itself is read against a baseline that had them, and `docs/30` still allows a rename to keep an alias for one major. The switch glyph PR (#5655) landed first and took 6.0.0, so this one takes 7.0.0. The number was changed by hand: git can merge two identical version lines with no conflict, and `component-contract.ts --check` would pass (#5520).
