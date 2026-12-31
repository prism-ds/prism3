## (2026-12-31) — A size set on a pinned layer inside a nested component keeps its variant from merging away (#6897)

**What changed.** Where an update merges a variant away, a width or height somebody set inside a component it nests now counts when the layer is pinned to both sides or scales, as one on
any other layer did. The set waits and the check names the variant.

**Why / what a diff cannot show.**
- **Reproduced through the real `main.ts` on the stand-in:** a bar inside Nav item's nested Link, pinned both ways and set to 60 in the small variant, went with the variant and nothing said so.
- **Why the list alone can't be believed.** Figma lists a width on a layer that only followed what holds it (#6864). So the size is compared by what its pin keeps, as #6883 does for placed instances: its distance
  from its holder's size, or its share of it. One that is what its component gives it is nobody's. Otherwise the two variants are compared by that distance or share, so the same
  layer in a wider variant isn't a difference.
- **The reading moved, unchanged, from `carry-overrides.ts` to `member-baseline.ts`,** which that file already imports and `insideOf` is in. In a file of its own it would count as
  executor code and raise `EXECUTOR_REVISION`, with nothing drawn differently.
- **In doubt the set waits.** A size Figma won't give counts as set. A layer held at a minimum width by its own limits can read as set too; that costs a wait, not the work.
- **Not measured in Figma,** and no file is known to have lost anything to it.
