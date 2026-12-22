## (2026-12-22) — The sign-in button hugs above a bound minimum height (#1758, owner decision Q2 A)

**What changed.** `sign-in-button`'s container binds `minHeight: size.{size}.height` and hugs, where it fixed `height` to the same key (#5653's pattern). Google's top and bottom padding now follows density and is 4px at small, so one line fits at compact. The `codeOnly` height line no longer says Figma fixes the height, and its disposition is `carried`, as #5692's entry asked of any PR that swaps one.

**Why Google's small padding changed at every density.** `densitySpacing` moves a padding one ladder step. Google's label is 20px tall at every size, so compact small has 28 - 20 - 2 = 6px to share, at most 3 a side. One step down from Button's 6px is 4, which is still too much. Starting at 4px lands on 2. A compact-only value would need a new mechanism in the schema. No one-line height moves at any density; the difference shows only once the label wraps or is enlarged: 2px less a side at comfortable small, 4px more at spacious medium and large, where the padding now steps up as the other two providers' does.

**The provider rules, read 2026-12-22.** No provider publishes a top or bottom padding or a rule the trim breaks. Google asks for buttons of "approximately the same size", which the trim keeps. Apple's 30pt minimum height is already missed by the compact small rung (28px); that predates this change and has its own issue.

**What holds it.** `test.ts` `#1758 one-line sign-in button height` reads the five committed token files at three densities over all 96 members. `#1758 sign-in button growth` doubles the label: every size grows except spacious large, where two lines still fit under 68px. The general `#1758 one-line button height` arm does not cover this def, because it assumes a themed label style and the brand's button border, and Google's label is a literal. `test-update-apply.ts` `sign-in height/*` updates a file built with the fixed height in place.

**Not here.** Tag waits for the projector change and Pagination has its own lane.
