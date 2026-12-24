## (2026-12-24) — Docs' add bar no longer covers the control that has focus (#6330)

**What changed.** In a narrow plugin panel, tabbing through Docs › Style guides scrolls each control clear of the pinned "Add to file" bar. Two
of them used to take focus wholly underneath it. Nothing is drawn differently.

**Why / what a diff cannot show.** The browser scrolls a focused control only as far as the edge of the scroller, and the bar is pinned over that
edge. `scroll-padding-bottom` tells it where the clear part ends. The amount is the bar's tallest state, four lines of its
text, not a measured height: the text changes as tables are ticked, and too much room costs nothing.
