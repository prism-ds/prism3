## (2026-12-05) — The usage panel shows Avoid when in full (#4930)

The #4895 Mac check found Button's usage panel stopping its Avoid when text after "Switch.Row.", though Button's Figma description carries the whole line.

### Diagnosis

It was the panel's own rule, not the layout. Each Overview row went through `firstSentences(text, 2)` (`doc-panel.ts`, the `overview` case), the "each cut to two sentences" rule approved with the wireframe (Q406.2 A, "shorter than the page"). Button's Avoid when is seven sentences, so five routes were dropped. The text node already hugs (`textAutoResize = 'HEIGHT'`) and has no character cap, and the sentence split needs whitespace after the stop, so a dotted name like `Switch.Row` was never a break. Owner decision A (2026-12-05): Avoid when shows in full, and Purpose and Use when keep the cut.

### The change

- `PANEL_FULL_ROWS` (`doc-panel.ts`) names the Overview rows drawn in full: `Avoid when`. The `overview` case passes no cut for them. The file header's record of the panel rule states the exception and cites the decision.
- No executor file moves, so no `EXECUTOR_REVISION` raise. The plan's hash moves for every panel whose Avoid when runs past two sentences (10 leads today, Button among them), so those panels are due on the next Update, as the decision expects. `PANEL_FORMAT` is not raised: the plan moves, not the layout.

### Tests

`test-doc-panel.ts`, the new `avoid/` arm. Button's Avoid when, typed by hand, is all seven sentences, and each of the five routes after Switch.Row is on the panel. No def today has a Purpose or Use when past two sentences, so a probe Button with three-sentence rows keeps the cut checked, each opening on a dotted name. Mutations, each failing by name: Avoid when cut to two again → `avoid/button`, `avoid/button routes`; every Overview row in full → `avoid/purpose cut`, `avoid/use-when cut`; the sentence split taking no whitespace after the stop → `avoid/dotted name`, `avoid/purpose cut`, `avoid/use-when cut`, `avoid/button`, `avoid/button routes`.
