## (2026-12-29) — A placed icon button keeps what is set on it when an update moves it (#6846)

**What changed.** `moveInstances` (`set-combine.ts`) holds each value set on a placed button before the swap and writes back what reads differently after (`carry-overrides.ts`, new). A button that can't take all of it goes back on its old variant, whole, and the run goes on. An empty former page in Clean up has a reason, so it starts unticked.

**Why / what a diff cannot show.**
- **The old check compared field names.** A field leaves Figma's `overrides` list when the swap drops it, and also when the new variant has the same value. The two read the same, so "override LOST" could be a real loss or nothing. Which one the reported 13 were isn't known: the script for real Figma is on the issue. The fix gives the right answer for both.
- **It said an override "can't be written back".** That is why nothing tried. Fills, links, styles, bindings and modes all have a write.
- **A link to a sibling variant can't be copied as it is.** It names the old set's variant by id, so it is pointed at the new one's. A host that keeps links word for word needs this too.
- **A copy in a placed card shows what is set on the button in the card's component, and Figma's list for the copy leaves that out.** The first version read only the list, so a copy swapped by itself could lose an inherited color with nothing said (found in review). What it inherits is now read two ways, and a button and its copies go together or stay together.
- **Left as it is:** the `merge` path in `update-apply.ts` swaps instances too, inside one set, and checks nothing but width. Filed as #6851.
- **Not run in Figma:** whether it takes each write on an instance's inner layers. One it refuses is the "goes back whole" case, not a loss.
