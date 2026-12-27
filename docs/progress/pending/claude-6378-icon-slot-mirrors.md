## (2026-12-24) — Every slot that takes any icon says how it mirrors (#6378)

**What changed.** The leading icon of Tab, Segmented control and Menu item states `per-glyph`, with the sentence Tag's note
uses. #5955 fixed Tag alone; these three had the same gap.

**The check that would have caught all four.** `unstatedParts` reads the icon a part nests, and an optional slot nests none
until a designer fills it. A new arm in `test.ts` reads the definitions instead: every slot that takes any icon states a
`mirror`. Search field's trailing slot is the one named exception, since it holds the clear button's symmetric mark.
