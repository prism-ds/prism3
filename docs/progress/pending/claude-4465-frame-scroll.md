## (2026-12-14) — A frame callback never scrolls: the eased reveal's scroll lands on the task after the frame (#4465, part; held)

**What changed.** Every fingerprinted stall on #4465 is the renderer's main thread in an untimed `WaitForCommitCompletion`. It's entered from `Element.scrollTo`, called from a requestAnimationFrame callback. The newest hit is merge-group run 49133518061, smoke arm 39 at host load 0.49.
- The scroll that does it is the eased reveal's per-frame step (`apps/studio/src/preview/follow-edit.ts`, `easedScrollTo`). On the old code, arm 39's path (Type's italic chips) made 25 `scrollTo` calls inside frame callbacks.
- `apps/studio/src/ui/next-task.ts` adds `nextTask` (a MessageChannel task) and `afterFrame` (the task after the next frame):
  - the glide's step still times and computes in the frame callback, but scrolls on the task after it;
  - so does `revealGroupAfterRepaint`, the token menu's scroll to its target row (`shell/frame.ts`), and a lever drag's coalesced write (`ui/lever-kit.ts`), which scrolls under reduced motion (its preview reveal is one instant scroll, made in the edit);
  - and so do the Export page's two `focus()` calls after a redraw, for the arrow keys on the artifact tabs and the option segments (`shell/bar.ts`): a focus scrolls an off-screen control into view by the same path.
- test-chrome section `4465` counts every script scroll, and every `focus()` not told `preventScroll`, made inside a requestAnimationFrame or ResizeObserver callback. It drives the reveal, a jump link, arm 39's chips, a slider drag under reduced motion, a token link onto its target row, and the Export arrow keys, and requires each to scroll and none to do it in a frame: 0 with the fix. Without it: 24, 24 and 25 for the first three; 1 each for the drag, the target row, the artifact tabs and the option segments, each failing by name.

**Merge.** The owner decided on 2026-12-14 to merge once an independent review says MERGE, without waiting for the NonBlockingCommit A/B (which measured a workaround), and approved QA-B9's one-frame glide shift. This branch leaves main's experiment untouched.
