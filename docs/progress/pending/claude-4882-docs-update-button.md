## (2026-12-27) — Update file stands at the foot of Docs, and Draw specs goes (#4882, PR 4)

**What changed.** Docs has one button, Update file, at the foot of the page (Q-DX2 A). It draws what the rows say is to draw or out of date, and nothing else. Draw specs, the line beside it and its result are gone. While a run goes, the foot says what it is on and holds Stop.

**It is Updates' own run, not a second one.** `openUpdateFile(true)` opens the drawer with the Docs rows ticked and everything else out (`DOCS_PICKS`). The drawer reads the file, runs its check over only those components, and starts once the file, the style guides' tables and that check have answered. So the saved version, the kept hand edits, Stop and History are the ones Updates has.

**It starts at most once, on the answer to its own check.** Review found it could start on the answer Updates still held from before, since a repaint read the host's state from before it asked. In Updates a person presses the button, so that never mattered. Now a check just asked for reads as out, and each check has a number that its answer carries back, as a file read has (#5083): an earlier one that answers late is passed over. It is left for the person where the check failed (the list says so), where files that use the library would change (#3711), or where they pressed a control on the list meanwhile, from when it is Updates' own list, checked whole. That is heard on the list as a whole (`listPressed`), not by each control: the first fix asked each to say so, and the checkbox over every row didn't. Closing the drawer or leaving the Queue ends it. A run lists the usage sheets it sends, never the ones it meant to.

**What a person chose in Updates is put aside for it, and back after.** Since #6631 those choices outlive the drawer, a tick to remove unused icons or sizes among them. Docs' run uses none of them (`docsRun.held`), so the button never removes anything. What they change on Docs' list while it waits is theirs too, and stays (`picksOver`).

**Some usage sheets wait.** Updates draws a usage sheet as part of its component's update. Where the component is due for a change of its own, or keeps hand edits over one, drawing the sheet would change the component. The host names those (`DocsRow.waits`), from the reading Updates makes, and the foot says to update them there. A set due only for its sheet (`panel`), or because it was moved (`moved`), is run.

**Docs now measures against the brand in the file.** It asked with the brand on the panel's screen. This run writes no Theme, so with an unsaved theme change it drew from the file's brand and the row stayed out of date after it. The foot says when theme changes wait. The specs' states for Docs are kept apart from Update file's (`docsSpecsOf`), which follow its Theme row.

**#6330's rule, by construction.** The rows scroll in their own area above the foot, as Start's review does, so a focused control can't be under it. The first build pinned the foot over the rows with a measured `scroll-padding`; the chrome allows no inline style, and a fixed one would have to guess how many lines the foot takes.

A page with a foot no longer gets the end room for a message card twice: the second lay under the foot and pushed it, and the card, up the window (`5484-card`).

**Removed with Draw specs.** The panel's page scope of `draw-specs`, `spec-page` and its page-change listener (#4881), which only that button read. `docs-leads` carries the list of components. The agent's `draw-specs` is as it was. Arms retired: #4881 in `test-chrome.mjs` and `test-host-session.ts`. The browser suites that used Draw specs as "a person's own write" use Clean up's Remove, and the ones that used it as "a busy button" use Export manifest.

**Kept until its own PR.** Cover's add and switch (PR 7).
