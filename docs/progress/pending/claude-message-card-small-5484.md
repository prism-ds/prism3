## (2026-12-24) — The message card in a small window (#5484, step 5)

**Under 480px a card docks under the page instead of floating over it** (Q-MS17 A, owner, 2026-12-24), so the page is shorter by as much and nothing is covered. Where that would leave under 120px of page, as in the panel's smallest window, it arrives as one line: the icon, the title and Show. Pressing the line opens the card over the page.

- **The line opens the way a menu does.** Esc, a press off the card, or focus moving on closes it to the line. The drawing had no way back to the line without Hide, which was dropped, so this is the build's.
- **What a person opens never shrinks the page away.** "2 more" or Details in a docked card that would leave too little page opens over it instead.
- **The page left is measured, not worked out from the window's height:** what stands over and under it differs by page. The dock is laid out, the page's scroller read, and the line drawn before anything paints.
- **A fourth sanctioned shadow,** upward, only while the card is open over the page. Docked, it casts none.
- "Show" and "3 messages" are DRAFT.
- **From the review of the card (#6430):** Details opened on the last card of an open stack scrolls into sight, and a button's name longer than the card wraps in it.
- **Under 400px tall the frame scrolls as one** (#6328, landed after this was built), and the dock came to rest at the end of that scroll, out of sight. It now holds at the window's foot, with its own height of room and scroll stop under it, and what is left for the page is the window under the bar.
- **A Details taller than the stack's window shows from its head,** not its foot.
- **Focus stays in sight when the page gets shorter** (from the review of #6590). A card that arrives, grows or becomes one line can leave the control that has keyboard focus past the end of the page: the boxes that scroll round it bring it back, without moving focus, and nothing scrolls while it is in sight. It runs only when the dock's top moves up, and only for a control that was in sight before it did, so a control a person has scrolled away from stays where it is (second review). Where it was is read before a message changes a card, on each scroll and after each fit: a resize and an opened Details are only heard of after the layout has changed. Coming back to the window or tab fires `focusin` again on the control that kept focus, which pulled the page to one scrolled away from: the last look also keeps the element, so focus heard again on it, out of sight, moves nothing (third review). Playwright holds every page focused, so a tab switch in a test shows nothing and the check sends `focusin` itself. The earlier check put the message first and then pressed Tab, which the browser's own scroll passes; the new ones focus first.
- **Focus sent back from the cards (fourth review).** Dismiss on one of several, or an owner dropping the message that had focus, gave focus back without scrolling, and `onFocus` then scrolled to it. `settle` now notes it first. Whether it was in sight is asked before the change, since the change may dock a card over it, and under what docks counts as out of sight: with focus in the cards there is no scroll padding to say so.
- **Every place the file moves focus or can scroll, for a control in sight and one out of sight:**

| What happens | In sight | Out of sight |
|---|---|---|
| A message arrives, a card grows, the window turns it into a line, Details opens (`fit`) | Scrolled clear of what docks, by as much as it is under | Stays; the page doesn't move |
| The window or tab comes back (`onFocus`, same element) | Stays; partly showing, it is brought into sight | Stays; the page doesn't move |
| Focus moves to another control (`onFocus`) | Brought clear of the cards | Brought into sight |
| Dismiss, or a drop, sends focus back (`settle`) | Takes focus and is in sight, also where the card now docks over it | Takes focus; the page doesn't move |
| A message changes a floating card (`draw`) | Scrolled out from under it | Stays |

The rest move focus or scroll inside the cards only: pressing the line, Esc (to the line), "2 more", Copy, and Details opened.
- **The page moved in a window short enough to scroll as one** for what happened inside the cards: the browser read a focused button in the stuck dock as under the frame's scroll padding, so Tab scrolled the page, and `scrollIntoView` on an opened Details scrolled the frame too. The padding is off while focus is in the cards, and Details scrolls the stack only.
- **Copy closed an opened card** where the clipboard is refused, as in the panel's iframe: the hidden box `copyText` selects read as focus moving on, and focus was lost. It is left open now.

