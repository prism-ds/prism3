## (2026-12-19) — The Outline edge control in the Studio (#3346 PR 2b)

### What changed
The Studio control for the brand setting `interactiveBorder` (PR 2a, #5550). A lever "Outline edge" with **Bold** and
**Subtle**, default **Bold** (owner E4 A, E7 A; key P1 A), in Color › Interactive › Interactive settings, beside Outline
hover and the wash. It reads `brandState.interactiveBorder` (unset reads as the manifest's `bold`) and writes that one key.

### Where it lives
- `packages/engine/levers.ts`: one lever entry (`group: 'advanced'`, `control: 'enum'`), the label, options and
  description from E7 A. `schema/lever-manifest.json` is regenerated (`regen`), which is how the generated docs and the
  MCP lever manifest carry it. Nothing is written by hand there.
- `apps/studio/src/shell/pages.ts`: one `{ ctl: 'enum', keys: ['interactiveBorder'] }` row in the settings card. The
  generic enum row draws the chips, so no new Studio module.
- Tests: `test-interactive-input.ts` section 5 (manifest label, options, default; unset reads Bold; Subtle writes the
  key and the engine resolves it; a design.md round-trip), `test-pages.ts` (one home), `test-chrome.mjs` section 19
  (the chips, Bold checked by default, each click persists its key), and the two lever lists on that page.
- `docs/voice-standard.md` §7: the name row, and the one new string, the tip, marked DRAFT (#3346).

### Open (owner), built as recommended
- **Q3346.2b-1, the tip.** A (built): *"How strong an outline control’s edge looks at rest: matching its label, or lighter
  but still 3:1."* B: your wording. The description is E7 A's text, unchanged.
- **Q3346.2b-2, placement.** A (built): Interactive settings, the home the proposal names ("a Studio control in
  Interactive Settings", #3335), beside Outline hover. B: beside Controls sit on in Surfaces & fills.

### Gates and mutations
Bundle: `studio-site-main` 478,680 B gzip against its 479,000 B ceiling, so no raise. Mutations are on the PR's Ready comment.
