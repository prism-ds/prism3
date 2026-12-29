## (2026-12-29) — An update keeps what somebody set on a part of a set, whatever Figma lists (#6900)

**Seen in real Figma, on `main` at `3a0f6c18`.** A number typed on a step in the Steps set was put back by Update file with nothing named, and a check
of a set just written counted 0 edits after a number was typed and a line turned on.

**The cause.** For a nested instance the as-built record compared only what `InstanceNode.overrides` names. The update and the check read the same
property off the same step: the update saw the typed value, since it put it back, and the check dropped it because the list didn't name `componentProperties`
on that step. Every other way the record is read would have flagged it. So the slot is not needed for the fault. **What Figma lists there instead isn't measured**
(nothing, or the text layer's `characters`), nor whether it is so outside a slot; #6900 has a script. The fix doesn't rest on the answer.

**What changed.** The record holds what is set on each nested instance by value (`Baseline.held`): each property that isn't at its component's
default and, in a slot, each field and layer that differs from its component's. A value the component hands down is equal in both, so an update of the nested
set moves none of it.

**A file from before this has no `held`, and the edits are already in it.** Its field digest (#5266) still says whether the properties moved.
Where they did and aren't what the plan sets, the part is kept and named. A kept edit stays open in the new record (`UNKNOWN_HELD`) rather than recorded
as built, which would lose it one update later.

**Sets with components in a slot, all affected:** Checkbox group, Radio group, Choice tile group, Tag group, Tabs, List, Segmented control, Button group,
Breadcrumbs, Pagination, Code input, Page nav, Steps, Menu group and Menu. Card row's images have no text or switch, so there it is the look only. Accordion, Dialog, Popover and Banner hold text and frames in
theirs, which were read whole. If Figma leaves properties out of the list outside slots too, every set that nests a component was affected, and is fixed the same way.

**The false "could not be kept".** Writing a Steps inside somebody's own component gives the copies placed from it new layers, so the one read before is gone. It is now
looked for again at its place. The count also left out copies whose slot has rows of its own; it now holds each copy that shows the line.

**The trap for whoever re-verifies.** `test-nested-switch.ts` passed because its stand-in lists no overrides at all, which compares a part whole, and `figmaInstances` always
lists `componentProperties`. `test-set-held.ts` runs each arm on both other answers. On `main` it gives the live report: 4 current, 0 edited, the number put back.

**A component that can't be read** gives nothing to compare a part's look with, so no look is recorded. The first version took each of its missing fields for a difference, and a
nested set merged by an update then read as an edit on what nests it (`test-merged-edits-nested`, `default moved/each`).
