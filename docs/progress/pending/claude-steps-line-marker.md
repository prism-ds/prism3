## (2026-12-21) — The Steps line is a stroke and its filled marker is the brand color (#5564)

**What changed.** StepItem's line is a one-sided stroke (`strokeEdges`) in `border.tertiary`, and its current and complete
marker binds `foreground.brand`, `text.on-brand` and `icon.on-brand` (owner decisions D2 and D7 on #5564). **Why / what a
diff cannot show.** The disc already claims the `border` slot and `paintOf` can't tell which part asked, so the line needed
a second stroke slot, `line`; without it the line would be unpainted or the disc would be outlined at every status. The
`lint-paint` entry `step-item|current.fill` stays, with a corrected reason: arm 1 asks for the axis value as the role's
family, `current` names no family, and removing the entry fails the gate whichever role the disc binds.
