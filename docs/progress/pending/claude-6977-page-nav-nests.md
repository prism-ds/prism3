## (2026-12-31) — A test notices Page nav leaving the sets whose nested parts follow their size (#6977)

**What changed.** `apps/plugin/test-merged-edits-page-nav.ts` builds an older Page nav, switches the same nav item in one size or both, and updates Page nav alone.

**Why / what a diff cannot show.** An untouched older Page nav doesn't tell the two readings apart: its records match its layers, so no nested path is ever compared. The rule is read only where a record and its layer differ, so the arm makes that difference by hand, the same in both sizes.
