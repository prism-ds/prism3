## (2026-12-13) — Schema descriptions lose tracker ids and `OPTIONAL.`; two copy fixes (#5323, #5324)

**What changed.** Two owner decisions of 2026-12-13, both from batch #5034. #5323 A: the 41 `(#NNNN)` and `(owner Q-… A)` tags (in 37 descriptions; the issue's 28 was an undercount) are deleted from `packages/engine/schema/theme-schema.json` itself, not stripped from the served copy, so #1760's rule that each served summary is a prefix of the file's description holds unchanged. #5324, all three rows: `theme_from_brief` no longer says "plus prose"; `cli.ts --help` carries the approved standard-dialect wording, marks `--committed` as `(maintainers)`, and drops the two other stale phrases; and the `OPTIONAL.` prefix is removed from the 135 descriptions that opened with it (128 as the file stood, plus 7 that read `OPTIONAL (#NNNN).` and became `OPTIONAL.` once the id went).

**Arms.** `test.ts` gains four, each tagged for its issue: no tracker id in the schema file (a regex over the file read from disk), no description opening with `OPTIONAL.` (a walk of the parsed file), no "plus prose" in the `theme_from_brief` description, and the `--help` wording. The one literal summary the suite pinned for `sizeOverrides` lost its prefix and its id and was updated.

**Decisions inside the lane.**
- Removing an id never left broken punctuation: every one sat between a word and a colon, comma or full stop, so only the leading space went. No sentence was reworded.
- `--help` wording beyond the approved sentence: `the same as a Specs components set` became `the same contracts as a Specs components set`, and `--committed` now reads `(maintainers) stamp the engine version only, never the build identity, as regen does for the files the repo commits`.
- Class `minor`: the served descriptions and the help text change, which is a behavior change on a public surface, though `regen --check` is clean before and after.

**Left alone, on purpose.** Eight descriptions open with a different status tag (`OPTIONAL (Phase C1).`, `OPTIONAL, OPT-IN (…).`, `OPTIONAL — …`). The owner approved the `OPTIONAL.` form only, and `summarizeDescription` still skips those tags. `packages/engine/README.md` still says "YAML frontmatter plus prose" for `theme_from_brief`, and the comment above `STATUS_TAG` in `mcp.ts` still lists `"OPTIONAL."`. Each is filed as its own issue.
