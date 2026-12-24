## (2026-12-24) — Contrast's samples keep their colors in a Windows contrast theme (#6332)

**What changed.** On Color › Contrast, By ground and All pairs draw each ink on the ground it is measured on again when forced colors is on. Both
came out as empty boxes and plain text. Without forced colors nothing changes.

**Why / what a diff cannot show.** The chrome's rule already says the brand's specimens keep their colors, by a list of classes, and
these arrived later (#5120) and were never added. The gate that holds the rule reads nodes with a `specimen` hook or
`data-content`, and these carry `data-specimen`, so it could not see them either. The ground has to opt out with the ink: an
ink alone, on the system's page color, would show a contrast nobody has.

**Trap.** A tile sits between its ground and its sample and is a control, so it is put back to `auto`; without that line it
inherits the ground's opt-out.
