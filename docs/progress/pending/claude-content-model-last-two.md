## (2026-12-24) — Content model: the last two defs, and no list to defer one to (#5072)

**What changed.** Progress and Menu item gain `contentModel`, and Pagination item's `previousLabel` and `nextLabel` go from `grow` to `wrap`. All three follow the owner's decisions of 2026-12-24. `NOT_YET_MODELED` and its ceiling are deleted. No vocabulary is new, nothing drawn changes and no contract moves.

### What a diff cannot show

- **The list is gone, not empty.** An empty list beside a ceiling of 0 could still grow with its ceiling in one diff (#5080). With no list, a def that has content props and no model fails `#822 content model`, and the only way round is a named exception with a reason.
- **Progress's drawing is #6432.** The value has no wrap in the design file. `wrap: true` splits the row in half, `wrap: 'hug'` is refused there, and the executor writes text left-aligned only. So it needs an `EXECUTOR_REVISION` and waits its turn. Its one-line exception goes stale, and fails, when the drawing changes.
- **Progress's two `codeOnly` lines are out of date on purpose.** They say only the label wraps. They are in the plan digest, so an edit would mark every built set out of date with nothing drawn changed. They carry a comment, as Steps' does, and `docs.implementation` states the rule.
- **Menu item's shortcut says `grow`,** which the page writes as "the component widens". That is true until the menu reaches its widest; then the label gives way.
