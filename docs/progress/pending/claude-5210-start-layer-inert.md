## (2026-12-10) — The start window stays live over the open Updates drawer, and neither window's close wakes what the other covers (#5210)

#5200 made the page under the Updates drawer inert while it is open. The issue, from #5200's fix review, saw that this
also caught the start window's layer, which `frame.ts` draws over the drawer but appended before it, and called it
latent: no way was found to open a start window from an open drawer.

**It is reachable the other way round.** During the first run the start window is open, and the host can open the
drawer (`open-update-file`, View updates). Measured in the built plugin UI on `main`:
- **Both windows dead.** The drawer made its earlier siblings inert, the start window's layer among them, while the
  start window had already made the drawer's layer inert. The start window was drawn on top and took no input, and
  focus fell to the body.
- **The page woke under the open drawer.** Once the start window closed, it put back the `inert` it had read before
  the drawer opened, so the page under the still-open drawer was live, and Escape no longer reached the drawer.

**The fix has two parts, and both are needed:**
- **The layer order.** `frame.ts` appends the window layer again after the drawer's, report's and collisions' layers,
  so it is last in the DOM as its comment already said it is in paint. The drawer's inert set is what comes before
  its own layer, so the start window is no longer in it. Paint doesn't change: the start window's scrim is at z-index
  50, over the drawer's 45, either way.
- **A hold, not a saved state.** `holdInert` (`dom.ts`) gives each window one hold on each node it covers. A node is
  inert while any hold is on it, and its own state comes back only with the last release. `start.ts` and the drawer's
  `setBehind` both use it. Reordering alone would still let the start window's close wake the page under the drawer.

**Where focus goes when the start window closes over the drawer.** Its return target, the brand switcher, is under
the drawer and inert, so focus would have gone nowhere. It now goes to the open modal window over it, here the drawer
dialog, which keeps its own Tab and Escape. That is the only reachable place, not a new choice. It's named in the PR so
the owner sees it.

**The arm.** `test-chrome.mjs` §4992, one page, figma light 1280. It walks the reachable order: first run, the host
opens the drawer, Tab, the example picked, Tab in the drawer, Escape. It fails by name on `main`, at five checks. It
also gives #5200's open-drawer focus guard (`trapTab`) its first arm.

**A separate defect, filed as #5248, not fixed here.** While the drawer reads "Checking the file…", Tab leaves it:
`focusables` counts the roving tabs' tabindex -1 stops, so the trap's last end is a stop Tab never lands on. The arm
posts the check's answer before its Tab presses, and says why.

**Mutations,** each after a `wip:` commit and reset after, each failing by name: the whole fix reverted; the window
layer's second append dropped (`… stays the window on top`); `start.ts` back to a saved-and-restored `inert`
(`… the page under it still inert`).
