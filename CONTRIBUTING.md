# Contributing to prism3

Most work on this repo is done by an agent with a person steering it. This guide is
written for that: what to read first, what the gates are, how to brief an agent, and
where each kind of durable state lives.

Read [`CLAUDE.md`](CLAUDE.md) too — it's the agent-facing conventions file, and its
working principles apply to humans as much as to agents.

---

## 1. Orient (five minutes)

| Read | For |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Repo conventions + the working principles. Non-optional — agents load this automatically, so you should know what it told them. |
| [`docs/lane-quick-reference.md`](docs/lane-quick-reference.md) | The short card for one piece of work: worktree, gates, progress entry, comments. |
| [`docs/42-current-decisions.md`](docs/42-current-decisions.md) | One row for each live decision, with the doc section that owns it. |
| [`docs/00-progress.md`](docs/00-progress.md) | What shipped and why, newest first. **Search it and [`docs/progress/pending/`](docs/progress/pending/) (entries merged since the last fold) for your issue number, file or component.** Your question may already be answered there. The two are too long to read through. |
| The lane doc for your work | `07-e2e-journey` (the pipeline + portable-core architecture), `18`/`22` (plugin), `11` (multi-brand north star), `23`–`26` (dashboard IA + UI conventions). |

The one architectural idea to hold: **the engine core is pure and dependency-free, and
every surface — web, plugin, CLI, MCP — is a thin adapter over it.** No `node:*`, no file
reads, no environment assumptions inside the theming core. Changes that blur that line
are the ones most likely to be sent back.

---

## 2. Workflow

One PR per feature branch off `main` → squash-merge → delete the branch → sync `main`.

**One concern per PR.** Surgical changes: edit what the task needs, don't refactor
adjacent code or fix unrelated pre-existing issues in passing. If you find something
else broken, open a finding and keep going.

The PR template's Gates block is the load-bearing part — fill it in with real numbers,
not ticks.

**A PR writes its own files, never the shared lines (#1807).** The shared lines are the top of
`docs/00-progress.md`, `ENGINE_VERSION`, its changelog (`packages/engine/CHANGELOG.md`) and the
version stamp in every emitted tree; when every PR wrote them, every open PR conflicted with every
other (the progress log's 2026-09-30 entry, "Merge independence"). So:

- **The progress entry** is `docs/progress/pending/<slug>.md`, where the slug is your branch name
  with `/` turned into `-`. **Every PR carries one, except a pure fold**, and outside a fold any
  change to the log itself fails (`lint-progress-order.ts`). Format, the fold exemption and how a
  correction travels: [`docs/progress/pending/README.md`](docs/progress/pending/README.md).
- **The engine bump**, when one is owed, is a change note, `packages/engine/changes/<slug>.md`, that
  declares a class and never picks a number. It can end with a line for people using the library, saying what they
  will see ("The reader summary" in the README below). **Do not edit `ENGINE_VERSION`, its changelog
  (`packages/engine/CHANGELOG.md`), the version stamps in `out/`, or a note another PR merged**
  (`lint-emission-version.ts`). Format and the class policy:
  [`packages/engine/changes/README.md`](packages/engine/changes/README.md).
- **A rename rule's `since`** (#1816) takes the quoted `{{ENGINE_VERSION}}` placeholder and a change
  note in the same diff, and **an existing stamp never changes**. The full rule:
  [`packages/engine/changes/README.md`](packages/engine/changes/README.md), "Rename stamps".
- **The two contract numbers work the same way (#5976).** A PR that moves the token contract or the component
  contract runs that gate's `--accept` and declares the class in its note, `token-contract:` or
  `component-contract:` with `fix`, `additive` or `breaking`. **Do not raise `CONTRACT_VERSION` or
  `COMPONENT_CONTRACT_VERSION`.** `lint-contract-version.ts` fails a class that is lower than the change.
  `COMPONENT_SCHEMA_VERSION` is the published `format`, so a PR that changes that shape still raises it.

Those two READMEs are the one home for the format and the classes. The fold, below, is the one
writer of the shared lines.

**When `git merge origin/main` stops on a conflict in a generated file** (`component-surface.json`, the token
usage report, `out/`, `commands.json`), run `node tools/resolve-generated/resolve.mjs` instead of settling it by hand
(#6151). It generates the file again, refuses a file a person writes, and prints what it did for the PR body
([its README](tools/resolve-generated/README.md)).

**`npm run verify` on a plain checkout of `main` is red by design.** There, HEAD is its own base, so
`lint-progress-order.ts` finds no diff to hold an entry in and fails CARRIES AN ENTRY rather than
printing a pass it did not check. CI's push run on `main` skips that one arm by
`GITHUB_EVENT_NAME=push`. To check `main`'s health locally, do the same:
`GITHUB_EVENT_NAME=push npm run verify`. Or read `main`'s latest push run in CI.

### Reverting a merged PR that has not been folded yet

`git revert` of such a PR deletes its change note and its fragment, and both gates fail that by name:
a deleted note outside a fold is ONE WRITER, and a deleted fragment whose entry never reached the log
is FOLDED ENTRIES. That is on purpose, because the history of what merged should survive the revert.
So revert the code and **keep** the reverted PR's two files:

1. `git revert --no-commit <merge-sha>`, then restore the two files it deleted, reading them rather
   than checking them out: `git show <merge-sha>:<path> > <path>` for the note and the fragment.
2. Add your own fragment saying what was reverted and why, and, since the revert moves the emission
   back, your own note (`minor`).
3. The next fold writes both: the change, then its revert, under one version.

A PR that was already folded reverts like any other PR, with its own fragment and note.

### How to fold

A bot does it once a day (`.github/workflows/fold.yml`, 08:37 UTC): it opens the fold PR when anything is
pending, and merges nothing. Its PR is then reviewed and merged like any other, with the checks at the end of
this section. A scheduled run opens no PR while a fold is open, while nothing is pending, or while the
`FOLD_TOKEN` secret isn't set. It says which and ends green, so look at the run when a day has no fold PR.

**Merge a fold PR before anything else.** Once another PR with a progress entry merges, the open fold can't pass:
`lint-progress-order.ts` says LEAVES NOTHING PENDING. The daily run won't replace it, because one is open. Close it,
start the workflow by hand, and merge the new one first.

The secret is a fine-grained token for this repository with two permissions, Contents and Pull requests, each
Read and write. A pull request opened with the default workflow token starts no CI.

To fold sooner, start the workflow by hand (Actions, fold, Run workflow), or run the steps below. A fold is
one small PR that conflicts with no ordinary PR, because no ordinary PR writes any line it writes.
Keep one fold open at a time.

```bash
git fetch origin main
git worktree add /tmp/p3-fold -b fold/$(date -u +%F) origin/main && cd /tmp/p3-fold && npm ci
npx tsx fold.ts --dry-run      # the plan: the version, and the entries in merge order
npx tsx fold.ts                # writes version.ts, the log and the stamps; deletes what it folded
git add -A && git commit -m "Fold: ENGINE_VERSION <new>"
npm run verify
```

Then push and open the PR. What the fold does, in order:

1. With nothing pending, it prints "nothing to fold" and exits 0, so a second run is harmless.
2. It refuses unless the tree is clean and HEAD is a commit of `origin/main`.
3. It orders every pending file by the first-parent commit on `main` that added it, which is merge
   order.
4. It assigns **one version per fold**: the current `ENGINE_VERSION` bumped once, by the highest class
   any note declares. With no notes the version does not move. `CONTRACT_VERSION` and `COMPONENT_CONTRACT_VERSION`
   each move once too, by the highest class declared for them, in `version.ts` and in the baseline.
5. It writes the constant in `version.ts` and a changelog section under the FOLD MARKER in
   `packages/engine/CHANGELOG.md`, newest merge first. Then it puts the fragments at the top of the log, newest merge first, each dated with the UTC
   day it landed. It fills in `{{ENGINE_VERSION}}` in both, and in every pending rename stamp (#1816).
6. When the version moved, it writes the release notes for it (#2650): `docs/public/releases/<new>.md` and
   `.json`, and the version's entry in `index.md` and `index.json` there. `packages/engine/release-notes.ts`
   reads the Figma sets, their surface digests, the coded components and the token contract at the commit
   that set the old version and in the fold's tree, classifies each change as breaking, new or fix, and
   carries the folded notes verbatim under "In detail". The dry run prints the counts and every breaking
   item.
7. It deletes the folded files and, when the version moved, runs `regen.ts` to restamp the corpus, then
   writes the release notes again over the regenerated tree.

**The fold PR's CI is the semantic-conflict net.** Two PRs can merge cleanly and still leave `main` red:
two regens do not add up to the regen of both,
or two accepted baselines interact. The fold PR's run is the first run of every gate over `main` plus
the whole batch, so fix such a break **in the fold PR**, before the version and the log move on.
`main`'s own push CI also runs on every merge, so a red `main` shows up there first.

**The merge queue closes that gap before the merge (#3698 R3).** `ci.yml` also runs on `merge_group`, and
GitHub's merge queue is on for `main` (a repository setting only the owner can change). A PR leaves the queue
only after the whole workflow, `regen --check` included, has passed on `main` plus that PR plus any PR queued ahead
of it. Two clean merges that would leave `out/` stale, or two notes that collide, then fail in the queue rather than
on `main`.
`lint-doc-gates.ts` fails if the trigger is dropped.

**In the queue, each git-history gate reads the group's parent as its base (#4106).** That parent is `main` with the
PRs ahead already in it, `merge_group.base_sha`, which `ci.yml` passes to every job as `MERGE_GROUP_BASE_SHA`. Read
against `origin/main` instead, a queued PR would pass on the change note, progress entry or executor revision of a PR
ahead of it. A merge-group run without that base fails rather than falling back. `lint-push-base.ts` replays both
cases, and `lint-doc-gates.ts` fails if the `env:` line goes or an `if:` starts reading the event. With the queue on,
a PR needs one green `gates` run before it joins the queue, and the queue's run is the one that decides the merge.

What to check before you push the fold:

- **`token-contract.ts --check` needs nothing from a fold.** The contract baseline records no engine
  version (#1817), and the fold writes the contract number in both places itself (#5976).
  `lint-contract-version.ts` holds it to exactly the next one, and to everything that moved since the last fold.
- **Rename stamps need nothing by hand.** A PR that added a rename rule stamped it with the quoted
  placeholder, and the fold fills it (#1816). The dry run lists each file and count under "rename
  stamps". The fold refuses a pending stamp when no note is pending, since the version would not move.
  RENAME STAMPS in `lint-emission-version.ts` fails the fold PR if a placeholder is left, is filled with
  another version, or if the fold adds or changes a stamp itself.
- **The release notes need nothing by hand, unless the fold branch merges `main`.** `lint-release-notes.ts`
  reads the range from the previous fold to this tree, so `main`'s newer record changes join it. Run
  `npx tsx packages/engine/release-notes.ts --refresh` after the merge and commit what it writes. Never
  edit the notes: the gate re-derives every item from git.
- **A refusal is information.** The fold refuses on a malformed file, a pending file no merge added,
  or landing dates that run backwards. It writes nothing when it refuses. Fix the cause; do not
  hand-write the fold's output, because `lint-emission-version.ts` and `lint-progress-order.ts` check
  that output against git.

### A PR still on the pre-#1807 convention

None was open at the last check (2026-11-11). If one turns up, move its text into the new files
**before** merging `main`, because resolving takes `main`'s side of the lines it is on: its log entry,
unchanged, into `docs/progress/pending/<slug>.md`, and its changelog prose into
`packages/engine/changes/<slug>.md` (`{{ENGINE_VERSION}}` for the number, never at the start of a line).
Then merge `main`, keep `main`'s side of the log, `ENGINE_VERSION`, the changelog and the `out/` stamps,
keep any other edit of its own (a `CONTRACT_VERSION` bump, a `DEPRECATIONS` row), run `regen.ts` (and,
for a real contract bump, a fresh `token-contract.ts --accept`), and verify. The full step list is in this file's history: `git log -S'Converting an open PR' -- CONTRIBUTING.md`.

---

## 3. The gates

**Start here: `npm run verify`.** It runs every gate below and prints one PASS/FAIL row
each, so the two hand transcriptions this section otherwise requires (prose → a shell command per gate,
and every result → a PR table) stop being unverified copies. It prints its own total; this section
deliberately does not restate it, because a count written here is one nothing checks — and #786 had
exactly that go stale twice in a week. The runner tells you **whether**; the per-gate *rationale*
tells you **why**, and a red gate is unfixable without the second.

```bash
npm run verify              # every gate, in a declared and checked order, with a table
npx tsx verify.ts --list    # the list and the exact commands, running nothing
npx tsx verify.ts lint-paint lint-voice   # a named subset, labelled as a subset in the summary
npx tsx verify.ts --unsharded             # the chrome suite as one run, not in shards
```

**The rationale is in [`docs/gates-reference.md`](docs/gates-reference.md)** (#5397 L3): one heading per gate,
named for its command below and in this order, with the incidents behind it. It also holds the runner's five
properties (exit status, buffering, ordering, SKIP, time limits), its shards and its environment check. A gate's
own header is the fuller statement where it has one.

The engine has no build: it is TypeScript run with `tsx`, on the Node version in `.node-version`. Its CLI runs
in a clone with nothing installed; its tests and `regen.ts` need `npm ci` first. To run the gates
individually, from the repo root:

```bash
npx tsx packages/engine/test.ts                     # unit tests — report the N/N
npx tsx packages/engine/mcp-test.ts                 # the MCP surface over real stdio — report the N/N
npx tsx packages/engine/ref-legacy-regression.ts     # must exit 0 (the Ref Legacy reproduction)
npx tsx packages/engine/emit-dtcg.ts                # every alias resolves + every mode contrast contract passes
npx tsx packages/engine/emit-figma.ts               # the Figma import artifact
npx tsx packages/engine/regen.ts --check            # no committed artifact has drifted (#281) — the only gate reading the committed tree
npx tsx packages/engine/token-contract.ts --check   # the token-NAME contract hasn't broken (#464)
npx tsx packages/engine/lint-contract-version.ts    # a contract change is declared at its class, against the MERGE BASE (#2334, #5976):
npx tsx packages/engine/component-contract.ts --check
                                                    # the component contract and the component
npx tsx packages/engine/emit-agent-reference.ts --check
                                                    # docs/public/reference/commands.json matches the
npx tsx packages/engine/emit-figma-conventions.ts --check
                                                    # docs/public/reference/figma-conventions.json
npx tsx packages/engine/lint-skills.ts              # shipped skills still make true claims
npx tsx packages/engine/lint-motion-literals.ts     # the motion skill types no duration, curve or
npx tsx packages/engine/lint-doc-gates.ts           # this checklist stays in sync with ci.yml (#613)
npx tsx packages/engine/lint-layout-claims.ts       # the docs describe the repo that EXISTS (#670), both
npx tsx packages/engine/lint-context-nodes.ts        # a context node (since #1140, the one top-level
npx tsx packages/engine/lint-ratio-truth.ts          # every reported contrast ratio matches the color
npx tsx packages/engine/lint-description-claims.ts   # every `N:1` / `~N:1` / `N%` a description states
npx tsx packages/engine/lint-emission-version.ts
                                                    # the emission moved only with a declared
npx tsx packages/engine/lint-component-surface.ts
                                                    # the PROJECTED COMPONENT SURFACE moved only
npx tsx packages/engine/lint-component-renames.ts
                                                    # a def, an axis or a variant value that leaves
npx tsx packages/engine/lint-push-base.ts      # on main's push run the merge base is HEAD, so
npx tsx apps/plugin/lint-executor-revision.ts
                                                    # the component executor's code (write-components
npx tsx apps/plugin/lint-executor-reach.ts         # each new EXECUTOR_REVISION's entry in
npx tsx apps/plugin/lint-older-file-due.ts         # a set whose plans changed is due in a file the base
                                                    # built (#5879): the base's record, read by this tree
npx tsx packages/engine/lint-materialization-renames.ts
                                                    # a materialization rename — one the CONTRACT
npx tsx packages/engine/lint-axis-values.ts          # every axis VALUES set is declared in
npx tsx packages/engine/lint-decisions-index.ts      # every recorded decision is indexed, and every
npx tsx packages/engine/lint-progress-order.ts       # docs/00-progress.md stays newest-entry-first (#931). Exempt from every OTHER
npx tsx packages/engine/lint-payload-manifest.ts     # every emitted artifact is classified payload or ours
npx tsx packages/engine/typecheck-components.ts     # the component defs typecheck against their schema
npx tsx packages/engine/lint-overlay-completeness.ts # each mode's overlay carries EXACTLY the leaves that
npx tsx packages/engine/lint-overlay-provenance.ts  # an overlay leaf's provenance describes ITS OWN
npx tsx packages/engine/lint-figma-destination.ts   # a leaf's OWN claim about where it lands in Figma
npx tsx packages/engine/lint-stranded-collections.ts # no collection ships that nothing writes, and
npx tsx packages/engine/lint-ramp-steps.ts          # a studio ramp's authored step list is a SUBSET of
npx tsx packages/engine/lint-ramp-values.ts         # the VALUE half of the ramp class, and the actual
npx tsx packages/engine/lint-paint.ts               # the component tier's colour bindings (#758), each role on its own kind of paint (#5564), and no
                                                    # small text in a large-text ink (#2305); a nested component's text,
                                                    # glyphs and focus ring read on its host's fill, in every state (#3038)
npx tsx packages/engine/lint-paint-placement.ts      # which NODE carries the colour (#933). The gate above
npx tsx packages/engine/lint-rung-names.ts          # a def's size enum names the ENGINE's rungs, not a
npx tsx packages/engine/lint-shape-index.ts         # a published docs/34 shape NUMBER never means
npx tsx packages/engine/lint-schema-classification.ts  # every file in packages/engine/schema/ has a
npx tsx packages/engine/lint-absolute-inset.ts      # an absolutely-positioned part carrying an `inset`
npx tsx packages/engine/lint-lineheight-bake.ts     # a text style's line height is emitted as an
npx tsx packages/engine/lint-cut-binding.ts         # a text style's cut (weight/style) is BOUND to a
npx tsx packages/engine/lint-size-override-coherence.ts  # a per-rung DESKTOP/MOBILE size override
npx tsx packages/engine/lint-standalone-floor.ts    # a def offered as a build target must project
npx tsx packages/engine/lint-glyph-geometry.ts      # a `vector` part submits an outline that DRAWS
npx tsx packages/engine/lint-icon-count.ts          # the icon def's METADATA PROSE (every field that
npx tsx packages/engine/lint-icon-cap.ts            # no icon-set glyph is bound or drawn above 56px (#5123,
npx tsx packages/engine/lint-tile-glyphs.ts         # every component def carries its Queue tile, the
npx tsx packages/engine/lint-icon-provenance.ts     # every SVG under icons/ has one record in provenance.json (#4311)
npx tsx packages/engine/lint-mark-provenance.ts     # every provider logo under marks/ has one record in
npx tsx packages/engine/lint-mark-colors.ts         # a provider logo is NEVER RETINTED (#2343). Fills
npx tsx packages/engine/lint-mark-slots.ts          # a PAYMENT-TILE SLOT takes card networks only (#2343
npx tsx packages/engine/lint-nesting.ts             # the component NESTING graph (anatomy.parts[*].nests)
npx tsx packages/engine/lint-property-order.ts      # a set lists each PROPERTY under its switch (#5476), its texts named by
                                                    # the owner's rules, and no box keeps an empty band (#5577)
npx tsx packages/engine/lint-conventions-properties.ts  # figma-conventions.json lists every AUTHORED
                                                    # property in order, swaps on build-deps' SWAP_TARGET (#5577)
npx tsx packages/engine/lint-hit-target.ts          # every interactive control presents a >=44px hit
npx tsx packages/engine/lint-lever-sweep.ts         # no lever setting silently deletes a guaranteed
npx tsx packages/engine/lint-figma-descriptions.ts  # every Figma variable + style description is in the
npx tsx packages/engine/lint-tool-neutral-prose.ts  # consumer prose names no tool (#2411, owner Q167):
npx tsx packages/engine/lint-consumer-build.ts      # the consumer set carries no build metadata (#2552,
npx tsx packages/engine/lint-advisory-expiry.ts     # a stated advisory window, once it closes, fails
npx tsx packages/engine/lint-component-docs.ts      # every registered component def reaches its docs
npx tsx packages/engine/lint-ecosystem.ts           # the ecosystem diagram's data matches the code
npx tsx packages/engine/lint-guide-claims.ts        # the designer guides still describe the app (#3264,
npx tsx packages/engine/lint-release-notes.ts       # every release's notes in docs/public/releases/
npx tsx packages/engine/lint-naming.ts              # the defs follow the build-component skill's
npx tsx packages/engine/lint-fill-under-hug.ts      # no projected member stretches a child across a
npx tsx packages/engine/lint-token-consumers.ts     # every guaranteed contract token is read by a def,
npx tsx packages/engine/lint-code-only-classes.ts   # every def's codeOnly entry has a class from the
npx tsx packages/engine/lint-locale-order.ts        # no comparison in the engine, a test or a tool depends
npx tsx packages/engine/lint-design-md-round-trip.ts # design.md carries every brand setting (#3984,
npx tsx packages/engine/lint-engine-facade.ts       # the studio and the plugin import the engine only
npx tsx packages/engine/lint-theme-split.ts         # theme.ts is named re-exports from its theme-*.ts
npx tsx packages/engine/lint-part-union.ts          # PartDef is a union by `kind` (#3698 F4): every
npx tsx packages/engine/lint-projector-def-ids.ts   # the Figma projection keys on no def id (#3698 F4):
npx tsx packages/engine/lint-control-shape-reach.ts # Control shape reaches what its description says
npx tsx packages/engine/lint-test-arms.ts           # a registered test arm is still in its suite (#1834):
npx tsx packages/engine/lint-format-history.ts      # one version of a published format names one shape
npx tsx packages/engine/lint-client-ids.ts          # no client name or fixture id outside the allowlist
npx tsx packages/engine/lint-reference-trees.ts     # the reference trees parse, resolve and link (#4703):
npx tsx packages/engine/shadcn-vars.ts --check      # the shadcn map covers the pinned shadcn variable set
npx tsx packages/engine/lint-shadcn-contract.ts     # the shadcn map follows the component contract (#2997):
npx tsx packages/engine/lint-shadcn-contrast.ts     # the shadcn theme clears its contrast floors (#2997),
npx tsx packages/engine/lint-shadcn-roundtrip.ts    # every shadcn oklch() lands on its emitted 8-bit color
npx tsx packages/engine/lint-mobile-type.ts         # the token CSS gives a phone the phone type sizes (#4152),
npx tsx packages/engine/lint-brand-css.ts           # brand and color mode switch separately in the token CSS (#4472),
npx tsx packages/engine/lint-spec-supplement.ts     # the spec supplement lines up with Spectacular (#2996):
```

CI (`.github/workflows/ci.yml`) also runs the web and plugin gates below **on every PR but one
kind**, whichever files changed. Locally, run the ones your change touches (`CLAUDE.md` principle 4). An engine
change often reaches a surface that bundles it, so "I only touched the engine" doesn't rule them out.

**The one exemption: a docs-only pull request skips the browser jobs (#3698 R4, owner decision
2026-11-12).** When every file a PR changes is docs, CI skips the steps of `studio`, `plugin`,
`plugin-shim`, `chrome` and `surfaces`, and the shard check in `gates` that reads what `chrome` ran. The
`engine` job, with every engine and doc gate, still runs. It is a **named** exemption, never a bare skip:
each of those jobs decides it for itself (`.github/scripts/docs-only.sh`, #4108) and outputs the answer,
and `gates` decides again and fails a job that skipped its steps where the two don't agree. It then prints
the job as `EXEMPT` and records `DOCS-ONLY EXEMPTION (#3698 R4)` in the run summary (`all-gates.sh`).
A job that is skipped whole always fails `gates`. **A new step in one of those jobs carries the
exemption's `if:`**, and `lint-doc-gates.ts` names it if it doesn't.

- **What counts as docs:** a file under `docs/` other than `docs/public/`, or a `.md` file outside
  `apps/`, `packages/`, `skills/` and `docs/public/` other than the root `README.md`. One other file
  means no exemption. The root `README.md` is excluded because `lint-us-english` (in `surfaces`) scans it.
  `docs/public/` is excluded because the studio serves it, and the browser suites and the prose gates in
  `surfaces` read it. `packages/` is excluded because it holds markdown the studio bundles
  (`examples/*.design.md`), and `skills/` because it ships. The classifier's header is the one statement
  of the rule. **No file a prose gate scans counts as docs**, so a PR that touches one still runs the prose
  gates: the test reads each prose gate's own `--files` list and fails by name (`scope/<gate>`) on any file
  the classifier calls docs.
- **Only a pull request qualifies.** A push to `main` never does. Every doubt resolves to running
  everything: an empty diff, a failed diff, or a missing SHA.
- **The test** is `bash .github/scripts/test-docs-only.sh` (below). `lint-doc-gates.ts` holds the jobs whose
  steps carry the exemption's `if:` to `EXEMPT_JOBS` in `all-gates.sh`, in both directions, each a browser job.
- **Locally nothing changes:** `npm run verify` runs every gate whatever you changed.

**A push to `main` relies on the merge queue's run (#6147).** The queue moves `main` to the commit it tested, so
`.github/workflows/main-push.yml` looks for a green `merge_group` run of exactly that commit over exactly
that parent, and its `gates` job names the run. In every other case it runs all of `ci.yml`.

**Node and tsx are pinned exactly (#3698 R4).** Node is the version in `.node-version`, which every CI
job reads. `tsx` is an exact root devDependency, so `npm ci` installs the one version the lockfile
names, and every `npx tsx` (CI, `verify.ts`, the workspace scripts) runs it. Moving either is a
reviewed change to `.node-version`, or to `package.json` and the lockfile.

**Workflow actions are pinned to commit SHAs (#5999).** A step reads `uses: actions/<name>@<sha> # vX.Y.Z`: the
commit the release tag points at, and the release. Check one with
`git ls-remote https://github.com/actions/<name> refs/tags/vX.Y.Z`. Dependabot proposes updates once a week, in one
pull request (`.github/dependabot.yml`). `lint-doc-gates.ts` fails a step that isn't pinned, and one action on two SHAs.

```bash
npm run typecheck    -w @prism3/studio      # tsc --noEmit — esbuild does NOT typecheck
npm run test         -w @prism3/studio      # every suite in suites.json, through run-suites.ts, each
npm run build        -w @prism3/studio
npm run test:smoke   -w @prism3/studio      # the headless DOM/interaction suite (#767, deciding #333).
npm run check:ignore -w @prism3/studio      # Vercel ignore list still matches the real bundle
npm run test:chrome  -w @prism3/studio      # the new shell's chrome, measured as RENDERED (UI redesign
npm run test:chrome-shards -w @prism3/studio # #2898: AFTER test:chrome. Every section the unsharded
npm run test:export-parity -w @prism3/studio # #2351 gap 1: the web and plugin token exports of every
npm run test:plays-the-data -w @prism3/studio # #4571 PR 3: the motion stage plays the engine's data.
npm run lint:contrast -w @prism3/studio     # studio chrome clears its own contrast floors — STATIC, the
npx tsx apps/studio/lint-messages.ts
                                          # EVERY MESSAGE IS IN THE LIST (#5484): the strip, the panel's
                                          # toast and Figma's own, in plain words, with something to do
npx tsx packages/engine/lint-folded-tree.ts
                                          # THE NEXT FOLD PASSES (#6617): folds what is pending in a scratch
                                          # clone and runs the suites that read a folded tree on the result
npm run lint:live-css -w @prism3/studio     # no LIVE styles.css rule was removed (#2201) — STATIC
npm run check:live-css-accept -w @prism3/studio # that accept path, end to end (#4902): `--accept
npm run typecheck -w @prism3/plugin      # BOTH contexts — main (no DOM) and ui (no figma.*)
npm run test      -w @prism3/plugin      # write / readback / persist / float / styles shims; CI runs it in 4 shards, SUITE_SHARD=1..4 (#3039)
npm run build     -w @prism3/plugin      # dist/main.js must contain 0 `node:` builtins — asserted by
npm run build:release -w @prism3/plugin  # THE RELEASE BUILD (#2530, owner Q239 A): release/, with PRISM3_DEV
npm run test:start -w @prism3/plugin     # the plugin's START MOMENT (#1197): "+ New brand" and a
npm run test:open-speed -w @prism3/plugin # THE PLUGIN DOESN'T GET SLOWER TO OPEN (#5041): this release build
                                          # against main's, built again; needs valgrind and QuickJS
npm run test:roundtrip -w @prism3/plugin # THE COMPONENT ROUND-TRIP (#874): build every projected def,
npm run test:verdict -w @prism3/plugin   # every terminating condition of a component build reaches a
npx tsx apps/plugin/lint-unclaimed-defaults.ts
                                          # THE SECOND DIRECTION (#865). Every write the component
npx tsx apps/plugin/lint-sandbox-reject.ts
                                          # THE FIGMA MAIN-THREAD SANDBOX REJECT SCAN (#1461). Figma's
npx tsx apps/plugin/lint-bundle-prose.ts
                                          # WHAT THE BUILT PLUGIN SHIPS OF A COMPONENT DEF (#1623 sign-off).
npx tsx apps/plugin/lint-bundle-prose.ts --web
                                          # THE SAME THREE ARMS OVER THE WEB SPECS CHUNK (#3429). The web
npx tsx apps/plugin/lint-release-bundle.ts
                                          # THE RELEASE BUILD CARRIES NO DEV-ONLY CODE (#2530). Each dev-only
npx tsx apps/plugin/lint-network-reach.ts
                                          # EACH PLUGIN BUILD REACHES ONLY WHAT ITS MANIFEST ALLOWS (#3138, the
npm run test      -w @prism3/tokenpress  # the ported 263 assertions, held file by file to the
npm run lint      -w @prism3/tokenpress  # TokenPress's own ESLint config over its src: errors fail,
npm run build     -w @prism3/tokenpress  # not just a build: build.mjs asserts five properties of what it
npx tsx tools/exporter-comparison/gate.ts # the two DTCG exporters agree where a difference would be a
npm run test:readback-parity -w @prism3/plugin # #2351 gap 2 (offline): the plugin's Apply Theme,
npm run check:consumability -w @prism3/tokens  # a STOCK Style Dictionary over EVERY emitted brand —
npm run check:dtcg-shape -w @prism3/tokens    # #636: every committed out/*.tokens.json through the DTCG
npm run check:package -w @prism3/tokens       # #3408 S1, docs/35 §9.3: the SHIPPABLE side of the
npm run check:shadcn -w @prism3/tokens        # #2997 gate 5: the engine's Tailwind v4 theme, compiled
npm run check:bound-loads -w @prism3/tokens   # #4657: loads @prism3/engine/shadcn-browser under plain
npx tsx packages/engine/lint-us-english.ts # run AFTER the web AND plugin builds — its scope is both
npx tsx packages/engine/lint-voice.ts      # voice-standard.md §2 banned-phrase list (#617) — sibling to lint-us-english.ts, same reason it runs here.
sh tools/claude-md-freshness/mutations.sh  # the mutation battery for the CLAUDE.md-freshness
bash .github/scripts/test-docs-only.sh   # the docs-only exemption (#3698 R4): the classifier and
bash .github/scripts/test-all-gates.sh  # the base cases of all-gates.sh, the `gates` step the merge
bash .github/scripts/test-queue-exit.sh  # queue-exit.sh, which ends the jobs of a merge group that has left the queue (#6152)
bash .github/scripts/test-push-relies.sh  # push-relies.sh, which lets a push to main rely on its merge-queue run (#6147)
npx tsx .github/scripts/test-deploy-freshness.ts # the test for deploy-freshness.mjs, the daily
npx tsx .github/scripts/test-registry-served.ts # the test for registry-served.mjs, the daily
bash .github/scripts/test-install-chromium.sh # the test for install-chromium.sh, which all four
```

**Green tests are not the finish line.** The standard here is that the change is
*driven* — the web UI verified headless, the plugin driven live against a real Figma
document. Live driving has repeatedly caught what in-memory shims hid (see the #148
`getLocalVariablesAsync('COLOR')` bug in `00-progress.md`, where the shims ignored the
type filter and the FLOAT read-back would have come back empty in production).

### Reviewing a PR: CI runs the whole list, the reviewer runs what the change touches (#3216)

Owner decision Q-CI1 A. **The author runs the gates the change touches plus a mutation that fails by name**
(CLAUDE.md §4, owner decision 2026-12-11), and CI's full `gates` job on the exact head is the arbiter
for the rest. What changes here is the reviewer's share: a full
reviewer run repeats CI's gates on the same tree, so the reviewer now:

- **relies on CI for the full gate list**: every check-run green on the exact head SHA, and the `gates`
  check `success`. If CI has not run on that SHA, or anything is red or pending, the reviewer says so and
  waits or runs the full list itself;
- **runs locally, on the PR merged with current `main`**: the gates the change touches (a named subset,
  `npx tsx verify.ts <id> …`), and its own mutations, each failing by name;
- **runs the full `npm run verify` only when the merged tree differs from the CI-tested head in files the
  change touches** (the two file lists and how to compare them are in `.claude/commands/review-pr.md`).

The reviewer's independence comes from its own mutations and its reading, not from a second identical
run ([`docs/34`](docs/34-gate-independence.md)): a rerun compares the same two things CI compared and
cannot find what CI missed, while a mutation the reviewer chose, or a claim the reviewer checked, can.
The procedure is `.claude/commands/review-pr.md`.

### Adding a gate? Prove it can fail

**A gate is only as strong as the independence of the two things it compares.** If you write a
new check, mutate the thing it checks and confirm **your** gate is in the failure list — not
merely that the suite went red. That distinction has mattered more than a dozen times in this repo
(the register is in the doc below): once a mutation produced 7 failures and the new gate was not among
them, because it was asserting `helper === helper`; and a lint self-check passed every sample while a
real en-GB spelling shipped, because it re-implemented the scan instead of calling it. Read
[`docs/34-gate-independence.md`](docs/34-gate-independence.md) before writing the gate
rather than after.

The reviewer-facing half: **duplication between a gate and its subject is usually load-bearing.**
Routing both through one helper is the obvious cleanup and it silently deletes the gate, leaving
no failing test and a diff that looks like an improvement. If you're about to suggest that
cleanup, check for a comment explaining why the duplication is there.

### A new gate fails from day one: no probation inside a required job (#888)

Owner decision #888 A (2026-11-18). **A new gate fails builds from the PR that adds it.** Almost every
gate here is deterministic, so an advisory week buys nothing: if it fails, the failure is real.

**If a gate genuinely needs probation** (its failures might not be real: a browser, network or external
service it depends on), **run it as a separate job that branch protection does not require.** Its
conclusion is honest, it shows in the PR's checks list, and the evidence reads straight off the run
conclusions, with no clock, flag or summary workaround. The cost is a red X on PRs while probation runs.
That is chosen on purpose: the invisible alternative is what made #775's evidence almost unreadable.
Today that job cannot sit in `ci.yml`: `lint-doc-gates.ts` holds every `ci.yml` job to `gates`' `needs`
(Q503 A), so a job there is required whether you mean it to be or not.

**A required gate step never carries `continue-on-error`, or a step-level `if:` that skips it** (the docs-only
exemption's exact `if:` is the one exception). With
`continue-on-error: true`, GitHub reports the step's own conclusion as `success` when its command exits
non-zero, not only the job's. Measured on #775, not assumed. So the step leaves no evidence in any
status check or API read, only an `##[error]` inside its log, which is the opposite of what a probation
period is for. `lint-doc-gates.ts` fails a gate step carrying either, or a job-level `continue-on-error` over one
(#3881, #3958).

Two rules hold whichever route a gate takes:

- **Any dated promise gets `lint-advisory-expiry.ts`.** Its oracle is the clock, which the repo cannot
  edit.
- **If probation finds flakiness, fix the flake.** Don't extend the window: an extension is how advisory
  becomes forever. A gate whose browser download fails on a CDN blip gets the browser cached, never the
  flag back.

### The `out/*` discipline

Every PR states its output impact explicitly, in one of two forms:

- **byte-identical** — a validation-only, metadata, or surface change that provably
  doesn't move the emitted tokens; or
- **regenerated** — and *what* moved, in which brands and axes, and why.

Regenerating `out/*` without saying so is the single easiest way to hide a real
regression. If a committed fixture's byte-repro target moved, say so and justify it.

---

## 4. Working with an agent on this repo

The repo is built to be agent-operable — use that, but hold the line in three places.

**Point it at the durable state, not at your memory of it.** Start with "read
`CLAUDE.md`, search `docs/00-progress.md` and `docs/progress/pending/` for this issue and these files,
then read the doc for this lane." An agent that skips the search will re-derive a decision you
already made and settled months ago.

**The issue is the brief.** Our issue convention (What / Do / Watch-outs / Verify /
Out of scope) exists because it's directly executable — hand an agent the issue and it
has the seam, the pattern to mirror, the traps, and the definition of done. If an issue
isn't good enough to hand over cold, fix the issue before starting the work.

**Make it prove the gates, and read the proof.** Ask for the actual numbers (`925/925`,
`exit 0`, `336/336 per brand`) and the `out/*` impact. "Tests pass" is not a result.
Agents are good at this loop and bad at noticing when a gate silently stopped covering
the thing it was there to cover.

**End every verdict with `Gaps`.** Every Ready, and every review, delta or re-gate verdict,
closes with a `Gaps` section: what was not done, what was not checked, and the risks that
remain. When there are none it says `Gaps: none` — the section is never omitted, because a
verdict with no such line cannot be told apart from one that never asked (#2850).

**Agents may edit `CLAUDE.md` in a PR; the owner reviews the diff before merge** (owner decision
Q-HY4 A, 2026-11-11, as Q319.1 A said). The one exception is #2921's paragraph (Q503 A): Q529 A made
that text the owner's to paste, and it covers that paragraph only. An agent edit of `CLAUDE.md` is held
to every rule the file states. It holds no gate list: it points at §3 and `ci.yml`, and `lint-doc-gates.ts`
keeps those pointers in it.

### Running a lane (#3240)

Owner decision Q-SI1 A: a self-check loop. These four rules apply to every lane, agent or person.

**1. An escape review on every bug fix.** When a bug reached the owner or real Figma, the PR that
fixes it fills the template's **Escape review** section. It is required for a PR that closes a
`type:bug` issue, and the reviewer checks it (`.claude/commands/review-pr.md`). It answers two
questions:

- which check should have caught it, and why didn't it?
- what was added, or filed, so it can't escape that way again?

"Nothing could have caught it" is an answer only with the reason. A check that was filed rather than
added is named by its issue number.

**2. The corrections log.** When the owner corrects how an agent works, the correction gets a line
in [`docs/corrections.md`](docs/corrections.md): the date, the correction, where it became a rule
(CLAUDE.md, a skill, a gate, or the stance skills), and the PR or issue. A correction with no rule
yet says so in the "Rule" column. The weekly retro checks that every line has landed as a rule.

**3. Re-read the PR and the issue before posting Ready.** Owner answers that arrive after a lane's
instructions get missed: #3204's Q3204.4–6 were answered on the PR while its lane was working. So,
immediately before posting Ready, re-read the PR's and the issue's comments for owner decisions
posted since the lane started. Apply each one, or say in the Ready comment why not. The Ready
comment names the decisions it applied, or says there were none.

**4. Never end a turn while a long command is still running.** Nobody wakes a lane that ended its
turn "waiting for the run to finish". On 2026-10-31 two lanes ended their turns that way, and both
stalled. Run long commands in the foreground, split a long run into chunks that fit the
command timeout (`npm run verify` takes gate ids and shards, `npx tsx verify.ts <id> …`), and end
the turn only when the work is done or blocked on a stated question.

**Search before you build a mechanism.** Before adding a new gate, script, helper or
convention, look for one that already does the job (the lint gates, the harnesses under
`tools/`, the commands under `.claude/commands/`, this file). The PR body says what it
reused, or why nothing fit.

Two failure modes worth watching for specifically: **scope creep** (an agent tidying
adjacent code — principle 3 says don't), and **plausible-but-unverified claims** about
Figma or Style Dictionary APIs. This repo's precedent is to re-verify API surfaces
against current docs before building on them (Context7 or the live docs), because they
drift.

The packaged skills are the directories under `skills/`, described in the root
[`README.md`](README.md); `.claude/commands/review-pr.md` runs an independent PR review.

---

## 5. Where things live

Keeping these separate is what stops the backlog from drifting out of sync with itself.

| Kind of thing | Home |
|---|---|
| **What shipped, what was decided and why** | `docs/00-progress.md` — narrative history, most recent first, append-only. Entries older than about a month move, unchanged, to `docs/progress/archive/` (#2583). It records *what happened*; it is not a to-do list. A PR adds its entry as `docs/progress/pending/<slug>.md`, and the fold moves it into the log (§2). |
| **Actionable backlog** | **GitHub issues.** Anything someone could pick up belongs here, not in doc prose. |
| **Ideas not yet scoped** | `docs/27-future-ideas.md` — discovery-level, deliberately not issues yet. An idea graduates to an issue when it's actionable. |
| **Architecture, models, specs** | The numbered docs in `docs/`. Add a new numbered file only for a genuinely new topic area; append, don't renumber. |
| **Agent-generated design specs + implementation plans** | `docs/superpowers/specs/` and `docs/superpowers/plans/`, one dated file per piece of work (`YYYY-MM-DD-<topic>.md`). These are the *working record of a single change* — the design dialogue that preceded it and the task-by-task plan it was built from — so they ride in the feature PR and are not edited afterwards. Durable conclusions still land in `00-progress.md` and the numbered docs; this directory is not a second home for them. |

---

## 6. Issues and labels

Four templates: **feature**, **finding**, **decision needed**, **research/spike**. Title
prefix is the lane in brackets — `[engine]`, `[web]`, `[plugin]`, `[figma]`,
`[code-library]`, `[mcp]`, `[docs]`, or `[decision]`.

Every issue body opens with a `**Lane:** · **Type:** · **Source:**` line. Keep it: it's
what makes an issue readable as a brief, and it carries more than a label can.

**Optional, on the same line when they apply: `**Extends:**` and `**Related:**`** —
formalized 2026-07-29 after #269 used them well (a font-family model issue that names
what it builds on and what it's adjacent to, distinct from *where it came from*). `Source:`
answers provenance (owner direction / a review / a PR follow-up); `Extends:`/`Related:`
answer connection (what this issue builds on top of, what it sits next to) — a different
axis `Source:` was never meant to carry. Use `Extends: #NNN (one-clause why)` when this
issue is a direct continuation of another; `Related: #NNN, #MMM` for adjacency worth a
reader's attention. Optional — most issues don't need either.

### Two axes, one label from each

Labels answer two different questions, so they're two prefixed sets. **One `lane:` and one
`type:` per issue.** The prefixes are the grouping mechanism GitHub doesn't give us
natively — they sort together in the picker, and they keep the axes from reading as peers.

**`lane:` — who picks it up, and what gates it.**

| Lane | Covers | Gated by |
|---|---|---|
| `lane:engine` | The pure core **and `emit-figma`** | Engine tests, Ref Legacy regression, byte-repro fixture, `out/*` discipline |
| `lane:studio` | The dashboard / theme studio (`apps/studio`, `@prism3/studio`) | `tsc` + build, headless drive |
| `lane:plugin` | The Figma plugin workspace | Two-context typecheck, shim tests, 0 `node:` builtins, live drive |
| `lane:figma` | **Canvas craft** — building components *in Figma*, canvas docs, library structure, Code Connect authoring | Design review; no code gates |
| `lane:code-library` | The **code** component library — headless core + its projections (WC, React, Storybook, `.ai.json`, usage docs) (`docs/19`) | TBD when the lane activates — Storybook, a11y, visual regression |
| `lane:mcp` | MCP surface + agent-facing tooling | Eval harness |
| `lane:docs` | **This repo's own** specs and durable state — the numbered docs, the progress log, this file | Review |
| `lane:token-press` | Cross-repo: Token Press ingestion / round-trip | Coordination, not code |

**`type:` — what kind of work.**

| Type | Use |
|---|---|
| `type:task` | Scoped build work. |
| `type:finding` | A defect with evidence, found before it reached anyone. Defects are a *type*, not a lane — a Storybook defect is `lane:code-library` + `type:finding`. |
| `type:bug` | A defect that **reached the owner or real Figma** (owner decision Q-HY3 A, 2026-11-11). Same evidence bar as `type:finding`; the difference is the escape. The PR that closes one fills the template's **Escape review** (§4, "Running a lane"). |
| `type:decision` | A fork that needs a call before work proceeds. |
| `type:research` | A question to investigate. Deliberately a type, not a lane: research often spans lanes (#113 covers web, Figma **and** MCP). |

Plus two routing flags, both optional: **`good first issue`** (self-contained enough for
someone new to the repo) and **`help wanted`** (needs attention beyond the usual). Mark
`good first issue` as you file — much harder to spot retroactively than at the moment of
writing.

**What to pick up first is [#2382](https://github.com/prism-ds/prism3/issues/2382)**, the ranked backlog. Its latest
"Owner priority" comment holds the current order. The labels that go with it:

- **`priority:P0`** to **`priority:P3`**: P0 is urgent, P3 is the default.
- **`needs-decision`**: the work can't start until the owner answers.
- **`held`**: parked behind something the issue names.

`priority:now` came before these and nobody keeps it up.

GitHub's list also holds labels that name no lane or type above, some of them older names. Before you add a
new label, check it isn't a sub-area that belongs in the title (see below).

### Three boundaries that get misread

**`emit-figma` vs the plugin vs canvas work** share only the word *Figma*. Three
verification models, three lanes. Use `[emit-figma]` in the title for specificity within
`lane:engine`.

**`lane:figma` vs `lane:code-library`** — building a component *on the canvas* is design
work; building it *in code* is dev work. A component needing both gets one issue per lane,
not one issue with two labels: different gates, usually different owners.

**`lane:docs` is internal only.** Usage / client design docs are a *projection of the
component definitions* (`19 §6`), so they're `lane:code-library`. If the docs **site**
becomes real (`19 §7.5` is still open), it earns `lane:doc-site` then — not before.

### Don't pre-split a lane

`lane:code-library` will be the broadest lane, and that's deliberate. The architecture says
its outputs are one job: React is *"a thin wrapper over the same headless core… adding a
target is a wrapper, not a re-implementation"* (`19 §3`), and Storybook stories are
*generated* from the definitions (`19 §5`). Splitting WC / React / Storybook into lanes
would encode a division the architecture exists to avoid.

Carry sub-area in the **title** (`[code-library/storybook]`) — free, and needs no
migration. Promote a sub-area to a label only when its volume actually justifies it. The
debt runs one way: renaming and adding labels is free, *splitting* one across many issues
is the expensive move, and a speculative label nobody applies is worse than a missing one
(see the legacy lanes below).

The one genuine future split is a **platform consumption target** — AEM (`docs/27` Idea 2)
is a different skill set and a downstream consumer, so it earns `lane:aem` when it starts.
Create it then.

### History (why some old issues look different)

The taxonomy above went live 2026-07-28. Before it, labels were `lane:generator` /
`lane:emitter` / `lane:token-press` plus bare `task` / `finding` / `decision-needed` —
vocabulary from the two-thread era, when a *generator* thread and an *emitter* thread ran
in parallel. Those were renamed in place (so closed issues kept their labels),
`lane:emitter` folded into `lane:engine`, and the colliding GitHub stock labels were
removed.

Nothing here to run — this note exists so an old issue's label history reads sensibly.

## 7. Use the tracker's structure, not prose

Three GitHub features replace conventions we currently maintain by hand. Prefer them —
prose relationships don't survive contact with a second contributor.

**Dependencies over "Blocked by:" prose, where you can set them.** GitHub's native
issue-to-issue "blocked by"/"blocking" is a UI feature (Issues → Development sidebar) and
a GraphQL mutation; the GitHub MCP tooling used in agent sessions here **cannot write it**
— only read it (`issue_dependencies_summary`) — so an agent can't set this for you. If a
dependency matters, set it yourself in the UI, or ask an agent to hand you a `gh api
graphql` command. Otherwise state it in the body as `**Depends on:** #NNN` and accept that
it's prose until someone sets the real one. (Audited 2026-07-28: of the 12 open issues at
the time, only #112 had a stated blocker, and it referenced #115 — already closed. So
there was nothing live to convert; the note was corrected instead. See #112's comments.)

**Sub-issues over checklists in epics.** A phased epic (#176 is the model) should carry
its phases as sub-issues (`sub_issue_write` in the GitHub MCP *can* do this), so someone
can take one phase without owning the whole arc. Done for #176: A1/A2/B/C1/C2/D are now
issues #246–#251, nested under #176 in that order. Their sequencing (A2 needs A1, C1 needs
A1+B, C2 needs C1, D needs A1+C1) is stated as `**Depends on:**` prose in each body for the
same reason — no write access to native dependencies from here.

**Projects for prioritisation — still the right long-term tool, not yet built.** Labels
answer *what kind*; a project board answers *what's next*, with visual ordering and status
a label can't carry. The ranking in #2382 and the `priority:P0` to `P3` labels (§6)
stand in for it, because this GitHub MCP setup has no Projects-write access, only
`gh`/the web UI does. Build the board there if the curation overhead is worth it for the
team; keep sequencing off doc prose either way, which goes stale (the 07-18 progress entry
still lists three issues as open that have since been closed).

Note: GitHub **issue types** are an organisation-level feature and aren't available on
this account — labels remain the type mechanism.
