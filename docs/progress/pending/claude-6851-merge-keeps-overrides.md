## (2026-12-29) — A merge of two variants keeps what is set on placed instances (#6851)

**What changed.** An update that merges a variant into another used to swap each placed instance, restore its width, and remove the old variant. It now moves them as #6846 does (`moveInstances`), tries each on a copy first (`cantMove`), and removes the variant only once nothing is left on it. If one instance can't keep everything, the whole set waits.

**Why / what a diff cannot show.**
- **"Keep the variant it is on" can't be done one variant at a time.** The variant left behind would still have the retired option, and Figma stops reading a set whose variants don't share their options. So the set waits. Merges come before anything else in a set's write, so a set that waits has nothing in it changed.
- **Why a copy.** #6846's old component stays in the file, so a refused swap can be undone. Here text settings and slot content have no sure way back once a swap drops them, and Dialog's body is a slot. Refusing all of those up front would have held back nearly every placed Dialog, and Figma may well keep them. A copy asks Figma without risking the real one.
- **The copies are tried before any set is written.** Found later, a Nav item that waits would already have lost the current-page Link it shows, since Link is written first.
- **The check can't try a copy, since it writes nothing.** It names only what it can read: a change on a layer the other variant doesn't have, or one inside another instance that Prism3 can't be sure to write.
- **A copy of a button inside a placed component can't be tried by itself.** If Figma refuses a change there, it and its main go back, and the ones already moved stay moved and are counted.
- **A label is its property's.** Figma may list a text's characters as an override when a property fills it. Counting that as a change Prism3 can't write would have held every labeled Nav item.
- **Two older tests listed an instance on its old variant after it had been swapped off.** Figma doesn't, and the new last look read them as left behind. They answer as Figma does now.
- **A side pinned both ways, or scaling, is a set size.** The first version asked `workedOut`, which is right for a layer inside an instance and wrong for the instance itself: those follow only when what holds them is resized. A width of 343 was dropped with nothing said, and `main` had kept it (found in review). Only a side that hugs or fills is let go (`flows`).
- **Not run in Figma:** whether its swap keeps slot content and text settings between two variants of a set. The script is on the issue. Either answer is safe; it decides how many sets wait.
