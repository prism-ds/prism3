## (2026-12-31) — Toast, Banner and List item wait while a placed copy holds words their update would drop (#6701)

**What changed.** The update that swaps these components' own text for a nested Title drops whatever was typed or restyled on that text. List item and Banner already waited while something Prism3 drew held
such an edit. Toast waits now too, and all three wait for every copy somebody placed, on a page or in a component of their own. The check and the result name the pages, with how many. Words typed on
an example on List item's own usage sheet hold it as well.

**Why / what a diff cannot show.**
- **This narrows an owner decision.** On 2026-12-26 (#2456) placed copies were left out because nobody had placed one. The ranking of 2026-12-31 (#2382) says sample pages may have, and reproduced the
  loss for all three. A wait keeps the words and nothing else changes. Carrying the words onto the Title instead (option B on #2456) needs the owner's wording and a check in real Figma; the question is on #6701.
- **Overwrite doesn't end the wait.** It is about edits on the set, and it didn't end the older waits either. Resetting the text does, as the line says.
- **Nothing waits for an update that keeps the layer.** The plans are asked (`plansText`), so a later release that has no such layer to drop isn't held.
- **The layer is found by its id,** which in a copy ends in the variant's own layer's id. By name, a layer somebody renamed was missed.
- **On the set, the name isn't enough either (from review).** Where somebody renamed that layer on a variant, the update leaves the variant alone but still takes the text property from the whole set, and the
  words typed on its copies go with it. So the layer is also found by the property that fills it, and failing that as a text no other property fills and Prism3 no longer draws. Without that last part an up-to-date Banner's icon line and List item's number were taken for it: every sheet was
  read, and `test-open-large-file` counted 431,276 host calls against its limit of 350,000. It is 248,197 now, as before.
- **Copies on a sheet are read twice,** by the sheet's own reader and from the variant's list of copies. Only the second finds a renamed layer, or a copy whose component Figma won't return.
- **Where the color is listed.** Figma lists what was set on a copy inside another instance on the outer one, so every instance around a copy is read.
- **One test expected the opposite.** `test-text-overrides.ts` had a sheet whose tag is broken hold nothing. It is no sheet of Prism3's, so the item on it is now a person's copy, and it holds List item by its page.
- **In doubt it waits.** A copy, or a variant's list of copies, that Figma won't read holds the component, with the reason.
- **Not measured in Figma.** The stand-in's copies are a model of it.
