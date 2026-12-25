## (2026-12-24) — A press in Updates counts when a progress message lands while it is down (#6502)

**What changed.** The Updates drawer and its rail wait for a press on one of their controls to end before they redraw. `holdPressed` (`dom.ts`) wraps the drawer's `paint`.

**Why / what a diff cannot show.**
- Every progress message rebuilds the drawer. A browser counts a click only when the button pressed is still there on release, so a message that landed mid-press lost the press on Stop or Hide updates, and nothing said so. Figma sends one every four variants.
- **Holding the redraw, rather than keeping the buttons.** Reusing Stop and Hide would have fixed two controls and left the tabs, the menus and every later button with the same fault.
- **Space is held like the pointer,** since it clicks on release. Enter clicks on the way down and needs nothing.
- **A hold ends after one second at most.** A release can go unheard, outside the window for one, and the drawer must not stop drawing for it. A longer press can still be lost, as before.
- Only a control holds the redraw. A press on the scroll bar doesn't, because a browser doesn't always say when that one ends.

**Not run in Figma.** Seen and fixed on the release build with the test file.
