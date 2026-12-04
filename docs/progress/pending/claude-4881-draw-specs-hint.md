## (2026-12-04) — Docs › Specs: Draw specs says what it will draw, and is off on a page with nothing to draw (#4881)

The owner chose **option A** on #4881 (2026-12-03) as the quick fix: Draw specs pressed on a page with no family's lead
set reported a red "✗ no sets to spec · No family's lead set is on this page.", which read as a broken run. Now the panel
says it before the press. The longer-term shape of specs is #4882's.

### What changed

- **The plugin tells the panel the current page's lead sets.** Nothing told the panel which page was in view before
  this. `main.ts` posts `spec-page` (`messages.ts`) with the def ids `specTargets` would draw for the current page,
  read from that page alone (it is always loaded, so nothing waits on `dynamic-page`). It posts on `spec-page-request`,
  which the Specs tab sends each time it opens, on Figma's `currentpagechange` (registered on the first request), and
  after every components verdict (`postVerdict`), since a build can land a set on the page in view.
- **Studio** keeps it as `specPage` (`host-session.ts`; `null` until the host answers, and always on the web). The Specs
  card draws a line under Draw specs (`docs-specs-where`, the button's `aria-describedby`). An empty list makes the
  button unavailable (`aria-disabled`, the card's existing pattern), and `main.ts`'s draw guard refuses it too, so a
  control left available still posts nothing. Before the host answers, the button offers itself as before.
- **Names** are the catalog's display names (`displayNameOf`), as Update file names sets. Up to three are named in full
  ("Button, Badge and Divider"); past three, the first two and how many more ("Badge, Divider and 2 more").

### Traps and limits

- Draw specs draws one panel per **family**, for its lead. On the Buttons page that is Button alone (Button group is a
  member of Button's family), so the line reads "Draws specs for Button.", not the issue's draft "Button and Button
  group".
- The hint reads the current page alone, so a second set of one name on another page is not seen. The draw still
  counts the whole file and skips that family with its reason, so in that one case the line can name a set the run
  then skips.
- An agent's `draw-specs` (`agent-dispatch.ts`, whole file) is unchanged; so is the panel's `draw-specs` message, which
  still answers "✗ no sets to spec" if it arrives from a page with none: from a race with a page change, or after the
  lead set is deleted or renamed by hand while Specs is open (Figma fires no event the plugin listens to for that). That
  verdict re-posts the page, so the line corrects itself after the one failed run.

### Tests (review fix)

- `test-build-completed` §8e: a build from a bare page that lands Progress on the page in view posts a `spec-page`
  naming it after the verdict, with no request sent. Dropping the re-post in `postVerdict` fails `specpage/after a
  build` (146/147); before this arm every plugin suite stayed green under that mutation.
- `test-chrome` `specs/names` now also checks exactly three names ("Badge, Divider and Avatar").
