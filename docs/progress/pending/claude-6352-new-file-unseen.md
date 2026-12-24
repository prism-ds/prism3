## (2026-12-24) — A new file's own first read is not a new result (#6352, part of #5484)

**What changed.** The plugin reads the file by itself as it opens. A clean read no longer marks History with the green dot or names the Updates button "Updates, new result". A read that fails still marks both, and so does one an agent runs.

**Why / what a diff cannot show.** The button's visible word already left this read out (#5866), so only the dot and the accessible name said it. The read arrives by a path of its own, with no run behind it, so it is left out there rather than in the count. That also clears the mark of an earlier read that failed, once a later one is clean. The row itself stays in History: whether it is kept is for #5867.

Studio's web page doesn't grow.
