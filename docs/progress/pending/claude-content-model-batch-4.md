## (2026-12-23) — Content model, fourth batch: Progress, PageNav, Banner and Popover (#5072)

**What changed.** Four defs gain `contentModel` and leave `NOT_YET_MODELED`; the ceiling falls from 13 to 9. No vocabulary is new, nothing drawn changes and no contract moves.

### What a diff cannot show

- **The batch is these four because of the open PRs.** On 2026-12-23 no open PR edited Progress or PageNav, and only #5871 edited Banner and Popover. Each of the other nine had four or more.
- **Banner's body is `richText` with a 2-sentence budget, not a region.** The def says it is usually plain text, in one or two sentences. Its `body content` slot box is the same prop's rich form, off by default, and a prop takes one entry. So the box is admitted by name in `BOXES_WITHOUT_ENTRY`, which fails when an admission is no longer needed. A question for the owner on #5072.
- **Progress's value text says `grow`.** The def says it is never truncated and the label wraps instead. It is the recommended answer to batch 2's shortcut question.
- **Popover's footer states no overflow,** as Dialog's actions do not: the nested Button group lays the buttons out.
- **Not modeled, because no kind fits or a nested part owns it:** Banner's `link` (an object) and `actions`, and Progress's `message`, which the nested field message draws.
