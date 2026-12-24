## (2026-12-24) — The brand menu's question is heard, Cancel keeps focus, and Tab closes the menu (#6325, #6326)

**What changed.** "New project…" over unsaved edits announces the question it draws. Cancel puts focus back on "New project…". Tabbing
past the menu's last control closes it, as the Appearance and More menus already do, so it no longer covers the tab that has
focus. Nothing is drawn differently and there are no new words.

**Why / what a diff cannot show.** The menu is redrawn whole on every repaint, so a role on the question itself would announce it
again each time, or not at all: a region put in the page with its words in it isn't reliably heard. One hidden line beside the
switcher stays and takes the words. The menu closes on `focusin` elsewhere, not on focus leaving, because a repaint also
makes focus leave for a moment.

**Trap.** Moving focus out of the menu now drops a pending question, as a click outside always has.
