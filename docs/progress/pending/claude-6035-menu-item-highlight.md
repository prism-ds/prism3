## (2026-12-26) — A highlighted menu item's words all clear 4.5:1 (#6035)

**What changed.** Owner decision on #6035 row 8, A. On the highlighted row the shortcut and description take the label's color, and a destructive item takes its hover color with keyboard focus too. The page's contrast line says what #6094 had to take back.

**Why / what a diff cannot show.** The highlight is a wash over the raised panel, so an ink fitted to the panel loses contrast on it: secondary text measured 3.65 to 4.90:1 at hover in light and dark, 2.86 to 3.49:1 pressed, and a focused destructive label 4.12 to 4.19:1 in dark. Pressed counts as highlighted, and there the words take the label's pressed color. The icon follows the label on a focused destructive item, as it does at hover. No `EXECUTOR_REVISION`: only the definition moved, and a changed definition changes each member's plan stamp by itself, so Update file sees the nine members that changed.
