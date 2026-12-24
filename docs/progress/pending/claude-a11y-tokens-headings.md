## (2026-12-24) — Tokens' headings go down one level at a time (#6406)

**What changed.** Each group's title on Tokens (Core, Color, Motion and the rest) is a level 2 heading under the page's title. It was level 3, with
no level 2 above it. It looks the same.

**Why / what a diff cannot show.** The titles come from `palSection`, which the previews share. There they sit under the pane's own level 2
title and stay level 3, so the level is the caller's to give, not a change for every page.
