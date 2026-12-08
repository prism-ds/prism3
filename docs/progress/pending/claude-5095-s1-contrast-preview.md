## (2026-12-07) — Color › Contrast gains a contrast preview: by ground and every pair (#5095 S1)

The first build step of #5095, on the owner's decisions of 2026-12-07 (option A; preview rows link only, never edit), with every word owner-approved 2026-12-07 (on #5120, as written). Color › Contrast's preview gains a view switch: **Sections** (the preview #4804 drew, which the levers' sections still pair with, Q23), **By ground** (the wireframe's P1, the view the page opens on) and **All pairs** (P2). Inspect and the rail are untouched; S2 moves Tokens and removes Inspect.

### What each view shows

- **By ground.** One band per ground the engine measures against in the shown mode, in that ground's real color: the contrast floor first, then the page, the other backgrounds, the inverse ones, and each fill. On it, every ink or fill checked there, drawn on the ground, with its ratio, its floor and a mark. Mode chips (each with its count at or above floor, from the verdict) and filter chips (all, below floor, near floor, text, non-text). A tile is a disclosure (`aria-expanded`, and `aria-controls` naming the card while open) that opens a detail card: the ratio in each mode (with each mode's ground, where a role's ground moves by mode), why (below in which modes, near floor, a step picked by hand, an unresolved ground, a second ground from `alsoAgainst` or `tierChecks`, a wash and the ink it keeps legible), and links to the pages that set the pair and to its tokens, each mode's ground among them (Inspect › Tokens until S2).
- **All pairs.** Tiles for below floor, near floor, pass and the floor setting, then two tabs. **Roles** is exactly what the verdict counts (every role with a floor, in every mode), so below + near + pass is the verdict's total and below is its fail count. **Component pairs** is the contract table Inspect › Contrast shows. Rows run lowest margin first; each opens in a row of its own to say why and to link.

### Decisions inside the build, answered by the owner (2026-12-07, on #5120)

- **By ground is the view the page opens on**; Sections and All pairs stay. The Q23 pairs live in Sections, and the edit-reveal degrades in the other two views: an edit repaints the view in place and moves nothing, since a reveal never changes a view (`preview/follow-edit.ts`). Chosen, Sections reveals as before.
- **Near floor is under 0.25 above the floor** (`NEAR_FLOOR_MARGIN`; it was 0.5): on the default theme that is 180 of 1,115 checks (238 at 0.5), because the engine picks the step closest to each floor.
- **Text or not text** is read from the role's name (a `text`, `on-fill` or `placeholder` segment). Accepted as built.
- **Where a pair is set** is read from the role's family: interactive and link roles on Interactive, disabled roles and the floor on Contrast, everything else on Surfaces & fills. Accepted as built.
- **The mode chips** repeat the header's mode control (P1). Accepted as built.

### Changes after review

- **A focused By ground tile gets a halo.** Without it the focus ring failed 3:1 on dark and brand-fill grounds (2.48:1, and 1:1 on the band whose ground is the ring's own blue). With it, a focused tile gets a solid band in the card's color, about 6px wide, with the usual 2px ring inside it. It shows only on keyboard focus, on these tiles only. It is held for the owner's approval.
- **Section 27's ring reader now measures against a halo when one backs the ring.** It does so only when the halo is opaque, unblurred and reaches past the ring's outer edge. Every other ring is still measured against the ground behind the control. A halo 1px short or half-transparent is refused, and the ring fails against its real ground.
- **The By ground bands are now `role="group"`, not `<section>`** (D5 Q197: one `main` and no named region on a page). Each keeps its name from its heading.

### Data and independence

No engine change: `state/contrast-pairs.ts` reads `resolveAllModes` (the same cached resolve the verdict reads, one per edit), `tierChecks`, `warnings` and `resolvePreview().contracts`, and uses the verdict's own test (`ratio + 1e-9 < min`). `test-contrast-pairs.ts` holds the tally to `verdictOf` and one pair worked by hand (`foreground.brand` #1e1eff on neutral.050 #e9e9e9, 6.44:1, its WCAG ratio computed in the test). `test:chrome` section 5095 holds the drawn tiles and cells to the verdict line on the bar, after seeding a hand-picked step below its floor, the order by margin as read from the drawn ratios, the hand-worked ratio on the floor band, keyboard use, each tile's disclosure state, the near band's 0.25 by the drawn ratios, table semantics, no page scroll at 380, and that no control in the views writes the brand.
