## (2026-12-16) — A set's properties panel reads as a tree: children under their switch, named with `↳ ` (#5476)

Owner decisions Q5476.1–.5 A (comments of 2026-12-16 on #5476). Figma lists a set's properties in the order they
were created and has no call to move one, so the creation order is the panel order.

### The change

- **Order.** `planSetProperties` (`anatomy-figma.ts`) groups each property under the nearest switch whose node is,
  or holds, the property's node (`propertyParents`, read off the node tree the plans build). The roots run in three
  bands: lone texts, then each switch with its children, then the rest. Slots stay last, where Figma puts them.
  Twelve sets reorder; no other set's list moves.
- **Names.** Each child takes a leading `↳ ` (one at any depth, Q5476.4 A), authored as its `figmaName` in the def:
  29 properties on Field label, the three rows, Dialog, Progress, Banner, Slider, Popover, Menu.Item and Menu.Group.
  Swaps whose presence a variant axis decides keep the `↳ ` they already had (Q5476.2 A).
- **Update.** 29 `property-rename` entries in `component-renames.ts` (issue 5476), so an update renames in place and
  keeps every placed value (Q5476.5 A). Existing sets keep their order. Banner's `slot-text` entry names
  `↳ body text`, the property its fill writes into now, and `slotTextUnclaimed` no longer reads a TEXT property
  renamed in place as new copy beside a slot.
- **Gate.** `lint-property-order.ts`: prefix, grouping and root bands, with each property's parent read off the def's
  `anatomy.parts` tree, never off the projector's node tree. `EXECUTOR_REVISION` 85 → 86.

### Limits

- A slot's panel name is its layer's name, so Banner's `richBody` slot, which `rich body` shows, has no `↳ `.
- A set already in a file keeps its order until the owner reorders it by hand.
