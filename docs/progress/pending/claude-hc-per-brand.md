## (2026-12-22) — High contrast per brand (#4472, phase 3 PR 1)

**What changed.** An added brand has its own HC light and HC dark, generated from its light and dark. In Figma each high-contrast color role and each HC dark shadow follows the brand switch. Studio marks those modes as derived, and the plugin's color override check refuses an edit to one.

**Why / what a diff cannot show.** The generated modes live on the resolved theme's `customModes` and never in the input, so every check on a per-mode setting refuses them with no new rule. Nearly every surface then worked by itself. The ones that didn't had spelled "light or dark" by hand: the read-back's `COLOR_TWIN` sorted a high-contrast color as a number, Studio's `isDerived` read built-in names only, and about ten `test.ts` arms used `startsWith('hc-')`, which held `brand-b-hc-light` to light's easier bars and still passed. If a later arm asks whether a mode is high contrast, use the mode's kind or `(^|-)hc-`.

**Counts moved since the plan.** 252 color roles per appearance rather than 250, and 10 font rows since #5679, so Prism3 with Brand B is 566 to 1,096 `brand` variables (the plan said 562 to 1,088).

**Trap.** Turning Dark off in Studio takes the file's HC dark with it, and now each brand's HC dark too, so the confirm's pair count includes them.
