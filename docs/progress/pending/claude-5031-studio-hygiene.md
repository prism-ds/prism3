## (2026-12-22) — Studio browser checks: opacity counts toward contrast, each face's label is checked, and six smaller gaps (#5377, #2867, #2252, #5722, #5178, #2308, #2248, #1979)

**What changed.** Tests only; no Studio or plugin source moves.

- **#5377.** `test:chrome`'s contrast probe composites `opacity`, the node's own and every ancestor's, for text, fields and glyphs. Each node lays its background under what is drawn so far, then fades the whole, so a fade shared with the ground counts as what it leaves of the difference. Multiplying the ink's alpha alone, as the issue sketched, would misread a faded element that carries its own fill.
- **#2867.** The smoke suite checks which face gets "✓ Installed" and which gets "⚠ Not installed", from the stub's own forcing. Before, swapped labels passed.
- **#2252.** Section 30 reads the computed accessible name of each lever promoted into its section's title.
- **#5722.** `fitSettled` waits two frames before it reads the pending flag, as `settleModes` does.
- **#5178.** `takeFrom`'s header says what an absence read can't see: a post scheduled more than 50 ms later.
- **#2308.** The suite's header says a slider's `aria-valuetext` is read from the attribute, because Chromium's accessibility tree gives the number. Measured again on 151.0.7922.34.
- **#2248.** The second section headed 29 is headed `29-pinned`, the id it already ran under.
- **#1979.** `test-shell-imports.ts` held the S4a block twice. The second copy's own checks (the shared-section marker) moved into the first, and 21 repeated checks are gone: 339 to 318, over a floor of 315.

**What the opacity fix found (#5770).** Held rows in the Updates drawer are faded to half strength, so their second line and status word read at 2.02:1 in light and 2.09:1 in dark. The dimming is on the approved board, so the look is the owner's call. `KNOWN_FADED` names that one rule. It excuses a node only when the node clears its floor unfaded, and section 3137 fails once it excuses nothing, so the entry can't outlive the fix.
