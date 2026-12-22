## (2026-12-22) — Every Surfaces & fills lever section is checked to reveal its preview section (#5195)

**What changed.** `test:chrome` section 21 now makes one edit in each lever section `PAIRS_FILLS` lists, starting with the
preview's paired section wholly out of view, and checks that section comes into view. Before, only Border and Fields were
exercised, so renaming the `'Page background fills'` key in `PREVIEW_HEADING` broke the Background reveal with every check
green. Test only: nothing shipped changes.

**What a diff cannot show.**
- **"Into view" means any part of the section, not its top.** A row deep in a tall section (Foreground fills) lands on its
  own card (#2832), which can leave the section's top above the pane. Section 21b holds the exact landing.
- **The preview starts at whichever end the section is out of view at.** Background is the first section, so from the top it
  would already show and the check would pass with the pairing broken.
- **Icon is edited by Unpair.** Its pickers are disabled while icons follow their text.
- **Glass is the one lever section left out,** because the preview draws no Glass section. The arm compares the drawn lever
  sections with its own list, so a section added later fails until it has a pair here.

**Mutation.** The key set back to `'Background fills'` → `#5195: editing Page background fills on Surfaces & fills brings the
preview's Background section into view, from wholly out of it …`, and no other check in section 21.
