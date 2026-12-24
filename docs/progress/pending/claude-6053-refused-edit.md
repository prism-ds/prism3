## (2026-12-23) — A refused edit goes back at once, so the edits after it are kept (#6053)

**What changed.** When the engine refuses an edit, Studio puts the brand back to the last one the engine took and keeps the reason on screen. Until now the refused value stayed in the working brand, the engine refused every later edit with it, and nothing made after it was stored, exported or sent to Figma.

**Why / what a diff cannot show.** #5734 had fixed this for an added brand's settings only, with its own snapshot. One rule in `resolve()` (`state/store.ts`) now covers every edit, so that snapshot is gone. The exception is a brand that ARRIVES refused (a file's own, or a reset to one): its edits stay, because each may be a step toward a brand that opens, and putting them back would swap in a different brand. `took` tells the two apart.

A control keeps its own text while it has focus, so a repaint alone left a refused pin's `#ff0000` in the field over a brand that no longer held it. `wentBack` lets a control be corrected in that one repaint. A drag is left alone until its release, so the thumb is not pulled from under the pointer.

**Trap for whoever re-verifies.** Suites used a refused edit through `__prism3TestEdit` to stand in for a brand that arrives broken. That now goes back, so the hook takes a third argument, `arrives`, for those arms.
