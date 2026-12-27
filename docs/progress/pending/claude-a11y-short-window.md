## (2026-12-24) — A very short window scrolls everything under the top bar together (#6328)

**What changed.** Owner decision Q-AX1 A, 2026-12-24. In a window under 400px tall that shows one pane at a time (up to 820px wide), the
title row, Color's sub-pages and the settings or the preview scroll together under the top bar. At 320 × 256, which is 400% zoom on a
1280 × 1024 screen, Color's settings had 80 of 256px and now fill 223 once the row has scrolled away. From 400px up nothing changes.

**Why / what a diff cannot show.** The bar's grid area is the whole grid, because a sticky box stops at the end of its own area: in a row
of its own, or in a flex column no taller than the window, it scrolled away. The first row and the scroll padding are therefore set from the bar's
measured height. The panes stay their own scrollers in every other window, so `paneTop` translates between the two and the settings hold
their place as the window crosses 400. A window that shows both panes keeps its two scrollers: scrolling the settings would carry the
preview away from the edit it shows.
The frame scrolls for as long as `data-short` is on, whatever the panes do, so the place can still be read as the window splits into two. Tied to one pane,
it had stopped scrolling by then and read 0, which is what zooming back out from 400% did in review.
Zooming out from the preview keeps the preview's place too: the chosen pane is the one read, since a split window draws both (review finding).
