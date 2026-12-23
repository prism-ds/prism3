## (2026-12-22) — The Updates drawer's Queue and Clean up are cards, and held rows can be read (#5867, #5770)

**What changed.** Steps 1 and 2 of #5867's build brief. Each group in the Queue and in Clean up is a white card on the soft gray, as Theme's settings are. Every title and checkbox starts on one edge, every ⋯ ends on another, and the only divider is the light line (`--p3-line-1`). Names are medium and second lines 12px. "Can't update" moved below the work, with a warning where a row's checkbox would be, and the foot says on one line what runs, what can't and that a version is saved first. At the narrow tier the tabs take the title row's place. A held row keeps full strength and steps back by a gray name alone.

**Decisions this replaces.** Approved by the owner on 2026-12-22 (Q5867.1 A, Q5867.2 A): held rows dimmed, and the reason on each due row's right (#5198); "Can't update" at the top (#5200); the tab row lining up with the modes bar (#5134). The approved drawing also centers a row's checkbox, tile and ⋯ on its whole text and closes the gap between a name and its line, which replaces #5252's rule (they centered on the name's first line) and #5198's 4px gap. The page's list of replaced decisions didn't name those two, so the PR says so.

**What a diff cannot show.** "Brand settings" is gone from the rows because it is the usual reason; any other reason opens the second line. A row with more under it than its line (`data-tall`: usage panels' names, the icon delete's rules) keeps its checkbox at the top, or it would sit halfway down the list. `KNOWN_FADED` in `test-chrome.mjs` is empty now, and its machinery stays for the next filed fade.

**After review.** A held set keeps why it is due, ahead of the held words. History shares the Queue's classes, so it first became cards too, which took width from #5872's text column; it keeps its earlier look until step 4, by rules under `.p3-upd-history`. Both calls were answered with the review's recommendation while the owner was away (Q1 A, Q2 A).

**A trap.** The drawer reads the frame's `data-w` to choose its head, and the frame sets it from a ResizeObserver, after the window's `resize` event. So the drawer watches the attribute instead of the event. Importing the threshold from `frame.ts` looks simpler, but it pulls the theme module into `agent-link-ui.ts`'s graph, which a test bundles for Node, and that test then stops on `PRISM3_HOST`.

Screenshots, before and after: `docs/superpowers/notes/5867-updates-cards/`.
