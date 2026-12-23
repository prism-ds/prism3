## (2026-12-22) — The dark page starts at neutral 900, with softer main text and stronger supporting text (#5792, PR 3 of 4)

**What changed.** With no page of its own, a brand's dark mode starts at neutral 900, one step lighter than 950, and every tier above it moves with it (owner, Q5792.1 B). Main text on it is neutral 050 (Q5792.2 B). Secondary text, placeholders and status words take the first step that reaches 6:1; the bar a check holds stays 4.5:1 (Q5792.3 B). The reference brand's secondary text takes the same aim, measured on the page, the ground that brand fits it on. The gray button and the disabled fill move to 800 and 700, or they would be the card's color. Light and both high contrast modes don't move.

**What a diff cannot show.** Three things follow from the page and would each have been a quiet regression.

- *Light's gray wash.* The wash is one opacity step for every mode, set by the faintest one, which was dark's gray 850 on 950. A lighter gray dropped the step from 50 to 40 and light's wash with it. The visibility check keeps reading the gray it was set on (`grayGuard`).
- *A segmented control's pressed label.* The neutral text states walked two steps per state, and from 050 that put pressed at 3.5:1 on the lighter track. They walk one step in dark now: 050, 100, 150.
- *A declared floor.* `surfaces.dark.floorStep: 950` with no page of its own meant "the floor is the page". It still does, on the new page, so a brand that says so keeps building. High contrast dark keeps its floor of 900: it comes from the old page, not the new one.

`border.primary` and `border.secondary` in dark are now 700 and 650, half a step apart, where Q270.2 had asked for a full step. The values are the approved table's; the closer spacing is flagged on the PR for the owner.

The Studio's contrast setting showed high contrast dark the step dark is measured on. The two were the same until this change; `floorModeOf` now reads the mode's own.

Text in a fill's color in the shadcn theme loses contrast on the lighter page (about 4.2:1 to 3.9:1). The owner accepted it (Q5792.11 A); the recorded limits name the decision, and #5876 is the fix.
