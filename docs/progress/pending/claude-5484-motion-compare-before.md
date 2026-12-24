## (2026-12-23) — Motion's Compare starts from the brand as it was when Motion opened (Q-MO5 A, #5484)

**What changed.** Compare was against Prism3's default at the brand's own tempo, so a change of tempo, the commonest change,
drew two identical sides (Q-ME5 A). It is now a choice: Off, **Before** (the brand's motion as it was when Motion opened) or
**Default**, the old baseline. The baseline is drawn first, then this brand. With Compare off, the timeline still says what an
edit changed: a track whose time moved reads "was 300ms" beside its new one.

**What a diff cannot show.** Before is only the motion: `motionBeforeInput` takes the brand as it is now and puts back the
motion levers it opened with, each mode's tempo and easings included, so a shadow edit made elsewhere never shows as a motion
change. The visit keeps the opening `lastGoodInput` itself rather than a copy, since an edit replaces that object and never
changes it. Until something is edited, the two are the same object and no second engine run is made.

A new visit starts over: leaving Motion and coming back marks nothing. Reset to last save doesn't, because it is an edit made
inside the visit.

In a narrow pane the two scenes sit one under the other for Before, and the first side's timeline isn't drawn: the brand's own
rows already say each time it had. Default keeps both timelines, since its marks say only "changed".

In a pane under 480px, "Used by" is one menu (Q-MO10 A) in place of #6240's row that scrolled. The preview's width class decides,
and crossing it repaints; a hidden pane keeps the class it had. The menu never coexists with the chips, so a keyboard meets one.

Play reserves the width of Replay from the start (review of #6240): the first press used to widen it, wrap Loop at 380 and
drop the scene as it began to play.

From the review of #6265: in a narrow pane a "was" mark takes its own line under the time, so an edited row is no wider than an
unedited one and the timeline stays in its card at 380. The stage's selects, and the track's, carry the settings' caret
(`caret`); without it they read as text fields. A slide's distance and a scale's start count as a change too, through the same
function that draws them (`reachOf`).

**Room in the web bundle.** `main` had grown to the web page's ceiling, and this put it 386 bytes over. The plugin's checklist words
(`UPDATE_COPY`) were riding whole in the web build for the sake of six it shares, through one reference on a path only the plugin
takes. Those six are constants of their own now, the reference is gated on `PRISM3_HOST`, and the page is 6 KB gzip smaller.
`test-prod-bundle.ts` holds it there. A screen both hosts draw reads the constants, never `UPDATE_COPY`.

**For the next lane.** `test:plays-the-data` compiles a third emission for this, the fixture at another tempo, and moves the tempo
on the page: the Before side must play the emission the page opened on, and the brand the new one. The default side's hook is now
`data-motion-side="base"` for either baseline. The words Before, Now, Off and "was 300ms" are DRAFT.
