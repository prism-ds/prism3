## (2026-12-15) — Queue tiles for the rows no approved drawing covered (#5381)

The owner's answer to Q5198.13 (2026-12-14, on #5380) kept the stand-ins "for now" and gave the drawings to #5381, "for
owner approval". This draws them and wires them in as drafts.

- **Seven drawings**, in the slice 3 language (24 grid, 1.5 stroke, round ends, context at 40%): Set up file, a color
  collection, any other collection, and the Color, Effect, Grid and Animation style kinds. The drawing file and its review
  page are on `claude/5381-glyph-drawings`, under `docs/superpowers/5381-glyphs/`.
- **Where they draw:** the Queue's Set up file row; Variables and styles, where a collection's row and each of its values
  take the collection's drawing and a style kind's row and each of its styles take the kind's; and Clean up's style and
  collection rows, and a collection's slide-over. Text styles keep the board's T. A Clean up mode keeps its stand-in,
  because the issue lists no drawing for it.
- **Drafts.** Each new `ROW_TILES` line and its digest in `lint-tile-glyphs.ts` carries `DRAFT (#5381)`. The marker comes
  off with the owner's approval; a drawing the owner changes comes back with its new digest.
- **Held by:** `lint-tile-glyphs.ts` (each drawing's digest, computed from the drawing file and never from the table, and
  the exact set of row tiles), and the new `test:chrome` section `5381`, which reads each row's tile by the drawing it names.
