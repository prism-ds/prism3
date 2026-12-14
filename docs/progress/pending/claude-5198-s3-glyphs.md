## (2026-12-14) — The Updates drawer draws each component's own glyph (#5198 slice 3)

Slice 3 of #5198 (part of #4992). The owner approved the glyph drawings on 2026-12-14: one per def file, plus the
Queue's Theme, Usage panels and Style guides rows, with the second versions of Page nav, Field message and Accordion
indicator, the first of Nav item, Veil and Focus ring, and Image's landscape line ending on its frame.

- **The field.** `ComponentDef.tileGlyph` holds the def's tile: layers of one ink each (stroke, fill, faint, faint
  dashed, faint fill, cut, cut fill), paths on the 24-unit grid. The drawings live in `packages/engine/tile-glyphs.ts`,
  ported from the approved `build.mjs` with its own helpers, so every path string is byte-identical to what the owner
  saw. The inks, the helpers and the three row tiles are in `tile-draw.ts`, the one part the web bundle reads. The
  field ships in no docs projection, plan or `components.ai.json`; the catalog carries it to the drawer.
- **74 defs, 61 drawings.** The drawings were made one per def file; the registry holds 74. Sixteen defs draw a drawing
  named for another, built as the closest reading and asked on #5198: three are the same component under another id
  (`tab-item`, `_accordion-indicator`, `_breadcrumb-separator`), six are tone siblings a monochrome tile cannot tell
  apart (Button, Icon button and Flush icon button, Destructive and Neutral), and seven are parts or variants in their
  host's file (`toggle-icon-button`, `segmented-control-segment`, `pagination-item`, `code-input-cell`,
  `_slider-thumb`, `menu-item`, `menu-group`).
- **The renderer.** `tileGlyph()` in `dom.ts` draws the four inks the drawings add to `glyph()`'s outline: fills,
  faint parts at 40% (the dashed hit area at 50%, as drawn), and cuts as a mask over the whole glyph, so the tile shows
  through in either theme. A cut fill sets only its fill, as the review page did, so it takes the glyph's stroke too and
  cuts 0.75 units wider, as approved. Veil keeps its first version, so no fade was needed.
- **Where tiles draw.** Every Queue row: component rows (added, out of date, Kept edits, Unchanged, Updates off) draw
  the component's glyph, Theme and the two Docs rows draw theirs. The run's rows and the receipt's now carry the same
  tile between their mark and the name. A Can't update row keeps its lock where a due row has its box (#3712, Q-UD2):
  `test-chrome`'s IA2 arm holds that decision, and it caught the first build, which had drawn the glyph there. Set up
  file, and the Theme slide-over's collection and style-kind tiles (Q5198.9), keep their stand-ins: no approved
  drawing covers them (#5381).
- **The gate.** `lint-tile-glyphs.ts` enumerates the defs three ways, none from the glyph table: the registry, the def
  files git tracks, and `DRAWS`, a register typed at approval. It holds every drawing to a digest computed from the
  approved file, not from the table. MISSING GLYPH, WRONG GLYPH, UNREGISTERED, STALE, UNUSED DRAWING, UNAPPROVED, ROW
  TILES, INK, PATH, CUT ALONE, SAME DRAWING and SELF-CHECK each fail by name.
- **Bundle bytes.** `release/ui.html` 2,681,210 → 2,695,729 B (+14,519) against its 2,700,000 B ceiling;
  `release/main.js` 2,439,364 → 2,450,316 B; the web site's `main.js` 464,623 → 465,568 B gzip. The web catalog copy
  carries no tiles (the drawer is the plugin's), which kept the site under its ceiling: with them it measured 471,847 B.
- **Tests.** `test:chrome` §5198-S3 reads every row's tile and the run's rows, and the inks off the tile's own pixels:
  Toggle button's fill, Dialog's faint scrim at 40% and its cut button.
- **Trap.** `release/ui.html` now sits 4,271 B under its ceiling. The next slice that adds to the drawer is likely to
  need the owner to raise it.
