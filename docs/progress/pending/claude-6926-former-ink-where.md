## (2026-12-31) — A former icon color stays on the variants that had it: now held by a test (#6926)

**What changed.** `test-set-held.ts` picks Menu item's old destructive icon color on a variant that never had it, on an older file, and expects it named. This is item 3 of #6926; items 1 and 2 are still open.

**Why / what a diff cannot show.** With `where` ignored in `formerInks`, the suite passed: every arm picked a color Prism3 never set anywhere.
