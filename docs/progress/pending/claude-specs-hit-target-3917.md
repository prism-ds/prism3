## (2026-12-26) — The component export carries press areas, and the Specs one what each prop holds (#3917, #5073)

**What changed.** Each component's `spec` in `component-contracts.json`, `specs.json` and a brand's component contract gains `hitTarget` where the definition has a `hit-target` token. The format goes to 1.12. The name is the owner's (2026-12-25).

**Why this, and this way.** Q142 A (#3506) put corners, strokes, focus rings and motion in the export so a generator reads one file. This was one of two facts left over, kept in `packages/css/residual.ts` on `poc/arm-1`. It follows `focusRing` and `motion`: read from the definition, because the design file holds neither. The walk covers every component, as #4047 asked, so Toggle button, Banner and Toast are in too.

**The other fact waits.** Which part the pending spinner replaces was to ride beside it as `overlays`. The owner left it out (2026-12-25): it can be added when the code side is built, under a clearer name. The definitions keep `replaces` and `overlaysWhenAbsent`, so #3917 stays open for it.

**What a diff cannot show.** A brand's size setting narrows the size axis and leaves `def.tokens` whole, so reading the tokens alone listed sizes the brand had turned off. No example brand turns a size off, so the test builds one. The Specs-format projection has no place for the field and leaves it out, as it does `focusRing` and `motion`.

**The Specs export (#5073, first half).** Each content prop's entry from the content model rides on that prop's `$extensions["com.prism3"].contentModel`, whole: 98 props in 53 of the 76 components. The Specs schema closes a component and opens `$extensions` on a prop, so the prop is the one place it can go. `check-specs.mjs` compares both files and fails by name on a missing or changed entry, or on one that names no prop. The second half, the plugin's doc panel, needs the owner's wording, so #5073 stays open.
