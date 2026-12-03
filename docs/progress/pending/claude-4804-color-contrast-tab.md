## (2026-12-03) — Color gets a Contrast tab: the floor, Strict interactive contrast and Disabled in one place (#4804)

The owner saw the contrast floor block splitting Surfaces & fills' Default backgrounds from Inverse and asked where the
contrast settings should live. Their decision on #4804 (2026-12-02): a fourth Color tab, "Contrast", after Interactive,
holding the contrast floor, Strict interactive contrast and Disabled contrast together. This reverses Q3366.1 A (the
floor's place between Default and Inverse) on purpose.

### The change

- **`pages.ts`**: Color's sub-pages are Palettes, Surfaces & fills, Interactive, Contrast. Contrast's sections, in the
  owner's order: Contrast floor (a `floor` row, no manifest key: the floor is `surfaces.<mode>.floorStep`), Strict
  interactive contrast (`strictInteractiveContrast`, out of Interactive settings) and Disabled (`disabledStrategy`,
  `disabledMin`, out of Interactive whole). The `disabled` and `inverse.disabled` role families moved with Disabled.
  The page is first-class (every lever shown) and held read-only in a derived mode, as both pages it draws from were.
  Its home view is `floors`, titled "Contrast"; `contrast` was taken by Inspect's view.
- **`domains/color-contrast.ts`** draws the three blocks, moved with their hooks, ids, accessible names and copy
  unchanged. The floor's #3366 sub-heading is the section title now, so it is not drawn twice. `color-fills.ts` lost the
  floor block and `color-interactive.ts` the two switches and the chips; Interactive's Continue now opens Contrast, and
  Contrast's opens Type.
- **`preview/contrast.ts`** (DRAFT for the owner): Foreground on the contrast floor, the Interactive section, and
  Disabled, moved out of Interactive's preview so each page's lever and preview sections still match one for one (Q23).
  `PREVIEW_HEADING` pairs Contrast floor with Foreground and Strict interactive contrast with Interactive for the edit
  reveal.
- **Health's pointer** (`toFloor`, #3366 Q3366.2 A) opens Color › Contrast now.

### Held for the owner

The owner approved the PR's copy (2026-12-03). The fix lane applied the review's recommendations under that approval,
and the owner may veto each: the section keeps the name "Disabled"; the preview header stays "Contrast" beside the
"✓ Contrast" pill; and Interactive's intro is now "How actions and links draw from the palettes." The public guide
(`theme-a-brand.md`) gains a Color › Contrast row, and its Interactive row drops disabled states.

### Gates

`test-pages.ts` holds the move from the page data: each of the three levers has one home, Color › Contrast, the floor's
row is drawn there only, and the page's sections are in the owner's order. `test:chrome` holds it in the drawn DOM on
every Color page.
