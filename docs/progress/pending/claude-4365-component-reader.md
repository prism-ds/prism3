## (2026-12-23) — The component reader: spec data for any component in the file (#4365, PR 1 of 3)

**What it is.** `apps/plugin/src/component-facts.ts` reads any component or set off the canvas as plain data. `component-read.ts` turns that into the blocks of our own spec model: properties, values, defaults, missing variants, parts, variables, styles, raw values, spacing, and what it is built from. The owner reversed "no second extractor" (Q2996.1) for it with Q4365.2 A. Nothing calls it yet, so no bundle moves; PR 3 draws from it.

**Two files, because of `main.js`.** Only the first needs Figma. Everything that decides something runs in the panel. On their own they bundle to about 11 KB each.

**Held to all 76 definitions.** `test-roundtrip.ts` already builds each one, so the reader reads those builds with no definition and `read-compare.ts` lays the result against `componentSpec`:
- 69,164 values match and none is wrong. 1,378 of them are calculated numbers, read as the number without its rule.
- Lost: only a calculated 0, which leaves nothing in the file. The spike's 1,300 lost build sizes came back once a fixed side was read as a number.
- Values in the file and not in our spec are of twelve kinds, typed in the test. A thirteenth fails by name.

**Row order.** The spike grouped rows by the layers' order, which an update and a designer both change. Rows now follow the properties. Two toggles side by side count up from the first (neither, leading, trailing, both), as our definitions list icons: without that, Button's spacing rows alone came back in another order. Three tables still split by one property more or fewer than ours, and are listed in the test.

**Traps.**
- An instance hands its main component's bindings on as if they were its own. Only what `InstanceNode.overrides` lists is kept, by the as-built record's own rule (`ownOverrides`). The stand-in lists none, so the hand-typed suite is the one that holds it.
- Two variables Figma can't name must not read as equal, or two rows fold into one. An unread value keeps its id.
- Opacity moves on the icon toggles in a pending Button. Keyed with the colors it multiplied the color rows by four, so it sits with the effects.
- One name can be two things. A layer that is text in one variant and a component in another is read as two parts. Read as one, the component was lost.
- Layers of one name whose count changes between variants can't be told apart by order, so they are marked `unsure`.
- Figma writes a variable's own alpha as the paint's opacity. The reader keeps an opacity only where it isn't the variable's.
- A shadow or a font with some fields bound is not raw. It is `held`, with a variable for each bound field.
- A gradient's direction is given in words only where it is square to the layer. Anything else is Figma's own transform, because an angle depends on the layer's shape.
- `importComponentSetByKeyAsync` adds to the file, so the reader never calls it. A library's set is read through the instance's main, and says nothing about missing variants until the live check on #4365 says whether Figma gives the whole list.

**`test-roundtrip.ts` now yields through `fast-yield.ts`** (#6153), which pays for the arm it gained.
