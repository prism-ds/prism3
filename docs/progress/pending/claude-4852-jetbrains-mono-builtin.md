## (2026-12-04) — Type › Code family offers a built-in JetBrains Mono (#4852)

The owner's decision on #4852 (2026-12-03), the follow-up #4851 left as a UI call: since code styles ship only for a
brand that names a code face (#4806), a brand without one saw only "None — no code styles" in the Code family select
and had to add a monospace to the library first. The select now also lists JetBrains Mono, the engine's former
default code face, for any brand.

### The change

- **One helper, DOM-free.** `familyChoices(cat, faces, bound)` in `apps/studio/src/state/type-input.ts` is the
  option list the Light (and derived, read-only) family select draws: the brand's typefaces, the bound face when the
  list lacks it, and, for `code` only, `CODE_BUILTIN_FACE` when nothing there is JetBrains Mono by slug. The page's
  None stays the page's. Nothing else moved: picking the face goes through the same `setFamily('light', 'code', …)`
  that writes `typography.families.code`, and None through the #4806 path that removes the key.
- **No engine change.** The engine already emits the code family and `type.code.*` for any named code face; the
  guaranteed surface does not move, so `CONTRACT_VERSION` stays. No committed artifact moves.
- **Loading the face.** Studio's preview loads a bound face from Google Fonts like any other (`requestWebFace`,
  `PRISM3_NETWORK`), so the online builds draw JetBrains Mono; the offline plugin labels its fallback, as it does for
  every face. In Figma, JetBrains Mono is among the fonts Figma serves, and Apply Theme loads it through the same
  font preload the template's code face has always used (`preload-fonts.ts`).

### Any mode may override the code face (owner decision 2026-12-04)

- **The per-mode select offers the built-in face.** In a mode other than Light, the Code family select lists Auto,
  then `modeFamilyChoices(cat, faces, base, override)`: the brand's faces but Light's own, the mode's override, and,
  for `code`, JetBrains Mono as in Light. Choosing it writes `modeLevers.<mode>.families.code`, and the engine emits
  that mode's `core.font.family.code` as JetBrains Mono over Light's face. The other categories' per-mode lists are
  as they were.
- **On and off stay brand-wide.** A brand with no code face has nothing to override, so a mode's Code family select
  is one disabled "Auto · follows Light (None — no code styles)" line, as since #4806: code is turned on in Light.
  Light's None now also clears every mode's code override. Before, it left one behind, and the engine refused the
  brand (`modeLevers.dark.families.code: 'code' is not a category this brand binds a face for`).

### Tests

`test-type-input.ts` takes Harbor (no code face, no library): its choices list JetBrains Mono, picking it makes the
engine emit `core.font.family.code` and `type.code.inline.default`, and None removes both, each expectation typed by
hand. `test-chrome.mjs`'s #4806 case now goes on from None: the real select offers JetBrains Mono once, before None,
and picking it writes the face and draws the code row in the preview. Mutations: drop the built-in line from
`familyChoices` → `#4852: the Code family select offers JetBrains Mono …` (Node) and `#4852: type: with no code face,
the Code family select still offers JetBrains Mono …` (Chromium); drop the write → `#4852: picking JetBrains Mono
writes …` (both).

The fix lane (2026-12-04) adds the per-mode rows. Node, on Harbor: Dark offers JetBrains Mono over Light's Inter,
choosing it writes Dark's override and the engine emits Dark's code family as
`{hds.core.font.typeface.jetbrains-mono}`, and Light's None clears it so the brand builds; Prism3's body and display
lists per mode are unchanged. Chromium, the #4806 case again: Dark's select offers JetBrains Mono once after Auto,
choosing it writes `modeLevers.dark.families.code` and the Dark preview draws the code row in it, and after Light's
None, Dark's select is one disabled Auto line. Mutation: drop the built-in face from the per-mode list →
`#4852: a mode other than Light offers JetBrains Mono …` (Node) and `#4852: type: previewing Dark, the Code family
select offers JetBrains Mono once …` (Chromium).
