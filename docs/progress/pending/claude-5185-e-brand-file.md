## (2026-12-09) — Prism3's brand file follows the 2026-12-08 design review (#5185 slice E)

**What changed.** `packages/engine/examples/prism3.design.md`, the default theme the studio and the plugin open with, takes the owner's decisions on #5185. The primary is #026DFD and the accent #47C3FB, converted with `oklch.ts`; both round-trip to their hex inside sRGB. The accent drives only the two gradients. The `status` block is gone, so the four status colors derive from the palette (danger takes its own red at hue 27, because the blue is not red). Display and title are on Instrument Serif, upright. `outlineInteraction: solid-tint` with `outlineWash` 10 / 20, `buttonIcons: edges`, `buttonMinWidthMultiplier: 1.75` and `buttonBorderWeight: hairline` are stated. The surfaces go back to the engine's.

**Overrides.** With #5193's rules in, the owner's hand overrides were measured one by one against the derivation, with no overrides at all. The card ladder (025 / 050 / 100), the five subtle tints (now 025, where the file pinned 050), `text.<status>` 550, `foreground.success` 500 and `border.info` 400 match the derivation, so those overrides are gone. Five border picks still differ. One is held, in light and Brand B: `border.primary` 050 (derived 100), decorative, with no floor. The other four would fail the build, so they stay derived and go to the owner:
- `border.secondary` 150 (derived 250) is 1.57:1, under the decorative rung's ~2:1 (`test.ts` #2569).
- `border.tertiary` 400 (derived 500) is 2.37:1 on `background.tertiary`, which fails its mode contract.
- `border.success|warning|danger` 400 (derived 450) clear 3:1 on the page but measure 2.65 to 2.72:1 on the field's inset, `background.secondary`. That fails the SC 1.4.11 field gates (#1782, #1710, #2751, #2695). The override check re-rates an override on the page only, so the engine itself did not warn; the component gates caught it.

**The deletion record.** `solid-tint` emits `interactive.primary.subtle-fill.selected` again, which #4604's `prism3-hover-fill-none-4604` deletion claimed had left. `test.ts`'s deletions check 2 and `lint-push-base`'s squash replay both failed on it, so its domain now names only the 18 `overlay` variables, which stay gone.

**Tests re-pinned.** Engine and studio tests that typed Prism3's old values as literals are re-measured on the new brand, each with its history in the comment. The #1773 tie-rule witness keeps prism3 on its former #1E1EFF primary, because the new primary is no near-tie. The tag's `overlay` arms hold a `solid-tint` brand on the default wash, as they held `none`. Instrument Serif joins the studio's known-weights map at 400, its one weight.

**Not done here.** Brand B's italic headings: `italicDefault` is brand-wide, and `ModeLevers` has no per-mode italic, so a custom mode cannot turn it on. Filed as a sub-issue of #5185.

**Trap for re-verification.** A held override is checked against the page only. Re-measure the field status borders on `background.secondary` (the inset) and on the hover wash, not on the page.
