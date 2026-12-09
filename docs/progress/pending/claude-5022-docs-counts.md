## (2026-12-09) — The guides' component-set count is computed by regen, so adding a def edits no guide by hand (#4517)

#4517 asks that no hand-written count remain that two open PRs can both raise. When two PRs raise a count alike, git
merges the identical lines cleanly, and the merged number is one neither PR checked (#4260: 60 to 61 on both sides,
62 was true). #4510 fixed the tests that counted sets. This PR fixes the last such count in a reader-facing doc, and
records the survey that found it. The first draft stated a floor; the owner chose option B on 2026-12-09: the exact
count, computed by the engine on every regenerate.

### The change

- **`emit-guide-counts.ts`, a new `regen.ts` step.** It writes `componentDefs.length` into every "<n> component
  sets" in the guides `GUIDE_ARTIFACTS` names (today `build-components.md`) and leaves every other byte alone. The
  guide joins regen's artifacts in a list of its own, so `regen.ts --check` fails a def that lands without a
  regenerate. A listed guide that states no count fails the step by name.
- **`lint-guide-claims.ts`, COUNT arm.** Every "<n> component sets" in a guide must equal `componentDefs.length`,
  read from the engine in the gate, which never imports the writer (`docs/34` shape 1). A floor ("more than <n>")
  fails by name, and so does a guide that states the count but is not in `GUIDE_ARTIFACTS`, since regen would never
  correct it. A SELF-CHECK plants a wrong count and a floor, each of which must fail by name, and the right count,
  which must pass (`docs/34` shape 9).
- **`build-components.md`.** "The engine currently defines 74 component sets" now reads "The engine defines 74
  component sets", with the number written by regen. This is DRAFT copy for the owner. Both of the page's first two
  lines cited the whole `componentDefs` array with a fingerprint, so every def a PR added also changed both
  fingerprints, and both lines had to be stamped again. They now cite the array's doc comment and declaration, which
  a new def leaves alone. The count is held by COUNT and regen, not by the fingerprint.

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

Each mutation was a `wip:` commit by path, then the mutation, then `git reset --hard`:
- a def added without a regen (`componentDefs` 74 → 75) → `COUNT: docs/public/guides/build-components.md:6: says 74 component sets; componentDefs holds 75.`;
- the number hand-edited to 75 → the same COUNT line with "says 75 … holds 74", and `regen.ts --check`: `changed  docs/public/guides/build-components.md`;
- the guide states a floor, "more than 70 component sets" → `COUNT: … says more than 70 component sets, a floor`;
- the guide taken out of `GUIDE_ARTIFACTS` → `COUNT: … states a component-set count, but build-components.md is not in GUIDE_ARTIFACTS`;
- the detector accepts a wrong count (`c.n !== defs` → `false`) → `SELF-CHECK: COUNT fixture "The engine defines 74 component sets." at 75 defs …`.
