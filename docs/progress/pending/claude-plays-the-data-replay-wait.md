## (2026-12-22) — A setting edited in an added brand's mode reaches each of that brand's modes, and the Motion-edit check counts only that edit's play (#5372)

`test:plays-the-data` sometimes read 0 transitions for `dialog/enter` after a Motion edit, only in the default brand's
`brand-b-light` and `brand-b-dark` modes. It looked like a race under load. It was a Studio defect that load uncovered.

**Cause, in the Studio.** An added brand's modes hold the same non-color settings (docs/47 §2.16), and the engine refuses a
brand whose modes differ. The Studio's one per-mode writer, `setModeLever`, wrote only the mode in view. So every tempo,
easing, radius, density, shadow, font or weight edit in a Brand B mode was refused ("That change didn't apply: …"), the
stage kept the last theme that resolved, and nothing replayed. Measured on an idle machine with no throttling: 12 of 12
tempo round trips in Brand B played nothing, and no `transitionrun` fired. In Light, 6 of 6 played.

**Why the check was ever green.** It pressed Play, then started its log, then made the edit. Play's own four transitions often
started after the log did, and they were counted as the edit's. When the machine was slow enough for them to start before
the log, the count was the true one, 0. So the failing runs were right and the green ones were not.

**The fix.** `setModeLever` writes, clears and prunes the setting in every mode of an added brand. Any other mode is
unchanged. The check starts its log just before the edit it asserts, and ignores the elements already drawn, which that
edit replaces. No wait was lengthened, and nothing is retried or skipped.

**For whoever re-verifies.** A passing run now reads exactly 4 transitions in every mode for this arm; 8 or 12 meant leftovers were
being counted. `test-depth-motion-input.ts` section 1b holds the write itself in Node, on the shipped brand: that suite's
other fixtures strip Brand B, which is why none of them saw this.
