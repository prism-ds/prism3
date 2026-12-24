## (2026-12-24) — Tag's leading icon says how it mirrors (#5955)

**What changed.** The slot states `per-glyph`, and the right-to-left note says a leading icon flips only if it points a
direction, in the words Select and Text field already use.

**Why no check caught it.** `unstatedParts` reads the icon a part nests, and an optional slot nests none until a designer
fills it. So Tag is now in `test.ts`'s two typed lists, `PART_MIRRORS` and `OWN_PARTS`, which fail by the part's name.
Search field's trailing slot also states nothing. It holds the clear button's symmetric mark, so it draws the same.
