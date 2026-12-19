## (2026-12-18) — The start dialog is gone: an empty file opens on Start (#5345, PR 1b)

**What changed.** The start dialog (`shell/start.ts`) and its window plumbing in `main.ts` (`openStart`, `syncStart`'s window, the reopen and home modes, the X) are removed. PR 1a had already put the dialog's three sources into the Start area. Now:
- **An empty file opens on Start** on both hosts (Q5345.3 A). `build()` sends a first run to the Start page and remembers the page it would have opened on; the first choice loads the brand and returns to that page, as the dialog's close did.
- **Every other rail area is held** until a brand loads (Q5345.6 A): `goArea` refuses them while `firstRun()`, and the rail draws them `aria-disabled`, in the tab order. Start stays live.
- **The plugin's homes stay** (Q5345.7 A). The library home's "Set up a brand in this file…" button now leaves the home for Start. The "No brand in this file" home was reached only by the dialog's X, so nothing opens it now; it is left in place, unreachable, for a follow-up to remove.
- **No "not now"** (Q5345.8 A): Start has no way out of a first run except choosing a source.
- **"New brand"** on the top bar's menu goes to Start. Step 2 reworks the menu.
- **The refused-brand notice** (#1989) sits at the top of Start's page instead of inside the dialog.
- **A late design.md read loads nothing** once Start is left or another file is chosen (A14, #2487): the dialog's guard, which Start's copy of the upload lacked, is back.

**Tests.** The dialog's window arms are removed with the window: chrome sections 28 and 28b (S12's window), 29c (the export dialog beside it), #2232 (focus after a click on blank space), #5210 (the drawer over the window) and #3207's start-window exit. The sources' behavior they also covered is held by section 2075's arms on Start. The plugin's start suite and the smoke, site-headers and build-verdict suites read Start in the window's place. New arms: the first run opens on Start with no dialog and holds the other areas (web and plugin); the library home's button goes to Start; a late upload read loads nothing once Start is left.

**Bundle.** The dialog's copy of Start's three cards is gone, with its CSS (nine rules no code mints). The public bundle measures 475,049 B gzip, so `studio-site-main` goes from 478,000 down (to 476,000 before the merge of #5534, 477,000 after it: the merged bundle measures 476,675 B).

**The held areas.** The visible hold is the rail's `aria-disabled` (arms in the plugin suite and the smoke suite fail by name without it). `goArea`'s refusal is belt and braces: while `firstRun()` the page subscription draws nothing, so a mutation of it shows no difference. It stays so a key press on a held tile cannot move the stored page.

**Left for a follow-up.** The plugin's "No brand in this file" home (`HOME_COPY.none*`, `home.kind === 'none'`) can no longer be reached, since its only way in was the dialog's X. The live-css baseline (`live-css.json`) was not re-accepted: the dry run holds, and the removed rules only drop keys.
