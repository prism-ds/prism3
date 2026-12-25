## (2026-12-23) — Update file no longer offers a set for words no layer shows (#5918, #5919)

**What changed.** When another build of the plugin moved a set's definition, Update file now compares the plans before it calls the set due. If only the words moved, the set is offered only when its description or its usage panel would read differently. And a set with no usage panel is recorded again after a write, like any other.

**What a diff cannot show.**

- **#5902 moved half of this.** It compares plans under another build, but only when the definition's hash matched. A moved hash still answered "due" first.
- **The usage panel needed its own record.** It shows some of the definition's words, and neither the plans nor the description holds them, so "same plans" alone would have hidden a panel that is out of date. A lead set's entry now carries `text`, the hash the panel's own check uses.
- **An entry from before `text` can't say which words its panel shows.** If its definition moved, it reads due for its panel once. That offer can still find nothing to do; dropping it could hide a real one. Sets with no panel don't get it.
- **An empty `text` is on purpose.** A quiet re-record writes today's definition hash over the one that shows the words moved. The empty value keeps the set due until its panel is checked.
- **Within one build nothing changes.** There, only the brand can move a definition, and comparing plans on each step of a slider would project every set the lever reaches.
- **#5919 needed no page read.** The re-record can't tell a set with no panel from one whose panel is behind, so it no longer asks. The entry keeps its panel fields, and a panel that is behind still reads due.
- **A family's words now count.** The lead's `text` covers the Do and Don't items of its family, so a change to a member's words makes the lead due. Before, it made the member due, whose update draws no panel.

No executor file moved, so there is no `EXECUTOR_REVISION` bump. Not tried in real Figma.
