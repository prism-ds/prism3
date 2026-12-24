## (2026-12-24) — Components' rows keep a set's name whole at every width (#6348, part of #5484)

**What changed.** In the list on Components, a row's name no longer gives way to its count, page and tags. When they don't fit beside it they go under it together, on one line, and a count or page that still doesn't fit is left out whole. How the last build went ("Built with problems") leads that line, so it stays. In a narrow list pane the page is left out, a nested row gives back its empty cells, and a set just built drops its In file tag, which its checked box and "Built just now" already say. No word changed.

**Why / what a diff cannot show.** The tags were `flex: none` and the name was the only part that could shrink, so each status added to a row since #2909 came out of the name. It is a repair, not the new page: the cards or list the owner picks on #5484 replace these rows, so the fix is style rules and one wrapper, and one state per row waits for Q-CP4. Hiding In file on a just-built row is the one place a tag Q-IF.2 A put there is left out, and only where the pane is too narrow for both.

The line that drops whole items is a wrapping flex row one line high. Its empty first item is a zero-width space, not an empty string: an empty one has no height, so the count that should have been left out was drawn, cut. `test:chrome` section 6348 fails by name on each of the three rules.

In the narrow list beside the preview the tags lead that line, so a count left out leaves no gap before them (the review's finding).

Studio's web page grows by 148 bytes gzipped.
