## (2026-12-22) — An item that lost only its menu arrow is kept until the update names it (#5106, item 3)

**What changed.** When Update file moves a PageNav.Item onto Nav item, an item whose only change was its chevron has nothing to carry, but its lost arrow is still to be named. Such an item is now in the capture saved on the set (`nestTextCarry`), and a set with only that left is not up to date (`carryDue`). Before, a close between the set's write and its fill left nothing behind, and the next run read ✓ without naming it.

**Kept until reported, not until filled.** The arrow's line is only in the run's verdict, which the person sees when the run ends. So the entry is narrowed at the end of the run, not after the fill: a close in a later set keeps it too. A set that stops prints one line that does not name the arrow, so there the item stays kept for the run that finishes the set. Keeping it is harmless: it holds no value, so nothing is written twice.

**Built on #4540.** The larger capture could pass the size bound where the labels alone would fit. Then the labels are kept without the arrow-only items, beside whatever an earlier run kept: a label is content, the arrow only a report.

**Left as it is.** An item with both a label and an arrow is still narrowed out once its label is filled, so a close in a later set leaves its arrow unnamed. Keeping it would mean keeping its label, and a later run could write that over a newer edit.

**No engine change note.** The change is in the plugin's update path. `lint-executor-revision` passes with no bump.
