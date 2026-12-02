## (2026-12-02) — The render QA writes a registry item's css declarations with their values (#4785)

**What broke.** `npm run -w @prism3/tokens qa:render` exited 1 before it opened a page: Tailwind refused
`shadcn.input.css` with "Invalid custom property, expected a value". The render QA's `cssText` wrote a registry
item's `css` object with two cases only: a non-empty object as a block, anything else as `key;`. That covered
`"@apply outline-ring": {}`, but the registry items now also carry a declaration with a string value
(`"--tw-ring-color": "var(--ring) !important"` under the focus-ring selector), and it was written as `--tw-ring-color;`.

**The fix.** `cssText` moves to `packages/tokens/qa/registry-css.mjs` and writes each value the way `shadcn add`
merges it: a string is `key: value;`, an empty object `key;`, a non-empty object a block. Any other shape throws,
naming the key, so a new shape fails the run instead of being written as something else. `qa:render` now passes:
12 pages, 618 property checks, 0 mismatches, exit 0.

**The gate the issue asked about.** `qa:render` stays out of CI, so `qa/registry-css.test.mjs` holds the writer
without a browser: hand-typed expectations for each shape (docs/34), and every committed
`out/shadcn/*.registry-item.json` written with its ring declaration and no valueless custom property. It runs in CI
inside the existing `check:shadcn` step (`node check-shadcn.mjs && node --test qa/registry-css.test.mjs`), the step that
already reads the registry items, and in `qa:test`.

**Mutations.** The old writer restored (a string written as `key;`) fails `cssText: a string value is a declaration,
value kept` and `cssText writes prism3.registry-item.json's css, the ring declaration with its value`. The throw for
other shapes removed fails `cssText: any other shape throws, naming the key`.
