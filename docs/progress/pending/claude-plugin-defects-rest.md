## (2026-12-23) — Six plain defects from the plugin UI review: token rows, Style guide options, preview menus, the curve name, Specs cards and Report's checkbox (#5484)

**What changed.** At 380px the Tokens page wraps a name after its dots and keeps a value whole. A Style guides option's
control takes the next line when it doesn't fit beside the name. The preview's menus draw the panel's arrow. The new
curve's name field has its label. Docs' two Specs cards stand apart (#5804 did not change that). Report a problem's
checkbox is the panel's.

**Why / what a diff cannot show.** The tall token rows were `word-break: break-word` on the value, which lets a column
shrink to one character, at every width, not only 380. A very long value (a spring's `linear(…)`) still wraps to many
lines. `.p3-select` draws no arrow of its own, so a select outside a `.p3-selwrap` has none; the motion track editor's
menu had the same gap as the four the review counted. Motion's new stage (#6362) brought its own arrow meanwhile, so the
other previews share its helper, `caret`, now in `preview/sections/kit.ts`. A gradient's value prints as `[object Object]` (#5932, not fixed
here).
