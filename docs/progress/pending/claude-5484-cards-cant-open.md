## (2026-12-24) — A brand that can't be opened says so on a card (#5484, step 7)

**The first messages are on the card:** the Figma file's brand the engine refuses or the host can't read, and the web's saved brand that didn't open. The words are round one's, DRAFT. One wording covers a refused and an unreadable file; what tells them apart is behind Details.

- **Go to Start** is new. It is where a brand is chosen, which is what turns the writes back on.
- **The strip says nothing while the file's card is true,** as it said nothing else before. The refusal is also the last engine error, so left alone the strip would have repeated it as "That change didn't apply".
- **Dismissed, the file's card comes back when Updates is opened:** that is what the problem blocks.
- **The web's card replaces the notice at the top of Start's page,** which `entry.ts` drew by hand, and its one style exception goes.
- **Tests that used the refused restore to get a strip** (sections 29 and 38) now use the note about a migrated brand, until that moves too.
- **On Start in a very short window the card now folds to one line** (review of #6626). `place()` measured Start's list, which only scrolls over the review's finish bar; without one it is as tall as what it holds, so the card never folded and hid what Tab reached. The list is now asked for only under the stylesheet's own condition. At 360 × 330 Start shows the line too, as under 120 of page was left.
- **The gate reads what goes on a card.** `lint-messages` holds every `onCard` and card `put` to a listed message, counts where a card is put and built, and drops the exceptions the file's two messages no longer need. The one other put is the test hook's, which no release bundle carries.
- **Added to step 5's list of what moves focus or scrolls:**

| What happens | In sight | Out of sight |
|---|---|---|
| Go to Start, a card's button | The rail's Start button takes focus; the card stays | The same: Start's page stays where the person scrolled it |
| Opening Updates brings back a dismissed card | Focus stays in the drawer, which lies over the card | Nothing is scrolled by script |
| Clear it, a card's button that removes its own card | Step 5's Dismiss-or-drop row | Step 5's Dismiss-or-drop row |
