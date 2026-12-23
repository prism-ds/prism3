## (2026-12-22) — Choice tile and its group: a radio or a checkbox drawn as a box (#3102)

**What changed.** Two new defs, `choice-tile` (120 members) and `choice-tile-group` (48), on the design the owner
approved on 2026-12-22, with the icon and description in the first version. Two axis names join `VARIANT_AXES`:
`selectionMode` and `columns`, both named in that approval. The owner answered the ten questions on #5905 on 2026-12-23, all as recommended;
two of the answers changed the build, one column and the pressed control below.

**Why / what a diff cannot show.**

- **The icon adds no variants.** It sits above the label and moves no padding, so it is a switch. The tile stays at the
  120 the page gave. The group was 36, not about 18: with a radio or checkbox visible, one and several look different, so
  the mode is an axis there too. One column makes it 48.
- **Equal columns with no executor change.** The projector has no grid. The `items` slot holds a line, and the line's
  tiles grow to equal widths. A designer duplicates the line for more tiles, and the slot can't be preferred-only,
  because Figma would flag the line. A native grid needs the executor.
- **The description takes the label's ink on every fill.** The page measured the muted ink at 4.44:1 on the hover wash.
  Pressed and dark were worse, down to 2.77:1. The selected tint passed there, but the page drew one brand: on a
  corpus brand it reads 3.86:1, so a checked tile's description moves too.
- **The tile has no `selectionMode`.** A nested member is matched by its Figma names, so a two-word panel name never
  matches (#2571). The tile's axis is `indicator`, radio or checkbox, and the group maps its mode onto it.
- **One column has no line.** A tile that grows along a line can't grow down a column that hugs: the host freezes it. So the
  one-column tiles are parts of their own in the slot, stretched across it, as Button group's stacked buttons are. No
  executor change.
- **The control keeps its hover color while pressed.** Neither control has a pressed outline, so on the pressed fill the rest
  one read 1.95:1 on one corpus brand. The hover one clears 3:1 on every brand and mode, measured in `test.ts`. The error
  outline stays low there, and the tile's own outline carries it.
- **Sizes a brand turns off.** The group joins the Sizes setting as the two groups it copies do, and the tile follows it.
- **The control never draws its own ring.** The tile owns focus, so the nested control stays at rest there.
