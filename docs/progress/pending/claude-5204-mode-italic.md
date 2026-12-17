## (2026-12-13) — A per-mode italic default, so Brand B's headings are italic and prism3's upright (#5204)

The owner decided on 2026-12-08 that Brand B's headings are italic and prism3's upright (#5185). The engine couldn't
say that: `typography.italicDefault` is brand-wide, and the composite's `fontStyle` and the Figma cut variable were
mode-invariant. Part of #4472.

**The lever.** `modeLevers.<mode>.italicDefault`, named for the brand-wide lever and shaped like it, a list of
categories. It **replaces** the brand's list in its mode rather than adding to it. So `[]` turns an italic-default
category upright there too, and a mode never has to know the base list to say what it wants.

**Validation is the brand-wide lever's, per mode** (`theme-brand.ts`):
- an unknown category, or one the brand binds no face for, is refused;
- a category also in `typography.italics` is refused, since it has no upright weight to pair an `-italic` twin with;
- a `typography.faces` pin on a category the mode sets italic is refused, since a pin binds an upright cut verbatim.

**Where it reaches:**
- **The composite.** A composite whose category the mode sets otherwise carries `italicDefaultByMode`. `tree.ts`
  hangs the mode's `fontStyle` on its per-mode `$value`, or drops the key for a mode that sets it upright.
- **The DTCG overlay and CSS.** The overlay already takes any per-mode value that differs. So brand-b-light's and
  brand-b-dark's overlays carry the italic composites, and `sd.ship.mjs` writes them into those modes' blocks, with no
  CSS-side change.
- **The Figma cut.** Each cut slot records the modes whose slant differs (`emit-figma-font.ts`). Such a mode gets a
  font file even when its families and weights match the base. In a two-brand file `applyBrandLayer` twins the cut, as
  it does any row that differs between brands: `core/font/style/display/default` aliases
  `brand/core/font/style/display/default`, Regular in prism3 and Italic in Brand B. No second resolver.
- **The plugin's preload** (`brandFamilyFaces`). It crossed each brand's family with the style's own cut, the file's
  "Regular", so Clash Display's italic was never loaded before the write. It now also loads each brand mode's pair, its
  family twin's value with its cut twin's value.

**The italic witness is back** (`check-consumability.mjs`, as #5204's comment asked). Brand B's mode, built by a
stock Style Dictionary, sets `--pds3-type-title-lg-default` to open with `italic`, and its body stays upright.

**The read-back parity harness read the wrong brand** (`tools/exporter-comparison/adapt-figma-emission.ts`). It
resolved a text style's bound variable through the first key of `valuesByMode`, which is file order, so `brand-b` came
before `prism3`. The adapter already makes prism3 the `brand` collection's default mode, but this read never consulted
it. Before this PR no twin moved a style's cut, so it never showed. With Brand B's italic twin, the emission's prism3
title read italic, and `test:readback-parity` failed on 12 heading styles. It now reads each hop in its collection's
default mode.

**Studio's Pin a cut** (`domains/type.ts`). It already offered no pin in an italic-default type, which the engine
refuses. A type another mode sets italic is refused the same way, so it offers none there either, with a line of its
own. The old line says "set to Italic only", which the type isn't in its base. The new line is the
owner's, approved on 2026-12-14. In the Prism3 template that is display and title, so the smoke test's pin lands on the first type it still
offers, and its oracle reads the per-mode italic too. Studio's mode-field classification (`test-shell-imports.ts`)
counts `italicDefault` as a Type field.

**Studio's Italic styles chips.** The engine refuses Upright + italic on a type a mode sets italic, so on the Prism3
template a click on Display's Upright + italic saved nothing. The chip is now disabled there, with its reason, a second
line the owner approved. The #2192 walk takes label and eyebrow for the transitions it took on display and title, and a new
arm checks the refusal (dropping it fails `#2192 … #5204 Upright + italic is refused on display and title`). The
chrome oracle of the template's levers (`BRAND_B_LEVERS`) carries the italic headings.

**The overlay-completeness gate bakes tracking.** These are the first type styles a mode carries into an overlay. The
overlay writes tracking in px (#4128), and the canonical entry keeps the `letter-spacing-role` alias, so the gate
failed 24 leaves that were right. `lint-overlay-completeness.ts` now resolves the multiplier and the font size itself,
in the mode, from the canonical tree. Scaling the overlay's bake by 1.1 fails it, `WRONG VALUE` on the same 24.

**The template.** `prism3.design.md` adds `italicDefault: [display, title]` to brand-b-light and brand-b-dark. Both
modes must hold the same non-color settings (`applyBrandLayer` refuses otherwise).

**Not changed:**
- A composite's `$description` names its base face and style, as it already did for a per-mode family.
- An added brand's own `typography.italicDefault` is still dropped by `addBrandAsModes`. The lever now exists to carry
  it, and whether it should is filed for the owner (#5348).
- A cut twin in another family's spelling isn't respelled by `resolveCutPlan` (#5347).
- Clash Display ships no italic, though `face-weights.ts` lists one (#5346). So Brand B's italic headings are a
  synthesized slant on the web, and the Figma cut won't load. Whether Brand B keeps them is the owner's call.

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- the lever ignored: `#5204(a) Brand B italic` and the overlay and Figma arms, plus the plugin's `F: #5204` arms;
- prism3 turned italic: `#5204(a) prism3 upright`;
- the Figma cut left mode-invariant: `#5204(c) the cut varies through the brand layer`;
- a category allowed in both lists: `#5204(e) both lists refused`.
