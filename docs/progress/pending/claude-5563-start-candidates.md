## (2026-12-21) — Start's file review lists what the scan found behind each pick (#5563 Track 1, part 2, under #5345)

**What changed.** Under each pick that is more than a color, the review screen (`apps/studio/src/shell/start-area.ts`) now lists the candidates the scan found, one line each with its layers, so a person sees what each choice would cover before choosing: typefaces (each family with its layers), density (the padding layers that fall under each step), radius softness (each corner between 1 and 32 px with the scale it would give) and the action palette (the layers of main-action fills in each palette's hue). `candidatesOf` in `state/start-review.ts` reads them from the report's usage rows with the seed's cuts for density (a 0 padding is no step), radius and families, so a Node test holds them (`test-start-review.ts`) and both hosts draw the same list. A color pick's candidates were already its swatches (the seed's ranked colors and "Pick another color from this file"), so they are unchanged. Studio only; the engine, the scan and the plugin are untouched, and nothing is written or remapped.

**Decisions inside the lane.**
- The lists are read-only. The control above each list stays the way to choose, so no new click rule is invented (Q5563.3 on #5563 asks whether a line should apply its value, and Q5563.4 how long a list may run).
- A candidate with no layers is left out, and a pick with nothing to list says so in one line.
- Radius lists px and the resulting scale, using the seed's rule (px ÷ 4, quarter steps, held to 0 to 2); corners outside 1 to 32 px (0 and the pill value) are not candidates, as in the seed.
- The palette reads main-action fills (button-like fills) and skips near-white ink, as the seed does; each fill goes to the primary or accent pick's hue within 15 degrees, or to neutral when it has almost no chroma. A fill in another hue votes for none. The palette cut is hue within 15°, fills only: the seed also assigns a fill by its ramp first, skips fills under 50% alpha and reads variable-named action roles, and the list reads none of those, so a count can differ by a few layers.
- When the seed read density from a medium-height variable, the pick's value comes from that variable while the list shows padding layers only, so the two can disagree on screen; the list is evidence, not the seed's input.
- Families reuse the existing count (usage rows plus text styles), which `fileFonts` already ordered.

**Size.** See the Ready comment on the PR; the Studio ceiling is untouched.

**Mutation, failing by name.** Counting a 0 padding (dropping `x.value > 0`) fails `#5563 candidates: a padding of 0 is not a density step (50 zero layers do not read Compact)`; `candidatesOf` returning no families fails `#5563 candidates: the file's families with the layers each holds`; leaving the list out of `pickRow` fails the chrome arm `#5563 …: each pick beyond a color lists what the scan found for it, with layers`.

**Strings.** All new strings are DRAFT (#5563), pre-approved by the owner: "In the file", "Nothing in the file to choose from.", the radius line "‹n› px · scale ‹s›", and the layer counts, which reuse `layersLabel`.
