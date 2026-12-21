## (2026-12-21) — Icon NOTICE names the stale npm licence field (#5127)

**What changed.** `packages/engine/icons/NOTICE.md` gains one short paragraph after the "Remix Icon is not Apache 2.0" line. The `remixicon` npm package (4.9.1) declares `license: Apache-2.0` in its metadata, while the files it ships carry the Remix Icon License v1.0. The metadata field is stale, and the bundled `LICENSE` governs.

**Why.** Anyone checking the package against the notice would otherwise see two licences and no explanation. The paragraph sits beside the line that already warns about the Apache 2.0 mix-up.

**Left alone.** The non-Remix icon list `lint-icon-provenance` parses is untouched; the mutation below proves the edit did not disturb it. No engine output changes, so there is no change note.
