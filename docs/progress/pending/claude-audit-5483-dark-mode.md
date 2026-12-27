## (2026-12-24) — A selected segment reads as raised in dark, and neutral controls always show their hover (#5483)

**What changed.** Owner decisions 1 and 2 on #5483. The selected segment fills with a new role, `color.foreground.selected`: the card's step in light, the step past its track in dark. In high contrast it is the card's color, as before. Under the tinted wash, a brand's neutral column now also gets the plain neutral wash, 10% and 20%, and every neutral control binds it.

**Why / what a diff cannot show.** This also drew an outline around the selected segment in high contrast (#6032 row 3), through a role that was transparent in light and dark. The owner took it out on 2026-12-25: nothing in the base modes changes to make room for a high contrast mode (#5976). So in high contrast the bold label is the only mark, as before.

"Whatever the brand's hover setting" is read as every setting that has a hover. `none` stays without one, because the owner said to respect it (2026-09-29), and `opaque-fill` keeps its solid fill on Button and Icon button (Q3071.3 A). The owner confirmed both on 2026-12-24, with the role's name, Studio's two lines, and a hovered segment in dark staying as built.

The neutral column still emits its own tint (`interactive.neutral.subtle-fill.*`) under the tinted wash. Nothing in Prism3 binds it now, but removing it would delete variables a file may use, so its guidance points at the wash instead.

A disabled selected segment takes `disabled.on-fill`, as a checked Checkbox does: on the lighter pill `disabled.text` was 2.55:1 in dark.
