## (2026-12-22) — Code input's cell says how it is named and labeled (#4527)

**What changed.** `code-input-cell` gains `content.labelPattern` (DRAFT wording), and an `engine-test` arm holds every def
with interaction states to a def-level `content` entry.

**Why / what a diff cannot show.** The cell is `aria-hidden` and never focused, so the honest answer to "how is it labeled"
is "it is not": the wording follows Slider's thumb ("None of its own. …") and restates only the cell's own accessibility
fields and its `digit` prop. The arm reads `states`, so Focus ring, which has none and draws no text, stays without an
entry. Code input itself is still in `NOT_YET_MODELED` (#5072): that is the content model, a different field.
