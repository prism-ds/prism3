## (2026-12-30) — An untouched Button group or Pagination in an older file isn't read as edited after an update (#6922)

**What changed.** A part records the variable its height is bound to once Figma lists that height, which it does when a text or a switch is set on the part. Button (12-21, `60fb98ec3`)
and Pagination item (12-22, `c0c63bb5b`) went from a height fixed to a variable to hugging above that same variable as a minimum. So the binding left the component, and
each part of an untouched Button group or Pagination differed from its record. The check now also reads such a part with its height put back on the variable that is
the minimum (`nowFloored` in `member-baseline.ts`), and it has to give the recorded hash exactly.

**Not the fix the issue suggested.** The field digest says which fields moved, in twelve bits each, and can't tell a color somebody reset from one the component
changed. The hash proves everything else set on the part is as it was built.

**A resized part is still named.** It counts as nobody's only where it hugs as its component does. Dragged, bound by hand or set to fill, it doesn't. A width dragged by hand is in no record: before,
the height gave such a part away by accident after the update. So the other side has to follow the component too, or the part stays named.

**A width set to Fill, from review.** Some parts fill by the plan (`saveFill`), so a fill can't be refused, and whether Figma lists one set by hand isn't known. The record's field digest says whether
the fill moved since, on or off. Where the record has no digest, a part that fills stays named.

**What else could do this.** The size bindings of every variant were read at each of the 208 commits that touched a width or a height in the definitions or the projector since the
record's format (`1c0f445a8`). The same change was made to Destructive and Neutral button, Toggle button, Sign-in button, Tab item and Segmented control segment, which the rule covers.
Two went from one variable to another (Accordion's indicator, Breadcrumbs' separator); both hold only an icon, and no set around them reads as edited. All 57 sets that nest a component were built from the plans of
12-15 and 12-22 and updated: only Button group and Pagination did it, from 12-15, and neither does now.

**The trap for whoever re-verifies.** The stand-in doesn't say how a part is sized, so `test-size-floor.ts` adds that, and the rule keeps a part where the host doesn't say. In real
Figma it rests on an untouched part reading `HUG` once its component does. If it reads `FIXED` there, the part stays named, as before, and nothing is lost.
