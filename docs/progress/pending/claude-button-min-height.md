## (2026-12-21) — Button hugs above a bound minimum height (#1758, owner decision A1)

**What changed.** The container of `button`, `button-destructive`, `button-neutral` and `toggle-button` binds `minHeight: size.{size}.height` and hugs, where it fixed `height` to the same key. This is PR 1 of the split on #1758; the minimum width still waits on a token decision, and the fields, tags and tabs follow in their own PRs.

**What the sweep missed.** It called this a pure def swap. `applyButtonLayout` reads the root's `height` to compute the minimum width and refuses a root without one, so it now reads `minHeight`. No executor file moves.

**What holds one line at the old height.** `test.ts`'s `#1758 one-line button height` adds padding, border and the taller of the label line box and an icon, against a height ladder typed in the test. The border counts because #4599 put it in layout, and the icon is taller than the label's line at every size in every example brand, so the sweep's "padding x 2 + line box" alone would understate the need.

**What it does not hold.** A mode denser than its brand (`modeLevers.<mode>.density`) takes the mode's height and keeps the brand's padding (`docs/28` §5.4.3). The fixed height hid that overflow; a hugging button grows by it. No committed brand sets one. The options are on the PR for the owner.

**The spec panel.** `planSpecPanel` draws a part's `height` and has never drawn `minHeight`, so the four buttons lose the height mark on their spec sheets, as Select, the rows and Accordion already do. `specs/plan redlines` in `test-doc-panel.ts` fails on it by name. The fix is a drawing decision for the owner, so it is on the PR and not picked here.

**The test hosts.** The engine's Figma stub ignored a bound `minHeight` and gave the control heights hashed values. It now floors on the binding and resolves `size/{sm,md,lg}/height` at 36/44/56, so its button set is 648 high where it was 348, and the placement fixtures moved with it. The plugin shim already modeled the floor; two of its literals moved.
