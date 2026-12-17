## (2026-12-16) — Schema descriptions lose their last status tags (#5340)

**What changed.** Owner decision A on #5340 (2026-12-16). The eight descriptions in `packages/engine/schema/theme-schema.json` that still opened with a status tag drop it: `customModes`, `overrides`, `modeAnchors` and `modeLevers` lose `OPTIONAL (Phase C1/A1/A2b/D).`; `strictInteractiveContrast` and `subtleInks` lose `OPTIONAL, OPT-IN (off by default).`; `motion` loses `OPTIONAL — the disciplined 6th input.`; and `gradients` loses `OPTIONAL, OPT-IN (off by default — most systems abstain).`. Only the opening went; no other wording moved. `summarizeDescription` in `packages/engine/mcp.ts` now returns the first sentence, and `STATUS_TAG` is gone, since no description has a tag left to skip.

**Arms.** `test.ts` gains `#5340`, a walk of the schema file that refuses a description opening with `OPTIONAL` or `OPT-IN`. The summarizer no longer skips one, so a tag would become a field's whole inline summary. The pinned `strictInteractiveContrast` summary is now its first sentence.

**Decisions inside the lane.** Class `minor`, as for #5323: the served descriptions change on a public surface, and no token name or value moves.
