## (2026-12-17) — The Prism3 template's brands swap heading faces: DM Sans 700 and Instrument Serif italic (#5384)

**What changed.** `packages/engine/examples/prism3.design.md`, per the owner's decision of 2026-12-14 on #5384:
- **Prism3:** display and title move from Instrument Serif (400) to DM Sans at 700, upright. The headings ship `weights: { display: [max], title: [max] }` with `weightRoles.max: 700`. A weight role's number is the same for every face in a mode, and Inter's `strong` stays 600, so the headings can't take `strong`.
- **Brand B:** display and title move from Clash Display to Instrument Serif, keeping `italicDefault: [display, title]`, with `modeLevers.<mode>.weights: { max: 400 }`, Instrument Serif's one weight, which has a real italic.

**Each place that changes.**
- The brand file and its comments, and the regenerated artifacts: `out/**`, `schema/example-brands.json`, the Figma emission and the reports.
- `face-weights.ts`: a comment only. Correcting DM Sans's list, which Google now ships as 100 to 1000, is #5514.
- `materialization-renames.ts`: one variable deletion and one style deletion, `prism3-heading-max-5384`, for the `default` heading cut, size and style names. They're recorded as #5205 recorded its heading move, with the rename held for the owner.
- Tests that pin Prism3's or Brand B's heading face or role:
  - engine: `test.ts` (#5204, #1729, #5205, #5185 slice E and the ledger pins);
  - Studio: `test-type-input.ts`;
  - plugin: `test-write-preflight.ts`, `test-prune-main.ts`, `test-write-typography.ts` and `test-apply-interrupted.ts`. The last three give Brand B's modes the Playfair fixture's face, because Instrument Serif has no 500 or 600. `test-write-brand.ts` moves its Brand B face from Clash Display to Instrument Serif and its base cut from Regular to Bold. `test-style-guide.ts` reads `display/3xl/max` in DM Sans 700, and its one-face arm uses DM Sans without Bold.
  - Studio chrome: `test-chrome.mjs`. Its arms cover the default theme's face, the #5224 weight boxes and heading sample, `BRAND_B_LEVERS`, the §3138 witnesses (put back on Instrument Serif), and the NO CUT arms (DM Sans at 700, with DM Sans planted in the Figma font list and in the Google Fonts fixture).
- `lint-token-consumers.ts`: `core.font.**` unread goes from 6 to 5, because the headings read `weight-role.max`. `lint-voice.ts` and `test.ts`'s `ACRONYMS` allow "DM".
- `packages/tokens/check-consumability.mjs` (the title arm reads `title-lg-max`) and `check-platforms.mjs` (Prism3's face is `dm-sans`).
- `resolve-preview.ts`: a comment.

**Depends on #5526, #5530 and #5533**, three defects this move exposed, each fixed in its own PR (#5527, #5531 and #5536) and merged into this branch. #5526: Apply Theme named Instrument Serif Bold as a font Brand B uses, though Brand B draws only Italic. #5530: Brand B's per-mode `max: 400` had no `aliasOf`, which `lint-overlay-provenance` refused. #5533: an edit's reveal on Type landed off target once the type sample fitted a line.

**The display line at 1280 (owner, 2026-12-17, Q5384.3 A).** DM Sans Bold's widest sample word at 160px can be wider than the 1280 preview column, so the type sample fits the display line there and says both sizes (#4186.1 A). The #4186 arm now lets only the display line be fitted at 1280.

**Depends on #5518.** Adding Aurora to the Prism3 file asked Clash Display for Aurora's `max` (900) once Prism3's headings shipped `max`. The owner chose to fix that first (2026-12-17). #5518 carries a category's weight by place, and this branch merges it.
