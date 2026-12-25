## (2026-12-24) — The component export carries press areas and what a pending spinner replaces, and the Specs one what each prop holds (#3917, #5073)

**What changed.** Each component's `spec` in `component-defs.json`, `specs.json` and a brand's component contract gains `hitTarget` and `overlays` where the definition has them. The format goes to 1.12. The two field names are DRAFT.

**Why these, and this way.** Q142 A (#3506) put corners, strokes, focus rings and motion in the export so a generator reads one file. These were the two facts left over, kept in `packages/css/residual.ts` on `poc/arm-1`. They follow `focusRing` and `motion`: read from the definition, because the design file holds neither. The walk covers every component, as #4047 asked, so Toggle button, Banner, Toast and the icon buttons are in too.

**What a diff cannot show.** The plan does hold the spinner's outcome in each variant, but not the rule, and a generator can't work the rule out from the variants. The Specs-format projection has no place for either field, so it leaves them out, as it does `focusRing` and `motion`. On `poc/arm-1`, `residual.ts` can go once that branch takes this.

**The Specs export (#5073, first half).** Each content prop's entry from the content model rides on that prop's `$extensions["com.prism3"].contentModel`, whole: 98 props in 53 of the 76 components. The Specs schema closes a component and opens `$extensions` on a prop, so the prop is the one place it can go. `check-specs.mjs` compares both files and fails by name on a missing or changed entry, or on one that names no prop. The second half, the plugin's doc panel, needs the owner's wording, so #5073 stays open.
