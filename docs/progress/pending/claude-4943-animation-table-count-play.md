## (2026-12-05) — The Animation styles header counts its own rows; playing one card plays the table's timeline (#4943)

Found by the #4905 Mac check (JOB 130). Two findings on the Animation styles table.

**1. Header count.** The header said 32 animation styles over 35 rows. Both numbers are right, for different nouns. The file holds 32 pattern folders with a `default` style. The table also draws 3 rows with no style, State/hover, State/pressed and State/pressed/release, which say "Style guide only". The header counted `styles.length`, a list kept beside the rows. It now counts the rows that carry a style, from the rows themselves, so the two can't drift. Which noun the header should use is a copy question. It's held for the owner on the issue, with options A (recommended: "32 animation styles in this file, 3 style guide only"), B (today's wording) and C ("35 animation patterns"). Until then the wording is unchanged.

**2. One card plays all.** Not ours. Each card is its own `type=default` instance with its own row's style applied. The shared main carries no style, and the 32 pattern cards hold 32 different styles. Figma's Motion API documents `MotionNodeMixin.timelines` as "the containing top-level frame's timeline": a timeline belongs to the top-level frame, and all 35 cards sit in the one table frame. So playing plays that frame's timeline, every card at once, each with its own style. A card can't play alone without taking it out of the table, which would be a design change. A Mac check confirms it.

**Test.** Section 45 of `test-style-guide.ts`, two new arms, hand-typed:
- `45 #4943 count`: the plan and the drawn header both say "32 animation styles in this file" over 35 rows. The mutation that counts every row fails it by name.
- `45 #4943 own style`: the main carries no style, the 35 cards are 35 nodes, and the 32 pattern cards hold 32 different styles. The mutation that applies the style to the main fails it by name.

**No executor bump.** The style-guide drawer isn't reached from `write-components.ts`.
