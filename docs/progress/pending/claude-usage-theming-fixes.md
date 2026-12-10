## (2026-12-09) — Usage panels: Theming hugs its examples, and each mode shows a member that reads on its ground (#5241, #5242)

Two bugs in the usage panel's Theming section, from the owner's draw of a template file's usage guidelines.

- **#5241, the modes row was 100px tall.**
  - The panel's own `frame()` set `layoutMode` and nothing else. A frame `createFrame` makes keeps a fixed 100px height on any axis it isn't told to hug, so the horizontal row of light and dark clipped whatever was taller. A Text field's mode is 132 tall with its stage and caption.
  - The spec panel had the same bug and fixed it with `hugY` (#4883). The usage panel's `frame()` now hugs the same way, so the modes row and the header, section and anatomy-entry frames do too.
  - Each mode's frame is the `_Doc-block` Specimen block, whose main already hugs with 24 on every side of its stage. The style guide's token cells set both axes to AUTO, so neither needed a change.
- **#5242, a provider's black mark on the dark frame.**
  - Theming showed the default member in every mode. That's right for a member whose colors are bound: they follow the mode.
  - A provider's colors don't follow it. Wallet button's default, Apple Pay's `any` style, is the black logo on no ground, and Sign-in button's is the black Apple button.
  - Each mode's example is now picked by measurement (`groundExample`). A member whose visible paint is all literal is judged by the fill of its largest painted layer against the stage's ground in that mode, read from the file's `color/background/secondary` with its aliases followed, at 3:1 (WCAG 1.4.11).
  - Under that floor, it takes the first one-axis sibling, the value sharing most of the default's, that clears it. A sibling that differs only by `state` is never one: an example shows a member at rest.
  - When no member clears it, the default stays, and the run says so in its own clause, not among the parts not written, since that example was written: "The dark example of wallet-button is drawn at 1.23:1 on its ground, under the 3:1 floor for a non-text mark; no member of its set clears it, so it shows the default" (the owner's wording, 2026-12-10).
  - A mode that shows another member names its style in its caption, `Dark · White` (`groundCaption`, owner decision B on #5244). A mode showing the default keeps the mode alone.
  - A member with any bound color keeps its default. That includes `surface=inverse`, which is a ground within one mode: picking it for dark would draw the reverse of this bug.
  - ProviderLogo is emitted as separate components, with no set and so no panel. A provider added to a set is judged the day it lands, since nothing is listed by def.
- **`PANEL_FORMAT` 9 → 10, not `EXECUTOR_REVISION`.** The usage panel is outside the component executor: `lint-executor-revision` walks `write-components.ts` and what it imports, which doesn't reach `doc-panel.ts`, and reads revision 80 unchanged. Raising it would make every set due for a member re-apply that changes nothing, with an `executor-reach.json` entry naming sets no drawing moved. `PANEL_FORMAT` is the panel's own counter: raising it makes every drawn panel due once.
- **The shim's SVG importer reads three-digit hex.** Apple Pay's button marks write `fill="#FFF"`, which Figma's importer reads and the shim didn't, so those vectors had no fill there.
- **Tests (`test-doc-panel.ts`)**, each failing by name under its mutation:
  - `theming/hug` runs under `strictHeight`. Nothing in Theming may run past its parent's box, and the modes row must hug. With `hugY` dropped from `frame`, a block 208 tall runs past a 100px row by 108.
  - `theming/ground` builds Wallet button and Sign-in button with the real executor, their provider marks first, against typed grounds. It types which style each mode shows, and reads the contrast with its own rule: the root's fill, else every glyph fill.
    - Every mode given the default reads `a glyph fill 1.23:1`.
    - Button must show its own default member in both modes. Reading a bound color as a literal one swaps it.
    - A darkened Wallet button set, where no member clears 3:1, shows the default and gives the owner's clause; listed among the misses instead, it fails by name. A planted set pins the pick to one axis and never `state`: the reviewer's `diff.length >= 1` and a `state` sibling each fail `theming/ground planted`.
    - Each mode's caption is typed. Left as the mode alone, the dark caption reads `"Dark"` for both provider sets.
- **Traps for the next lane.**
  - **The shim numbers each one's nodes from 1, and a doc-panel swap looks a member up by id on every page.** A section that builds through `prebuildDependencies` must rename every node on its page, not just the set's. Otherwise a later section's specimen copies the wrong member: it moved `width/room`'s panel from 644 to 1056.
  - **The shim gives a bound paint a white placeholder color.** A test that relies on a bound member's color has to give it one.
