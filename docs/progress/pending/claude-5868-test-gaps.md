## (2026-12-24) — Two see-through cases the contrast check had no test for (#5868)

The review of #6289 broke `scoreContractCompliance` in two places and the #5868 tests still passed. The code was right in both, so only `test.ts` changes.

- **A gray between the two ends of a veil.** `eval #5868 (e)` scores a mid gray on a clear veil. It clears 3:1 on a black and on a white picture and disappears on a gray one, so it must be unresolved.
- **The inverse band's second tier.** In the example brands that tier and the band's card are the same color, so dropping it changed nothing. `eval #5868 (f)` gives the card the band's page color, which leaves the second tier alone as the lowest ratio.
