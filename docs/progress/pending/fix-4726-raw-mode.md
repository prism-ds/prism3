## (2026-11-30) — The reference-tree gate pairs every raw-figma mode with a DTCG one (#4726)

Found reviewing #4712: `lint-reference-trees.ts` never required a raw-figma file's `$mode` to be a mode the brand's
DTCG files declare. Every mode-scoped arm keys on the exact mode string (COMPOSITE PARTS and ALIAS AGREE on the DTCG
file's `$extensions.figma.mode`, RAW NAME DUP on raw `$collection|$mode`), so a raw file whose mode was spelled
`Light` or `light ` was compared by none of them. A stray file holding a second part variable under a composite
passed, and RAW ORPHAN accepted it as a part because its parent check is not mode-scoped.

### What landed

- **A `RAW MODE` arm.** Every raw-figma `$collection` + `$mode` must be, exactly, a `collection.name` + `mode` some DTCG
  file of the brand declares in `$extensions.figma`, and every declared pair must have a raw-figma file. Both
  directions are well-defined because every DTCG file with `$extensions.figma` names its collection as well as its
  mode. The style files carry no `$extensions.figma` and declare no pair. A side that leaves either string unstated
  fails too. There's no case-folding or trimming, because the arms it guards don't fold either.
- **UNREPRESENTED** now also fails a brand with no paired collection/mode, and the report prints the count: 9 of 9
  raw files in one tree, 13 of 13 in the other.

### Mutations (each failed by name, restored with `git reset --hard`)

- `$mode: "Light"` in one raw motion file: RAW MODE, both directions (plus MODE PAIR and COMPOSITE PARTS, since the
  real mode is now empty).
- `$mode: "light "` in the same file: RAW MODE, both directions.
- The #4726 reproduction, a tracked `motion-light-b.json` in mode `Light` or `light ` holding a second
  `…/transition/enter/delay`: RAW MODE is the only failure, and the gate at `origin/main` passes it. In mode `light` it
  fails RAW NAME DUP and COMPOSITE PARTS, as before.
- DTCG `figma.mode: "Light"` in one motion file: RAW MODE, both directions.
