## (2026-12-23) — A held arrow key keeps up on a slider, and an edit or a reload works the brand out once (#6131, #6132)

**What changed.** Holding an arrow key on a slider no longer rebuilds and saves on every repeat. A slider edit resolves each mode once, and a reload opens the saved brand from the check it has just made.

**Why the key fell behind.** A range input fires `change` on every key repeat, and `perFrame` took `change` for letting go. While a stepping key is down, `change` no longer counts: the value waits for its frame, as a drag's does, and the key's release stores it.

**The value on screen is the one saved.** Letting go stores at once, in the same task. A page that closes first, with the key still down or in the middle of a drag, now stores on `pagehide`. The drag lost its last value there before this.

**The double work.** #4234 handed the resolved modes to `resolvePreview`, which then built its token tree without them, so `buildTree` resolved them again. It takes them now. On a reload, `readSaved` keeps the theme and preview its check made and `initSession` opens on those. The brand's starting point is still checked once: an edited brand can't be measured against one the engine refuses.

**For whoever re-verifies.** `resolvedModes` holds one theme, so `readSaved` checks the starting point first and the saved brand last. The other way round, the page would resolve the saved brand again. #4499, the panel freezing after quick arrow presses, wasn't reproduced, so it stays open.
