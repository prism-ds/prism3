## (2026-12-15) — History draws Set up file with the Queue's Set up file tile (#5439)

### What changed

- A Set up file run in History now draws the Queue's Set up file drawing (`ROW_TILES.setup`, drawn in #5381 and approved by the owner in Q5381.1), not the page stand-in. One operation draws one tile in the Queue and in History, as Theme and Style guides already did. The change is one entry in `OP_TILE` (`apps/studio/src/shell/activity.ts`); `tileEl` already drew any `ROW_TILES` row it was given.

### How it is held

- `test:chrome` `5198-S5` has a new arm, `5439 figma light 1280`. It keeps a Set up file run and an Apply theme run, opens History, and reads the drawing each row's tile names (`data-tile`, else a stand-in's `data-glyph`). It expects `setup` and `theme`, typed in the test. Putting `OP_TILE.filesetup` back on `{ stand: 'page' }` fails this arm by name.

### Traps for whoever re-verifies

- `test:chrome` refuses to run when `apps/plugin/dist/ui.html` is older than a studio source, so rebuild the plugin as well as the web after a mutation.
- `ROW_TILES.setup` and its digest in `lint-tile-glyphs.ts` still carry `DRAFT (#5381)` markers, though Q5381.1 approved the drawing. Clearing them is a separate concern and is not in this PR.
