## (2026-12-22) — Seven more controls take a button's icon sizes, 16, 18 and 20px (#4017, PR 3)

**What changed.** Toggle button, Tag, Tab, Segment, Pagination item, Accordion indicator and Sign-in button bind `icon.size.xs` (18px) at medium and `icon.size.sm` (20px) at large, where they were 20 and 24px (owner Q-FG3 A). Small stays 16px.

**Why / what a diff cannot show.** Two numbers were tuned to the old icon.

- **Accordion.** Its title sat 2px down so the first line centered on the icon. At large the 21px line is now taller than the 20px icon, so 2px put them 2.5px apart, past the 1px the header's own test allows. Large binds `space.0` (0.5px apart). Medium keeps 2px: the line sits 1px below the icon's center, and with no offset it would sit 1px above. No 1px space step exists.
- **Tag style Underline.** The tag hugs its label row, so it is 20 / 24 / 29px tall where it was 20 / 26 / 32. At large the label's 21px line, not the icon, now sets the row, so the × sits 0.5px below the label's center. Its × slot is as wide as its glyph, so at large it is now 20px, under the 24px minimum target, as small and medium already were: code extends it (Q585 A), and `lint-hit-target.ts` names large too.

**The gate.** The seven left `lint-rung-names.ts`'s `ICON_OFFSET_DEFS` for `ICON_PX_LADDERS`, which types every size in px. The old arm read the default size only, so a wrong large icon passed it. The Accordion's offset now steps down with size, which the ladder check refuses, so `CORRECTION_FAMILIES` admits it by name and fails if it stops stepping down.

**On Update.** 224 variants of the seven come due, and 16 large ones in Accordion. Ids, typed text and hand-sized icons stay. No executor code moves, so `EXECUTOR_REVISION` stays put. `label icons/…` in `apps/plugin/test-update-apply.ts` holds the counts.

**Provider rules.** Google's and Facebook's pages give no logo size in px. Google's says its logo's size can't be changed, which the size per button size already departed from (Q-S16). Apple's page could not be read.
