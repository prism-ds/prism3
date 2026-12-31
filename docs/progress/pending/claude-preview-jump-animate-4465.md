## (2026-12-31) — Studio's preview jumps once, then the movement is animated (#4465)

**What changed.** An edit's reveal and a jump link now make one `scrollTo`, then draw the movement as a transform
animation on the pane's content, with the same 200 ms and curve as before. It was a scroll every frame, 12 to 18 an
edit. Reduced motion jumps with no animation. This is option B of #4465's four.

**Why / what a diff cannot show.** Each script scroll needs a commit, and a commit that never completes is #4465's
stall. This cuts how often Studio asks for one; it is not a fix of the browser's stall, and no run can show the rate
fell. Three things differ from the glide: the scrollbar is at its destination at once; a hand scroll during the
movement moves from the destination; and on a long move the first drawn frame can show a part the browser has not
painted yet (seen once in seven side-by-side recordings in headless Chromium, software-drawn; a `will-change` hint did
not measurably change anything, and it was not reproduced again to test against).

**Traps.** Boxes read inside a pane are offset while the movement runs, so `cancelEasedScroll` comes before any
measure and returns what was left to draw. A newly focused control is scrolled into view from where it is drawn, so a
key that may move focus ends the movement first (found in review: Tab during a movement left the focused control off
screen). The levers' region is `display: contents`, so the animation goes on its children. In a very short window the
frame scrolls, and its stuck bar must not move.

The tests' override (#5807) stays: the movement is off in both suites except in the sections that test it (15, 21 and
4465). Removing it was tried and passed, but the runs that stopped stalling had one scroll and no animation.
