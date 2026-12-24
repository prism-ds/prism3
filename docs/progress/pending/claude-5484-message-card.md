## (2026-12-24) — The message card (#5484, step 4)

**The card the owner approved is built (Q-MS13 A, Q-MS16 A, Q-MS2 to Q-MS11 A, 2026-12-24), and nothing is on it yet.** `apps/studio/src/shell/message-cards.ts` draws a `Message` from the list as a white card at the page's bottom right: the level's color on a full-height bar and on the Banner's own solid icon, a title, a sentence, Details with Copy, the action, then Dismiss as a text button beside it. The strip still says today's messages; they move over one family at a time (step 7).

- **It never goes by itself, and it has no Hide.** Hide, the chip and the Info fold wait for the owner, and nothing here leans on them.
- **Several at once:** the worst shows, the newest of its level first, and "2 more" opens the rest above it, to half the window.
- **It covers nothing for good.** It keeps clear of the rail, the top bar, the resize grip and the bar a page keeps at its foot, and a page gets scroll room at its end while a card is up. It lies under the Updates drawer and every dialog.
- **Where the foot is, CSS says** (`anchor()`), so no script measures it. The Docs bar sticks inside a scrolling page, so it has to be the card's `position-anchor` for the scroll to count. A browser with no anchors puts the card at the window's foot.
- **Read once each,** on two lines on the body: a line inside the page is silent while the drawer holds it inert.
- **`.p3-card` was taken** by the preview's cards, so the class is `p3-msgcard`. The first build restyled every preview card, which only the picture showed.
- **A third sanctioned shadow** (`SANCTIONED_SHADOWS`), as drawn. **The words are 12px,** the chrome's own size, where the drawing had 13.
- **The tests reach it on `?p3-test-hooks`,** in the local builds only: the site and the plugin's release drop the hook.
