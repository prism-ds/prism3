## (2026-12-24) — A cover is drawn whole or not at all (#5815)

**What was wrong.** The cover's frame went on the page first and its record last, with a wait for every font between. A write Figma refused, or the plugin closing during one of those waits, left a "Cover" with no record, and the next run drew a second one beside it. Redrawing a first-design cover removed its old layers first, so a stop there left an incomplete cover that read as edited by hand.

**The fix is an order, not a cleanup.** Every font is loaded before the first layer is made, so nothing in the draw waits. Closing the plugin ends its code at a wait, so there is no longer a point where half a cover is on the page. A refused write takes its layers back through `wholeDraw`, the helper usage panels and specs use. A redraw adds the new layers and the record first and removes the old ones last.

**An edit made while the fonts load** is checked for again after the loads, since a redraw would have removed it.

**A trap.** The brand's fonts can only be read on a layer, so one empty text goes on the Cover page and off again before the first wait.

**Not covered.** A partial cover an earlier version left behind stays where it is. It has no record, so Prism3 can't tell it from a frame someone made with a copied text. A refusal while an unedited cover is refreshed in place is a fault of its own.
