## (2026-12-30) — Update file leaves a shadow link as it is, and finishes (#6945)

**What changed.** The in-place update's pass that removes links a plan no longer lists now skips the keys of `boundVariables` that
`setBoundVariable` doesn't take (`effects`, `layoutGrids`, `componentProperties`, `textRangeFills`, `fills`, `strokes`), and a
refused removal is one miss line instead of a throw. `EXECUTOR_REVISION` rises.
**Why / what a diff cannot show.** A member with a linked shadow style reports `effects`, Figma throws on
`setBoundVariable('effects', null)`, and Update file stopped there. The shim accepted any name, so no suite could see it; it now
refuses those names. The paste builds fresh and has no such pass.
