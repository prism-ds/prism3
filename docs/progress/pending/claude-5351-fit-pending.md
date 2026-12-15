## (2026-12-14) — test:smoke waits for the mode control's fit before it reads radios or select (#5351)

The preview header's mode control fits itself a frame after its header resizes (`shell/preview.ts`). Until then
`data-fit-pending` says the radios or the select on screen are about to give way to the other (#3668). test:chrome's
`settleModes` already waits for it. test:smoke read the fit once in three places: `previewMode`, `chooseMode`'s
Components path, and #4808's arm (smoke arm 32). `pickModeAny` waited, but swallowed a timeout. So under load the
sweep clicked a radio the fit was about to hide, and the click waited 30s on `box 0,0,0,0`.

**The fix.** One helper, `fitSettled` (`test-smoke.mjs`), waits up to 5s for no `data-fit-pending`. A fit still owed
fails as `<step>: the mode control's fit was still pending after 5000ms`, and the step returns, with no retry. All four
readers call it. No arm is skipped.

**Measured,** full test:smoke runs, each mutation after a `wip:` commit and reset after:
- with the fix: 14994 assertions pass, arm 32 included (the #5344 review saw it fail locally on main twice);
- the fit made to land 600ms after its resize (`setTimeout` in place of the frame): main's smoke fails
  `previewMode dark: the click … did not land … hidden (box 0,0,0,0)`, #5351's line, and the fixed smoke passes;
- the fit never cleared: 488 failures by name, `… the mode control's fit was still pending`, from all four readers
  (`previewMode`, `pickModeAny`, `chooseMode … (from Components, on Brand)`, `#4808 web: choosing the second mode …`).

This is a different cause from the frame-callback stall #5344 removes: the page kept rendering frames. Part of #5029.
