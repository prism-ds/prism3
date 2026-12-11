## (2026-12-09) — The Updates Queue becomes Figma's Publish dialog, over a dimmed page (#5198 slice 1)

The first of #5198's five slices, built to the owner's decisions of 2026-12-09 (wireframe rounds Q3–Q5).

### What changed
- **The drawer is an overlay.** About 540 wide (4.25 dialog units, 544) on the right edge, over a scrim that dims the
  page, which it no longer pushes. At the narrow tier it is the window less the left rail, so it still covers the page.
  The page under the scrim takes no pointer, so the drawer is now a modal dialog (`aria-modal`, Tab kept inside);
  Escape, a press on the scrim, Cancel and the head's sidebar control close it.
- **The Queue is a checkbox list.** A master "In this update (12 of 15)", mixed between; small group labels (Can't
  update, File, Theme, Components, Docs); rows of checkbox, the group's tile (stand-ins until slice 3's glyphs), the
  name, one muted line and a status word (Brand settings, Prism3 update, Description, Hand-edited, Can't update).
- **Holding is not removing.** Unchecking a row holds it in place, dimmed, "Held · stays for a later update". A held
  queued set stays in the file's queue and the run does not build it (`runQueue`); Remove from queue is in the row's ⋯
  and writes the queue, as before. "Not in this update" and its Add are gone.
- **The groups.** "Can't update (n)" heads the list; "Unchanged (n)" and "Updates off (n)" are closed disclosures at
  the end. Kept edits keep their choice, in the status word's place.
- **The foot.** "Updating 12 of 15 changes", Cancel, Update file. While a run goes, Stop alone: the foot's Collapse is
  gone, and the head's sidebar control minimizes the run to the rail (reverses the S3 approval of 2026-12-07).

### Choices the owner has not seen yet
- A due set's ⋯ holds Turn off updates (#2956's action, which had sat under the row). Remove from queue is offered only on
  a queued set: a due set is not in the queue, and holding it already leaves it out of this run.
- Can't update's reason sits on the row's second line, with "Can't update" on the right: the reasons are sentences and
  do not fit the right-hand column.
- The name was 13px, as #5198 asks, drawn midway between the chrome's 12 and 14 steps (now 14px, below). The
  second line takes 11px, a new chrome token (`fs-11` → `core.font.size.11`).
- A Kept edits row has no checkbox: its choice is its in or out. On Overwrite or Accept as baseline it counts for the
  master and the foot, as the tab and the run count it; on Keep it is not counted. Holding every row with the master
  puts each Kept edits set back on Keep.
- The ⋯ button's accessible name, "More actions for <set>" (approved by the owner, 2026-12-09).

### Review fixes (#5200 review)
- The ⋯ menu opened off the drawer's end at every width (`right: auto` overrode its anchor). It now hangs inward from
  ⋯, inside the drawer at 1280 and 380, and its items carry the board's second lines.
- "Can't update (n)" sits above the master, as the board draws it.
- A Kept edits row no longer makes the Queue scroll sideways, at 380 or at 1280 (a long token path widened the list).
- Group labels are in sentence case, queued rows read "Added", and the page under the drawer is `inert`.
- The ⋯ menu moves by arrow keys.
- The running state's list ("Components · out of date", "Due") is unchanged here. No slice owned it, so it is filed as #5207, a sub-issue of #4992.

### Gates
`test:chrome` section 4992 is rewritten for the new Queue (hierarchy, holds, the master's mixed state, the ⋯ menu, the
end disclosures, Can't update, the overlay's geometry and the scrim, Tab kept inside); section 4992-S3 asserts Stop alone
and drives the rail from the head's control. `lint:live-css` covers `styles.css` only, so the drawer's removed
`chrome.css` rules need no accept.

### Owner decisions (2026-12-09), applied
- Names are 14px, the chrome's 14 step (`fs-16`); the 13px midpoint is gone.
- A `space-050` gap under each name, so descenders clear the second line.
- A Kept edits row: "Hand-edited" is a quiet badge right after the name (the bar's hairline pill); the Keep / Overwrite /
  Accept as baseline choice stands alone in the right-hand column, named "Hand edits on <set>", and the second line runs
  the row's full width. At 380 the choice wraps under the text, as before.
- The master is its own row above every group, with a hairline under it. Groups have no checkbox.
- Remove all is in a ⋯ menu on the Components label (two or more queued), named "More actions for Components".
- "More actions for <set>" is approved, so it is no longer DRAFT.

### Owner decision (2026-12-09), badge option B, and the last review's fixes
- The "Hand-edited" badge keeps the hairline pill, as its own class (`.p3-upd-badge`, no longer the bar's
  `p3-homename-badge`), inked in `text-2`: 5.15:1 light, 4.64:1 dark on the drawer body.
- The badge's edge check now compares against the ground it is painted on (`update-body`), not the drawer. A new arm
  holds its ink to the emission's `color.text.secondary` at 4.5:1 or more on that ground. Mutations: the badge as
  `.p3-sg-tag` fails `… draws an edge …`; its ink as `text` fails `… inked in the muted secondary color …`.
- The Update a file safely guide no longer says "Hand-edited" sits on the row's right.
- Merging `main` brought #5213's `upd-inset-bg`. This PR removes the Queue's inset, so the variable, its pairs and its
  `#5199` test arm are retired with it, as #5213's entry anticipated.
