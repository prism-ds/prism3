## (2026-12-24) — Update file's result is heard with the drawer open, and an agent's run in the minimized strip (#6323, #6329)

**What changed.** The plugin's two polite lines, a run's start and end (`activity-status`) and "Reading this file…" (`status-live`), move
from the top bar to the page body, beside the levers' own. The Updates drawer's line also says how the read it opened on
ended: what is due, that nothing is, or that the file couldn't be read. No new words and nothing drawn differently.

**Why / what a diff cannot show.** The lines were always written; they were written where nobody could hear them. The open
drawer holds everything before its layer `inert`, the top bar included, and the minimized strip hides the frame with
`display: none`. Both take a live region out of the accessibility tree. Suites read the lines' text, which was right all
along, so none noticed. The new arms count a change only when its region is drawn, not inert, and was there before.

**Trap.** A region put in the page with its words already in it isn't reliably announced, so moving a line at the moment it speaks does
not work. The body is the one place neither state touches.
