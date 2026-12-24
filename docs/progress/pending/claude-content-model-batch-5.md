## (2026-12-24) — Content model, fifth batch: two defs are left, each on one owner answer (#5072)

**What changed.** Pagination and its item, Slider, Nav item, Steps and its item, and Tooltip gain `contentModel`, and Code input leaves the list without one. The ceiling falls from 10 to 2. No vocabulary is new, nothing drawn changes and no contract moves.

### What a diff cannot show

- **Code input left the list without a model.** The owner chose on #5618 (2 A) to leave it unmodeled, since no prop holds its cells. It keeps that answer: the reason moved from the list to `BOXES_WITHOUT_ENTRY`, and each cell states its own model.
- **Two TEXT properties sit on props no kind fits:** Pagination's `getStatusText` (a function) and Slider's `milestones` (an array). `TEXTS_WITHOUT_KIND` admits them by name, as `MARKER_TEXTS` does the required marker, and fails when an admission is no longer needed.
- **Progress and Menu item stay listed.** Each has one text that the def doesn't say what to do with when it is long: the value text and the shortcut. Both are asked on #5072.
- **Nav item's label says `wrap`, not Tab's `grow`.** `grow` is written on the page as "the component widens", which is false for a vertical item: it wraps to two lines. `wrap` holds for both.
- **Steps stacks into its vertical list where the row does not fit.**
- **Three one-line admissions.** Nav item, Step item and Tooltip wrap in code and hold one line in the design file.
