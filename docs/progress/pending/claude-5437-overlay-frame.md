## (2026-12-17) — Build-screens: overlay states in a viewport-height frame (#5437)

The #4617 Figma run drew its dialog-open frames at the content's height, so the dialog's placement and the scrim
behind it didn't read as an overlay state (RESULT 142). The owner approved the wording on #5437 (2026-12-15): draw
each overlay state in a frame the height of the viewport.

The issue calls it step 5, but step 5 of `prism3-build-screens` has been the ledger in every version of the skill.
The sentence is about how a Figma frame is drawn, so it sits in step 3's Figma bullet, after the rule that the
phone-width frame uses the same components. `lint-skills.ts` holds it as `#5437 overlay states in a viewport-height
frame (section 3)`, so dropping or moving the sentence fails by that id. No emitted artifact changes.
