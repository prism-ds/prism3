## (2026-12-27) — A release shortens the panel's internal names and keeps each function's own, 284 KB (#4869, #5041)

**What changed.** `release/ui.html` goes from 2,756,668 to 2,472,199 B, and the offline one from 2,743,860 to 2,461,752 B. The panel's release build now has the two settings the main thread's has since #6435: `minifyIdentifiers`, and `keepNames`, which writes each function's own name beside it. `dist/` doesn't change.

**An error's trace reads a little better.** Of 4,359 traces taken in Chromium from both builds, the only differences are names that lost the number the bundler adds (`render2` is `render` again), and a handler set on a variable, which reads `f.onclick` where it read `btn2.onclick`. A frame's line and column never matched `dist/`.

**Launch is the same.** First paint is 448 ms before and 442 after, the median of 24.

**What holds it.** `lint-release-bundle.ts`: `[function-names]` now looks for five typed names in each panel as well as each `main.js`. `[function-text]` is new, and refuses a function read as text in any release file: the paste shell has five that hand out their own source, and one reaching a bundle would work in `dist/` and break only once published. None does.

**Trap.** The browser suites run on `dist/`, which shortens nothing. To run them on a shortened panel, turn the two settings on for `dist/` in a separate worktree.
