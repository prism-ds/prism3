## (2026-12-24) — Checkbox.Group says "required" in its name, not in an attribute its role ignores (#5865)

**What changed.** Checkbox.Group's `required` and `validation` props, its accessibility note, its implementation rule and one code-only note stop asking for `aria-required` and `aria-invalid` on `role="group"`. "Required" goes in the group's accessible name, and the error in the message its `aria-describedby` already carries. FieldLabel names the case beside Slider's, and the checkbox control no longer says a set takes `aria-invalid`. The wording is DRAFT.

**Why this way.** ARIA 1.2 lists the roles each attribute may be used on, and `group` is on neither list; `radiogroup` and `checkbox` are on both. The owner settled the same gap for Slider (Q-FL2.1 A), so this follows that answer and adds no new one. `aria-invalid` on every row was not chosen: the rows show the error without claiming it, which the definition already said.

**What a diff cannot show.** No screen reader was run. The code-only note is part of the Figma stamp, so `checkbox-group` moves in `component-surface.json` with nothing redrawn. The set had already moved since 0.240.0 (#6223), so nobody gets an extra update for it.
