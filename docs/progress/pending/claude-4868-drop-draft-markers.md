## (2026-12-04) — Studio: DRAFT markers off the strings the owner approved (#4868)

Mechanical, comments only: no string, no behavior and no test assertion moves. Each marker on an approved string now cites its approval instead.

- **#4812's copy, approved on #4829** (owner decision, 2026-12-03: "the intro, the Continue buttons, the Density paths, the guide row"): the Density link in `domains/button-options.ts`, the Continue lines in `domains/shape.ts` and `domains/type.ts`, Shape & depth's intro note in `shell/pages.ts`, and the five literals in `test-chrome.mjs` that pin them. The `pages.ts` line that marked the tab's name inside `SHARED_DESC` is gone: that sentence no longer names the tab, and its older #2909 marker stays.
- **#4782's badge part, ", style guides"**, approved on #4782 (2026-12-02): the comment in `test-update-file.ts`.
- **The Contrast preview's content**, approved on #4868 (2026-12-03): `preview/contrast.ts` and `test-smoke.mjs`.

### Left alone, not proven approved
- `pages.ts` `VIEWS`: "Depth and Motion split (both DRAFT)". Q-ME3 A on #4571 says the tab names are still drafts, and no later decision approves "Motion". The audit listed this line under #4829, whose approval names no tab.
- `test-chrome.mjs` "Q3129.10 A, kept by R7 (DRAFT)": #4782 touched this message, but the DRAFT marks R7's copy, not a #4782 string. The audit listed it under #4782.
- Every other DRAFT marker in the repo: none is proven approved by a decision in the record that this lane read.
