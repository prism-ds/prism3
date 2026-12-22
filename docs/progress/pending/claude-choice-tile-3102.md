## (2026-12-22) — Choice tile and its group: a radio or a checkbox drawn as a box (#3102)

**What changed.** Two new defs, `choice-tile` (120 members) and `choice-tile-group` (36), on the design the owner
approved on 2026-12-22, with the icon and description in the first version. Two axis names join `VARIANT_AXES`:
`selectionMode` and `columns`, both named in that approval.

**Why / what a diff cannot show.**

- **The icon adds no variants.** It sits above the label and moves no padding, so it is a switch. The tile stays at the
  120 the page gave. The group is 36, not about 18: with a radio or checkbox visible, one and several look different, so
  the mode is an axis there too.
- **Equal columns with no executor change.** The projector has no grid. The `items` slot holds a line, and the line's
  tiles grow to equal widths. A designer duplicates the line for more tiles, and the slot can't be preferred-only,
  because Figma would flag the line. A native grid needs the executor.
- **The description's ink moves on hover and press.** The page measured the muted ink at 4.44:1 on the hover wash.
  Pressed and dark were worse, down to 2.77:1, so both states take the label's ink. The selected tint holds 4.5:1 as is.
- **A two-word axis name breaks `follow`.** A nested member is matched by its Figma names, so `selection mode` never
  matched `selectionMode`. The group maps it with `variantWhen`.
- **The control never draws its own ring.** The tile owns focus, so the nested control stays at rest there.
