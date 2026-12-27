## (2026-12-27) — List item's text is the shared Title, nested (#2456)

**What changed.** List item nests `Title` (body, regular, at the item's size) where it had a text of its own. Title is exposed (Q-TR3 A),
so its text, size and weight show in the item's panel and the `label` property goes; the code prop stays `children`. Nothing carries
typed words over: nobody has placed a list (owner decision, 2026-12-26). `EXECUTOR_REVISION` doesn't move.

**It keeps its own cells and doesn't use `titleRow`.** The bullet and the number sit in a column one line tall, bound to the line's
variable, and only the icon takes the first-line rule (#6200, after the proposal). Moving to `titleRow` would trade that binding for a
number written at build and replace layers in every variant, and draw the same. So the helper lost the three fields only List item was to use.

**The usage panels were the trap.** Every Do and Don't line is typed on the text layer of a List item in the panel, and that layer goes.
Left alone, every panel in a file would read "List item" eight times, count as up to date, and at its next draw be kept aside as
"(edited)" beside a fresh one. Three things together prevent it, in `doc-panel.ts`: `PANEL_FORMAT` 12 makes every panel due in the same
Update; `recordBarePrints`, run right before List item is written, notes what each untouched panel will print as without those lines;
and `firstLineKey` ends in `/title` once the rows hold a Title, so a panel is still due when List item is updated after it.

**A hand edit the change would drop holds List item.** A text typed, recolored or hidden on an item inside the List set, the panels'
template or a spec sheet sits on the layer that goes, and so does every Do and Don't line on a panel somebody edited, a copy kept aside
as "(edited)" too. No update of the List or the panel can keep it, and the result used to say it had. While one is there, List item waits
as it is, and the check and the result name what to reset or delete (`item-edits.ts`; read again right before the write). It is held, not
carried over, because an edit can be any mix of words, color, style and part of a line. A panel's record is one hash, so it can't say
which layer was edited: any edited panel with those lines holds it. A
duplicate of an edited panel or spec sheet holds it as well, named as a copy with its page. Elsewhere a duplicate is the designer's and
its tag reads as none, but this one is made because the line says to copy what is needed, and it would lose the same words. Drawing sets an
edited panel aside under a new name, so the line is read again after the draw: it had named the fresh sheet. The test stand-in now models a nested text's words and visibility.

**A build waits one turn after each set.** Figma lists a property a set just gained on its instances only from its next turn (#4900). A
build that makes Title and then List item could otherwise leave every item reading "Title".

**The rename ledger lost two rows.** `text` → `label` ended at a property and a layer List item no longer has. The test of a text
property renamed in place moved to Field label's.

**Right to left.** No List or List item set is offered right to left (`RTL_CHOICES`), so no file holds one. When List is offered, `title`
has to join `RTL_PARTS`, or its text stays left-aligned.
