## (2026-12-21) — The preview head keeps appearance only; its segments follow the brand picked in the top bar (#5345 step 4)

**What changed.** In a file with an added brand, the preview head no longer draws a brand select over the appearance segments (#5291's stop-gap), and the mode select no longer groups its options by brand (#5368). The head holds the appearance segments alone, and they are the segments of the brand the top bar's menu picked (step 2). Nothing new to say: the segments, the held high-contrast line and the "Appearance" accessible name are #5291's, unchanged. A one-brand file keeps today's control (Q5291.3a A).

**Why it was a removal.** The segments were already drawn from the brand the *viewed mode* belongs to, and the top bar marks the current brand by the same rule (`members.includes(currentMode)`), so the two could not disagree; the head's select was a second way to say the same thing. A brand picked in the bar previews that brand's first appearance (step 2), so the old select's "keep the appearance where the brand has it" fallback went with it. The grouped select was dead code in a split file (it is hidden there), so it is flat now.

**Built in** `apps/studio/src/shell/preview.ts` and `chrome.css`; tests moved to the top bar's menu (`pickBarBrand` in `test-chrome.mjs`; `chooseMode` in `test-plays-the-data.ts`).

**Tested by** test-chrome section `5368`, rewritten: at 1280 and 380 the head holds no brand select, the mode select no `<optgroup>`; picking Brand B in the bar draws its segments (two live, two held); a one-brand theme keeps "Preview mode". Section `9` keeps #5291's held-segment arms, now driven from the bar. Mutation: a `mode-brand` select put back in the head fails the "holds no brand select" arms by name at both widths.

**Left open.** #5291's stacked-versus-one-row question has no owner answer on the thread. With the brand select gone there is no brand row to stack: the segments sit in one row where they fit and wrap under the title where they don't, as before.
