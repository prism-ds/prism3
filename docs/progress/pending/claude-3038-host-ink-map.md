## (2026-12-30) — A host can color a nested component's words, glyphs and focus ring at once (#3038)

**What changed.** `PartDef.hostInk` was one slot, `'icon'` or `'label'`. It is a map, `{ text, icon, ring }`, from what is inside the nested component to one of the host's own paint slots. Banner's action, Counter's two buttons and Number input's two moved to it. No projected member changed: the component surface and the paint census are the ones on `main`. This is the first of five PRs for Banner Bold.

**What a diff cannot show.** Figma nests a component at rest, and a resting button draws no focus ring and no spinner, so there is no layer to color. Dropping those inks would have left nothing for the contrast gate to measure, and writing them as `descendantFills` would have logged a miss on every build ("no VECTOR inside this node to paint"). So they are a plan field of their own, `nestCodeInk`, which no executor writes. Whether the built member draws a glyph is read from the nested definition: its icon switches, `presentWhen`, and an overlay's `when`.

**A trap.** A plan field counts in a set's print, so the first host to push a ring moves its set's hash although Figma draws nothing new. None does yet; Banner Bold will be the first, and its fills move anyway.
