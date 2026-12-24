## (2026-12-24) — The docs site's releases page has its data (#5983)

**What changed.** `apps/studio/docs-data/releases.mjs` lists the released versions, newest first, and counts the changes merged since the newest one. Nothing is drawn yet: what the site says about unreleased changes is Q-DS5.

**What a diff cannot show.** The count is right after a fold too, when no note is pending and it reads 0. `test-docs-releases.ts` takes each release's counts again from its items, and the pending count from git's file list rather than the folder the generator lists.
