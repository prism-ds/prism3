## (2026-12-30) — Banner Bold: a solid fill, with one color for everything on it (#3038)

**What changed.** Banner style has a third option, Bold. The four status tones fill with `color.foreground.<tone>`; the title, body, link and action are `text.on-<tone>`, the glyph and the close button `icon.on-<tone>`, and the edge is `border.transparent`, which shows only in forced colors. The neutral banner keeps its Tinted look. No token, axis or member is added. Third of five PRs.

**Only some members take the color.** The host's `label` ink resolves on the neutral tone too, so pushing it everywhere would have turned the neutral banner's link from its own color to body text. `hostInkWhen` names the members an ink is pushed at, and Bold sets it to the tones it fills.

**The plan expected no change to the Figma writer. There is one.** A color set on a nested layer stays until something writes over it. Tinted and Outlined write nothing on the title, the link or the close button, so a file that left Bold kept white text on a light tint. An update now gives each its component's own color back, only where it holds one of Bold's colors and nobody changed it (`settingInks` in `former-inks.ts`). In a file whose record can't say who set such a color, it is kept and named: no Prism3 before this one wrote it.

**The ring crosses families.** `icon.on-<tone>` paints a focus ring, which `lint-paint`'s arm 7 refuses. The owner decided the ring's color, and no ring role is contracted to a status fill, so the twelve rows are a named exception, checked under the setting that draws them.

**Traps.** In the component shim, a component's `findAll` doesn't reach the vectors inside what it nests, where Figma's does, so `test-banner-bold.ts` adds the close button's. A paint planted with a stored color that isn't its variable's reads as damage, and an update overwrites damage.

**Not checked on a live file:** whether the color holds when a designer switches the nested action to hover, and whether colors set by hand on placed banners survive a change of style.
