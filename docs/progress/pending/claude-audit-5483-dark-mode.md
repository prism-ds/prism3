## (2026-12-24) — A selected segment reads as raised in dark, and neutral controls always show their hover (#5483, #6032)

**What changed.** Owner decisions 1 and 2 on #5483, and #6032 row 3. The selected segment fills with a new role, `color.foreground.selected`: the card's step in light, the step past its track in dark. In high contrast it takes a 1px edge, `color.border.selected`, which holds `border.tertiary`'s color there and is transparent in light and dark. Under the tinted wash, a brand's neutral column now also gets the plain neutral wash, 10% and 20%, and every neutral control binds it.

**Why / what a diff cannot show.** A role whose edge is transparent in two modes is how one component draws an edge in high contrast only: a Figma variant has one stroke, so the mode has to live in the variable.

"Whatever the brand's hover setting" is read as every setting that has a hover. `none` stays without one, because the owner said to respect it (2026-09-29), and `opaque-fill` keeps its solid fill on Button and Icon button (Q3071.3 A). The owner confirmed both on 2026-12-24, with the two role names, Studio's two lines, and a hovered segment in dark staying as built.

The neutral column still emits its own tint (`interactive.neutral.subtle-fill.*`) under the tinted wash. Nothing in Prism3 binds it now, but removing it would delete variables a file may use, so its guidance points at the wash instead.

A disabled selected segment takes `disabled.on-fill`, as a checked Checkbox does: on the lighter pill `disabled.text` was 2.55:1 in dark.
