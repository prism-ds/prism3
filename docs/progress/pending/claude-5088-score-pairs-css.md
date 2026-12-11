## (2026-12-11) — score_consumption pairs read the CSS spellings refs read (#5088)

Since #5075 (#4129) `score_consumption` accepts a ref written as a CSS custom property, but `pairs` still read each side as a role path, so an agent that scored the pairs in its own CSS got every one back under `unresolved`, and `vacuous: true`. `scoreContractCompliance` (`packages/engine/eval.ts`) now maps a CSS side to its tree path through the same lookup `scoreConsumption` uses (extracted as `cssNames`, built from `cssPaths`, so a property no CSS build writes names nothing), then scores the path exactly as before. Labels in `failures`, `unresolved` and `leaks` keep the side as written.

The basis is the owner's #4129 decision 1 (c), 2026-12-07, on which spellings `score_consumption` accepts; this applies it to the tool's second input. No description or message text changed: the pair schema names no spelling, and wording is copy.

- **Test:** `mcp-test.ts` `#5088 CSS PAIRS`, failing on `main`. Its expectation is the same pairs written as dotted paths, with counts typed by hand. Mutations, each red by name: the CSS lookup dropped from `scoreContractCompliance`; the tree not passed from `mcp.ts`.
- **Left:** `runEval` (`eval-run.ts`) still calls `scoreContractCompliance` without the tree, so a CSS pair in a consumption-eval run stays unresolved. The third argument is optional for that reason. The prism3-build-ui skill sentence is #5084.
