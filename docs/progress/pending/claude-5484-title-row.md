## (2026-12-24) — Every page's title and tabs share one row, and the Settings and Preview switch sits in it (Q5484.4 A, Q5484.7 A, #5484)

**What changed.** Start, Tokens, Docs, Remap and Export draw their title and tabs in one row under the top bar, where Theme and
Components already had theirs. In a narrow window the tabs become a menu beside the title. On Theme and Components the
Settings and Preview switch leaves the top bar and ends that same row, so the bar is one row at every width. Up to an 820px
window one pane shows at a time; past it both do.

**What a diff cannot show.** The row stays in both panes, so the switch doesn't move when it is pressed. It draws two icons
with tooltips where its words don't fit, by measurement and not by a width, because an open run takes 60px from the page.
Primitives and Semantics are now the Tokens page's tabs, so a screen reader hears tabs where it heard two pressed buttons.
Opening search from the preview goes back to the settings it filters.

**For the next lane.** `pageHead` and `tabMenu` in `shell/dom.ts` draw the row; a new page starts with them. `ONE_PANE_MAX`
is the frame's width, the window less the 60px rail.

**Remap's row** also holds its steps, what was read and Change. It is the one row that may take a second line, where the frame's
name would have no room to read.
