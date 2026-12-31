## (2026-12-30) — Motion and Layout rows lead with a plain name (#5484)

**What changed.** No row on Motion or Layout draws its token name (Q-CT19 A). A row that opens a picker has the token and Copy at the picker's foot; a breakpoint or a brand's own curve, which opens none, has it behind an ⓘ, as color rows that open nothing do.

**Why / what a diff cannot show.** The ⓘ is an `svg` in a curve's row, so three test helpers that took the row's first `svg` as the curve plot measured the icon and failed; they name `svg.p3-curve-edit` now. Three `QA-B2` checks on the token line under a label are gone with the line. A read-only mode opens no picker, so there the token is in the preview's lists only.
