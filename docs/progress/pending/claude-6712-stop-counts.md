## (2026-12-27) — Stop is one button for a whole run, and Theme's row follows the run (#6712, #6713)

**What changed.** The Updates drawer, its rail and an agent run's card change in place while a run goes (`drawInto`, `dom.ts`), so Stop, Hide updates, Show updates and the tabs are the same elements from its start to its end. The Components list waits for a press to end, as the drawer does (`holdPressed`, #6502). Theme's own result now moves what is due as a brand change does, so an open Queue takes the count that covers the write.

**Why / what a diff cannot show.**
- **What was seen.** In Figma, by screen control, three presses on Stop did nothing. The release panel in Chromium, with its real main thread over the stand-in file, lost no quick press: 5 ms and 90 ms presses through whole runs, by pointer, by key and by a click alone, and 113 with the panel's thread held 0.4 to 2.5 s inside the press.
- **What did lose one.** A press held past #6502's one second. And Stop was a new element about 20 times in a 6 s run, so a button read from the accessibility tree a second earlier was off the page in 2 of 4 reads. After the change, 0 of 19.
- **Which of the two Figma met is not known**, nor whether it met either. A person's quick press there is still to be tried.
- **#6502 chose to hold the redraw rather than keep the buttons,** because keeping two would leave the others. This keeps them all, only while a run is drawn: every listener in that view reads live state, so the old elements stay right. The Queue is still rebuilt, since its rows' listeners hold what they were drawn with.
- **#6713's fault needs a slow count.** A run that goes on after Theme usually has the new count before it ends. One stopped at Theme, or a large file, doesn't.
- **Stop on the last item changes nothing,** and a set can't be stopped inside today. That is #6714, a question for the owner.

**Trap for tests.** `emptyFile`'s stand-in leaves a second `button` set on "Page 1" after an in-place update, so a second run over it reads "2 sets in this file are named button". That is the stand-in, not the plugin.
