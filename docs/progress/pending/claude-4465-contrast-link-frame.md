## (2026-12-24) — Two links no longer scroll inside a frame callback under reduced motion (#4465)

**What changed.** Contrast's link to the disabled colors and Type's link to Languages open a page on one of its sections. Both waited a
frame and then scrolled in that frame's callback. They now scroll on the task after it (`afterFrame`), as every other scroll in Studio
has since #5344.

**Why it only shows under reduced motion.** With the glide on, `easedScrollTo` already puts each step on its own task. Under reduced
motion it jumps at once, in whatever called it. The links were #5344's one leftover, found on 2026-12-22, and a second copied from it.

**Not a fix for the stall.** That's a browser commit that never finishes, and why isn't known. No stall was traced to these links.
Section 4465 now follows both under reduced motion, and each fails by name when its old call is put back.
