## (2026-12-22) — The current-page line and the selected tag's line are held at 3:1 on 7 surfaces (#5007)

**What changed.** Nothing on screen. The owner chose A on #5007: keep the colors, add a test, and have the accessibility text name the surfaces. Engine {{ENGINE_VERSION}}.

**Why the colors already pass.** The issue measured 2.59:1 to 2.92:1 in 10 cells, when the selected tint was 30%. #5185 made it 10%, and the lowest is now 3.23:1 at rest over the tint. Nothing protected that on the deeper surfaces: the Nav item contrast arm reads `background.primary` only.

**The arms.** In `packages/engine/test.ts`, all labeled `#5007 line contrast`:
- One arm each for the horizontal and vertical Nav item, and for Tag as Pill and as Underline. Each measures rest, hover, pressed and focus-visible on 7 surfaces in all 22 committed brand-modes, the added brand's two included. A line that sits on the tint is measured against the tint and against the bare surface beside it.
- A coverage arm fails if a committed brand or mode stops being measured.
- A copy arm holds the 1.4.11 line of both definitions to the same 7 surfaces.

The surfaces, the floor, the brand-modes and which lines have a tint are typed in the test, never read from the definitions. The colors are resolved live, so changing the tint in the engine fails the arms before anything is regenerated.

**The wording says "targets", not "clears".** The arms cover the committed brands. The engine enforces the line's 3:1 on `background.primary` for any brand, and not on the other 6 surfaces (that was option B, not chosen).

**The surfaces are named without code formatting,** because the component register (#2714) refuses a token name in a code span in this copy.
