# prism3-build-ui — controls, icons and struck text

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Controls, icons and struck text

**Icon names resolve through the brand's icon map.** Component docs name Prism3's icons (`status-warning`, `clear`,
`show`). When the brand's `<brand>.ai.json` has an `icons` block, look each name up in `icons.map` before you
draw it: a name the map holds is drawn as the icon it maps to, and `icons.names` lists the set the brand ships. Read
`icons.coverage` for which icons carry the brand's own art and which still draw Prism3's default
(`icons.coverage.empty` for the required names, `icons.coverage.optionalEmpty` for the optional ones). A brand with no `icons` block draws every icon under its own
Prism3 name. Use only a name that is in the set (rule 1); what each icon is for is in
`packages/engine/out/components/icon-slots.json`.

**A medium or large flush text button keeps a 44×44 hit area in code.** `inset=flush` drops a text button's
inline padding and its minimum width, so its box is only as wide as its label and the label
lines up with the content edge. At medium and large sizes, the hit area doesn't shrink with
the box: extend it to `size.md.min-height`, which is never under 44px, with a transparent
`::before` inset outward and centered on the label. Extend it the same way to
at least 24×24px at small; no size role names that number, so write it as `24px`. Figma has
no hit areas, so the design file shows only the label-width box. Password field's Show button is the exception:
end its hit area at the bottom edge of the label row, not centered, so it doesn't reach into the input box.

```css
.flush-button { position: relative; --flush-hit: var(--<root>-size-md-min-height); }
.flush-button.small { --flush-hit: 24px; }
.flush-button::before {
  content: "";
  position: absolute;
  inset: min(0px, (100% - var(--flush-hit)) / 2); /* negative only on an axis under the hit size */
}
```

**Keep a flush button's hit area clear of its neighbors.** The extension reaches past the label by
half of what the label lacks, on each side: (44px − label width) / 2 at medium and large, and
(24px − label width) / 2 at small. Leave at least that much between the label and the next
control, and between two flush buttons the two reaches added together, so a tap never lands on
the wrong control (WCAG 2.5.8). Beside the label, 22px is always enough at medium and large, and
12px at small. Where the brand's `size.md.min-height` is over 44px, use its value for 44px here, and
half of it for 22px.

**Strikethrough is a modifier, not a style.** Prism3 has no strikethrough text style, so don't
look for one or invent one (rule 1). A struck run, such as a was-price beside a sale price, uses
the same `type.*` composite as the text around it, with `text-decoration-line: line-through` on
top. In Figma that's a strikethrough override on the applied style, which the dev specs show as
"Text decoration: Strikethrough". The line alone says nothing to a screen reader, and most don't
announce `<del>` or `<s>`, so put the meaning in visually hidden text:

```html
<del><span class="visually-hidden">Original price: </span>$69.99</del>
<ins><span class="visually-hidden">Sale price: </span>$55.99</ins>
```

Translate the hidden words with the rest of the page. Struck text is still content, so it still
needs 4.5:1 against its surface.

**A field's label sits one body step below its input.** Text field, select and textarea share
one `size`: `small` is a 12px label over a 14px input, `medium` (the default) 14 over 16, and
`large` 16 over 18. The message below stays `type.caption.md.default` at every size (11px in the
house brand). `small` is for fine pointers only: under `@media (pointer: coarse)`, set the small
input's font size to 16px, because iOS Safari zooms the page when it focuses an input under
16px. Don't stop the zoom with `maximum-scale=1`: that blocks pinch zoom too.
