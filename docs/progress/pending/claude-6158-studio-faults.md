## (2026-12-23) — Six Studio faults that no suite caught each fail a test (#6158)

**What changed.** Tests in five existing places: the component specs download, the narrow container slider, the preview's mode chip, the contrast view's filters, a saved brand's link list, and a drag let go on a refused value. No shipped file moves.

**Why nothing failed before.** Four of the six are controls no suite pressed, or pressed one side of: only Below floor of the four contrast filters was clicked, only the Maximum width slider was moved, the specs download was checked for its components and not for its brand, and nothing read a mode chip after an edit made a pair fail.

**Left out: the unset shadow tint of a second brand's dark mode (A17).** The control shows 0.35 and the engine uses 0, so a test would pin one of two answers that disagree. It is #6218, with the question for the owner.

**For whoever re-verifies.** The link-list repair moved to `packages/engine/stored-brand.ts` in #6080, so that fault goes in there now, not in `legacy-input.ts`. The mode chip test edits through the page's test hook, which writes one path and rebuilds, as a control's edit does.
