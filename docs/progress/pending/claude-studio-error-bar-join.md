## (2026-12-18) — Studio error bar no longer joins a refusal to its frame with ". —" (#2258)

Every engine refusal ends in a period, and the bar appended " — you are seeing the last theme that resolved." after it, so the bar read "…or return to Auto. — you are seeing…".

### What changed
- `src/error-bar-line.ts`: `refusalLine` builds the bar line and drops the refusal's final period before the dash. The frame's wording is untouched, so this is no copy decision (the issue's second option; owner decision Q77 A on #2250 asked only for the join to be fixed). `main.ts`'s `syncErrorBar` calls it.
- `test-error-bar-line.ts` (in `suites.json`, floor 6): a sampled refusal yields no ". —", the exact line is typed in the test, an inner period stays, a sentence with no final period is left alone.

### How it is held
- Mutation: `refusalLine` returning the refusal unchanged fails `no ". —" sequence` and `the line is the frame, the sentence without its final period, the dash, the frame`.

### The smoke suite
`test-smoke.mjs` matched the old line (`starts at 320px\.`) for seven breakpoints; it now matches the whole joined line, frame included, so the frame is pinned too.

### Not tested
The bar in a browser: the helper is pure and the wiring is one call in `syncErrorBar`.
