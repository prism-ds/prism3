## (2026-12-12) — Every page the browser suites open is watched, and an unwatched one fails by name at its first bounded call (#5082)

**What changed.** `boundEvaluates` (`apps/studio/test-bounded.mjs`) takes an `onUnwatched(site)` callback. It is called once for each page that `watchStalls` never watched and that carries no `UNWATCHED` reason, at the page's first bounded call. test:chrome, test:smoke and `test-site-headers.mjs` (the third script `test:smoke` runs) pass one that fails a check by name. Every opener the gate found now watches its page right after it loads:
- test:chrome: `openFirstRun` and `openPlugin`, 20d's pages, and the pages of sections 14, 18-s4f, 28, 40, ia2, 3199 and focus-audit.
- `test-site-headers.mjs`: `openPage`, which every one of its pages comes from.
- test:smoke: `openBrand` (now before the boot click, as `open` since #5064), the brand-name read, and five fixture and export pages.
- Pages unwatched on purpose carry their reason in `UNWATCHED`: section 20's and 18-s4f's bound self-checks, and `open({ watch: false })`. So does `open`'s page before it loads, since `prep` runs there; that mark is dropped once `watchStalls` has run. So does any page the live-css sweep (`live-css-sweep.mjs`) reads as it closes: the suite's own calls on it came first and met the gate, and the sweep reads every page, popups the suite never used included. CI's `surfaces` job caught that read on the PR's first head.

### Why a runtime gate and not a list

#5079 watched `open`'s pages and named the openers it left. The audit for this PR found about twenty raw `newPage()` sites across the two suites. A source-text lint would have to recognise every opener's shape. The bound already sees every evaluate, input and CDP call on every page, so it asks the one question that matters: was this page watched before it was used? A full run of both suites found the sites the audit listed, plus two the audit's pattern missed: section 40's `browser.newPage` and section 3471's `prep`, which sends CDP calls before `open` loads the page.

### Held by

- **A planted stall on an `openPlugin` page** (section 28b, the first light case). A named JavaScript loop, then a 3 s wait, must fail saying the main thread is busy, naming the loop, with the renderer's main thread running in the kernel's reading.
- **Mutations.** `watchStalls` dropped from `openPlugin` fails `#5082: a page this suite opened was never given watchStalls …` and the planted stall's check, by name. `watchStalls` dropped from test:smoke's brand-name read fails `#5082: test:smoke opened a page …`.

### Trap

The gate fires once per page, at its first bounded call, and names that call's site: the opener, or the first helper it reached. Keyed per call site instead, one dropped `watchStalls` in `openPlugin` printed 55 lines. Keyed per calling function, a shared helper such as `settle` could hide a second unwatched page behind the first.
