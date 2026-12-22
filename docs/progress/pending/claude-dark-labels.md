## (2026-12-22) — Dark buttons and solid status fills take a white label wherever white passes (#5792, PR 1 of 4)

**What changed.** In dark, the label on a solid fill is white whenever white reaches 4.5:1 there (owner, Q5792.4 B). The fills don't move. Three labels in the example brands go from black to white: Prism3's main button and solid brand fill, the reference brand's solid warning, and Ref Standard's solid success. Light and both high contrast modes are byte-identical.

**What a diff cannot show.** This widens #1773's near-tie rule, which gave white the label only within 0.05:1 of black. Prism3's #026DFD missed that by 0.001. White and black contrast multiply to 21 on any fill, so where white passes, black can lead by at most 0.17: at rest, the rule never costs more than that. The reference brand's warning label is the closest, at 4.50:1 on `#B36203`; the engine compares it unrounded and it passes. High contrast dark shares the code, and nothing moved there: its colored fills are light, white reads under 3:1 on them, and they keep a black label. Its neutral button fill is dark, and its label was already white.

**The cost on hover and pressed.** The label is picked on the rest fill, and in dark the hover and pressed fills get lighter, so white loses contrast where black gained it. Prism3's dark main button:

| State | Fill | Before (black) | Now (white) |
|---|---|---:|---:|
| Rest, focused, selected | `#026DFD` | 4.61 | 4.56 |
| Hover | `#5191F9` | 6.77 | 3.10 |
| Pressed | `#84B0F7` | 9.53 | 2.20 |

Both states are exempt from the label minimum (#1456, #1626), so no gate fails. The primary and destructive dark buttons that already had a white label measure 3.21 to 3.35 on hover and 2.28 to 2.44 while pressed, so Prism3's 2.20 is now the lowest. Neutral dark buttons pass in both states. Whether the hover and pressed fills should change is a question for the owner; this PR leaves them alone. Two descriptions in `prism3.ai.json` now say the label drops below 4.5:1 there in dark.
