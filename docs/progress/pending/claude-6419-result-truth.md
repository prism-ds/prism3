## (2026-12-24) — A run that kept your edits says so, and names the version it saved (#6419, #6418)

**What changed.** PR 2 of "Your work in a file Prism3 updates" (#5484). A run that kept a person's edits reads "File updated", with how many were kept, on the receipt and in History. Each set's row says its own. The receipt names the version Figma saved first.

**Why / what a diff cannot show.**
- **One cause, four stories.** A set the update could change nothing in, because every variant it had work for holds a hand edit, was counted as "not updated". That made the step failed, so the panel said "Stopped at the update", and it marked every set it had seen no progress for as "Not run".
- **The rows no longer guess.** The host sends how each set went (`results`), and a row reads its own. A set with no result was never reached, so "Not run" means that again.
- **Not checked is unchanged.** A set left for want of a record is still "not updated" (#2364). PR 6 of the brief gives it its own state.
- **A renamed layer is one edit.** The record reads it as one layer removed, one added, and the layer around them changed. `editsIn` counts it once, so a recolor on that surrounding layer in the same variant isn't counted beside it.
- **The first version is the one named.** A run with Theme, components and style guides saves several. Only the first brings back everything.
- **#6418 is not closed by this.** One renamed layer still turns the set's updates off. The row now says so; keeping the set on is PR 7, which changes the drawing code.
