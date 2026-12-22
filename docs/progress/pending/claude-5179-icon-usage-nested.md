## (2026-12-21) — The icon usage report counts icons set on a nested component (#5179)

**What changed.** `iconUsage` (`emit-analysis-reports.ts`) lists each icon a definition sets on a component it nests (`overrides.swaps`) as `how: 'nested'`: `close` in banner, dialog, popover and toast, `minus` and `plus` in counter, `more-horizontal` in breadcrumb-item. An icon's list under `glyphs`, and so `notDrawnByAnyComponent`, is now `usedBy` from the slot manifest (`iconSlotManifest`), the issue's second option, so `icon-usage.json` and `icon-slots.json` can't disagree.

**Two more disagreements the issue did not name.** Measured over every icon on main, the two files also differed on the four `status-*-solid` icons (banner's glyph is templated on tone, and the report's inverse compared the unexpanded name) and on `placeholder` (the manifest counts each slot that names no default). Reading `usedBy` settles both. "Glyphs no component names" goes from 45 to 40.

**The two halves are built apart, so each has an arm.** The rows come from this report's own walk and the inverse from the manifest. Dropping the nested swap from the rows leaves the inverse right, and the other way round. The arms type both answers from the definitions, and read the builder rather than the emitted file, so a mutation shows without running the emitter.

**Not a list of icons to delete.** `notDrawnByAnyComponent` says what the definitions name, not what a Figma file uses.

**No engine change note.** Only the report under `docs/public/reports/` moves; no `out/` file and no token does.
