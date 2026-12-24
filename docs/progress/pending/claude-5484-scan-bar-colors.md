## (2026-12-24) — What a scan found is colored by category, on Start and in Remap (Q5484.8 A, #5484)

**What changed.** The bar was seven grays, too close to match to their dots. Each category now has its own quiet color, the same
in the bar and in its dot, with a 2px gap between segments and 12px dots. This replaces Q5563.2 A. The shares add up to 100, and
in forced colors each category has its own pattern, where the bar and its dots used to disappear.

**What a diff cannot show.** The color follows the category, not its place, so a file with no spacing leaves the other colors as
they were. The nine values are fixed: `SCAN_COLORS` in `chrome/tokens.mjs` sits outside the chrome's token map, so neither the
default theme nor the open brand moves them, and the build's new [scan] check holds each at 3:1 or more on its card. Remap's rows
had no dot, and a colored bar means nothing without a key, so each row has one now.

**For the next lane.** A new category needs a value in `SCAN_COLORS`, its rule in `chrome.css` and its forced-colors pattern. Two
colors that aren't neighbors can be close, so the names beside the dots still carry the meaning.
