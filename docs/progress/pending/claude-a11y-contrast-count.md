## (2026-12-24) — A change to the contrast count is heard (#6331)

**What changed.** When an edit changes how many pairs fall below their contrast floor, the line the tile beside the page's title shows is
announced once, 0.6 seconds after the last change. An edit that leaves the count alone says nothing. No new words, and nothing drawn differently.

**Why / what a diff cannot show.** The picked step already says "below floor" for itself. What nobody could hear was the rest: one color can
break pairs in other modes and roles, and only the count shows it. The wait is for sliders, which change the count on every step
of a drag. The total also moves when a mode is added, so the count below floor decides, not the line.
