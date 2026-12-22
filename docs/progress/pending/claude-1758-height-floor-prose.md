## (2026-12-21) — Eleven fixed-height defs say their height is a floor in code (#1758, PR 3)

**What changed.** One `codeOnly` entry each on the button family, `toggle-button`, `sign-in-button`, the four text fields, `counter` and `pagination-item`: the height is `min-block-size`, never `height`. Prose only.

**Why eleven, not thirteen.** The audit's table lists fifteen defs with text in a fixed-height box. Tag already ties its height to growth, and Divider already writes `min-block-size`, which leaves the split's thirteen. `tab-item` and `segmented-control-segment` are the other two; #5682 was editing their files, so their line follows once it lands.

**What a reader could trip on.** The dispositions differ on purpose. The four buttons are `carried`, because since #5653 Figma binds the same height as a minimum. The other seven are `lowered`, because Figma still fixes theirs. A PR that swaps one of those to a bound minimum has to change its disposition and its last sentence too.

**A floor changes what an override must undo.** PasswordField's Show button set `block-size: auto` to shrink to its label row, which undoes a fixed height and not a minimum. It now sets `min-block-size: 0` too. No other def shrinks a nested Button.

**What no gate holds.** Drift gates hold the prose to its generated record, not to being true. The gate that requires a floor statement is PR 4 of the split.
