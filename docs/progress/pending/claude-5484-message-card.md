## (2026-12-24) — The message card (#5484, step 4)

**The card the owner approved is built (Q-MS13 A, Q-MS16 A, Q-MS2 to Q-MS11 A, 2026-12-24), and nothing is on it yet.** `apps/studio/src/shell/message-cards.ts` draws a `Message` from the list as a white card at the page's bottom right: the level's color on a full-height bar and on the Banner's own solid icon, a title, a sentence, Details with Copy, the action, then Dismiss as a text button beside it. The strip still says today's messages; they move over one family at a time (step 7).

- **No Hide, no chip, no folding** (owner, 2026-12-24). Every card has Dismiss. Dismissed, a message stays away while its owner says the same thing, and comes back when its words change or when `recall` says the person tried something it blocks. That matters because `main.ts` puts its messages after every rebuild.
- **An Info card goes by itself after ten seconds,** counted only while it shows and nothing holds it. Critical, Warning and Success stay. History keeping what went comes with the messages (step 7).
- **Keyboard focus never rests under a card:** the page scrolls the focused control clear of it.
- **Whether the pointer is on a card is asked, not heard.** A card dismissed from under the pointer never hears it leave, and the next Info card then waited for good.
- **Several at once:** the worst shows, the newest of its level first, and "2 more" opens the rest above it, to half the window.
- **It covers nothing for good.** It keeps clear of the rail, the top bar, the resize grip and the bar a page keeps at its foot, and a page gets scroll room at its end while a card is up. It lies under the Updates drawer and every dialog.
- **Where the foot is, CSS says** (`anchor()`), so no script measures it. The Docs bar sticks inside a scrolling page, so it has to be the card's `position-anchor` for the scroll to count. A browser with no anchors puts the card at the window's foot.
- **Read once each,** on two lines on the body: a line inside the page is silent while the drawer holds it inert.
- **`.p3-card` was taken** by the preview's cards, so the class is `p3-msgcard`. The first build restyled every preview card, which only the picture showed.
- **A third sanctioned shadow** (`SANCTIONED_SHADOWS`), as drawn. **The words are 12px,** the chrome's own size, where the drawing had 13.
- **The tests reach it on `?p3-test-hooks`,** in the local builds only: the site and the plugin's release drop the hook.
