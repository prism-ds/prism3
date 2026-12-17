## (2026-12-17) — Studio: the preview head's mode control splits into a brand select and appearance segments (#5291)

### What changed

- **In a file with an added brand** (the default example has Brand B), the preview head's mode control is a brand select over a segmented appearance control (owner decision Q5291.1 B2, as a stop-gap under #5345). Each segment keeps its verdict dot and its hatching; the segments wrap onto a second row where the head is short (at 380 the brand select takes its own row).
- **A brand with no high-contrast modes** (Brand B today) draws HC light and HC dark held: disabled, out of the tab order, no verdict dot, described by "This brand has no high-contrast modes yet" (owner-approved, Q5291.2 keep: final, not DRAFT). The line is the segment's accessible description and tooltip; the mocks draw no visible line.
- **Choosing a brand** keeps the appearance where the new brand has it, and otherwise the nearest: HC light falls to Light, HC dark to Dark.
- **A one-brand file is unchanged:** the radios, or the select where they don't fit. The split appears only once a file has an added brand.
- **Where it lives:** `modeControl` in `apps/studio/src/shell/preview.ts`, `appearanceSegments` in `state/mode-label.ts`, rules in `chrome.css`. The hooks are `mode-brand` (the select) and `mode-option` with `data-mode` as before; a held segment has `data-slot` and `data-held`, no `data-mode`.

### How it is held

- `test:chrome` section 9, six `#5291` arms on web at 1600: the brand select lists both brands; the file's own brand has four live segments with dots; Brand B keeps Light checked, with HC light and HC dark held, disabled, tab stop -1, no dot, and the owner's line (typed in the test); ArrowRight skips the held segments; Dark stays Dark across brands, HC light falls to Light and HC dark falls to Dark (the `hc-` → base step of `brandSel.onchange`; deleting it fails the HC dark arm by name). MUTATIONS, each failing by name: `applyHold` no longer disabling a segment with no mode (`brandHeld`, `shell/preview.ts`); `appearanceSegments` never drawing the held segments (`hcNone`, `state/mode-label.ts`).
- Sections 3, 9, 11, 16 and 17 and `test-plays-the-data.ts` read the control through the brand select now: `pickMode` and `chooseMode` choose the brand that has a mode first, and section 17's "none clipped" reads the chosen brand's segments against its option's modes.

### Readings for the owner

- **Q5291.3a, a one-brand file:** built as A, today's control kept. Asked on #5291.
- **Q5291.4, head layout:** owner decision A (2026-12-17): one row where it fits, wrapping under the title where it does not, as built.
- **Q5291.3b, a mode that fits none of the four slots** (an unbranded custom mode): built as A, its own segment after the four, under its own label. Asked on #5291.
- **DRAFT (#5291):** two accessible names, "Brand" on the select and "Appearance" on the segments. The mocks draw no visible label.
- **A missing HC segment is drawn held only for a brand with no high-contrast mode at all.** With dark off, a brand keeps HC light and has no HC dark segment, since the held line would be false for it.

### Traps for whoever re-verifies

- The fit's measurement must not depend on the row the control is on: the split reads the segments' own widths, as the first version read the wrapped group and answered itself.
- `modeHeld` in `test-chrome.mjs` skips `data-held` segments: they are held by the brand, not by the page.
