## (2026-12-10) — Updates Queue: a due set with hand edits takes its own choice, and rows align on the name (#5252)

The owner reviewed the Updates drawer's Queue tab on #5252 and decided two items (2026-12-10).

- **A due set with hand edits reads as a Kept edits row does.** Before, such a row said "Hand-edited" as its status word,
  and one "Hand edits" select in the foot held the choice for every due set (#3083, Q3083.3 A). #5200 had reshaped only
  Kept edits rows. Now the due row draws the "Hand-edited" badge after its name and its own Keep / Overwrite / Accept as
  baseline select in the status column, before its ⋯. The foot's select is gone, as on the approved Q4 board, along with
  the hint line under the body that described it. Both kinds of row build the badge and the select from one helper, so
  the select keeps #5200's name, "Hand edits on <set>".
- **The choice travels per set.** The row's pick is stored in `ticks.kept` by def, the map Kept edits rows already use,
  and the update sends it in `update-sets.sets`, which the plugin already reads over `handEdits` (#3421). `handEdits`
  stays Keep for every set not named. No plugin code changes. A due set runs by its checkbox, whatever its choice.
  Kept edits sets still run only on Overwrite or Accept as baseline.
- **Rows stand 16px apart and center on the name's first line.** `.p3-upd-pick` takes `padding-block: var(--p3-space-100)`
  and `align-items: flex-start`. The line the parts center on is the checkbox's height (`ctl-h-xs`): the tile and the
  name's text are set down to its center, and the status word and chevron are that tall. The Kept edits grid aligns to
  the start, with the name line centered in its row. A due row with a choice is that grid plus a column for its ⋯. At
  380 its choice wraps under the text, as a Kept edits row's does, with ⋯ beside it. Measured: every part within 0.3px
  of the name's first line, at 1280 and 380.
- **Tests.** New `test-chrome` arms in `4992`, each mutated to fail by name: 8px padding above and below every row
  (mutation: `space-050` back); every part centered on the name's first line (mutation: `align-items: center` back); the
  due row's badge, select and ⋯ in order (mutation: the row drawn without them); no select or hint in the foot (mutation:
  a foot select restored); Tag's choice and ⋯ on its name's line above 380 (mutation: the ⋯ column rule dropped); and
  Overwrite posted as Tag's own choice (mutation: the pick stored nowhere). The `ia2` section's #3083 arms, which
  asserted the foot select, now assert Button's row select, its pick sent as `sets: { button: 'overwrite' }`, and an
  empty foot. #3028's row read takes the badge as the row's tag. #3133's arm asserted that a due row's status word
  sits off the name's line. It held only because rows centered on the whole text block, and the owner's alignment puts
  the word on the name's line, so the arm now asserts that (mutation: `align-items: center` back).
  The arms that assert the foot select is gone read structure and text, not its removed hooks: the suite's hook ledger
  (`test-hooks.mjs`) fails any hook a suite names that never renders.
  Since #5263 (#5251) gave the badge its own class, `.p3-upd-handbadge`, the shared helper draws it there, and a `4992` arm
  fails by name if any "Hand-edited" badge shares a class with the top bar's count (mutation: the helper back on
  `.p3-upd-badge`).
- **The guide follows the app.** `docs/public/guides/update-a-file-safely.md` described the foot's "Hand edits" choice;
  it now says each set with hand edits shows "Hand-edited" after its name and its own choice at the row's end, citing
  the code that holds them (`lint-guide-claims.ts` failed CI on the removed strings).
- **The sets Theme unblocks sit in their own subgroup (the owner's option D, 2026-12-11).** Each such row used to read
  "Updated after Theme — Theme writes the variables and styles it binds first", which repeated down the list. Now a due set
  the check found held only by what Theme writes, with Theme ticked, sits under Components in an "After Theme (N)"
  subgroup, with "Theme writes the variables and styles these sets bind first, so they update after Theme." once under
  its heading (the singular for one set), and its row draws no line of its own. Every other set stays in the main list.
  The words are the owner's mock's. With one held set the subgroup stays, because the decision puts every held set
  there. Three `ia2` arms, each mutated to fail by name: the grouping (a held row put in the main list), the heading's
  count (counting every due set), and no line on a held row (the line kept).
- **No change note.** Only the Studio's chrome, its Queue code and its test change. No engine code, committed artifact
  or projected component surface moves, so no `ENGINE_VERSION` bump is owed.
