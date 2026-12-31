## (2026-12-31) — Section ia2 runs to its end when given a screenshots folder (#6773)

**What changed.** The `5252-after-theme` screenshot in `apps/studio/test-chrome.mjs` names its width (1280) instead of `w`, which that loop doesn't have.

**Why / what a diff cannot show.** The line runs only with a screenshots folder, which CI never passes, so the section stopped there and the arms after it didn't run for anyone taking pictures.
