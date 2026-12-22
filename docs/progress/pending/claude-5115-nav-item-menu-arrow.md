## (2026-12-22) — Nav item: a horizontal item can show a menu arrow (#5115)

**What changed.** Horizontal Nav items take the `expansion` values vertical ones had, so 32 members become 48 (owner decisions Q1 A to Q4 A, 2026-12-22). The arrow is `icon.size.xs` (16px), after the label and count, down when closed and up when open. The def also states the accessibility contract, the motion, the right-to-left fields, and the current-page rule: the item is marked while the current page is inside its menu. PageNav's guidance says to leave the arrow off.

**Why 16px and not the vertical item's 20px.** A horizontal item has 16px of padding above and below a 16.1px label line, so 20px content makes it 52px beside 48px plain items. The size is bound per orientation (`orientation.{orientation}.arrow-size`), so the vertical chevron stays at 20px. The new `#5115 nav-item arrow height` arm measures both items from every brand's export. The same math means a horizontal item with its 20px leading icon on is already 52px; this change neither causes nor fixes that.

**What did not move.** The 32 existing members project the same plans; only the maintainer prose carried on the engine's plans changed, and the plugin cuts that to each entry's subject. So a file's existing set reads current, and Update file adds 16 members (`nav-item menu arrow/dry run`). For that to hold, a `codeOnly` entry in this def can be reworded but not added, removed or given a new leading term without re-stamping every member.

**Trap: a warning in Update file is now untrue until PR 2.** `ARROW_LINE` in `nest-text-carry.ts` still says a horizontal Nav item "doesn't have one yet". Carrying old down arrows, and the replacement wording the owner approved (Q5 A), is the follow-up PR, by plan. Its tests pin the old words, so they were left alone.

**Trap: the Studio catalog is not in `regen`.** A changed member count also needs `npx tsx apps/studio/gen-component-catalog.ts --write`; only `studio-test` catches a stale one.

**Held.** The panel's layout, and whether `children` or the navigation holds it, stay with the parked navigation bar (#5651).
