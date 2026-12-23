## (2026-12-23) — Motion's stage follows the preset being edited, with one transport row and Loop (#5484)

**What changed.** The first two steps of the Motion studio brief (Q-MO1 A, comment 7996445367). Editing a preset on the
settings puts that preset on the stage; before, the stage stayed on `state` whatever was edited. The stage opens on
`surface`, a dialog arriving, instead of a 100ms color change on a rectangle. Its controls are one row: Play, Loop, Slow
motion, Compare, Reduced motion. In a panel at 760 or 380, 800 high, the scene is whole in view with nothing scrolled; it
started near or past the bottom edge.

**What a diff cannot show.** The preset and pattern on the stage are view state both panes read, so they moved to
`state/motion-view.ts`. An edit notes its preset before it rebuilds, so the repaint that plays the edit already shows it. A
preset opens on its home component, typed in that file from the approved page: the first pattern in the engine's order
would show `fade` on a dialog, where it moves only the content. A pattern already on the stage that plays the edited half
stays, so a second edit doesn't move the viewer.

**Loop** is asked for each visit, is never on when Motion opens, and is held off under the viewer's reduced motion, also when that is
turned on while it runs, so the rule that nothing loops unasked holds (R8, WCAG 2.2.2). A stage taken off the page ends its own loop: the timer asks whether it is
still there, so no caller has to stop it.

The heading "In motion" and its line are gone: the stage is the first thing in the section, and the approved page has
neither. In a pane under 480px the pattern chips keep one line that scrolls. `surface` has six, which took four rows. A repaint draws
the row at its start, so each paint, and the pane being shown, brings the chip in hand back into view. The new styles are in
`chrome.css`: a rule added to `styles.css` needs the live-CSS baseline rewritten, and every PR of this arc would then meet there.

**For the next lane.** The arms are in `test-chrome.mjs`'s section 4571, so no shard list moved. **Playback**, the
transport's name for a screen reader, and **Loop** are DRAFT until the owner has read them on the page.
