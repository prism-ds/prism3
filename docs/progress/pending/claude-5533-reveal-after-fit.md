## (2026-12-17) — An edit's reveal on Type lands on the fitted type sample (#5533)

**What changed.** `revealEdit` (`apps/studio/src/preview/follow-edit.ts`) measures in the edit itself, straight after the preview rebuilds. The type sample (`sections/type-sample.ts`) fitted a line too wide for its list only in a `ResizeObserver` callback, at the next frame's layout. So the reveal read each fitted line at its own size, taller and wrapped, and landed off its target once the line shrank. Each live type sample now registers its refit, and `fitTypeSamplesNow()` runs them before `revealEdit` reads a box. A list that leaves the page drops out, as its observer already did.

**Why.** Found while building #5384 (PR #5532). DM Sans Bold's widest sample word at 160px is wider than the 1280 preview on CI, so the display line was fitted there, and five `QA-B9` Type arms landed 47px off. No default-theme line was fitted before, so nothing exercised the fit during a reveal.

**Test.** `test-chrome.mjs` section 21 has two new Type edits with the sample list narrowed to 240px, so a line is fitted on every runner. A premise arm checks that a line says both sizes. With `fitTypeSamplesNow()` dropped from `revealEdit`, both `QA-B9: editing the type scale…, a sample line fitted (#5533)` arms fail by name, at -472px and -605px.
