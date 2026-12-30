## (2026-12-30) — Studio's top bar says whether the brand is saved (#5484, Q-MS7)

**What changed.** On the web, a quiet "Saved" stands beside Reset, and reads "Not saved" while the browser isn't keeping the work (Q-MS7 A). The plugin has no such word: its brand is kept in the file. The words are DRAFT.

**Why / what a diff cannot show.**
- **It is never announced by itself.** Every edit saves, so a live word would speak on each. The message that saving has stopped is what a screen reader hears.
- **It is the first thing to go where the bar has no room,** before the brand's name is cut. The message about saving still shows.
- **"Not saved" covers both ways saving stops:** storage that refuses, and another tab with a newer brand.
