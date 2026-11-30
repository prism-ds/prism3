## (2026-11-30) — Studio drops `selectEl` and the dead `.select` rules (#4728)

**What changed.** The style guide's ground picker was built with `selectEl('cap')`, which minted `select cap`, and the next statement overwrote the class with `p3-select p3-sg-ground`. So no page ever drew `.select` or `.select.cap`, but because the class was still minted, #4722 had to keep those rules. The picker now builds the chrome's select directly (`el('select', 'p3-select p3-sg-ground')`), and `selectEl`, its last caller gone, is removed. With nothing minting `select`, the whole legacy family goes: `.select`, `.select:disabled`, `.select.sm`, `.select.fill`, `.select.cap`, `.mtbl-mode .select` and `.mtbl-mode .select.set`, with the comments that explained them. The B2 focus-ring list `:is(.pvseg-b,.pv-tscroll,.select):focus-visible` loses `.select`.

**Why the picker cannot change.** The element it produces is the same: a `select` whose class is `p3-select p3-sg-ground` and whose `data-p3` is `style-guide-ground`, set in the same order. The old class lived only between two statements, before the element joined the document, so no style ever applied to it.

**How the rules were proved dead.** No `select` class token is minted anywhere in `apps/studio/src` or `apps/plugin/src` after the change: no `el()`/`h()` class string, `className`, `classList`, `mix()` or template-built name. Every removed key was already in `live-css.json`'s dead set. The `:is` rule is live, so `lint:live-css` refused the edit by name until the accept named that one key with `--allow`.

**Left alone.** `--ctl-py` in `:root` has no consumer now that `.select` and `.seg-b` are gone, but removing a property from a live rule is a separate accept; filed as #4737.
