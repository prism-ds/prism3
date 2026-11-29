---
engine: minor
---
The `ref-legacy` regression fixture's token root is now `refds` (#4645 phase 4, owner decisions Q1 A and Q2 A): its theme's `root` and `namespace`, and the redesign seed brief's `root`. Every token name regen writes for the fixture re-roots, in `out/ref-legacy.*` and `out/figma/ref-legacy/`, with token values unchanged. The hand-built reference tokens the regression gate reads move to `reference/ref-legacy/`, re-rooted the same way. The materialization register records the move under `brand-roots-1283`, so a Figma file materialized under the old root renames in place rather than gaining a second set of variables. The token contract's corpus label follows with no version raise, because no guaranteed name moves.
