## (2026-12-21) — docs/10 text-style row says what the styles bind (#5515)

**What changed.** `docs/10-figma-materialization.md` §4 row 3b and the paragraph after the table said letter spacing ships as FLOAT variables and is bound, and that styles bind `fontFamily`/`fontSize`/`fontWeight`. The shipped behavior differs: text styles bind family, size and cut (the STRING `fontStyle` variable, #1485), and bake line height and letter spacing as PERCENT. Row 3b and that paragraph now say so and point at §5 5b and `packages/engine/lint-lineheight-bake.ts`. The other 3b mentions (the §5 status line, the two "bindable form deferred" notes, and the parked follow-up) are marked superseded by §5 5b.

**Checked against code.** `apps/plugin/src/write-text-styles.ts` sets `lineHeight` and `letterSpacing` as PERCENT and its `bind` helper takes only `fontFamily`, `fontSize` and `fontStyle`; the `bound` count tallies those three.

**No gate reads this prose for truth.** The prose gates check spelling and voice only; the claims above were checked by hand against the plugin source. Docs only: no engine output, no change note.
