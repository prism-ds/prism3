## (2026-12-23) — Token descriptions and agent metadata match the components (#5801, #5743, #5741, #5837, #5573)

**What changed.** Five sets of sentences an agent or a designer reads are true again, and each has a check.

- **Page, surface and inverse band (#5801).** Token descriptions in DTCG, the sidecar and Figma, and the field descriptions in `ai-metadata.schema.json`, no longer say "canvas" or "ground". Three facts were wrong beside the words: the default form field's fill said hover adds a wash, though a field draws none; the overlay's twin was called "dark-band", though that band is light in dark mode; and `inverse.border.tertiary` was "the third rung of the inverse edge ladder".
- **Breakpoints and page widths (#5743).** All eight say "Consumable" with a use of their own. `prism3-build-ui` rule 2 lists both families among the direct ones, so the two skills and the sidecar agree.
- **Icon sizes (#5741).** Each step says what takes it: a small, medium and large button or text field take `2xs`, `xs` and `sm`; an icon button takes `sm`, `md` and `lg`; the two largest are avatars.
- **Control heights and the edge ring (#5837).** `size.<step>.height` names the controls that take it and says when none does. `focus.ring.offset-field` names its two hosts, an accordion header and a navigation item. FocusRing's own docs said "inputs", which nest no ring, so they change with it.
- **Sidecar keys in skills (#5573).** `lint-skills` check 16 fails a skill that names a `.ai.json` key the engine doesn't write. The icon paragraph spells its keys from the root (`icons.map`) so the check can read them.

**Why the icon sentences come from a table and not from the definitions.** The token tree would have to import the component definitions, and the web Studio's main script holds none of them today, with about 10 KB of gzip headroom. `ICON_SIZE_USE` in `scale.ts` is the one source for the DTCG, Figma and sidecar sentences, and `#689 examples` holds each row to the definitions' bindings.

**"By default".** `buttonContentSize: smaller` moves the medium button's icon to `icon.size.2xs`. The tree doesn't carry that setting, so the `xs` sentence says "by default" and the sidecar says where the icon goes.

**What the checks can't see.** The retired-word check reads words, not meaning. The skill check reads a bare key only in a paragraph that names `<brand>.ai.json`; elsewhere a bare word is English.

**Due in a file.** Figma variable descriptions move (`color/background/primary`, `icon/size/*`, `focus/ring/offset-field`), so those variables come due at the next Update file. No value or name moves.
