## (2026-12-26) — A component can switch a part of a component it nests, and Steps' last step has no line (#4421)

**What changed.** `PartDef.overrides` takes `booleans` beside `texts` and `swaps`: each names a switch of the nested component, and the projection refuses one it doesn't have. Both executors write it through the `applyNestOverrides` they already share, and the read-back compares it. Steps' third default step turns its line off, and the notes that asked a designer to do it are gone. An update keeps the line on every Steps already placed in the file (`showingNested`, `keep-default.ts`) and says how many. `EXECUTOR_REVISION` is 104, and it reaches Steps only.

**What a diff cannot show.**
- **The plan had Slider's inputs turn their message off too. They already have none.** Text field's `message` is off by default on `main`, so an override would redraw Slider and change nothing. Only its stale note is corrected.
- **Steps' numbers moved from `nestTexts` to `overrides` because `nestTexts` is written over a hand edit.** That write never asks whether the layer was kept. So a number typed on the set was put back by the same update whose check said it was kept. Password field's Show button is the last user of it (#2671).
- **A placed copy is written after the set, in the same turn.** Whether Figma stores a value equal to the one it already shows isn't known, so writing first proves nothing. A wait between the two would lose the line for good on a run stopped there. The copies are therefore read first, member by member, and nothing waits from the set's write to the last copy's.
- **Every placed copy keeps its line, not only one somebody touched.** Figma lists an instance's properties as one overridden field, so a typed step name and a switched line look the same. It is also what the owner decided when a default moves (#5577).
- **What a copy lost can be said only by the run that moved the set.** The next run finds the set already switched and has nothing to compare. So a stopped set prints its misses and what it kept, #5577's as well. A copy whose switch can't be read is a miss, not a copy without the line. A miss gives the placed copy's name, because every copy's step has the same one.
- **Panels Prism3 draws are left out,** so they show the component as it is now.

**Limits.** The test stand-in gives an instance no layers, so a placed copy's steps are a model in `test-nested-switch.ts`, named as Figma names them. Whether Figma takes a write on a step inside a placed copy's slot is a live step. A refusal is named in the result, by the copy's name. A copy nobody renamed has the component's name, so it is still hard to find. Other files that use the library follow the set when they accept its update. No plugin run here can write to them.

**The narrow layout's note** on Steps still described the one line #6036 replaced, held back until something else rebuilt the set. This does, so it now says the vertical list.
