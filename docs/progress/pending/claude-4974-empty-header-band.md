## (2026-12-05) — Popover and Dialog: a `header` switch removes the empty header band (#4974)

A navigation pilot built a menu panel from Popover and a drawer from the full Dialog, turned off both the title and the close button, and still got a blank band at the top. The earlier lane's diagnosis held: each switch hides only its own layer, so the `header` row stays a visible child of the panel. The panel keeps its gap after the row (`space.150` on Popover, `space.200` on Dialog), and the row itself may keep its last size. A Figma boolean shows or hides one layer, so no wiring of `title` and `close` can hide their parent when both are off.

**Owner decision A (2026-12-05):** a Figma-only `header` boolean on the header row of both components, on by default. Off hides the whole row, so the body starts at the panel's top padding. `title` and `close` keep working inside it. No new members: Popover stays at 1, Dialog at 16. In code an empty header is not rendered: Popover with no `title` and `showClose` false; Dialog with `hideTitle`, no description and no close button, where the visually hidden `<h2>` stays in the DOM outside the header and still names the dialog.

- **No executor change.** The header part becomes `optional` and the boolean is a `figmaOnly` entry, the shape Banner's `body` switch already uses on its `bodyRow` box. The plan carries `visibleProp: 'header'` on the row, and the executor already binds booleans to any node, so `EXECUTOR_REVISION` does not move.
- **The docs and `.ai.json`** (`docs.do`) say to turn the header off for a menu or drawer panel, and that turning off the title and close alone leaves its space. That copy is a DRAFT for the owner.
- **Popover's unverified note** about the header row collapsing is gone: the pilot answered it (it does not collapse), and the evolution entry records why.
- **Trap for a re-verifier:** turning off `title` and `close` and seeing the band is the expected result, not a regression. Only `header` removes the row.
