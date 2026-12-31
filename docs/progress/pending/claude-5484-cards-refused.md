## (2026-12-30) — A refused change says why in plain words, on a card (#5484, step 7)

**What changed.** A change the engine refuses is a Warning card: what happened, why in plain words, and the engine's own text behind Details. It was a red strip that opened with an engine path. The first breakpoint's one-click fix, and the note that a Reset moved a gradient's color (#4472), moved with it. The words are DRAFT.

**Why / what a diff cannot show.**
- **Ten common refusals have plain words** (Q-MS2 A). Any other says "Details says why." The list knows a refusal by the engine's wording, so `test-refused-words.ts` makes the engine refuse all ten for real, a brand each, and one the engine rewords fails there by name.
- **Refused again, it comes back.** Dismissed, the card stays away until the person tries a change that is refused, in the same words or others. The store counts refusals for that, as the words alone can't tell a second try from a rebuild.
- **No button on most of them.** The change has gone back by itself since #6053, so there is nothing to undo.
- **`test-error-bar-line.ts` is gone:** it held how the refusal joined the strip's sentence with a dash, and no sentence joins one now.
- **The setting still says it too,** in the engine's words, beside the field. Those are the inline messages (round one, step 6), which wait for the owner's yes on their words.
