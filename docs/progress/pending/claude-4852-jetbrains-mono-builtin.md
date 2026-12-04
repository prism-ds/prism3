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

### Left alone

- A mode other than Light still offers Auto and the library for a per-mode code override, not the built-in face.
  Turning code on is a brand-wide choice, made in Light.

### Tests

`test-type-input.ts` takes Harbor (no code face, no library): its choices list JetBrains Mono, picking it makes the
engine emit `core.font.family.code` and `type.code.inline.default`, and None removes both, each expectation typed by
hand. `test-chrome.mjs`'s #4806 case now goes on from None: the real select offers JetBrains Mono once, before None,
and picking it writes the face and draws the code row in the preview. Mutations: drop the built-in line from
`familyChoices` → `#4852: the Code family select offers JetBrains Mono …` (Node) and `#4852: type: with no code face,
the Code family select still offers JetBrains Mono …` (Chromium); drop the write → `#4852: picking JetBrains Mono
writes …` (both).
