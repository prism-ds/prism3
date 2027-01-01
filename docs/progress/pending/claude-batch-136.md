## (2026-12-31) — Five approved PRs that change the Figma writer land as one (#3038, #6653, #6139, #6260, #6294)

**What changed.** #7067, #7083, #7090, #7092 and #6965 land together, on one `EXECUTOR_REVISION`. Each was approved alone, and each raises that number, so landing them one at a time would have meant a new number and a full CI run for each. Their own entries say what each one does and why.

**Settled by hand.** In `write-components.ts`, `during` is #7090's, which gives a build its own watch, and `asked` is #7092's, which says which style write a wait is for. `main.ts` keeps both sides' imports. No PR's reach entry names a set, so the shared one is empty.

**Settled by hand against `main`.** Six other plugin fixes landed first as one PR (#7111, revision 135), so this is 136. In `member-baseline.ts` and `run-edits.ts` both sides stay: #6965's record of where a layer sits beside #6921's of whether strokes count in a layout, and #7092's check of Prism3's own style writes beside #6953's of a swapped default. `rtl-components.ts` keeps #7083's reading of old ids and #6741's set names. `main` took component schema 2.2.0 for `rightToLeft`, so Bold's new `bannerStyle` value is 2.3.0.

**One new test.** #7090, #7092 and #6965 each keep a different kind of edit, and they share the record a build leaves and the watch a run keeps. `test-edits-together.ts` makes all three on one set, and all three on a single variant, then updates it three times.

**A clash only the two batches together had, found in review.** #7111 made Prism3 color an icon drawn as one combined shape (#5636), so Bold colored such a close icon. The step that gives nested parts their own color back when a banner leaves Bold still asked for vectors alone, so the icon kept the color made for the solid fill, on a light tint. It now asks `takesInk`, as every other reader of an icon's color does, and `test-banner-bold.ts` makes every change of style with both kinds of icon.
