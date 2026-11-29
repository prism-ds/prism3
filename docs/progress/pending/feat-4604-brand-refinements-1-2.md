## (2026-11-28) — Prism3 brand: subtle tints one step lighter, Hover fill None (#4604 entries 1 and 2)

The owner's first two refinements, tried in a themed file, now live in `examples/prism3.design.md`, so contrast is checked and every output picks them up.

- **Entry 1:** in light, the five subtle tint surfaces point at step 050 of their ramps through `overrides.light`. That's the same per-mode role override a Studio session writes, so no new lever was needed. Overrides are fed into derivation (#979), so each status ink is measured on the lighter tint. A lighter tint only raises ink contrast, and nothing else moved.
  - Brand B takes the same five tints (owner, 2026-11-29, Q1 A) through `overrides.brand-b`. A custom mode reads only its own overrides, never its base's (#1946), so the five lines are restated, and Brand B's brand tint names its own primary, `brand-b-primary`. Every test fixture that strips Brand B (six Studio suites, `test-chrome`, the plugin style guide) now strips `overrides['brand-b']` too, as `removeCustomMode` does; left behind, it names a mode the brand no longer has and the engine refuses the input.
  - Owner decisions on the PR (2026-11-29, Q1 to Q6 all A). Two follow-ups are filed: #4691 (a role-relative tint-step setting, which would also stop the overrides holding the status palettes in Studio) and #4692 (a Spectacular re-run to replace the button fixture's dated hand trim).
- **Entry 2:** Hover fill → None writes `outlineInteraction: none`. The house brand is the first committed brand on that method, which is why its fallout was larger than the one-line edit:
  - The token contract doesn't move. The `minimal-levers` corpus member already demotes the wash names to brand-dependent (#957).
  - The three field status borders go back to their 500 anchor in every mode. They had been pushed deeper only to clear the hover wash (#1782).
  - `emit-analysis-reports.ts` and `emit-spec-supplement.ts` read component definitions against prism3's emission. They now pass each definition through `applyOutlineInteraction` with the brand's own method first. Without that, the reports threw on a missing wash, and the supplement listed wash tokens as code-only names with no custom property behind them.
  - Several `test.ts` arms used prism3 as "the brand on the default wash". Each now holds prism3 at `overlay-neutral` explicitly, or reads the wash family as absent through a typed `BRAND_NO_WASH` set:
    - the Tag and Pagination contrast cells;
    - the #3072 override refusals;
    - #3339 (j)'s strict arm (a new `prism3-wash` row);
    - the #2724 segmented ground stack;
    - the #4007 K2 menu highlight;
    - #2860's interactive run order.
  - The #1752 role-ships arm now materializes the brand's outline method before projecting, as `brandMaterializer` does.
- **Trap for the next reader:** the house brand is no longer a default-lever brand. A new arm that wants "the default wash" should not assume prism3 carries it. Build the brand with `outlineInteraction: 'overlay-neutral'`, or use another brand.
- **Not gated:** the UI-redesign mockup builder (`docs/superpowers/ui-redesign/build-v6.mjs`) maps `--p3-overlay-hover` from `TILE_VARS` and will fail to resolve it. It isn't wired into CI. The product chrome resolves only `SHELL_VARS`, which don't name it, and the Studio build passes.
