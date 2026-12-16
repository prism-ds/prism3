## (2026-12-16) — Switch.Row: the description line and the trailing switch at fill width (#5435)

Switch.Row's Figma set now matches its code contract. It has the `description` boolean exactly as Checkbox.Row has it (Q853 A), and the switch sits at the trailing edge when a designer stretches the row (owner decision on #5435, then A on the pin mechanism).

### Why the root carries the space-between

The obvious build was to let the inner `content` box fill the row and justify it `space-between`. The host refuses that shape: growing or stretching a child across a frame whose width hugs freezes the frame's width at build time, so a placed row would stop hugging a longer label (`lint-fill-under-hug.ts`, Q537). Only the root's own direct children are distributed when a placed instance is set to FILL, which is Nav item's construction. So the root now holds `[textStack, controlCell]`, centered, `space-between`, and `content` is gone.

That put Q539's Q?3 A (keep the control on the label's first line) against Q?1 A (center a single line in the 36/44 floor) once a description makes the text two lines tall. The owner picked A: center both, so with the description on, the switch centers on the label and description together, the settings-row convention. This relaxes Q?3 A for Switch.Row only.

### The named exception, not a silent one

- `#1009 half 1` used to see only rows with a text child directly under them, so Switch.Row's new root would have passed it unexamined. A text column (a box holding only text) now counts as the text side, and `switch-row.row` sits in `CENTRE_OK` with the owner's reason. The widened arm found no other row.
- `#1201` asserts Switch.Row's root pairs `[textStack, controlCell]`, centered and `space-between`. The option rows keep their top-aligned `content`.
- `#2894` measures Switch.Row in its own arm: the control on a one-line label's center and on a two-line text's center, the ladder heights unchanged, Figma and code agreeing.
- `#3173` measures the description's start at the text column's start for Switch.Row, where the label leads.

### Notes

- `lint-executor-revision.ts` does not require a bump: the executor's code is unchanged, and the plan stamp already moves for Switch.Row. The revision rises to 85 anyway, per the owner's note on the issue, and `executor-reach.json` names `switch-row`.
- No placed consumers yet, so the reflow of existing rows is accepted. No master file is touched.
- The Update keeps the set and every member's key and id, but rebuilds the label, the control cell and the nested switch: the update path moves a node into an inserted frame (#2595), not up out of one. `test-update-apply.ts` "switch row — … (#5435)" holds that only `content`'s subtree is rebuilt. Filed separately.
- The description placeholder "Supporting text" is Checkbox.Row's and is DRAFT copy (#5435).
