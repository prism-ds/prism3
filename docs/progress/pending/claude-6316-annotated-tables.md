## (2026-12-24) — A style guide table with someone's note on it is never removed as untouched (#6316, #5961)

**What changed.** Prism3 removes a table it no longer draws when nobody has changed it, and Clean up offers the untouched ones once Docs' style guides are None. "Changed" came from the table's print, which reads no annotation, prototype link, web link, export setting, dev status, lock, dash, mask, underline or turn. A table with only one of those was removed as untouched. It now counts as edited: a run keeps it and says so, and Clean up doesn't offer it.

**No new print.** Prism3 never writes any of these on a table, so finding one is proof enough. That covers tables drawn before this too, and no table reads as edited because of an upgrade. #5961 suggested a third form of the print. It would have covered neither, and it would have collided with the one #6188 adds.

**One rule for a person and an agent.** #6307 had added this check for an agent's `panels-clean` alone. It moved into `touchedOf`, which a run, Clean up and the agent all ask.

**Left in #5961.** Letter case, letter spacing, line height, alignment and clipping. Prism3 sets some of these itself or takes them from the theme, so telling a person's apart needs them recorded when the table is drawn.

**Trap.** A turned layer inside an instance is its component's own: the icon part of `_Docs-specimen` has one at 45°.

**Usage panels have the same gap**, and lose the note at an ordinary update. Filed as #6396: their components bring prototype links of their own, so the rule needs more care there.
