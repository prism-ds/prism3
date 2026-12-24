## (2026-12-24) — Menu item and Tab draw their focus ring inside (#5483, #6036)

**What changed.** Owner decision 9 on #5483, which the accessibility review also asked for on Tabs (#6036, row 4). Menu item and Tab item bind `focus.ring.offset-field` with `drawnInside`, as Accordion and Nav item do.

**Why / what a diff cannot show.** Nothing new was needed: the executor makes the ring's corner the host's plus the offset, so at 0 it follows Menu item's corner. On a selected tab the ring is drawn over the 2px bar's line while the tab has keyboard focus, as it is on a horizontal Nav item. The bar comes back when focus moves on, and the label stays bold and in the selected color throughout. The token `focus.ring.offset-field` names its hosts in four places, and `#5837` in `test.ts` holds them to the definitions.
