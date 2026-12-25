## (2026-12-24) — A run's count sits under its ring in the closed Updates panel (#6425)

**What changed.** While a run goes with the Updates panel closed, the count ("240/576") sat inside a 48px ring and ran over it on both sides. It is now under the ring, centered, in the panel's own 12px text (the owner's fix, from Figma). Four digits break after the slash.

**Why / what a diff cannot show.** The count was drawn for rows ("4/7"). An agent's update, and the read as the plugin opens, count variants and pages in the same place, and a set can have 576 variants. No test had used more than two digits. The count stays inside the ring's image, whose name already says "240 of 576 done", so moving it doesn't make a screen reader say it twice.

At twice the text size and at 200% zoom in the smallest window the count still fits and Stop stays in view; the line naming what runs gives up its room first. Studio's web page doesn't grow.
