## (2026-12-29) — A curve handle on Motion can be dragged by touch (#6619)

`touch-action: none` was on the two circles inside the curve's SVG. Chrome doesn't act on it there, so it took a touch drag
as a scroll, sent `pointercancel` after a few moves, and nothing was saved. It is now on the `<svg>`. One consequence: a
swipe that starts on the plot no longer scrolls the pane.

The test sends the browser's own touches (CDP `Input.dispatchTouchEvent`), so Chrome makes the scroll-or-drag decision. A
synthetic `PointerEvent` is never taken away, and would have passed with the bug in place. With the CSS as it was, both
hosts fail `… a touch drag of a handle saves` with one `pointercancel`.
