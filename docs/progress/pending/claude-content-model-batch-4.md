## (2026-12-23) — Content model, fourth batch: PageNav, Banner and Popover (#5072)

**What changed.** Three defs gain `contentModel` and leave `NOT_YET_MODELED`; the ceiling falls from 13 to 10. No vocabulary is new, nothing drawn changes and no contract moves.

### What a diff cannot show

- **The batch follows the open PRs.** On 2026-12-23 no open PR edited Progress or PageNav, and only #5871 edited Banner and Popover. Each of the other nine had four or more.
- **Banner's body is `richText` with a 2-sentence budget, not a region.** The def says it is usually plain text, in one or two sentences. Its `body content` slot box is the same prop's rich form, off by default, and a prop takes one entry. So the box is admitted by name in `BOXES_WITHOUT_ENTRY`, which fails when an admission is no longer needed. A question for the owner on #5072.
- **Progress stays listed.** Its value text was built as `grow`, which the page writes as "the component widens". A linear bar fills its container and can't widen: at 200px a long value ran 61px past the edge (review of #6254). The def doesn't say what a long value does, so it is the owner's question on #5072. The overflow arm can't see this: it asks only that a `grow` text has no wrap, not whether the box around it can widen.
- **Popover's footer states no overflow,** as Dialog's actions do not: the nested Button group lays the buttons out.
- **Not modeled, because no kind fits:** Banner's `link` (an object) and `actions`.
