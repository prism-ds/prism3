## (2026-12-29) — An update keeps what somebody set on a part of a set, whatever Figma lists (#6900)

**Seen in real Figma, on `main` at `3a0f6c18`.** A number typed on a step in the Steps set was put back by Update file with nothing named, and a check
of a set just written counted 0 edits after a number was typed and a line turned on.

**The cause.** For a nested instance the as-built record compared only what `InstanceNode.overrides` names. The update and the check read the same
property off the same step: the update saw the typed value, since it put it back, and the check dropped it because the list didn't name `componentProperties`
on that step. Every other way the record is read would have flagged it. **The slot, the issue's guess, is not the cause:** a second live check the same
day saw a changed label missed in a slot and outside one, and a size counted in both. What Figma lists instead of the property (nothing, or the text layer's
`characters`) isn't measured; the PR has a script. The fix doesn't rest on the answer.

**What changed.** The record holds what is set on each nested instance by value (`Baseline.held`): each property that isn't at its component's
default, and each field and layer that differs from its component's: a hidden or faded part, the color of an icon in it, a component swapped inside it. A value the component hands down is equal in both, so an update of the nested
set moves none of it.

**A file from before this has no `held`, and the edits are already in it.** Its field digest (#5266) still says whether the properties moved.
Where they did and aren't what the plan sets, the part is kept and named. A kept edit stays open in the new record (`UNKNOWN_HELD`) rather than recorded
as built, which would lose it one update later.

**Affected: every set that nests a component with a text, a switch or a swap.** `test-set-held.ts` finds them from the definitions and types or switches one property on each:
15 sets with such a part in their slot and 27 with one outside it, 36 in all. `main` misses them all. Text and frames in a slot (Accordion, Dialog, Popover and Banner) were always read whole.

**The false "could not be kept".** Writing a Steps inside somebody's own component gives the copies placed from it new layers, so the one read before is gone. It is now
looked for again at its place. The count also left out copies whose slot has rows of its own; it now holds each copy that shows the line.

**The trap for whoever re-verifies.** `test-nested-switch.ts` passed because its stand-in lists no overrides at all, which compares a part whole, and `figmaInstances` always
lists `componentProperties`. `test-set-held.ts` runs each arm on both other answers. On `main` it gives the live report: 4 current, 0 edited, the number put back.

**A component that can't be read** gives nothing to compare a part's look with, so no look is recorded. The first version took each of its missing fields for a difference, and a
nested set merged by an update then read as an edit on what nests it (`test-merged-edits-nested`, `default moved/each`).

**From review, on what the update writes on a part.** Three more edits were lost on `main` too: words typed on Password field's toggle (the older `nestTexts` write never asked whether the part was
kept), an icon recolored inside a part, and Dialog's Cancel swapped for another button. All three are kept and named now.

**What an older record can't say is asked of the plan, and only about what an update would write.** The first version named every untouched set whose plan swaps an icon in, once
the nested set had gained a property: it couldn't match a swap's id to the plan's name. Where the plan's own value has changed since (an icon's color, say), the old one can't
be told from a person's, so the part is kept and named.

**A nested default that moves to what Prism3 already sets** moves the record of it with nothing changed. A part that holds just what the plan sets is no edit, on a new record too (`heldAlone`).
