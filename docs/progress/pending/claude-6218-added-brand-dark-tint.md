## (2026-12-24) — An added brand's dark mode shows the shadow tint it ships (#6218, A17 of #6158)

**What changed.** Studio's Shadow tint amount said 0.35 for an unset Brand B dark mode, and that mode's shadows ship black. `inheritedShadow` now gives 0 there, as it does for the file's Dark. Owner decision A on #6218. No shipped value moves.

**Whatever hue is set.** An added brand's light and dark must hold the same settings, and the engine gives the brand's tint to light alone (`setsDarkTint`, `theme-brand.ts`). So an added brand's dark mode shows 0 with a hue set too, where the file's own Dark would show the brand's amount.

**Why the test missed it.** The one line about that mode ran on a fixture with Brand B taken out, so the mode didn't exist. The new arms keep Brand B and read each amount from the engine as well.
