## (2026-12-14) — A frame callback never scrolls: the eased reveal's scroll lands on the task after the frame (#4465, part; held)

**What changed.** Every fingerprinted stall on #4465 is the renderer's main thread in an untimed `WaitForCommitCompletion`. It's entered from `Element.scrollTo`, called from a requestAnimationFrame callback. The newest hit is merge-group run 49133518061, smoke arm 39 at host load 0.49.
- The scroll that does it is the eased reveal's per-frame step (`apps/studio/src/preview/follow-edit.ts`, `easedScrollTo`). On the old code, arm 39's path (Type's italic chips) made 25 `scrollTo` calls inside frame callbacks.
- `apps/studio/src/ui/next-task.ts` adds `nextTask` (a MessageChannel task) and `afterFrame` (the task after the next frame):
  - the glide's step still times and computes in the frame callback, but scrolls on the task after it;
  - so does `revealGroupAfterRepaint`, the token menu's scroll to its target row (`shell/frame.ts`), and a lever drag's coalesced write (`ui/lever-kit.ts`), whose repaint restores a scroll position.
- test-chrome section `4465` counts every script scroll made inside a requestAnimationFrame or ResizeObserver callback, over the reveal, a jump link and arm 39's chips: 0 with the fix, 24, 24 and 25 without.

**Held from merge.** The owner decided on 2026-12-12 to keep the per-frame step until the NonBlockingCommit A/B on main answers. This branch leaves main's experiment untouched, and the owner decides the merge at the readout.
