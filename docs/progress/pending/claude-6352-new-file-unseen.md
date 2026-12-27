## (2026-12-24) — A new file's own first read is not a new result (#6352, part of #5484)

**What changed.** The plugin reads the file by itself as it opens. A clean read no longer marks the History tab with the green dot, or names it "History, new result". A read that fails still does, and so does one an agent runs.

**Why / what a diff cannot show.** The issue also saw the Updates button named "Updates, new result". #5866's toast (#6354) fixed that part on its own, by leaving a clean end off the button; the tab still counted it. The read arrives by a path of its own, with no run behind it, so it is left out there. That also clears the mark of an earlier read that failed, once a later one is clean. The row itself stays in History: whether it is kept is for #5867.

Studio's web page doesn't grow.
