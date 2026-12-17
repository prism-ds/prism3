## (2026-12-17) — Studio: a modal's Tab trap skips roving-tabindex items, so Tab stays in the checking Updates drawer (#5248)

### What changed

- `focusables` (`apps/studio/src/shell/dom.ts`) now keeps only the nodes Tab can land on (`tabIndex >= 0`), as its comment already said. Its selector matched `button:not([disabled])` whatever the button's `tabIndex`, so the Updates drawer's tab row, a roving tabindex, put Clean up and History (tabindex -1) at the end of the list. `trapTab` wraps only at the list's two ends, so it took History for the last stop. While the drawer read "Checking the file…", the Queue tab was the real last stop: Tab went from it to the body, and Escape no longer reached the drawer. Shift+Tab from the collapse button landed on History, which isn't a stop.
- Every modal window shares `focusables`: the start window and its guard, the report and collisions dialogs, and the Updates drawer. In the code for these windows (`start.ts`, `report.ts`, `collisions.ts`, `update-file.ts`), only the drawer's tab row sets tabindex -1 on a drawn control that the selector matches. The start window's file input has tabindex -1 too, but it is `display: none`, so the drawn filter already dropped it. The windows' own `tabindex = -1` is on the window itself, which the list never includes. So the other windows' lists don't change, and their existing Tab arms (the start guard's, the drawer's with rows, #5210's) still pass.

### How it is held

- `test:chrome` section `4992` has a new arm, `5248 figma light 1280` and `5248 figma dark 380`. It opens the drawer and answers no file read, so it stays on "Checking the file…". It then presses Tab six times from the Queue tab and Shift+Tab six times from it, and expects the stops `collapse`, `tab=queue`, alternating. The stops are typed in the test from the drawer's head and tab row. On `main` the arm fails by name: Tab reads `body, collapse, tab=queue, body, …` and Shift+Tab reads `collapse, tab=history, tab=queue, …`. Dropping the `n.tabIndex >= 0` filter fails both arms by name.
- The issue asked for an arm per window. The start window, its guard and the drawer with rows already had Tab arms. The report dialog (section `2069`) and the collisions list (section `1909`) had none, so each now presses Tab ten times and Shift+Tab ten times, and checks that focus stays in the window after every press. They expect only that, and never read the trap's list. Dropping `trapTab`'s wrap at the last end fails both by name.
- #5210's arm already tabbed through the drawer, but only after the check had answered, when the Queue's rows give it later stops. Its comment now points here.

### Traps for whoever re-verifies

- `test:chrome` refuses to run when `apps/plugin/dist/ui.html` is older than a studio source, so rebuild the plugin as well as the web after a mutation.
- To hold the drawer on "Checking the file…", don't post `file-sets` after opening it: the answer to the drawer's own read replaces the line with the Queue.
