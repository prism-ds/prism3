## (2026-12-30) — Message cards that come together are all read out, and one that changes form keeps focus (#6589, #6611)

**What changed.** Messages put in the same pass are read together, the worst first, where only the last of each line was heard. A docked card with focus in it no longer drops focus to the page's body when the window or the card changes its form.

**Why / what a diff cannot show.**
- **What is read is asked once the pass is over,** from the cards as they stand then, so a message dropped again in the same pass is not read, and one whose words changed twice is read once.
- **A card with focus in it that no longer fits opens over the page,** as one whose Details is open already did, rather than folding to its line under the person's hands. Esc, a press outside or focus moving on still fold it.
- **Two ways to lose focus that the issue didn't name** were in the same code and are fixed with it: the line turning back into a card as the window grows, and the line going with its last message. A hidden control still counts as focused until the browser's next frame, so asking whether focus is "in the cards" passed while it was on its way out. The check now asks whether it shows.

| What happens | Focus was on | Focus goes to |
|---|---|---|
| The window gets too short for the card | a control in it | stays; the card opens over the page |
| The window grows and the line becomes a card | the line | the card's first control |
| Esc, and the card doesn't fit | a control in it | the line |
| Esc, and the card fits | a control that still shows | stays |
| Esc, and the card fits | Copy, inside Details | Details, which closed round it |
| The last message goes | the line | where it was before it came to the cards |
