## (2027-01-01) — Keep holds an edit on a shape inside an icon Prism3 draws (#7139)

**What was wrong.** The check listed a color, an opacity, a hidden shape or an effect set on such a shape. Keep then wrote Prism3's values back over it, and the result still said the edit was kept.

**The cause.** An icon is one part in the plan and its shapes are not parts, so nothing asked whether a shape's own path was among the ones kept. The executor now looks for each and leaves it alone. The shapes beside it take the update as before.

**When the update changes the drawing,** one with an edited shape stays whole, as an edited part keeps every field of its own. The rest of the variant is updated, and the next check lists the edit again.

**Not covered.** Two shapes of one drawing under the same name are kept together, since the list of kept paths doesn't tell them apart. Nothing here ran in Figma.
