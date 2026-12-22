## (2026-12-21) — Badge's edge stays out of layout, so a badge is its code size in Figma (#5637, PR 1 of 2)

**What changed.** The projector has a second named list, `EDGE_ADDS_NO_SIZE` in `anatomy-figma.ts`, with one entry:
`badge/surface`. A part on it draws its stroke inside and out of layout, and a member with no edge draws no stroke at
all. All 40 transparent strokes leave Badge, the dot is built at 8×8 instead of 10×10, and every badge is 2px smaller
each way. The 10 subtle labels keep their 1px edge and stay the size of their bold twins.

**Why Badge is different.** #4599 lays a bordered part out as a CSS `border-box` border, and a member with no border
paint needs a transparent stroke to hold the footprint. Badge's edge was never a border: in code it is an inset outline
that adds no size. The rule was right for the other 20 sets and wrong for this one.

**What a diff cannot show.**

- The list is separate from `STROKE_OUTSIDE_LAYOUT`, because that list is for parts with no auto layout and its own
  check refuses one that has it.
- The badge's weight stays bound at every member. Only the paint and the layout flag moved, so no executor file changed
  and `EXECUTOR_REVISION` holds. An existing file picks the change up on its next Update.
- Three sets nest a badge and move with it: Tab and Nav item (the count) and Avatar (the presence dot, and the ring that
  hugs it). The issue named the first two.
- `out/` is byte-identical: component payloads are generated and never committed.
- The sizes are read off the host shim. The live dot has not been measured; the PR body carries a read-only check.

PR 2 binds the other 20 sets' transparent stroke to a named transparent border color. It waits for the token's name.
