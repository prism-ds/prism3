## (2026-12-29) — Tooltip's label and a vertical Steps' names wrap in Figma (#6199)

**What changed.** Tooltip's bubble says `maxWidth: 240`, and its label wraps at that less the padding. Steps and Step item are built 320 wide when vertical and fill, so a name wraps at the width the list has. `builtSize` takes `'hug'` for the values that stay as wide as their content. `EXECUTOR_REVISION` 115, with no set drawn differently by the executor itself.

**Why, and what a diff cannot show.** Each label left over from #6821 was checked against `main` first. Banner's body already wrapped (#5726). Segment (Q6199.2 A) and Pagination's Previous and Next (owner, 2026-12-24) stay on one line by decision, and a page number and a horizontal Nav item by their definitions. Two were left to fix.

**Why Step item fills itself, where a Checkbox row is filled by its group (`nestFill`).** A step's status is switched on the placed copy, and a complete step's name is another layer (a Link) from the other statuses' text. A setting the list puts on one layer would be lost at the switch. A step is never placed alone, so it has no short row to keep hugging. The Link inside a complete step does use `nestFill`.

**Across, nothing fills.** A fill inside a layer that hugs freezes that layer, so `'hug'` drops every fill in those members rather than asking each part to say it.

**The tests.** `placed.ts` now reads a layer's height mode (#6828): a layer set to a height keeps it and its text runs out of its foot, held to the 20px groups the Figma script left. The scan typed into each variant before it had read the next one's width, and one text property fills them all, so it never saw a vertical Nav item or a vertical Divider. The component stand-in ignored a resize on a layer that already hugs, where Figma sets that axis to fixed, so a correct update read as refused.

**Not done.** A vertical Nav item's label still runs on one line, a question for the owner on the PR.
