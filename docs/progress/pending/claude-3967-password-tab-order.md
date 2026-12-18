## (2026-12-17) — Password field: Tab reaches Show/Hide, then the input (#3967)

**What changed.** The owner's decision Q3967.1 A. Password field's `accessibility.keyboard` now reads "Tab reaches the Show/Hide button on the label row, then the input". It used to say the reverse. The button sits on the label row above the box (Q301.2 B), and both delivery forms put it first in the page, so the old line contradicted the same line's "Tab order follows the visual order". `codeOnly` already placed the button "after the label". Only the def's prose and its two generated docs move. Markup, Figma and the contract don't change. Engine {{ENGINE_VERSION}}.

**The arm.** `#3967 password-field` in `packages/engine/test.ts` takes its order from the built anatomy, not the prose: `toggle` sits under `labelRow` and comes before `entry` under `control`. The keyboard line must name the button before the input in the same order. Putting the old line back fails the arm by name. So would a layout change that moved the toggle into the box, unless the line moved with it.

**Left for the POC.** The S5 keyboard suite on `poc/arm-1` (`apps/storybook/check-keyboard.ts`) records button-then-input as a named known exception. That branch isn't on `main`, so the exception becomes the expected order there when that suite next lands.
