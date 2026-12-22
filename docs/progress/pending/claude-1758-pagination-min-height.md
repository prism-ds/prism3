## (2026-12-22) — Pagination's cells hug above a bound minimum height, and two defs gain the floor line (#1758)

**What changed.** `pagination-item`'s container binds `minHeight: size.{size}.height` and hugs, where it fixed `height` to the same key, as Button has since #5653. Its `codeOnly` height line is `carried` now and says Figma binds the height as the frame's minimum. `tab-item` and `segmented-control-segment` gain the "height is a floor" line #5692 wrote for the other controls; #5682 was editing their files then. Theirs is `lowered`, because Figma still fixes both: their swap needs the projector change in the sweep's PR 5.

**Two lines do not always grow a cell.** Two label lines, or one at 200% text, still fit under the minimum at comfortable and spacious density, so the cell stays the height it was and clips nothing. It first grows at compact. The largest one-line cell is the underlined current page, whose 2px line and its 2px balancing frame count too. `#1758 pagination item growth` in `test.ts` types the expected px for two line boxes and for four.

**What Update does.** Members, layers and placed instances keep their ids, and typed text stays. A cell a designer edited by hand is kept whole, so it keeps its old fixed height and is listed as kept. That is Update's rule for every hand edit, not something this swap adds.

**Still waiting.** Tag and the sign-in button, on the two owner questions on #1758.
