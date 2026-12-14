/**
 * The task after this one (#4465): where a frame callback hands a script scroll, rather than scrolling itself.
 *
 * WHY. Every fingerprinted stall on #4465 (CI's merge queue, PR runs and the stall-stress lanes, 2026-12-08 to -13) is
 * the renderer's main thread in an untimed `LayerTreeHost::WaitForCommitCompletion`, entered from
 * `ScrollableArea::scrollOffsetChanged`, from the `Element.scrollTo` binding, from a requestAnimationFrame callback
 * (FrameRequestCallback → ExecuteFrameCallbacks → `BeginMainFrame`). The compositor ticks, nothing runs, and the page
 * never draws again. A scroll made in a task, not inside the frame's own callbacks, never waits on that commit: the
 * frame callback only computes, and the scroll lands on the next task, before the next frame.
 *
 * A MessageChannel message, not `setTimeout(0)`: it runs as the next task, with no timer clamp, so a glide driven by
 * requestAnimationFrame still moves once per frame. Returns a cancel.
 */
export const nextTask = (fn: () => void): (() => void) => {
  let live = true;
  const ch = new MessageChannel();
  ch.port1.onmessage = () => { ch.port1.close(); if (live) fn(); };
  ch.port2.postMessage(null);
  return () => { live = false; ch.port1.close(); };
};

/** After the next frame, on the task after it: a frame callback that would scroll, made a task (#4465). */
export const afterFrame = (fn: () => void): (() => void) => {
  let cancelTask: (() => void) | null = null;
  const id = requestAnimationFrame(() => { cancelTask = nextTask(fn); });
  return () => { cancelAnimationFrame(id); cancelTask?.(); };
};
