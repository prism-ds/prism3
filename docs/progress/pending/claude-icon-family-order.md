## (2026-12-26) — The icon button family is in the Figma page's order everywhere (#6598)

**What changed.** On Components, the Icon button family lists Icon button, destructive, neutral, then Flush icon button, the order its
Figma page holds (Q-PIC4 A), and its details open on Icon button. The set switch, "Sets in this family" and the Queue read the
same list, so they follow. Every other family still lists alphabetically.

**Why / what a diff cannot show.** Only the Components list sorted by name; the engine's registry, the docs pages and the usage
sheets already held the Figma order. The order is taken from the catalog's own, for the pages named in `PAGE_ORDERED`, and the test
reads the plugin's taxonomy as the oracle.
