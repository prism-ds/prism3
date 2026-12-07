## (2026-12-07) — Color › Contrast gains a contrast preview: by ground and every pair (#5095 S1)

The first build step of #5095, on the owner's decisions of 2026-12-07 (option A; preview rows link only, never edit; every word a DRAFT). Color › Contrast's preview gains a view switch: **Sections** (the preview #4804 drew, which the levers' sections still pair with, Q23), **By ground** (the wireframe's P1) and **All pairs** (P2). Inspect and the rail are untouched; S2 moves Tokens and removes Inspect.

### What each view shows

- **By ground.** One band per ground the engine measures against in the shown mode, in that ground's real color: the contrast floor first, then the page, the other backgrounds, the inverse ones, and each fill. On it, every ink or fill checked there, drawn on the ground, with its ratio, its floor and a mark. Mode chips (each with its count at or above floor, from the verdict) and filter chips (all, below floor, near floor, text, non-text). A tile opens a detail card: the ratio in each mode, why (below in which modes, near floor, a step picked by hand, an unresolved ground, a second ground from `alsoAgainst` or `tierChecks`, a wash and the ink it keeps legible), and links to the pages that set the pair and to its two tokens (Inspect › Tokens until S2).
- **All pairs.** Tiles for below floor, near floor, pass and the floor setting, then two tabs. **Roles** is exactly what the verdict counts (every role with a floor, in every mode), so below + near + pass is the verdict's total and below is its fail count. **Component pairs** is the contract table Inspect › Contrast shows. Rows run lowest margin first; each opens in a row of its own to say why and to link.

### Decisions inside the build, flagged for the owner

- **Sections stays the view the page opens on.** The edit-reveal and every Q23 pair keep their home; the contrast views are one press away. Which view opens first is the owner's call.
- **Near floor is under 0.5 above the floor** (`NEAR_FLOOR_MARGIN`), a placeholder: on the default theme that is 238 of 1,115 checks, because the engine picks the step closest to each floor.
- **Text or not text** is read from the role's name (a `text`, `on-fill` or `placeholder` segment).
- **Where a pair is set** is read from the role's family: interactive and link roles on Interactive, disabled roles and the floor on Contrast, everything else on Surfaces & fills.

### Data and independence

No engine change: `state/contrast-pairs.ts` reads `resolveAllModes` (the same cached resolve the verdict reads, one per edit), `tierChecks`, `warnings` and `resolvePreview().contracts`, and uses the verdict's own test (`ratio + 1e-9 < min`). `test-contrast-pairs.ts` holds the tally to `verdictOf` and one pair worked by hand (`foreground.brand` #1e1eff on neutral.050 #e9e9e9, 6.44:1, its WCAG ratio computed in the test). `test:chrome` section 5095 holds the drawn tiles and cells to the verdict line on the bar, after seeding a hand-picked step below its floor, the order by margin as read from the drawn ratios, the hand-worked ratio on the floor band, keyboard use, table semantics, no page scroll at 380, and that no control in the views writes the brand.
