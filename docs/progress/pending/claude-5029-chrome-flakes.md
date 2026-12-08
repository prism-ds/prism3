## (2026-12-08) — test:chrome flakes batch (#5029): dead waits, a weak absence read and first-line catches made deterministic

Batch #5029, one kind of change: test:chrome's own reads, with no studio, plugin or engine source changed.

- **#4519.** Two Surfaces & fills reads in a derived mode waited 5 s for a `.p3-state` note that no longer renders, and swallowed the timeout. Each read ran out its full wait, 12 of them a run, and the reads after them had lost the state they waited for. They now wait, bounded, on `levers-derived-note` and the mode control, and fail by name when either is missing. Section 18-s4d went from 79 s to 25 s, with 12 new named reads.
- **#4576.** The #533 arm read `__runEnded` right after a DOM wait. A run-ended posted 30 ms late passed it as `posted []`. It now reads through `takeFrom`'s settle step, as every other absence read in section 10 does.
- **#4708.** Three catches printed an error's first line only, dropping the WHY line #4679 added. They go through `stopped()` or `firstLineAndWhy`. `test-error-lines.ts` now scans `test-chrome.mjs` and holds every case catch there to `stopped()`.

The stall family (#4465, #4342, #4612, #3704, #3775, #4026, #4514, the #2192 half of #2745) is not a test race, and a wait can't remove it. The first CI stall with #5101's stack reading (2026-12-08, §46 web light) decodes against the binary's trace strings. The renderer's main thread was in `LayerTreeHost::WaitForCommitCompletion`, entered from a script's `Element.scrollTo`. The record is on #4465.
