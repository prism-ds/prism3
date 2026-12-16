## (2026-12-16) — Smoke arm 39 runs under reduced motion, and the stall tally counts a script scroll from either caller (#5463)

**The flake.** test:smoke arm 39 (Type's italic chips) failed main and the merge queue six times from 12-12 to 12-16, more than any other flake in the #5029 batch. Each hit is the #4465 stall: the page renders no frame, and the renderer waits forever on a commit, entered from a script `scrollTo`. The 12-16 hit on main came after #5344. Its stack matches the frame-callback stall up to the V8 call, then continues into a task, not into `ExecuteFrameCallbacks`. So moving the glide's scroll onto a task (#5344) didn't remove the wait.

**What changed.**
- **The glide stays as it is.** `preview/follow-edit.ts`'s per-step `easedScrollTo` is held by #4465 decision 2 until the NonBlockingCommit A/B reads out.
- **Arm 39 runs under `prefers-reduced-motion: reduce`.** Its reveals are one jump, not about 25 glide steps, which cuts the arm's exposure to the wait without touching the A/B's sections. The comment on the arm names #5463 and the hold. A new arm, `#5463 italics chips … reveal by a jump under reduced motion`, counts the page's `scrollTo` calls across the clicks and allows at most one per click.
- **The stall tally counts either caller.** `stall-stress.mjs`'s `FINGERPRINT` is now `commit wait: a script scroll`, which matches both of the stack table's labels for that wait and not `compositor commit wait`. A new arm in test-chrome's tally block (section 20) checks literal stall readings: a task caller and a frame-callback caller are hits, and a compositor wait is other-fail.

**For the owner.** Option 1 on #5463, replacing the glide with one compositor-driven smooth scroll, goes to the owner with the A/B readout, about 01-02.

**Trap.** This is a mitigation in one arm, not a fix of the wait. Every other arm that edits a lever still glides, and can still stall the same way until the glide changes. And the wider fingerprint is not retroactive: a repetition's outcome is fixed when its lane runs, so the nights before this landed were tallied under the narrow one. At the readout, read those nights' `no-nbc` `other-fail` lines for either label.
