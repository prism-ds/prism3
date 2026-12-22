## (2026-12-22) — The busy spinner draws a ring behind its arc (#5866)

The owner read each spinner as a small curved stroke. Only one side of its circle had a color, so there was a quarter
arc with nothing behind it. `.p3-spin::before` now colors the other three sides with a 22% mix of the arc's own ink,
on plain and primary buttons. Size, timing and reduced motion are unchanged. This is the one part of #5866 its brief
says can be built under any of the top-bar options; the rest waits for the owner.

Chrome section `5866` reads the four drawn sides against the ink of the words beside the spinner, not against the
rule or its tokens. No shipped primary button holds a spinner at rest, so its primary arm puts the primary class on
the busy Updates button.

Under forced colors the ring is one solid color on all four sides, so its turning can't be seen. That is so before
this change too, and is filed separately.
