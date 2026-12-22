## (2026-12-21) — The skills say a control height is a floor, and how to check text spacing and reflow (#1758)

**What changed.** `prism3-build-component` (`styling.md`, beside the height-binding rule) and `prism3-build-ui` (beside
the `size.*` rule, and in the render check) each gain three short rules: a control height is `min-block-size` in code
(owner decision A1), text spacing holds (WCAG 1.4.12), and content reflows at 320 CSS px (1.4.10). Each names what WCAG
requires and what is Prism3's stricter rule (E1), with a check a reader can run.

**Why / what a diff cannot show.** The height rule is written for authors, not as a description of the shipped defs:
several still bind a fixed `height`, and Button's change is a separate PR. WCAG names no technique, so
`min-block-size` is stated as ours; browser zoom scales a px height with its text, and the clipping shows with
text-only enlargement or wider spacing. The build-component checks read the def first because no component ships as code
yet (#3408). Skills only: no def, emitted artifact or contract name moves, so there is no change note.
