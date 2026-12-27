# Lane quick reference

The short card for a build, fix or review lane. It holds what you need to act correctly and nothing
else; the rules and their incidents live in the docs it links. If this card and a linked doc
disagree, the linked doc wins and this card is the bug.

## Worktree

Never work in the shared checkout when another agent may be editing.

```bash
git fetch origin main
git worktree add /tmp/p3-<lane> -b <branch> origin/main   # review: --detach <head ref>
cd /tmp/p3-<lane> && npm ci
```

- `npm ci` only. Never a bare `npm install`, never a hand-made symlink loop, and never a package
  manager pointed at a worktree whose `node_modules` is links (`--prefix` and `--no-save` included):
  it writes through into the shared checkout.
- Never check out a branch in a tree someone else is editing.
- Never force-push. Before pushing to a branch untouched for an hour, compare trees
  (`git diff origin/main <branch>`); if the work is already in, reset onto `origin/main`. A push
  that prints `* [new branch]` for a branch you did not just create means you recreated a merged,
  deleted branch: stop.
- Never `git checkout <ref> -- <path>`: it is a destructive write spelled like a read, and an
  untracked file it overwrites cannot be recovered. Read with `git show <ref>:<path>` and
  `git diff <ref> -- <path>`.
- Clean up with `git worktree remove /tmp/p3-<lane> --force`, even if you bailed early.

Depth: `.claude/commands/review-pr.md` (top sections).

## Commit before every mutation

A restore reaches back to `HEAD` and silently deletes everything uncommitted, including work done
between two mutations. Commit before **each** mutation, not just the first. A `wip:` commit is enough;
`--amend` the real message once green.

## The progress entry and the change note

Every PR carries a progress entry, except a pure fold. Never edit `docs/00-progress.md`,
`ENGINE_VERSION` or `packages/engine/CHANGELOG.md`. The slug is the branch name with `/` turned
into `-`.

`docs/progress/pending/<slug>.md`, exactly one entry, title final, `{{ENGINE_VERSION}}` for any
version number:

```markdown
## (2026-12-11) — Lane quick reference and the build-lane gate rule (#NNNN)

**What changed.** One or two sentences. **Why / what a diff cannot show.** The diagnosis, the
tradeoff, the trap for whoever re-verifies.
```

When the PR changes engine behavior, also `packages/engine/changes/<slug>.md`: a class, never a
number (the fold assigns it).

```markdown
---
engine: minor
---
One paragraph naming what changed for a consumer. `CONTRIBUTING.md` §2 owns the class policy.
```

Formats: `docs/progress/pending/README.md`, `packages/engine/changes/README.md`.

## Choose the gates your change touches

- A **build or fix** lane runs the gates its change touches, by id: `npx tsx verify.ts <id> …`
  (`npm run verify` takes ids and shards), plus a mutation that fails by name. CI's full `gates`
  job on the exact head is the arbiter for the rest (owner decision, 2026-12-11).
- Run `npx tsx packages/engine/regen.ts` first when you touched anything that emits.
- Pick gates from the table below; a change of two kinds takes both rows. It is a starting set. The whole
  list is `npx tsx verify.ts --list`, and `CONTRIBUTING.md` §3 has a line on each.
- A docs-only PR also runs `bash .github/scripts/test-docs-only.sh`.
- `.claude/settings.json` has a hook that runs `regen.ts --check` before every `git push` an agent makes, and
  refuses the push if a committed artifact has drifted. Run `regen.ts`, commit what it writes, and push again.
- Run long commands in the foreground, or in chunks that fit the timeout. Never end a turn while
  one runs: nobody wakes a lane that waits.
- The Ready comment's `Gaps` names what you left to CI. Why each gate exists: `docs/gates-reference.md`;
  who runs what, and `Gaps`: `CONTRIBUTING.md` §3 and §4.

| You changed | Gate ids |
|---|---|
| Anything | `lint-progress-order` `lint-client-ids` |
| Engine source | `engine-test` `mcp-test` `ref-legacy-regression` `drift` `lint-emission-version` `token-contract` `lint-contract-version` |
| A component definition | the engine row, and `component-contract` `lint-component-surface` `lint-component-renames` `lint-component-docs` `typecheck-components` `plugin-roundtrip` |
| Studio | `typecheck-web` `studio-test` `build-web` `build-plugin` `lint-contrast` `lint-live-css` `smoke` `chrome` `chrome-shards` |
| The plugin | `typecheck-plugin` `plugin-test` `build-plugin` `plugin-no-node-builtins` `lint-sandbox-reject` `lint-executor-revision` `plugin-verdict` `plugin-start` `plugin-open-speed` |
| TokenPress | `tokenpress-test` `tokenpress-lint` `tokenpress-build` `exporter-comparison` `readback-parity` |
| `packages/tokens/` | `consumability` `dtcg-shape` `token-package` `tailwind-theme` `bound-loads` |
| A skill | `lint-skills` `lint-motion-literals` `agent-reference` |
| Docs | `lint-layout-claims` `lint-doc-gates` `lint-decisions-index` `lint-shape-index` `lint-advisory-expiry` |
| Words people read in a product or a public doc | `build-web` `build-plugin` `lint-us-english` `lint-voice` `lint-guide-claims` |
| `ci.yml`, `verify.ts` or the PR template | `lint-doc-gates` `all-gates-aggregator` `docs-only-exemption` |

**One test file** runs on its own, from its app's folder, in seconds:

```bash
cd apps/plugin && npx tsx test-agent-link-kept.ts
```

`npm run test -w @prism3/plugin` runs every suite in `apps/plugin/suites.json` and `apps/plugin/suites/`. A new suite, or a raised floor, goes in
its own file there (`apps/plugin/suites/README.md`).

## A mutation counts only if it fails by name

Reintroduce the defect your change prevents, or break the subject, and confirm the gate or test
that should catch it is among the failures, quoting the line. A crash, or some other gate going
red, is not a catch: record it as a gap. Confirm the mutation applied. Restore, and prove the tree
is clean.

`docs/34-gate-independence.md` in one line: a gate that derives its expectation from its subject
cannot fail, so it reports a pass it never checked; compare two independent things, and a scope
must assert each promised surface is represented.

## Comment headings

Post one structured comment per event, headed with the full head SHA:

- `## Ready @ <full head sha>` — a build lane's finish: gates run with real numbers (`925/925`,
  `exit 0`), the `out/*` impact, the owner decisions applied (or "none"), and `Gaps`.
- `## Fix @ <full head sha>` — a fix lane's finish: what closed each finding, its own tests, `Gaps`.
- `## Review @ <sha> — MERGE` or `## Review @ <sha> — CHANGES` — a review lane's verdict only:
  CI's result on that SHA, your gate table, the mutations with the line each failed on, `Gaps`.
  Never `APPROVE`. A new push gets a delta check against the new SHA.

Every Ready and every verdict ends with `Gaps` (`Gaps: none` when there are none). Immediately
before posting Ready, re-read the PR and issue comments for owner decisions posted since the lane
started and apply them (`CONTRIBUTING.md` §4, "Running a lane"). A PR that closes a `type:bug`
issue fills the template's Escape review.

## Footers

- Commit messages end with the `Co-Authored-By` and `Claude-Session` lines your session gives you.
- The PR body ends with the `Generated with Claude Code` line and the session link.
- A review judges authorship from those trailers and footers; a missing one clears nothing.

## Owner-facing text

- Anything marked `DRAFT` (voice, UI strings, brand-facing naming, copy) goes to the owner as a
  question with options and a recommendation. Flag, don't pick, and never ship a DRAFT string.
- Prism3 hasn't shipped: recommend the correct fix, not a weaker one that protects consumers
  (`docs/30-versioning-and-compatibility.md`, Decided 2026-12-26).
- Design decisions are the owner's: component API or identity, visual or behavioral design, new
  shapes, public-contract changes. A fix that turns out to carry one stops and flags.
- File what you find outside your concern as its own issue, citing where it was found.

## Verdicts

Never post your own verdict on your own work. A build or fix lane posts Ready or Fix; only an
independent review lane posts `Review @ <sha> — MERGE|CHANGES`. Merge only when your instructions
say you may; otherwise post and stop.

## Where the depth lives

`CLAUDE.md` (rules) · `CONTRIBUTING.md` §2 workflow, §3 gates, §4 lanes ·
`.claude/commands/review-pr.md` (worktree traps, review procedure) · `docs/34-gate-independence.md` ·
`docs/progress/pending/README.md` · `packages/engine/changes/README.md`.
