## (2026-12-24) — A usage panel gets its room when the set beside it is up to date (#6414)

**What was wrong.** With Button and Button group up to date, turning on Docs › Usage panels drew no panel for Button, and nor for Checkbox Row or Radio Row. The run said "Run Update file to make room", and running it again changed nothing.

**Why.** The panel sends only each family's lead. A page is laid out only when every Prism3 set on it is one the run reads (Q245.2 A), so the set in the way never moved, however often the run was repeated.

**The change (owner decision A on #6414).** When a lead's panel is to be drawn and its place is taken, the check also reads the other sets on that page, for their place only (`pageRiders`), and the run moves them along. Nothing else about them is read or written. The check and the result name each one, in the words a moved set already has, and the moves are in the hash a confirm carries.

**What still doesn't move.** Any set, when something that stays put, such as a person's own layer, is also in the panel's way: the panel couldn't be drawn, so nothing moves for it (found in review of #6485). A page holding a set whose updates are off (#2956); its message now says to move the set by hand. And any set, when a panel is only redrawn where it already sits. The first draft moved sets then too, and two Dialog arms in `test-doc-panel.ts` failed on it.

**Held by** `#6414 rides/…` in `test-doc-panel.ts`. Dropping `pageRiders` fails them by name. The release build was also run through the issue's own steps on the stand-in file: one run draws every panel, and the next check finds nothing.

**Not a new executor revision.** `write-components.ts` and what it reaches don't change.
