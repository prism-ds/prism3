## (2026-12-31) — Clean up's Remove keeps keyboard focus, and an Updates off reason reads across the row at 380 (#6814, #6420)

**What changed.** A repaint never leaves focus on a disabled control, and after Remove's last answer focus goes from the drawer to the result line, or with none to the next control. At the narrow tier Turn updates back on stands under its row's reason.

**Why / what a diff cannot show.**
- **The focused Remove is disabled by its own press,** and asking a disabled control for focus drops it to the page.
- **Only a removal of styles and variables has a result line** (`prune-result`, #4217). Usage, specs, earlier, cover and style-guide rows have none, so they were the ones that lost focus.
- **The narrow layout** is the one a Kept edits row already uses for its menu.
