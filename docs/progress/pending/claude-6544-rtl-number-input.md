## (2026-12-26) — Number input can be right to left (#6544)

**What changed.** A brand can list `number-input` in `rtlComponents`. It gets `rtl/number-input`, 36 variants, so the list
goes from 269 variants to 305. The panel lists it, and builds and updates it, like the others.

**One row and no new rule.** Every part of Number input already said how it mirrors, and neither executor changed, so there is
no executor revision. Both draw the same 305 members.

**The minus and plus have no right-to-left copy.** Both nest the ordinary `flush-icon-button`, since a minus reads the same
from either side. `test-rtl-main.ts` J2 holds that no copy is built.

**The minus sign needs `dir="ltr"` in code.** On a right-to-left page in Chromium the definition's rules give `-5` at the right
edge. Without `dir="ltr"` on the input the same value reads `5-`. The definition already asks for it, so nothing there moved.

**The test host had to learn swapped icons.** It is the first right-to-left set whose nested buttons take another icon, so
`test-rtl-sets.ts` now builds those icons too, and reads them back by id.

![Number input beside its right-to-left set: six cases, and Text field for the edges](../../assets/6544-number-input-rtl.png)

Drawn in Chromium from the layout plans, by a scratch copy of the picture tool that also reads right-aligned text; the
right-hand column uses the brand's Arabic sizes.
