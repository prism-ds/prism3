## (2026-12-08) — The guides state the component-set count as a floor, so adding a def edits no guide (#4517)

#4517 asks that no hand-written count remain that two open PRs can both raise. When two PRs raise a count alike, git
merges the identical lines cleanly, and the merged number is one neither PR checked (#4260: 60 to 61 on both sides,
62 was true). #4510 fixed the tests that counted sets. This PR fixes the last such count in a reader-facing doc, and
records the survey that found it.

### The change

- **`lint-guide-claims.ts`, COUNT arm.** It required "<n> component sets" in a guide to equal `componentDefs.length`,
  so every PR that added a def had to raise the number in `build-components.md`. It now requires a floor, "more than
  <n> component sets", with <n> below `componentDefs.length`, and fails an exact count by name. A floor needs no edit
  as the set grows, the same rule as `ARTIFACT_FLOOR` in `verify.ts`. It fails only if the set shrinks to it. The
  oracle is still the engine's `componentDefs`, never the guide (`docs/34` shape 1).
- **COUNT SELF-CHECK.** The arm now runs on three planted sentences every time: an exact count and a floor at the
  set's size must each fail by name, and a true floor must pass. The guides make one floor claim today, so without
  this the detector would be proven only by that one line (`docs/34` shape 9).
- **`build-components.md`.** "The engine currently defines 74 component sets" now reads "The engine defines more
  than 70 component sets". This is DRAFT copy for the owner. Both of the page's first two lines cited the whole
  `componentDefs` array with a fingerprint, so every def a PR added also changed both fingerprints, and both lines
  had to be stamped again. They now cite the array's doc comment and declaration, which a new def leaves alone. The
  count is held by COUNT, not by the fingerprint.

### The survey: hand-written counts that gates or docs assert

**Derived or held by name already:** the canvas-furniture, component-group, button-layout and reaction sets (by id
from the surface baseline, #4510); the icon def's glyph count (`lint-icon-count.ts`, #1293); regen's artifact count
(`ARTIFACT_FLOOR`, a floor, #3698); `test.ts`'s assertion count (`MIN_ASSERTIONS`, a floor, #1111); the MCP tool
list (each tool represented, not counted); the agent-link commands (`lint-guide-claims.ts` COMMANDS, by name).

**Left on purpose:**
- Per-def counts in `test.ts` and the plugin tests (the badge set's 50 members, the tag set's 45, the roundtrip
  member counts). Each belongs to one def, and only a PR that changes that def moves it.
- `lint-push-base.ts`'s `EXPECTED_CASES` and `EXPECTED_QUEUE_CASES`. They are counted by hand on purpose, so that a
  replay that loses a case cannot report the smaller count as whole. A PR that adds a case also appends to the
  cases array in the same file, so two such PRs conflict, and no clean merge is possible.
- Dated records: release notes, the progress log, the changelog, and `docs/40`'s August plan, whose stale count is
  #1696's.

**Filed:** the emission-wide counts pinned in `apps/plugin/test-paste-code-syntax.ts` (858 variables, 816 with a WEB
code syntax). Any PR that adds a token raises them, so two such PRs can merge to a wrong number. That is a test
change with its own design question: #5181, a sub-issue of #5022.

### Evidence

Each mutation was a `wip:` commit, then the mutation, then `git reset --hard`:
- the guide says "74 component sets" again → `COUNT: … says exactly 74 component sets`;
- the guide says "more than 74 component sets" → `COUNT: … says more than 74 component sets; componentDefs holds 74`;
- `countFailures` accepts a floor equal to the set (`>=` to `>`) → `SELF-CHECK: COUNT fixture "The engine defines more than 74 component sets." …`;
- the guide's count sentence is removed → `COUNT: no guide says how many component sets the engine defines`.
