## (2026-12-31) — In a very short window, the bar no longer covers the tabs after Start (#7032)

**What changed.** The short window's first row, which keeps the page clear of the top bar, is set again as the page goes in and out of the two panes.

**Why / what a diff cannot show.**
- **It was set only when the bar or the window changed size** (#6328). Start has no such row, so coming back from it left none, and the tabs and any message sat behind the bar.
