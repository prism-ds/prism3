## (2026-12-22) — The four fields and Counter hug above a bound minimum height (#1758)

**What changed.** The control of `text-field`, `password-field`, `search-field`, `card-number-field` and `counter` binds `minHeight: size.{size}.height` and hugs, where it fixed `height` to the same key, as Select and Button do. This is PR 3 of the split on #1758. Each def's `codeOnly` height line is `carried` now and says Figma binds the height as the frame's minimum.

**What the sweep missed: ghost Counter.** The sweep called Counter a pure swap. Its ghost row holds round buttons that are already as tall as the row, and the row carries a transparent 1px border that takes layout space (#4599), so hugging made it 2px taller at every size and density, the dismissible Tag's fault again. The control now states its four sides apart (`strokeEdges`): ghost takes none at the top and bottom and keeps its 1px at the two ends, so neither its height nor its width moves. Outline binds the same weight on all four sides as before. On a real file a bound `strokeWeight` already reads back on the four sides (#1332), so Update rewrites fields that are there.

**No unsafe fill.** The shape that froze in the 2026-12-22 measurement, a child that grows down a hugging column with a bound minimum, is in none of the five. The control is a row; `content` grows along its width, which is fixed, and nothing stretches across its height.

**The empty field's caret.** It is laid over the placeholder's start out of the flow and pinned to the top (#4706), so it is centered while it is one line tall. A designer who sets larger text on a placed instance sees it stay at the top of the text line. That was so before this change, and moving it means an executor edit.

**A denser mode.** `docs/28` §5.4.3 applies here as it does to Button: a mode denser than its brand keeps the brand's padding, so a large field in it can stand taller than the mode's height. No committed brand sets one.
