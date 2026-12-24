## (2026-12-23) — Menu item's empty shortcut cell takes no room, and the stand-in holds an empty hug's size (#6198)

**What changed.** The `shortcut` switch on `menu-item` drives `trailCell` and `shortcut` together, and `chevronGlyph` moved from the cell to the row. The Figma stand-in keeps an empty hugging frame at the size it had (`emptyHugHolds`, on by default under `layoutModel`), and `test-empty-hug.ts` builds every component on it at the default brand's px.

**Why the arrow moved.** One boolean can't hide the cell on an action item and keep it on a submenu item. Outside the cell the arrow stands where it stood: the row's gap and the cell's gap are the same variable, and both are 20px and top-aligned.

**The host rule.** An auto-layout frame lays out visible children only, and with none it keeps its last size: `createFrame`'s 100 when nothing in it was ever shown. The audit read 124 as built and 45 after the shortcut went on and off, and the stand-in now gives both, and 382 for Menu, from the old shape. It used to measure such a frame from its hidden children, which is why nothing failed. `lint-property-order` did find the box, and carried it in `EMPTY_BOXES` as fine; that row is gone.

**What else it finds: nothing that is shown.** Banner's rich body slot is 100 tall, but it is off by default and empty by design. Skeleton's bars have a minimum width past 100. The `reserve` cells bind their height.

**Trap: 45 with a shortcut on.** The shortcut's line is 21px in a 20px cell, so an item showing one is 45 tall in Figma and in code. Not changed; asked on #6198.

**Update.** The arrow leaves a frame the plan keeps, and the executor lifts a layer only out of one it removes, so each submenu variant's arrow is a new layer. An action variant whose cell was edited by hand keeps its cell shown and stays 124 until the edit is overwritten. A submenu variant with an edited cell is left whole.
