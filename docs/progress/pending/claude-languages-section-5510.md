## (2026-12-22) — Studio turns a brand's Arabic type on: the Languages section (#5510, PR 11a)

**What changed.** Brand has a Languages section below Modes, on the web and in the plugin: a check for Arabic, and its
font while it is on. Type's font families show the current value and link to it, and both typeface tables name Arabic as
a font's user. The engine is untouched.

**Why / what a diff cannot show.** The right-to-left component list (PR 11b) waits for the parts that build those
components, so nothing here mentions them: two approved sentences drop the clause about components until then. On the web,
a font with no Latin letters measured as not installed, because the check drew Latin only; the font check now asks for
Arabic letters too, by code point, since Studio's build refuses Arabic in its source. The preview's specimen still asks
for Latin alone, because that is what it draws. Type's font type-ahead moved to `ui/font-combo.ts` rather than being
copied. Writes go through `commitAtomic`, so a refused font name leaves the brand as it was.
