## (2026-12-24) — The panel's browser suites refuse a build older than its sources (#2101)

**What changed.** `test:verdict` and `test:start` drive the built panel, `apps/plugin/dist/ui.html`, and only checked that it exists. After a studio edit with only the studio rebuilt, they tested the old panel and reported it as the new one. All three suites behind them now make the check `test-chrome` makes, `assertBundleFresh`, and stop by name.

**One more than the issue names.** `test:verdict` runs `test-style-guides-page` too, which had the same gap.
