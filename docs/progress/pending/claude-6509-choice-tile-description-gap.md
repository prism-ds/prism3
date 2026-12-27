## (2026-12-27) — Choice tile group: the description sits 4px under the question (#6509)

**What changed.** Owner decision B on #6509: the description sits 4px under the question, as on Radio.Group and Checkbox.Group, with 16px before the tiles. #6659 shipped 8px. With the description off, the group is drawn as before.

**What a diff cannot show.**

- **The way named with B loses hand edits, so it was not used.** Halving the group's gap and padding the tiles' slot looks the same on an untouched group. On a placed copy whose gap, group padding, slot padding or question someone changed, it moves the tiles by 4px, and nothing reports it: Update reads variants, not copies. Wrapping the question and the description in one box moves a copy with its question hidden by 8px, and gives the question a new parent.
- **What was built changes the hidden box only.** The text overlaps an empty 4px layer by 8px, so it starts 4px above its own box. Every layer already in a group keeps its id and every layout, size and paint field, in a group built before #6659 and in one built by #6659.
- **It needs an `EXECUTOR_REVISION`, and the PR takes no number.** The plugin's executor set every gap no variable holds back to 0. It now leaves one the plan writes. No variable can hold it, since no brand has a negative space token. The revision reaches `choice-tile-group` only.
- **A group's own gap set by hand still counts.** At a gap of 24 the description sits 20px under the question. Below 4 it starts to overlap the question, and with the question hidden it starts 4px above the group.
- **Not checked in a real Figma file.** Figma supports a negative gap, but one wider than the layer before it is only modeled here. If Figma held it back, the description would sit lower and nothing else would move.
