/**
 * Prism3 engine — DOC/CI GATE-SYNC CHECK (#613).
 *
 *   npx tsx packages/engine/lint-doc-gates.ts
 *
 * #610 fixed a concrete instance of the defect this gate exists to prevent from recurring:
 * `CLAUDE.md` principle 4, `CONTRIBUTING.md` §3, and `.github/pull_request_template.md` each
 * documented a "gates to run before pushing" checklist shorter than what `ci.yml` actually runs —
 * the PR template listed 4 checks against CI's 17, with no `lint:classes` (retired in #770), `lint:contrast`,
 * `check:ignore`, or `lint-us-english.ts` anywhere in any of the three documents. Two independently
 * authored PRs (#601, #602) each followed the documented checklist faithfully and both shipped
 * `lint:classes` silently broken — not carelessness, a gap in what they were told to check. #610
 * fixed the snapshot; nothing stopped it from drifting again the moment a new CI step landed without
 * a matching doc edit. This gate is that stop.
 *
 * WHAT IT COMPARES, and why that is the whole design: `.github/workflows/ci.yml` on one side — parsed
 * live, every run, never restated as a hand-written list — against the three documents' own gate
 * REGIONS on the other (see `GATE_REGIONS`, and #704 for why a region rather than a whole file).
 * A hand-written "the gates CI runs" constant would make this gate agree with itself
 * forever regardless of what ci.yml actually contains (`docs/34`, shape 2 — the subject and the
 * oracle sharing a derivation). Parsing the real file is what lets a *new* CI step, added without a
 * doc edit, actually fail this gate.
 *
 * SCOPE — "`run:` steps that invoke `npm run` / `npx tsx`", per the issue that filed this:
 *   - `uses:`-based steps (`actions/checkout`, `actions/setup-node`) have no local equivalent
 *     and are excluded automatically — they have no `run:` at all.
 *   - `npm ci` ("Install workspace deps") is excluded automatically — it matches neither pattern.
 *   - The "Plugin main.js has 0 node: builtins" step is excluded automatically too — its `run:` is a
 *     grep script with no `npm run`/`npx tsx` invocation anywhere in it.
 *   - "Drift gate still covers the full artifact set" is the one step that needs an EXPLICIT
 *     exclusion (`NOT_A_DISTINCT_GATE` below): its `run:` embeds `npx tsx packages/engine/regen.ts
 *     --check` as an input to its own separate "count == 88" assertion, so a naive substance-scan
 *     would flag it as a second gate needing doc representation when it is a meta-check on the
 *     ALREADY-covered "Committed artifacts have not drifted" step's output. Kept as a named,
 *     auditable list rather than an inferred heuristic — and that list is the same class of problem
 *     one level down that this whole gate exists to solve one level up: if a future CI step is added
 *     that is also not a "local gate" and doesn't get added here, this gate will false-positive on
 *     it. (Compare `ci.yml`'s own comment on the "88 committed artifacts" check: "if the set
 *     legitimately grew or shrank, update this check in the same PR.")
 *
 * MATCHING BY SUBSTANCE, NOT VERBATIM: `CONTRIBUTING.md` writes `npm run typecheck -w @prism3/studio`;
 * `ci.yml` writes `npm run -w @prism3/studio typecheck` — same command, different argument order. Exact
 * string matching would false-positive on that harmless rephrasing, so `gateTokensOf` extracts the
 * identifying pieces (script name + workspace, or the bare `.ts` filename for `npx tsx` steps) and
 * asks whether those pieces appear together, rather than whether the full command line appears verbatim.
 *
 * ── WHERE IT LOOKS, AND HOW CLOSE THE PIECES MUST SIT (#704, #728) ──────────────────────────────
 *
 * Both fixes below are to the same predicate, and both were live false passes rather than theory.
 *
 * SCOPE — THE REGION THAT CARRIES THE PROMISE, NOT THE WHOLE FILE (#704). This gate used to search
 * each document end to end. #703 added two CI steps; this gate correctly flagged `CONTRIBUTING.md` and
 * the PR template, and stayed SILENT about `CLAUDE.md` §4, where they were also genuinely missing —
 * because the same PR had added an `apps/tokenpress` row to the layer table under "What this repo is",
 * and that row satisfied the file-wide search. The checklist went short while the gate reported green,
 * which is precisely the #601/#602 condition this file exists to make impossible.
 *
 * The scope of a check must be the scope of its promise. `CLAUDE.md` promises nothing about gates in
 * its layer table; principle 4 is where the promise lives, so principle 4 is what gets read.
 * `lint-layout-claims.ts` had already solved this with three declared layout regions — this adopts that
 * pattern rather than inventing one, down to declaring the membership rule (see `GATE_REGIONS`), because
 * an undeclared region is the thing that drifts next.
 *
 * PROXIMITY — ONE LINE, NOT ONE FILE (#728). Even inside the right region, checking each token as an
 * independent bare substring lets a two-token gate be satisfied by text that has nothing to do with it:
 * `npm run -w @prism3/studio test` extracts `["test", "@prism3/studio"]`, and the word `test` plus the
 * workspace name appear in all three documents for unrelated reasons. Three CI steps have `test` as
 * their script token and all three were unverifiable — documented in fact, but the gate would not have
 * noticed them stopping.
 *
 * So the tokens must co-occur on ONE LINE of the region. That keeps the argument-order tolerance the
 * paragraph above defends (both spellings put their tokens on one line) and rejects a match assembled
 * from two unrelated paragraphs. MEASURED before choosing the unit: all 78 token sets across the three
 * regions already co-occur on a single line, so this costs zero false positives, and a character window
 * would have been wrong — `CLAUDE.md` §4's Web bullet names the workspace once and then lists five
 * scripts after it, spanning 328–363 characters legitimately, all on one line.
 *
 * The two questions are ONE predicate with different DATA, not two code paths — see `REQUIRED_POINTERS`
 * on why the README's pointers are two one-token sets rather than one two-token set.
 *
 * TWO STRENGTHS OF CONTRACT: the two checklist documents must ENUMERATE every gate; the root
 * `README.md` and `CLAUDE.md` (since #5397 L2) must only POINT at the two that hold the list. The README is a signpost by its own
 * stated design, so holding it to enumeration would create a fourth copy of the checklist — see
 * `POINTER_DOCS` below for the full reasoning and the option that was rejected.
 *
 * ONE DIRECTION FOR THE PROSE DOCS, DELIBERATELY: those are checked for every ci.yml gate being
 * represented, not the converse. `CONTRIBUTING.md` §3 also documents `emit-dtcg.ts`/`emit-figma.ts` as
 * local-only commands with no matching `ci.yml` step — that is fine on purpose (they are covered
 * transitively by `regen.ts`, which the docs also note) and is not the defect #610/#613 exist to catch.
 * Extending the PROSE check to the reverse direction was considered and left out — it is a different
 * question with a different false-positive shape, not a smaller version of this one.
 *
 * ── THE THIRD AND FOURTH ARMS: ci.yml IS NO LONGER AN UNCHECKED ORACLE (#789) ────────────────────
 *
 * Everything above compares documents against `ci.yml` and therefore takes `ci.yml` as ground truth.
 * That leaves one class this file could never see: a gate MISSING FROM `ci.yml`. All four artifacts
 * would agree — perfectly, and about a gate that runs nowhere — and nothing would fire. Silence, not
 * a failure, which is the `docs/34` failure mode one level up from the one this file was filed for.
 *
 * ARM 3 — `verify.ts`'s `GATES` array, compared against `ci.yml` in BOTH DIRECTIONS. That list is a
 * RUNNER, so it is not prose and gets no token tolerance: it joins on the `- name:` string verbatim,
 * and a mismatch in either direction fails. Why both directions are right here when they are not right
 * for the prose docs: a runner that runs something CI does not is as wrong as one that skips something
 * CI runs — its whole claim is "this is what CI will do to your PR". The prose docs make a weaker
 * promise (a checklist may mention a local-only command), so they keep the weaker check.
 *
 * The point of the arm is that it makes the disagreement SYMMETRIC. `ci.yml` and `verify.ts` are
 * authored separately by hand, and either one going short now fails. Adding a gate is a five-file edit
 * as a result — the `schema/payload-manifest.json` reasoning: the friction is the feature.
 *
 * ARM 4 — THE ORPHAN CASE, which no comparison of lists can reach, because five copies of a list
 * cannot see something absent from all five. A `lint-*` file that exists in the repo and is named in
 * NOTHING is invisible to arms 1-3 by construction. So this arm reads the FILESYSTEM (via
 * `git ls-files`) and asks `ci.yml` about each file it finds — two readers, neither derived from the
 * other. Implementation lives in `verify.ts` beside the list it complements; this file drives it so it
 * runs in CI rather than only when a human types `verify`.
 *
 * ARM 5 — THE ARGUMENTS (#1919). Arm 3 joins on the name and stopped there, so dropping a flag such as
 * `--check-badges` from one file left both runs under one name and this gate green. Every joined pair
 * with a command is now compared word for word; the rules (what counts as the invocation, the one
 * normalization, what is refused, and the both-files drop it cannot see) sit beside `runnerArgvDiff`.
 *
 * ARM 6 — A RETIRED GATE (UI redesign S8.3). Arms 1-5 compare what CI runs against the docs; a line for a
 * gate that was DELETED names no step, so all five pass over it. `RETIRED_GATES` is a literal register of
 * deleted gates' tokens, and none may appear in `ci.yml`, `verify.ts` or the two checklist regions.
 *
 * ARM 7 — THE SHARDS (#3216). Since #3216 `verify.ts` runs the chrome suite in CI's shards, side by side. Arm 5
 * holds the command, and the command is the same in every shard; which shards run is the job's matrix in `ci.yml`
 * and the gate's `shards.ids` in `verify.ts`. `shardMapProblems` (in `verify.ts`, beside the list it checks) holds
 * the two to each other and to the shard map, so a shard dropped from or doubled in either fails here by name.
 *
 * ARM 12 — THE PLUGIN SHIM SHARDS (#3039). The plugin's shim tests run in `ci.yml`'s `plugin-shim` job, one job per shard.
 * `pluginShardGaps` holds the job's matrix to the shards `apps/plugin/suites.json` declares and its step to passing
 * `SUITE_SHARD`; which suite is in which shard is `run-suites.ts`'s check over the directory, in every shard.
 *
 * ARM 9 — A TIME LIMIT ON EVERY STEP THAT CAN HANG (#3044). A CI run sat 74 minutes in the chrome suite's
 * `Shape (S7)` with no output, and its step had no `timeout-minutes`, so it would have held the job for GitHub's six
 * hours. `STEP_TIME_LIMITS` is a literal register of the steps that must carry one, read from the parsed tree
 * (`parseYamlSubset`), so a limit dropped from `ci.yml` fails here by name. The register is authored here and never
 * derived from `ci.yml`, or a step that lost its limit would leave the register with it (`docs/34` shape 1).
 *
 * ARM 13 — THE CHECKOUT (#6152). Every job checks out through one definition, tried twice, and `continue-on-error` sits on
 * the first try and on no other action; every job but `gates` then asks whether its merge group is still queued. The
 * rules sit beside `checkoutGaps`.
 *
 * ARM 10 — NO GATE STEP THAT CANNOT FAIL (#3881). Arms 1-5 hold a step's `run:` to the docs and `verify.ts`, and
 * refuse `|| true` inside it. Two step keys neuter a gate the same way and live outside `run:`:
 * `continue-on-error: true` (GitHub then reports the step's own conclusion as `success`, #888) and a step-level
 * `if:` (`if: false` never runs it). With either, the gate stays listed, documented and run by `verify.ts`, and CI is
 * green whatever it says. So, from the parsed tree: no step with a `run:` carries `continue-on-error` other than a
 * literal `false`, or any `if:`; and no job holding such a step carries `continue-on-error` other than `false`. A
 * job-level `if:` is not this arm's: `all-gates.sh` fails a skipped job by name unless the docs-only exemption
 * (arm above, `exemptionGaps`) lists it. Today the rule holds at zero; a step that genuinely needs either key is
 * #888's route, a separate non-required job, and an allowlist for it would be added here in that PR.
 * A third key neuters a step the same way (#4201 item 1): `shell:` names the program the `run:` text is handed to,
 * so `shell: true {0}` runs `true <script>` and always passes. A gate step's shell, and a job's or the workflow's
 * `defaults.run.shell`, is sound only absent or exactly `bash` or `sh`.
 *
 * WHY IMPORTING `verify.ts` IS SAFE: it runs its gates only under a main-module guard, so importing
 * `GATES` costs nothing. It does run its own self-checks at import time, which is deliberate — this
 * gate then fails if the runner's checks are broken, rather than reporting on a list produced by a
 * runner that cannot see its own defects.
 *
 * Dependency-free per repo convention: a hand-rolled parser for `ci.yml`'s flat `- name: ... run: ...`
 * step structure, not a YAML library — see `lint-us-english.ts`/`lint-skills.ts` for the same choice.
 *
 * ── THE PRECONDITION: ci.yml PARSES AT ALL (#1213) ───────────────────────────────────────────────────
 *
 * That scrape cannot tell a workflow GitHub will run from one it refuses: #1205 shipped an unquoted `: `
 * in a step name, the scrape matched it, and CI dispatched nothing — local-green, CI-dead, and a MISSING
 * check rather than a red one. So before anything is scraped, `parseYamlSubset` parses the file strictly
 * and the gate fails on anything outside the subset it understands. Its tree then checks the scrape:
 * both must name the same steps in the same order. A missing check-run can have other causes that no
 * tree property shows — #1222's was an unmergeable PR, for which GitHub computes no merge ref and so
 * starts no run — so an absent `gates` check still means: read `mergeable_state` before the workflow.
 * The file's structure (a few jobs, each one flat `steps:` list, no nesting inside a step beyond
 * `run:`/`with:`/`env:`) is simple enough that this is low-risk. The scrape reads every job's steps in file
 * order, so a step two jobs share (a build, the Chromium install) is read once per job.
 *
 * ── THE AGGREGATOR: `gates` WAITS FOR EVERY JOB (Q503 A) ────────────────────────────────────────────
 *
 * Since Q503 A the gates run as parallel jobs, and the merge rule reads ONE check, `gates`, the job that
 * waits for the rest. A job left out of its `needs` still runs, still shows red, and blocks nothing: every
 * arm above stays green, because the step is in ci.yml either way. So `aggregatorGaps` reads the parsed
 * tree and fails unless `gates` needs exactly every other job, runs `if: always()` (a job whose `needs`
 * failed is otherwise SKIPPED, and a required check reading `skipped` passes), and runs the script that
 * turns any result but `success` into a failure.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GATES, SHARD_MAPS, orphanGateFiles, shardMapProblems, trackedGateFiles } from '../../verify.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');

const CI_PATH = resolve(repo, '.github/workflows/ci.yml');

export type DocRegion = { label: string; path: string; section: string; start: RegExp; end: RegExp };

/**
 * The two checklist documents, each scoped to THE REGION THAT CARRIES THE PROMISE (#704).
 *
 * THE MEMBERSHIP RULE, declared rather than left to judgment — the same discipline
 * `lint-layout-claims.ts` applies to its layout regions, and for the same reason: an undeclared region
 * is the one that drifts next. **A region is a gate promise when it is the passage a contributor is
 * told to run before pushing.** Not "wherever the document mentions a gate" — `CLAUDE.md` discusses
 * `lint-us-english.ts` in its Naming-conventions section and `regen.ts` in principle 5, and neither
 * passage promises to be complete. Principle 4 does. That is the difference the file-wide search could
 * not see.
 *
 * `end` is matched against the lines AFTER `start`, so a region runs to the next sibling heading. Each
 * boundary is anchored on a structural marker (a numbered principle, an `##` heading) rather than on
 * prose, so reordering sentences inside a region cannot move its edges. If a boundary regex ever stops
 * matching, the region reads EMPTY — which fails loudly via the region floor below rather than passing
 * over nothing, the failure mode this whole file is about.
 */
// CLAUDE.md left this list in #5397 L2 (owner decision, 2026-12-14): it is read on every turn of every lane, so it no
// longer restates the gate list. It is a signpost now, held to the README's pointer contract (`POINTER_DOCS`).
const GATE_REGIONS: DocRegion[] = [
  {
    label: 'CONTRIBUTING.md §3 (The gates)',
    path: resolve(repo, 'CONTRIBUTING.md'),
    section: '§3',
    start: /^## 3\. The gates\b/,
    end: /^## \d+\./,
  },
  {
    label: '.github/pull_request_template.md §Gates',
    path: resolve(repo, '.github/pull_request_template.md'),
    section: '§Gates',
    start: /^## Gates\b/,
    end: /^## /,
  },
];

// The root `README.md` is DELIBERATELY not in GATE_REGIONS above, and this is what it gets instead.
//
// The three docs above are checklists — someone reads them to learn what to run, so a checklist
// shorter than `ci.yml` actively misleads, which is the #601/#602 defect. The README is not a
// checklist: it states outright that it "points, it doesn't restate", and it carries a categorical
// summary of the gates on purpose. Requiring it to enumerate all ~21 steps would make it a second
// copy of CONTRIBUTING §3 — a fourth place to drift, added by a gate whose entire purpose is to stop
// drift. The summary's failure mode is different from a checklist's, and needs a different check.
//
// So the README is held to a WEAKER but still structural contract: whatever it summarizes, it must
// name the two places that hold the real list. What this gates is the POINTER, not the summary — and
// the distinction is the whole point, so read it literally rather than as an understatement. A
// summary that goes stale still passes. A summary gutted from five categories to one still passes,
// with both pointers intact (verified by mutation in review of #646). This check cannot detect that,
// and is not trying to: a stale summary beside a live pointer still routes the reader to the
// authority, which is what the README is for. What no future edit can do is SEVER that path. Before
// this landed the README listed 4 gates against CI's 21 AND named only one of the two authorities:
// `CONTRIBUTING.md` twice (the banner and the next-steps list), `.github/workflows/ci.yml` not at
// all — so this check would have failed on 1 of the 2 pointers, measured by running it against the
// pre-PR README. A weakened signpost, then, not a dead end: one route to the real list survived. One
// severed pointer of two is still the hole this closes; the drift above it is deliberately not
// gated, because gating it would mean demanding enumeration, which is the outcome rejected above.
//
// This is the more conservative of the two options considered; the other was to leave the README out
// entirely with a comment recording the omission as a decision. That records the reasoning but gates
// nothing, and the README had already drifted once. Open to reviewer override.
//
// CLAUDE.md joined it in #5397 L2: it names `npm run verify` and points at CONTRIBUTING.md §3 and ci.yml for the list,
// and is held to the same two pointers, so a trim can never cut the route from it to the real list.
const POINTER_DOCS = [
  { label: 'README.md', path: resolve(repo, 'README.md') },
  { label: 'CLAUDE.md', path: resolve(repo, 'CLAUDE.md') },
];

// TWO one-token sets, not one two-token set — and that is a claim about the README's promise, not a
// workaround for the co-occurrence rule (#728). "Name both authorities" is satisfied by naming them in
// two different places; the banner points at `CONTRIBUTING.md` (line 13) and the gates summary points
// at `ci.yml` (line 61), 48 lines apart, and both are correct. Demanding one line would be a new
// requirement on the README's prose that nothing has argued for. A *command*, by contrast, is one
// thing: its script and its workspace belong together. Same predicate, different data.
const REQUIRED_POINTERS = ['.github/workflows/ci.yml', 'CONTRIBUTING.md'];

/** Which authorities the README fails to name. Each pointer is its own ONE-token query through
 *  `missingTokens` — the shipped predicate, not a copy — which is what lets the two pointers sit on
 *  different lines while a single command's tokens may not. */
export const lostPointersIn = (lines: string[]): string[] =>
  REQUIRED_POINTERS.filter((p) => missingTokens(lines, [p]).length > 0);

// See the file header's SCOPE note — this is the one exclusion that can't be inferred from shape
// alone, because its `run:` genuinely contains an `npx tsx` invocation.
const NOT_A_DISTINCT_GATE = new Set<string>(['Drift gate still covers the full artifact set']);

/**
 * ARM 3's scope: which `ci.yml` steps `verify.ts` must carry, by `- name:`.
 *
 * EVERY step with a `run:` is in scope — including the two the prose arms skip by shape (the inline
 * `node:`-builtin grep, and the drift-coverage meta-check). A runner has to run them; `verify.ts`
 * implements both as `derive` gates, reading a file and an earlier gate's captured output rather than
 * shelling out. That is a stronger scope than the prose arms use, and it is the right one for exactly
 * the reason arm 3 is bidirectional: this list's promise is "everything CI does".
 *
 * The exceptions, declared by NAME rather than inferred, because a shape rule ("exclude anything
 * without a gate token") would silently widen the day someone adds another non-asserting step:
 *
 *   - `npm ci` installs and asserts nothing.
 *   - The Chromium install for the browser gates, and the step that resolves the Playwright version its
 *     cache is keyed on (#2323). They install and assert nothing either; `verify.ts` stands in for the
 *     browser with `chromiumPrecondition`, as it did when the install sat inside the gate steps.
 *   - The runner's own `--list` step. `verify.ts` must not carry a gate that runs `verify.ts`: it
 *     already runs those self-checks at import, in-process, before its first gate — so the row would
 *     re-run them in a subprocess and report the result of asking itself. `docs/34` shape 2 in
 *     miniature. The CI step exists precisely because CI is the one place that ISN'T the runner.
 */
const NOT_A_RUNNABLE_GATE = new Set<string>([
  'Install workspace deps',
  'Resolve the Playwright version (#2323)',
  'Install Chromium for the browser gates (#2323)',
  'Install valgrind and QuickJS for the open-speed gate (#5041)',
  "The gate runner's list and order are sound",
  // Q503 A: the `gates` job's one step. It reads the other jobs' results, asserts nothing about the tree,
  // and has no meaning outside CI — `verify.ts` runs every gate itself and reports each one.
  'Every gate job succeeded',
  // #3698 R4: it decides whether a browser job does its work, from the event and the diff, in each of those jobs and in
  // `gates` (#4108), and has no meaning outside CI. Its test is a gate (`test-docs-only.sh`), and `exemptionGaps` holds the jobs it
  // can exempt.
  'Decide the docs-only exemption (#3698 R4)',
  // #6152: the pause between a failed checkout and its one retry, and the step that ends the jobs of a merge group that
  // has left the queue. Both act on the run, not the tree. The second one's test is a gate (`test-queue-exit.sh`), and
  // `checkoutGaps` (arm 13) holds where both sit.
  'Clear a failed checkout and wait (#6152)',
  'This merge group is still in the queue (#6152)',
]);

/** `ci.yml` steps arm 3 requires `verify.ts` to carry: everything with a `run:`, minus the named
 *  install steps. */
export const runnableCiSteps = (steps: Step[]): Step[] =>
  steps.filter((s) => s.run.trim() && !NOT_A_RUNNABLE_GATE.has(s.name));

/**
 * ARM 3, BOTH DIRECTIONS. Exact-string join on the `- name:`, no token tolerance — see the header for
 * why a runner gets a stricter contract than prose. Returns the two disagreements separately, because
 * they have different fixes and a message that merged them would say "these lists differ" and leave
 * the reader to work out which way.
 */
export const runnerListDiff = (steps: Step[], gateSteps: string[]): { unrun: string[]; extra: string[] } => {
  const inRunner = new Set(gateSteps);
  const inCi = new Set(runnableCiSteps(steps).map((s) => s.name));
  return {
    unrun: [...inCi].filter((n) => !inRunner.has(n)),
    extra: [...inRunner].filter((n) => !inCi.has(n)),
  };
};

export type Step = { name: string; run: string };

/**
 * ARM 5 (#1919): THE ARGUMENTS, not just the name. Arm 3 pairs a `verify.ts` row with a `ci.yml` step by
 * `- name:` and stops there, so a step's flags were compared nowhere. Measured on the mode-audit step:
 * dropping `--check-badges` from `ci.yml` alone left this gate exiting 0 — CI and a local
 * `npm run verify` ran different gates under one name, and nothing said so.
 *
 * So every joined pair whose runner row has a `cmd` is compared ARGUMENT FOR ARGUMENT: `ci.yml`'s
 * invocation line, split into words, against the row's argv. Both sides are authored by hand in
 * different files and neither is derived from the other; the one thing they share is `canonicalArgv`
 * below, which is why its self-checks pin it to LITERAL arrays rather than to its own output on the
 * other side (`docs/34`, shape 11 — a lens both sides go through can hide a difference from both).
 *
 * WHAT COUNTS AS THE INVOCATION, AND WHAT ELSE A STEP MAY HOLD. A line of the step's `run:` that
 * STARTS with `npm run `, `npx … tsx`, `sh ` or `bash ` — the forms `verify.ts` builds argv in — is the
 * invocation, and a step must yield EXACTLY ONE: zero or two is a finding, because the row runs one
 * command and there is then nothing unambiguous to pair it with. EVERY OTHER LINE is refused unless it
 * is blank, a `#` comment, or on `SETUP_LINES` — a short list, written by hand, of setup `verify.ts`
 * replaces rather than runs (today only the Playwright download, which `chromiumPrecondition` stands in
 * for). The review of #1933 is why the rule is a list and not a shape: when non-invocation lines were
 * simply skipped, a second command under the audit step — `node …/extra-gate.mjs`, `npx playwright
 * test`, `bash tools/…`, `npm test -w …`, `npm run-script …`, or `set +e` … `true` wrapped around the
 * real command — left this arm green (`docs/34`, shape 15: the walk excluded the hard cases). It also
 * makes an inline env prefix (`FOO=1 npx tsx x.ts`) or an `export FOO=1` line loud rather than
 * ignored. Adding to `SETUP_LINES` is a deliberate act; widening it into a pattern is the hole again.
 *
 * WHAT IS REFUSED rather than guessed at: an invocation line carrying a quote, `$`, a backslash, a
 * backtick or a shell operator (`| & ; < > ( )`). This is a word split, not a shell, and the safe
 * direction for a parser here is the one `parseYamlSubset` takes — a false refusal is a loud local
 * failure asking for a plainer step; a false acceptance is a silent difference.
 *
 * WHAT IS NORMALIZED, and only this: `npm run`'s workspace flag. `-w X`, `--workspace X` and
 * `--workspace=X`, before or after the script name, are one instruction, and `CONTRIBUTING.md` writes the
 * script-first order. Everything else compares as a literal word — the `--` separator included, because
 * `npm run s --flag` hands `--flag` to npm and `npm run s -- --flag` hands it to the script; the
 * `tsx@4` pin included, because a different major is a different parser.
 *
 * WHAT IS NOT COMPARED: environment set OUTSIDE `run:`. A step's `env:` map, and the variables
 * Actions sets on its own (`GITHUB_EVENT_NAME`, `GITHUB_BASE_REF`), are not arguments, and `verify.ts`
 * sets its own (`CI`, `FORCE_COLOR`). An `env:` map passes this arm unexamined, and a gate whose behavior
 * depends on one is outside this arm. One step has one: the chrome suite's `CHROME_SHARD` (#2898), which picks the
 * part of the suite a CI shard runs, so the command stays the one `verify.ts` runs whole; what the shards ran
 * together is held by `test:chrome-shards`, not here. Environment set INSIDE
 * `run:` (a prefix or an `export` line) is refused by the line rule above.
 *
 * WHAT IT CANNOT SEE (#1919's R6): a flag dropped from BOTH files. The two copies then agree, and this
 * is a parity check. The two checklists do name the flag (`audit:modes -- --check-badges` in
 * both), but holding the prose to "every flag named beside a gate is on the CI step" needs a rule for
 * which mention is the gate's run line — `CONTRIBUTING.md` §3 also documents `token-contract.ts
 * --accept`. The owner's decision (#1933): leave it to review. The failure message below tells anyone
 * dropping a flag to check the checklists; nothing here enforces it.
 */
export class ArgvRefusal extends Error {}

const INVOCATION_START = /^(?:npm\s+run\s|npx\s+(?:--yes\s+|-y\s+)?tsx(?:@\S+)?\s|(?:ba)?sh\s)/;
const UNSPLITTABLE = /["'`$\\|&;<>()]/;

/** Setup lines a step paired with a runner COMMAND may carry besides its one invocation, verbatim
 *  after trimming. `verify.ts` replaces each with a precondition rather than running it. A hand-written
 *  list on purpose — see ARM 5 above. */
export const SETUP_LINES = new Set<string>(['npx playwright install --with-deps chromium']);

/** The invocation lines of one step's `run:` text, each split into words. Throws `ArgvRefusal` on an
 *  invocation line the word split cannot represent honestly, and on any line that is neither an
 *  invocation, blank, a comment, nor on `SETUP_LINES`. */
export const ciInvocationsOf = (run: string): string[][] => {
  const out: string[][] = [];
  for (const raw of run.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || SETUP_LINES.has(line)) continue;
    if (!INVOCATION_START.test(line)) throw new ArgvRefusal(`a line that is neither the step's command nor allow-listed setup (SETUP_LINES): ${line}`);
    if (UNSPLITTABLE.test(line)) throw new ArgvRefusal(`an invocation with shell syntax this word split does not model: ${line}`);
    out.push(line.split(/\s+/));
  }
  return out;
};

/** One spelling per command. Only `npm run`'s workspace flag moves — see ARM 5 above for why nothing
 *  else does. */
export const canonicalArgv = (argv: string[]): string[] => {
  if (argv[0] !== 'npm' || argv[1] !== 'run') return [...argv];
  const rest = argv.slice(2);
  const sep = rest.indexOf('--');
  const before = sep < 0 ? rest : rest.slice(0, sep);
  const after = sep < 0 ? [] : rest.slice(sep);
  const workspaces: string[] = [];
  const others: string[] = [];
  for (let i = 0; i < before.length; i++) {
    const t = before[i];
    if ((t === '-w' || t === '--workspace') && i + 1 < before.length) { workspaces.push('-w', before[++i]); continue; }
    if (t.startsWith('--workspace=')) { workspaces.push('-w', t.slice('--workspace='.length)); continue; }
    others.push(t);
  }
  return ['npm', 'run', ...workspaces, ...others, ...after];
};

export type ArgvFinding = { step: string; problem: string };

/** ARM 5. For every runner row with a `cmd`, the `ci.yml` step of the same name must run the same
 *  argv. Rows without a `cmd` (`derive` gates) are skipped — they run no command to compare. A row
 *  whose step is missing is arm 3's finding, not this one's, so it is skipped here too.
 *
 *  Returns `checked` beside the findings: every step that REACHED A VERDICT here, agreeing or not.
 *  The real run asserts it equals the set of command rows, so a row skipped by either `continue` below
 *  — or by any skip added later — fails by name instead of shrinking the comparison while the summary
 *  still counts the input (#1933's review: `docs/34`, shapes 14 and 21). */
export const runnerArgvDiff = (
  steps: Step[],
  gates: { ciStep: string; cmd?: string[] }[],
): { findings: ArgvFinding[]; checked: string[] } => {
  const byName = new Map(steps.map((s) => [s.name, s]));
  const findings: ArgvFinding[] = [];
  const checked: string[] = [];
  for (const g of gates) {
    if (!g.cmd) continue;
    const step = byName.get(g.ciStep);
    if (!step) continue;
    checked.push(g.ciStep);
    let inv: string[][];
    try { inv = ciInvocationsOf(step.run); } catch (e) {
      findings.push({ step: g.ciStep, problem: (e as Error).message });
      continue;
    }
    if (inv.length !== 1) {
      findings.push({ step: g.ciStep, problem: `ci.yml's step has ${inv.length} invocation line(s) (npm run / npx tsx / sh / bash at the start of a line) — expected exactly 1 to pair with verify.ts's \`${g.cmd.join(' ')}\`` });
      continue;
    }
    const ci = canonicalArgv(inv[0]);
    const local = canonicalArgv(g.cmd);
    if (JSON.stringify(ci) === JSON.stringify(local)) continue;
    const onlyCi = ci.filter((t) => !local.includes(t));
    const onlyLocal = local.filter((t) => !ci.includes(t));
    const delta = [
      onlyCi.length ? `only in ci.yml: ${onlyCi.join(' ')}` : '',
      onlyLocal.length ? `only in verify.ts: ${onlyLocal.join(' ')}` : '',
    ].filter(Boolean).join('; ') || 'same words, different order or count';
    findings.push({ step: g.ciStep, problem: `ci.yml runs \`${ci.join(' ')}\`, verify.ts runs \`${local.join(' ')}\` (${delta})` });
  }
  return { findings, checked };
};

/** The job the merge rule reads (Q503 A), and the script its one step runs. */
export const AGGREGATOR_JOB = 'gates';
export const AGGREGATOR_SCRIPT = '.github/scripts/all-gates.sh';

/** #3727 — THE TEST FILES. `apps/plugin` and `apps/studio` list their test files by hand, each script an `&&` chain
 *  (`test`, `test:verdict`, …). A merge that drops one entry leaves that file unrun with every gate green: nothing read
 *  the scripts against the files on disk. This does. The EXPECTED side is the directory listing (every `test-*.ts` and
 *  `test-*.mjs` at the workspace root), never the scripts; the ACTUAL side is the files named by a `npx tsx <file>` or
 *  `node <file>` entry of a script that `ci.yml` runs for that workspace (`npm run -w <name> <script>` on one line). So a
 *  file dropped from `test`, or a script CI stopped running, fails by file name.
 *  A `test-*` file that is a shared HELPER, imported by the suites and never run alone, is named in `TEST_HELPERS` with
 *  why. A helper must still be imported by a file that runs, and must not itself be run, so the list cannot hide a test.
 *  Returns one problem per file; empty when sound. */
export const TEST_WORKSPACES = ['apps/plugin', 'apps/studio'] as const;
export const TEST_HELPERS: Record<string, Record<string, string>> = {
  'apps/plugin': {},
  'apps/studio': {
    'test-bounded.mjs': 'bounded input for the browser suites (#2550)',
    'test-bundle-freshness.mjs': 'the browser suites refuse a stale bundle (#2037)',
    'test-hooks.mjs': 'the `data-p3` hook guard the browser suites and build share (F1)',
    'test-unpack.mjs': 'the ZIP unpacker the browser suites and test-zip.ts read a download with (#4303)',
    'test-web-fonts-stub.mjs': 'the Google Fonts stand-in the browser suites route (#3138)',
  },
};
export const isTestFile = (f: string): boolean => /^test-[^/]+\.(?:ts|mjs)$/.test(f);
/** The files a script body runs: each `npx tsx <file>` or `node <file>` entry of its `&&` chain. An entry that runs
 *  the suite runner (`run-suites.ts`, #1066) runs the suites its workspace's `suites.json` lists, so `expand` maps
 *  that entry to them; every other entry is itself. */
export const filesRunBy = (body: string, expand: (f: string) => string[] = (f) => [f]): string[] =>
  body.split('&&').map((e) => /^\s*(?:npx\s+tsx|node)\s+(\S+\.(?:ts|mjs))\b/.exec(e)?.[1]).filter((f): f is string => !!f).flatMap(expand);
/** The suites `run-suites.ts` runs for a workspace: the `suites[].file` of its `suites.json`, never its `elsewhere`, and
 *  one for each file in `suites/` beside it (#6148), given here as `records`. */
export const RUNNER = /(?:^|\/)run-suites\.ts$/;
export const suitesRunByRunner = (suitesJson: string, records: string[] = []): string[] =>
  [...((JSON.parse(suitesJson) as { suites?: { file: string }[] }).suites ?? []).map((s) => s.file), ...records.filter((r) => r.endsWith('.json')).map((r) => r.replace(/\.json$/, '.ts'))];
/** The scripts `ci.yml` runs for a workspace, by its package name: `npm run -w <name> <script>` at the start of a line. */
export const ciScriptsFor = (ciText: string, wsName: string): string[] => {
  const out: string[] = [];
  const esc = wsName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of ciText.matchAll(new RegExp(`^\\s*(?:run:\\s*)?npm run -w ${esc} (\\S+)\\s*$`, 'gm'))) if (!out.includes(m[1])) out.push(m[1]);
  return out;
};
export const unrunTestFiles = (
  onDisk: string[], scripts: Record<string, string>, ciScripts: string[], helpers: Record<string, string>,
  importsOf: (f: string) => string, expand: (f: string) => string[] = (f) => [f],
): string[] => {
  const problems: string[] = [];
  const run = new Set(ciScripts.flatMap((sc) => (scripts[sc] === undefined ? [] : filesRunBy(scripts[sc], expand))));
  for (const f of onDisk.filter(isTestFile)) {
    if (f in helpers) {
      if (run.has(f)) problems.push(`${f} is listed in TEST_HELPERS but a script CI runs runs it — remove the stale helper entry`);
      else if (![...run].some((r) => importsOf(r).includes(`./${f}`))) problems.push(`${f} is listed in TEST_HELPERS but no test CI runs imports it, so it is a test that runs nowhere`);
      continue;
    }
    if (!run.has(f)) problems.push(`${f} runs in no script CI runs (${ciScripts.join(', ') || 'none'}) — a test dropped from its script, or a new one never added`);
  }
  for (const h of Object.keys(helpers)) if (!onDisk.includes(h)) problems.push(`TEST_HELPERS names ${h}, which is not on disk`);
  return problems;
};

/** Q503 A — what is wrong with the aggregator in a parsed workflow: `gates` must exist, need exactly every
 *  other job, run `if: always()`, and run `AGGREGATOR_SCRIPT`. Empty when it is sound. Reads the TREE from
 *  `parseYamlSubset`, never the scrape, so a job is a job by YAML's reading and not by a regex's. */
export const aggregatorGaps = (tree: YamlValue): string[] => {
  const jobs = (tree as { jobs?: Record<string, { needs?: YamlValue; if?: YamlValue; steps?: { run?: YamlValue }[] }> }).jobs ?? {};
  const agg = jobs[AGGREGATOR_JOB];
  if (!agg) return [`no \`${AGGREGATOR_JOB}\` job — the merge rule reads the check named \`${AGGREGATOR_JOB}\`, so nothing would gate the merge`];
  const problems: string[] = [];
  const others = Object.keys(jobs).filter((j) => j !== AGGREGATOR_JOB);
  const needs = Array.isArray(agg.needs) ? agg.needs : typeof agg.needs === 'string' ? [agg.needs] : [];
  for (const j of others) if (!needs.includes(j)) problems.push(`\`${AGGREGATOR_JOB}\` does not need \`${j}\` — that job can fail and the merge rule still reads green`);
  for (const n of needs) if (typeof n !== 'string' || !others.includes(n)) problems.push(`\`${AGGREGATOR_JOB}\` needs \`${String(n)}\`, which is not a job in this file`);
  if (!others.length) problems.push(`\`${AGGREGATOR_JOB}\` is the only job — there is nothing for it to wait on`);
  if (typeof agg.if !== 'string' || !/^\$\{\{\s*always\(\)\s*\}\}$/.test(agg.if.trim())) {
    problems.push(`\`${AGGREGATOR_JOB}\` does not run \`if: \${{ always() }}\` — when a job it needs fails it is SKIPPED, and a required check reading \`skipped\` passes`);
  }
  if (!(agg.steps ?? []).some((st) => typeof st.run === 'string' && st.run.trim() === `bash ${AGGREGATOR_SCRIPT}`)) {
    problems.push(`\`${AGGREGATOR_JOB}\` does not run \`bash ${AGGREGATOR_SCRIPT}\`, the step that fails on any result but \`success\``);
  }
  return problems;
};

/** #3698 R1 — THE FOLD BOT'S SHAPE (`.github/workflows/fold.yml`). Read as text, not parsed: the file is not `ci.yml`
 *  and runs no gate. What must hold, each a way the bot would fail quietly or do harm:
 *   · it runs `fold.ts --dry-run` and then `fold.ts`, the documented sequence (CONTRIBUTING §2);
 *   · it pushes and opens the PR with `secrets.FOLD_TOKEN`, never `GITHUB_TOKEN`/`github.token`: a PR opened with the
 *     default token starts no CI, so the fold PR would never get `gates`;
 *   · it fails by name when that secret is unset, instead of opening such a PR;
 *   · it refuses while a `fold/` PR is open (one fold at a time);
 *   · it starts on its schedule and by hand, and on nothing else: a fork can start neither, so neither can reach the token;
 *   · only the steps that need the token get it, never the checkout or a step that runs an install script;
 *   · it runs once a day, off the hour and at night in US Central time (#5986, owner decision 2026-12-23);
 *   · it merges nothing: no `gh pr merge`, no auto-merge.
 *  Empty when sound. What its steps DO is `foldBotRuns`, below. */
export const FOLD_WORKFLOW = '.github/workflows/fold.yml';
export const foldWorkflowGaps = (text: string): string[] => {
  const problems: string[] = [];
  const code = text.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  if (!/\bfold\.ts --dry-run\b/.test(code)) problems.push('it never runs `fold.ts --dry-run`, the plan the PR body carries');
  if (!/\bfold\.ts\s*$/m.test(code)) problems.push('it never runs `fold.ts` itself');
  if (/GITHUB_TOKEN|github\.token/.test(code)) problems.push('it names GITHUB_TOKEN/github.token; a PR opened with the default token starts no CI, so use secrets.FOLD_TOKEN only');
  if ((code.match(/secrets\.FOLD_TOKEN/g) ?? []).length !== 3) problems.push('secrets.FOLD_TOKEN is not used exactly three times, for the token check, the open-fold check and the push');
  // Each refusal must exit 1 inside ITS OWN step: the match stops at the next `- name:`/`- uses:`, so a refusal turned to
  // `exit 0` cannot borrow a later step's `exit 1` (review of #3749).
  if (!/if \[ -z "\$FOLD_TOKEN" \]; then(?:(?!\n\s*- (?:name|uses):)[\s\S])*?\bexit 1\b/.test(code)) problems.push('it does not fail by name when FOLD_TOKEN is unset');
  if (!/startswith\("fold\/"\)(?:(?!\n\s*- (?:name|uses):)[\s\S])*?\bexit 1\b/.test(code)) problems.push('it does not refuse while a fold/ PR is already open');
  if (/gh pr merge|--auto\b|enable-auto-merge/.test(code)) problems.push('it merges or enables auto-merge; the fold PR must pass review and gates like any other');
  // Every `gh` command it may run, so a merge through `gh api` is refused too (review of #6277).
  const gh = [...code.matchAll(/\bgh ([a-z][\w-]*(?: [a-z][\w-]*)?)/g)].map((m) => m[1]).filter((c) => !['pr list', 'pr create', 'auth setup-git'].includes(c));
  if (gh.length) problems.push(`it runs \`gh ${gh.join('`, `gh ')}\`; the bot lists, pushes and opens, and nothing else`);
  if (!/^\s*workflow_dispatch:/m.test(code)) problems.push('it cannot be run by hand (no workflow_dispatch)');
  const wf = parseYamlSubset(text) as any;
  const triggers = Object.keys(wf.on ?? {}).sort().join(', ');
  if (triggers !== 'schedule, workflow_dispatch') problems.push(`it is started by ${triggers || 'nothing'}, not by schedule and workflow_dispatch alone`);
  const steps = (wf.jobs?.fold?.steps ?? []) as { name?: string; uses?: string; with?: Record<string, unknown> }[];
  const holds = steps.filter((s) => JSON.stringify(s).includes('secrets.')).map((s) => s.name ?? s.uses ?? '?');
  if (holds.join(', ') !== 'The fold token is set, No fold PR is already open, Push and open the PR') problems.push(`the token reaches ${holds.join(', ') || 'no step'}, not only the three steps that need it`);
  if (String(steps.find((s) => s.uses?.startsWith('actions/checkout@'))?.with?.['persist-credentials']) !== 'false') problems.push('the checkout leaves its credentials on disk (no `persist-credentials: false`), where an install script can read them');
  // Daily: one cron, every day of every month. 06:00 to 09:59 UTC is midnight to 5am in US Central time all year.
  const crons = [...code.matchAll(/^\s*- cron:\s*'([^']*)'/gm)].map((m) => m[1]);
  const at = /^(\d+) (\d+) \* \* \*$/.exec(crons[0] ?? '');
  if (crons.length !== 1 || !at) problems.push(`it does not run once a day (cron: ${crons.join(' and ') || 'none'})`);
  else if (Number(at[1]) % 30 === 0 || Number(at[2]) < 6 || Number(at[2]) > 9) problems.push(`its daily run is on the hour or half hour, or outside the night in US Central time (cron: ${crons[0]})`);
  return problems;
};

/** #5986 — WHAT THE FOLD BOT DOES WHEN IT HAS NOTHING TO OPEN, by running it. The shape above reads text, and a text can
 *  hold a refusal in the wrong branch. So each shell step a run can end in is run as Actions runs it (`bash -e`), with a
 *  stand-in `gh`, and what it exits with, says and hands the next step is compared with what is typed here. The promise: a
 *  scheduled run with no token or with a fold open says so once and is green, a run by hand is red, and the PR body fits
 *  in GitHub's 65,536 characters (the plan of 2026-12-23 was 100,751 bytes, so a push would have had no PR). */
export const foldBotRuns = (text: string): string[] => {
  const problems: string[] = [];
  if (spawnSync('jq', ['--version']).status !== 0) return ['`jq` is not installed, so the open-fold filter cannot be run — this check CANNOT RUN'];
  const steps = (((parseYamlSubset(text) as any).jobs?.fold?.steps ?? []) as { name?: string; if?: string; run?: string }[]);
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-fold-bot-'));
  const drive = (name: string, env: Record<string, string>): { status: number | null; out: string; handed: string } => {
    const run = steps.find((s) => s.name === name)?.run;
    if (!run) return { status: null, out: `there is no step named "${name}"`, handed: '' };
    const handed = join(dir, 'output');
    writeFileSync(handed, '');
    const r = spawnSync('bash', ['-e', '-c', run], { encoding: 'utf8', env: { PATH: `${dir}:${process.env.PATH}`, RUNNER_TEMP: dir, GITHUB_OUTPUT: handed, ...env } });
    return { status: r.status, out: `${r.stdout}${r.stderr}`, handed: readFileSync(handed, 'utf8').trim() };
  };
  try {
    // `gh pr list` as `gh` answers it: the asked-for fields of each PR and no others, through the step's own filter. Every
    // other command, and every `git` command, is written down in the order it ran.
    writeFileSync(join(dir, 'gh'), `#!/bin/bash
if [ "$1 $2" != "pr list" ]; then echo "gh $*" >> "$RUNNER_TEMP/ran"; exit 0; fi
[ "$FAKE_OPEN" = broken ] && exit 4
while [ $# -gt 0 ]; do case "$1" in --json) fields="$2" ;; --jq) filter="$2" ;; esac; shift; done
printf '%s' "$FAKE_OPEN" | jq --arg f "$fields" '[.[] | with_entries(select(.key as $k | $f | split(",") | index($k)))]' | jq "$filter"
`, { mode: 0o755 });
    writeFileSync(join(dir, 'git'), '#!/bin/bash\necho "git $*" >> "$RUNNER_TEMP/ran"\n', { mode: 0o755 });
    const pr = (headRefName: string, isCrossRepository: boolean) => ({ headRefName, isCrossRepository, number: 1 });
    const OURS = JSON.stringify([pr('claude/x', false), pr('fold/2026-12-24-1', false)]);
    const NONE = JSON.stringify([pr('claude/x', false), pr('manifold/x', false)]);
    const FORK = JSON.stringify([pr('fold/anything', true)]);
    const TOKEN = 'The fold token is set', OPEN = 'No fold PR is already open', BODY = 'Write the PR body';
    // [what, step, env, exit code, what it hands on, a phrase it says once ('' for silence)]
    const CASES: [string, string, Record<string, string>, number, string, string][] = [
      ['a scheduled run with no FOLD_TOKEN', TOKEN, { GITHUB_EVENT_NAME: 'schedule', FOLD_TOKEN: '' }, 0, 'ready=false', "::notice title=No release PR today::The FOLD_TOKEN secret isn't set"],
      ['a run by hand with no FOLD_TOKEN', TOKEN, { GITHUB_EVENT_NAME: 'workflow_dispatch', FOLD_TOKEN: '' }, 1, '', '::error::FOLD_TOKEN is not set'],
      ['a scheduled run with FOLD_TOKEN', TOKEN, { GITHUB_EVENT_NAME: 'schedule', FOLD_TOKEN: 'x' }, 0, 'ready=true', ''],
      ['a scheduled run with a fold PR open', OPEN, { GITHUB_EVENT_NAME: 'schedule', FAKE_OPEN: OURS }, 0, 'clear=false', '::notice title=No release PR today::A fold PR is already open'],
      ['a run by hand with a fold PR open', OPEN, { GITHUB_EVENT_NAME: 'workflow_dispatch', FAKE_OPEN: OURS }, 1, '', '::error::A fold PR is already open'],
      ['a scheduled run with no fold PR open', OPEN, { GITHUB_EVENT_NAME: 'schedule', FAKE_OPEN: NONE }, 0, 'clear=true', ''],
      ['a scheduled run while a fork has a branch named fold/', OPEN, { GITHUB_EVENT_NAME: 'schedule', FAKE_OPEN: FORK }, 0, 'clear=true', ''],
      ['a scheduled run that cannot list the PRs', OPEN, { GITHUB_EVENT_NAME: 'schedule', FAKE_OPEN: 'broken' }, 4, '', ''],
    ];
    for (const [what, step, env, status, handed, says] of CASES) {
      const r = drive(step, env);
      const lines = r.out.split('\n').filter((l) => l.trim());
      const said = says ? lines.length === 1 && lines[0].startsWith(says) : lines.length === 0;
      if (r.status !== status || r.handed !== handed || !said)
        problems.push(`${what}: exit ${r.status}, hands on "${r.handed}", says "${r.out.trim().slice(0, 160)}"; wanted exit ${status}, "${handed}", ${says ? `one line starting "${says}"` : 'nothing said'}`);
    }
    // Nothing after a step that ended the run early may run: each later step waits on the word handed on.
    const waits: [string, string][] = [[OPEN, "steps.token.outputs.ready == 'true'"], ['Plan the fold', "steps.open.outputs.clear == 'true'"], [BODY, "steps.plan.outputs.pending == 'true'"], ['Fold and commit', "steps.plan.outputs.pending == 'true'"], ['Push and open the PR', "steps.plan.outputs.pending == 'true'"]];
    for (const [name, cond] of waits) {
      const s = steps.find((x) => x.name === name);
      if (s?.if !== cond) problems.push(`the step "${name}" runs if \`${s?.if ?? '(always)'}\`, not \`${cond}\``);
    }
    // The push: the token's helper, then the branch, then the PR, and no other command.
    const pushed = drive('Push and open the PR', { BRANCH: 'fold/b', VERSION: '9.8.7' });
    const ran = existsSync(join(dir, 'ran')) ? readFileSync(join(dir, 'ran'), 'utf8').trim() : '';
    const WANT = `gh auth setup-git\ngit push -u origin fold/b\ngh pr create --base main --head fold/b --title Fold: ENGINE_VERSION 9.8.7 --body-file ${dir}/fold-body.md`;
    if (pushed.status !== 0 || ran !== WANT) problems.push(`the push ran ${JSON.stringify(ran)} (exit ${pushed.status}), not ${JSON.stringify(WANT)}`);
    // The body, over a plan longer than a PR body holds and over a short one.
    for (const [what, plan, cut] of [['a plan of 120,000 bytes', '— one entry, as the plan prints it\n'.repeat(3300), true], ['a short plan', 'one entry\n', false]] as const) {
      writeFileSync(join(dir, 'fold-plan.txt'), plan);
      const r = drive(BODY, {});
      const body = existsSync(join(dir, 'fold-body.md')) ? readFileSync(join(dir, 'fold-body.md'), 'utf8') : '';
      if (r.status !== 0 || !body.includes('one entry') || !body.trimEnd().endsWith('```') || body.length > 65536 || body.includes('cut here to fit') !== cut)
        problems.push(`the PR body for ${what}: exit ${r.status}, ${body.length} characters${body.includes('cut here to fit') ? ', says it was cut' : ''}. GitHub takes 65,536, and a cut is said`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return problems;
};

/** #3736 — THE SCRIPT TESTS. Each `test-*.sh` in `SCRIPT_TEST_DIR` tests a script a CI job runs (`all-gates.sh`,
 *  `docs-only.sh`, `install-chromium.sh`). Arm 4's orphan check matches a file's basename anywhere in `ci.yml`, comments
 *  included, so a test that a comment merely mentions passes it: `test-all-gates.sh` ran nowhere for that reason. This
 *  asks the stronger question: does some step's `run:` start a line with `bash <path>` (or `sh <path>`) for it? The list
 *  of tests is read from the directory, never authored, so a new test that is not wired fails here by file name.
 *  Returns the unrun tests' paths; empty when sound. */
export const SCRIPT_TEST_DIR = '.github/scripts';
export const unrunScriptTests = (steps: { name: string; run: string }[], tests: string[]): string[] =>
  tests.filter((t) => !steps.some((st) => st.run.split('\n').some((l) => {
    const m = /^\s*(?:ba)?sh\s+(\S+)\s*$/.exec(l);
    return !!m && m[1] === t;
  })));

/** #3698 R4, #4108 — THE DOCS-ONLY EXEMPTION'S SHAPE. On a docs-only pull request a browser job skips its steps and ends
 *  `success`, so what lets it is held here, in three parts.
 *   · THE DECISION. Each exempt job, and `gates`, has one step `DECISION_STEP` that runs `DOCS_ONLY_SCRIPT` on this
 *     event's own SHAs. An exempt job outputs what it said, and `gates` passes its own answer to `AGGREGATOR_SCRIPT`.
 *   · THE STEPS. In an exempt job every step after the decision carries `EXEMPTION_IF` exactly, and none before it does.
 *     A gate step without it would run with nothing built. In `gates` only the two steps that read the chrome shards'
 *     records may carry it. No other job may carry it at all, so the engine job can never skip a gate this way.
 *   · THE JOBS. `ci.yml` and `EXEMPT_JOBS` in `all-gates.sh` are authored separately, so they are compared in both
 *     directions, and each exempt job must be a BROWSER job (it runs `INSTALL_CHROMIUM`). No job but `gates` carries an
 *     `if:` of its own: a skipped job is never a pass.
 *  Empty when sound. */
export const DECISION_STEP = 'Decide the docs-only exemption (#3698 R4)';
export const EXEMPTION_IF = "${{ steps.docs-only.outputs.docs_only != 'true' }}";
export const EXEMPTION_OUTPUT = '${{ steps.docs-only.outputs.docs_only }}';
export const DOCS_ONLY_SCRIPT = '.github/scripts/docs-only.sh';
/** #6208: what the roll-up reads each job's result from. A typed-in `{"engine":{"result":"success"}}` passes over any failed job. */
const AGGREGATOR_NEEDS = '${{ toJSON(needs) }}';
const DECISION_ENV: Readonly<Record<string, string>> = {
  EVENT: '${{ github.event_name }}', BASE: '${{ github.event.pull_request.base.sha }}', HEAD: '${{ github.event.pull_request.head.sha }}',
};
/** The steps of `gates` that may be skipped with the browser jobs: with no shards run, there is no record to read. */
export const AGGREGATOR_EXEMPT_STEPS: readonly string[] = ["Collect every shard's record (#2898)", 'Every chrome section ran in exactly one shard (#2898)'];
const INSTALL_CHROMIUM = 'bash .github/scripts/install-chromium.sh';
export const exemptJobsOf = (script: string): string[] | undefined =>
  /^EXEMPT_JOBS="([^"]*)"$/m.exec(script)?.[1].split(/\s+/).filter(Boolean);
export const exemptionGaps = (tree: YamlValue, script: string): string[] => {
  type St = Record<string, YamlValue>;
  type Job = { if?: YamlValue; outputs?: Record<string, YamlValue>; steps?: St[] };
  const jobs = (tree as { jobs?: Record<string, Job> }).jobs ?? {};
  const problems: string[] = [];
  const listed = exemptJobsOf(script);
  if (!listed?.length) return [`\`${AGGREGATOR_SCRIPT}\` states no EXEMPT_JOBS="…" line, so the exemption's job list cannot be read`];
  const str = (v: YamlValue | undefined): string => (typeof v === 'string' ? v.trim() : '');
  const nameOf = (st: St): string => str(st.name) || str(st.uses) || '(unnamed)';
  const carries = (st: St): boolean => str(st.if) === EXEMPTION_IF;
  for (const k of listed) if (!jobs[k]) problems.push(`EXEMPT_JOBS lists \`${k}\`, which is not a job in ci.yml`);
  for (const [k, j] of Object.entries(jobs)) {
    const steps = j.steps ?? [];
    const exempt = listed.includes(k);
    if (k !== AGGREGATOR_JOB && j.if !== undefined) problems.push(`job \`${k}\` carries \`if: ${str(j.if)}\`; a job may not be skipped whole, since #4108`);
    if (!exempt && k !== AGGREGATOR_JOB) {
      for (const st of steps) if (carries(st)) problems.push(`\`${k}\` step "${nameOf(st)}" carries the docs-only \`if:\`, and \`${k}\` is not in EXEMPT_JOBS`);
      if (j.outputs && 'docs_only' in j.outputs) problems.push(`\`${k}\` outputs \`docs_only\` and is not in EXEMPT_JOBS`);
      continue;
    }
    const at = steps.findIndex((st) => st.name === DECISION_STEP);
    const d = steps[at];
    if (!d) { problems.push(`\`${k}\` has no step "${DECISION_STEP}", so nothing decides its exemption`); continue; }
    const env = (d.env ?? {}) as St;
    if (str(d.run) !== `bash ${DOCS_ONLY_SCRIPT}` || d.id !== 'docs-only' || JSON.stringify(Object.entries(env).map(([n, v]) => [n, str(v)])) !== JSON.stringify(Object.entries(DECISION_ENV)))
      problems.push(`\`${k}\`'s "${DECISION_STEP}" does not run \`bash ${DOCS_ONLY_SCRIPT}\` as \`docs-only\` on this event's own SHAs`);
    if (exempt) {
      if (str(j.outputs?.docs_only) !== EXEMPTION_OUTPUT) problems.push(`\`${k}\` does not output \`docs_only: ${EXEMPTION_OUTPUT}\`, so \`gates\` cannot see that it skipped its steps`);
      if (!steps.some((st) => str(st.run) === INSTALL_CHROMIUM)) problems.push(`\`${k}\` is in EXEMPT_JOBS and is not a browser job (it does not run \`${INSTALL_CHROMIUM}\`)`);
      if (!steps.slice(at + 1).length) problems.push(`\`${k}\` has no step after its decision, so nothing in it is a gate`);
      steps.forEach((st, i) => {
        if (i > at && !carries(st)) problems.push(`\`${k}\` step "${nameOf(st)}" comes after the docs-only decision without \`if: ${EXEMPTION_IF}\``);
        if (i <= at && carries(st)) problems.push(`\`${k}\` step "${nameOf(st)}" carries the docs-only \`if:\` before the decision is made`);
      });
    } else {
      const agg = steps.find((st) => str(st.run) === `bash ${AGGREGATOR_SCRIPT}`);
      if (str((agg?.env as St | undefined)?.DOCS_ONLY) !== EXEMPTION_OUTPUT) problems.push(`\`${k}\` does not pass its own decision to \`${AGGREGATOR_SCRIPT}\` as \`DOCS_ONLY\``);
      if (str((agg?.env as St | undefined)?.NEEDS) !== AGGREGATOR_NEEDS) problems.push(`\`${k}\` does not hand \`${AGGREGATOR_SCRIPT}\` every job's result as \`NEEDS: ${AGGREGATOR_NEEDS}\``);
      if (agg && steps.indexOf(agg) < at) problems.push(`\`${k}\` runs \`${AGGREGATOR_SCRIPT}\` before its own decision`);
      for (const st of steps) if (carries(st) && !AGGREGATOR_EXEMPT_STEPS.includes(nameOf(st))) problems.push(`\`${k}\` step "${nameOf(st)}" carries the docs-only \`if:\`, and only the steps that read the shards' records may`);
    }
  }
  return problems;
};

/** #3698 R4 — THE EXACT PINS. Node and tsx are pinned exactly, so every CI job runs one Node and one parser, and a new one
 *  arrives only as a reviewed change. Four things hold that, each read from its own file and checked here: root
 *  `package.json`'s `devDependencies.tsx` is an exact `x.y.z` (no range); `.node-version` is an exact `x.y.z`; every
 *  `actions/setup-node` step in `ci.yml` reads `node-version-file: .node-version` and names no `node-version:` of its
 *  own; and no `ci.yml` step's `run:` names a `tsx@` spec, which would fetch a tsx beside the lockfile's. Empty when
 *  sound. */
export const NODE_VERSION_FILE = '.node-version';
const EXACT = /^\d+\.\d+\.\d+$/;
export const pinGaps = (tree: YamlValue, pkgJson: string, nodeVersion: string): string[] => {
  type Step = { uses?: YamlValue; run?: YamlValue; with?: YamlValue };
  const jobs = (tree as { jobs?: Record<string, { steps?: Step[] }> }).jobs ?? {};
  const problems: string[] = [];
  let tsx: unknown;
  try { tsx = (JSON.parse(pkgJson) as { devDependencies?: Record<string, unknown> }).devDependencies?.tsx; } catch { return ['root `package.json` does not parse, so its tsx pin cannot be read']; }
  if (typeof tsx !== 'string' || !EXACT.test(tsx)) problems.push(`root \`package.json\` pins tsx as ${JSON.stringify(tsx)}, not an exact x.y.z`);
  if (!EXACT.test(nodeVersion.trim())) problems.push(`\`${NODE_VERSION_FILE}\` holds ${JSON.stringify(nodeVersion.trim())}, not an exact x.y.z`);
  let setups = 0;
  for (const [k, j] of Object.entries(jobs)) for (const st of j.steps ?? []) {
    if (typeof st.uses === 'string' && st.uses.startsWith('actions/setup-node')) {
      setups++;
      const w = (st.with && typeof st.with === 'object' ? st.with : {}) as Record<string, YamlValue>;
      if (w['node-version-file'] !== NODE_VERSION_FILE) problems.push(`\`${k}\`'s setup-node step does not read \`node-version-file: ${NODE_VERSION_FILE}\``);
      if ('node-version' in w) problems.push(`\`${k}\`'s setup-node step names its own \`node-version:\``);
    }
    if (typeof st.run === 'string' && /\btsx@/.test(st.run)) problems.push(`a \`${k}\` step runs a \`tsx@\` spec (${st.run.trim().split('\n')[0]}), which fetches a tsx beside the pinned one`);
  }
  if (!setups) problems.push('no `actions/setup-node` step found in ci.yml, so the Node pin reaches no job');
  return problems;
};

/** #5999 — THE ACTION PINS. Every `uses:` in a workflow names an action by a full commit SHA, which can't be moved as a tag
 *  can, with the release it is in a comment on the same line (`# v7.0.1`), which is what a person and Dependabot read.
 *  One action has one SHA across every workflow, so an update can't reach some jobs and miss others. `files` is each
 *  workflow's name and text; the `uses:` values come from the parsed file and the comments from its lines. An action in
 *  this repository (`./…`) has no version to pin. Empty when sound. */
export const actionPinGaps = (files: readonly { name: string; text: string }[]): string[] => {
  const problems: string[] = [];
  const shas = new Map<string, { ref: string; at: string }>();
  const usesIn = (n: YamlValue): string[] => Array.isArray(n) ? n.flatMap(usesIn) : n && typeof n === 'object'
    ? Object.entries(n as Record<string, YamlValue>).flatMap(([k, v]) => (k === 'uses' && typeof v === 'string' ? [v] : usesIn(v))) : [];
  for (const { name, text } of files) {
    for (const value of usesIn(parseYamlSubset(text)).filter((u) => !u.startsWith('./'))) {
      const at = value.indexOf('@'), action = at < 0 ? value : value.slice(0, at), ref = at < 0 ? '' : value.slice(at + 1);
      if (!/^[0-9a-f]{40}$/.test(ref)) { problems.push(`${name}: \`${value}\` is not pinned to a 40-character commit SHA`); continue; }
      const lines = text.split('\n').filter((l) => /^\s*(?:- )?uses:/.test(l) && l.includes(value));
      if (!lines.length || lines.some((l) => !/ # v\d+\.\d+\.\d+$/.test(l))) problems.push(`${name}: \`${value}\` has no \`# vX.Y.Z\` comment naming its release`);
      const repoOf = action.split('/').slice(0, 2).join('/'), seen = shas.get(repoOf);
      if (seen && seen.ref !== ref) problems.push(`${name}: ${repoOf} is pinned to ${ref.slice(0, 12)}, and to ${seen.ref.slice(0, 12)} in ${seen.at}`);
      if (!seen) shas.set(repoOf, { ref, at: name });
    }
  }
  return [...new Set(problems)];
};
/** Workflows whose `uses:` are not pinned, each with why. The owner's own list: an entry leaves when its file is pinned. */
export const UNPINNED_WORKFLOWS: Readonly<Record<string, string>> = {
};

/** #3698 R3 — THE TRIGGERS. `gates` is the check the merge rule reads, so the workflow must run on a pull request, when
 *  `main-push.yml` calls it for a push to `main` (#6147, `mainPushGaps`), and on a merge-queue group (`merge_group`, with `checks_requested`): a queue whose required check
 *  never reports holds every PR forever, and one whose workflow lost the trigger would wait on a check nothing starts.
 *  The `gates` job must also run in a merge-group run, so it may carry no `if:` other than `always()`, which
 *  `aggregatorGaps` already holds.
 *  #4106 — THE MERGE-GROUP BASE. The top-level `env:` sets `MERGE_GROUP_BASE_SHA` to the group's parent, exactly
 *  `${{ github.event.merge_group.base_sha }}`, and no job or step sets it again: every git-history gate reads it as its
 *  base in a merge-group run, and fails closed without it (`mergeGroupBase` in `comparison-base.ts`). And no job or
 *  step `if:` reads the event or a base or head ref: an `if:` like that is how a gate stops running in one kind of run,
 *  merge groups included, with nothing in the step list showing it. The docs-only exemption reads a job output, and
 *  `docs-only.sh` never exempts a merge group (`test-docs-only.sh`). Empty when sound. */
export const MERGE_GROUP_BASE_ENV = 'MERGE_GROUP_BASE_SHA';
export const MERGE_GROUP_BASE_VALUE = '${{ github.event.merge_group.base_sha }}';
const EVENT_IN_IF = /github\.event_name|github\.base_ref|github\.head_ref|github\.event\.(pull_request|merge_group)|GITHUB_EVENT_NAME|GITHUB_BASE_REF/;
/** #6147 — THE PUSH TO `main` (`main-push.yml`). It starts on every push to `main` and must either name the merge-queue run it
 *  relies on or run ci.yml itself. What must hold, each a way it could report green having run nothing: the three jobs and
 *  no other; `all` calls ci.yml and is skipped only on a run id from `lookup`, never because `lookup` failed; `gates` waits
 *  on both, always runs, and decides from their results. `actions: read` is on `lookup` alone. The conditions a run must
 *  meet are `push-relies.sh`'s, tested by `test-push-relies.sh`. Empty when sound. */
export const MAIN_PUSH_WORKFLOW = '.github/workflows/main-push.yml';
export const PUSH_RELIES_SCRIPT = '.github/scripts/push-relies.sh';
/** The keys `lookup` and `gates` may carry: the job's, its checkout's, its script step's, and that step's `env`. */
const MAIN_PUSH_KEYS = {
  lookup: [['runs-on', 'permissions', 'outputs', 'steps'], ['uses', 'with'], ['name', 'id', 'env', 'run'], ['GH_TOKEN']],
  gates: [['needs', 'if', 'runs-on', 'steps'], ['uses'], ['name', 'env', 'run'], ['NEEDS']],
} as const;
/** #6489: the workflow's own keys. A workflow-level `env` or `defaults` reaches both jobs' steps: it can point the lookup
 *  elsewhere or give every step a shell that runs nothing. */
const MAIN_PUSH_TOP = ['name', 'on', 'permissions', 'concurrency', 'jobs'];
export const mainPushGaps = (tree: YamlValue): string[] => {
  const problems: string[] = [];
  const want = (path: string[], value: unknown, why: string): void => {
    let got: unknown = tree;
    for (const k of path) got = got && typeof got === 'object' ? (got as Record<string, unknown>)[k] : undefined;
    if (JSON.stringify(got) !== JSON.stringify(value)) problems.push(`\`${path.join('.')}\` is ${JSON.stringify(got) ?? 'missing'}, not ${JSON.stringify(value)}: ${why}`);
  };
  for (const key of Object.keys((tree ?? {}) as object)) if (!MAIN_PUSH_TOP.includes(key)) problems.push(`the workflow carries \`${key}\`, which is not one of ${MAIN_PUSH_TOP.join(', ')}`);
  want(['on'], { push: { branches: ['main'] } }, 'it runs on each push to `main` and on nothing else');
  want(['permissions'], { contents: 'read' }, 'the least token scope');
  want(['concurrency', 'cancel-in-progress'], 'false', 'a push run is never canceled by the next one (#2617)');
  const jobs = (tree as { jobs?: Record<string, { steps?: Record<string, YamlValue>[] }> }).jobs ?? {};
  if (Object.keys(jobs).join(',') !== 'lookup,all,gates') problems.push(`its jobs are ${Object.keys(jobs).join(', ') || 'none'}, not lookup, all and gates`);
  want(['jobs', 'lookup', 'permissions'], { contents: 'read', actions: 'read' }, 'it reads the list of runs and can change nothing');
  want(['jobs', 'lookup', 'outputs'], { run: '${{ steps.lookup.outputs.run }}' }, 'the run id is the one thing `all` and `gates` read');
  want(['jobs', 'all'], { needs: ['lookup'], if: "${{ !cancelled() && needs.lookup.outputs.run == '' }}", uses: './.github/workflows/ci.yml' }, 'every gate runs unless `lookup` named a run');
  want(['jobs', 'gates', 'needs'], ['lookup', 'all'], 'it decides from both');
  want(['jobs', 'gates', 'if'], '${{ always() }}', 'a skipped or failed job still gets a verdict');
  for (const [job, mode] of [['lookup', 'lookup'], ['gates', 'decide']]) {
    const steps = jobs[job]?.steps ?? [];
    const last = steps[steps.length - 1];
    if (steps.length !== 2 || last?.run !== `bash ${PUSH_RELIES_SCRIPT} ${mode}` || 'if' in (last ?? {})) problems.push(`\`${job}\` does not check out and then run \`bash ${PUSH_RELIES_SCRIPT} ${mode}\``);
    if ((job === 'gates') && (last?.env as Record<string, YamlValue> | undefined)?.NEEDS !== '${{ toJSON(needs) }}') problems.push('`gates` does not hand the script both results as NEEDS');
    if (job === 'lookup' && last?.id !== 'lookup') problems.push('the lookup step is not `id: lookup`, so its output is empty');
    // #6239: every key of the two jobs, their steps and each step's `env` is typed here, so one that turns a failure green
    // (`continue-on-error`, on the job or a step) or points the script elsewhere (`PRISM3_API`, its test's stand-in) is named.
    const [jobKeys, checkout, script, env] = MAIN_PUSH_KEYS[job as keyof typeof MAIN_PUSH_KEYS];
    const only = (what: string, got: unknown, allowed: readonly string[]): void => {
      for (const key of Object.keys((got ?? {}) as object)) if (!allowed.includes(key)) problems.push(`\`${job}\`${what} carries \`${key}\`, which is not one of ${allowed.join(', ')}`);
    };
    only('', jobs[job], jobKeys);
    only("'s checkout", steps[0], checkout);
    only("'s script step", last, script);
    only("'s script step's env", last?.env, env);
  }
  return problems;
};
export const triggerGaps = (tree: YamlValue): string[] => {
  const on = (tree as { on?: YamlValue }).on;
  const problems: string[] = [];
  if (!on || typeof on !== 'object' || Array.isArray(on)) return ['ci.yml has no `on:` map, so no event is known to start it'];
  const o = on as Record<string, YamlValue>;
  if (!('pull_request' in o)) problems.push('ci.yml does not run on `pull_request`, so no PR gets a `gates` check');
  if (!('workflow_call' in o)) problems.push(`ci.yml cannot be called (no \`workflow_call\`), so \`${MAIN_PUSH_WORKFLOW}\` cannot run the gates on a push to \`main\` (#2617, #6147)`);
  if ('push' in o) problems.push(`ci.yml also starts on \`push\`, beside \`${MAIN_PUSH_WORKFLOW}\`, so a push to \`main\` would run every gate whatever that found (#6147)`);
  const mg = o.merge_group as { types?: YamlValue } | undefined;
  if (!mg || typeof mg !== 'object') problems.push('ci.yml does not run on `merge_group`, so a merge queue on `main` would wait on a `gates` check nothing starts (#3698 R3)');
  else if (!Array.isArray(mg.types) || !mg.types.includes('checks_requested')) problems.push('ci.yml\'s `merge_group` trigger does not list `checks_requested`, the one type GitHub sends (#3698 R3)');
  const env = (tree as { env?: Record<string, YamlValue> }).env;
  const val = env && typeof env === 'object' ? env[MERGE_GROUP_BASE_ENV] : undefined;
  if (typeof val !== 'string' || val.trim() !== MERGE_GROUP_BASE_VALUE)
    problems.push(`ci.yml's top-level \`env:\` does not set \`${MERGE_GROUP_BASE_ENV}: ${MERGE_GROUP_BASE_VALUE}\`, so every git-history gate in a merge-group run has no base and CANNOT RUN (#4106)`);
  const jobs = (tree as { jobs?: Record<string, { if?: YamlValue; env?: Record<string, YamlValue>; steps?: { name?: YamlValue; if?: YamlValue; env?: Record<string, YamlValue> }[] }> }).jobs ?? {};
  for (const [k, j] of Object.entries(jobs)) {
    if (typeof j.if === 'string' && EVENT_IN_IF.test(j.if)) problems.push(`job \`${k}\` runs \`if: ${j.if.trim()}\`, which reads the event or a base or head ref, so it can skip in a merge-group run (#4106)`);
    if (j.env && typeof j.env === 'object' && MERGE_GROUP_BASE_ENV in j.env) problems.push(`job \`${k}\` sets \`${MERGE_GROUP_BASE_ENV}\` again, over the workflow's (#4106)`);
    for (const st of j.steps ?? []) {
      const name = typeof st.name === 'string' ? st.name : '(unnamed)';
      if (typeof st.if === 'string' && EVENT_IN_IF.test(st.if)) problems.push(`\`${k}\` step "${name}" runs \`if: ${st.if.trim()}\`, which reads the event or a base or head ref, so it can skip in a merge-group run (#4106)`);
      if (st.env && typeof st.env === 'object' && MERGE_GROUP_BASE_ENV in st.env) problems.push(`\`${k}\` step "${name}" sets \`${MERGE_GROUP_BASE_ENV}\` again, over the workflow's (#4106)`);
    }
  }
  return problems;
};

/** #4126 — THE TOKEN SCOPE. ci.yml's top-level `permissions:` is exactly `contents: read`, so no job's `GITHUB_TOKEN`
 *  falls back to the repository's default scope, a setting no review sees. A job may widen only by a grant typed in
 *  `JOB_PERMISSIONS` below, so a write scope is a deliberate edit to this gate too, never a line slipped into the
 *  workflow. None is registered: no job writes through the token (ci.yml's header for the key says why). Empty when
 *  sound. */
export const WORKFLOW_PERMISSIONS: Readonly<Record<string, string>> = { contents: 'read' };
export const JOB_PERMISSIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {};
const samePermissions = (got: YamlValue, want: Readonly<Record<string, string>>): boolean =>
  !!got && typeof got === 'object' && !Array.isArray(got) &&
  JSON.stringify(Object.entries(got as Record<string, YamlValue>).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]).sort()) ===
  JSON.stringify(Object.entries(want).sort());
export const permissionGaps = (tree: YamlValue): string[] => {
  const problems: string[] = [];
  const want = Object.entries(WORKFLOW_PERMISSIONS).map(([k, v]) => `${k}: ${v}`).join(', ');
  const top = (tree as { permissions?: YamlValue }).permissions;
  if (top === undefined) problems.push(`ci.yml sets no top-level \`permissions:\`, so every job's GITHUB_TOKEN gets the repository's default scope, which can be read-write (#4126)`);
  else if (!samePermissions(top, WORKFLOW_PERMISSIONS)) problems.push(`ci.yml's top-level \`permissions:\` is ${JSON.stringify(top)}, not exactly \`${want}\` (#4126)`);
  const jobs = (tree as { jobs?: Record<string, { permissions?: YamlValue }> }).jobs ?? {};
  for (const [k, j] of Object.entries(jobs)) {
    if (!j || j.permissions === undefined) continue;
    const grant = JOB_PERMISSIONS[k];
    if (!grant) problems.push(`job \`${k}\` sets \`permissions:\` ${JSON.stringify(j.permissions)}, and no grant for it is registered in \`JOB_PERMISSIONS\` (#4126)`);
    else if (!samePermissions(j.permissions, grant)) problems.push(`job \`${k}\`'s \`permissions:\` is ${JSON.stringify(j.permissions)}, not the grant registered in \`JOB_PERMISSIONS\` (#4126)`);
  }
  for (const k of Object.keys(JOB_PERMISSIONS)) if (!(k in jobs)) problems.push(`\`JOB_PERMISSIONS\` registers a grant for \`${k}\`, which is not a job in ci.yml (#4126)`);
  return problems;
};

/** ARM 9 (#3044): the steps that must carry a `timeout-minutes`, by job and `- name:`, typed here. The chrome suite's
 *  step: its healthy shard runs peak at 651 s (120 runs on main and PRs, measured 2026-11-02), and `ci.yml` gives it 30
 *  minutes, 2.8x that, the margin `verify.ts` point 5 gives its own limits. */
export const STEP_TIME_LIMITS: readonly { job: string; step: string }[] = [
  { job: 'chrome', step: 'New shell chrome suite (UI redesign S1.2)' },
];
/** What is wrong with each registered step's time limit in a parsed workflow: the job or step missing, or no positive
 *  whole-minute `timeout-minutes` on the step. Empty when every one is sound. */
export const stepTimeoutGaps = (tree: YamlValue, required: readonly { job: string; step: string }[]): string[] => {
  const jobs = (tree as { jobs?: Record<string, { steps?: Record<string, YamlValue>[] }> }).jobs ?? {};
  const problems: string[] = [];
  for (const { job, step } of required) {
    const j = jobs[job];
    if (!j) { problems.push(`no \`${job}\` job, so "${step}" could not be checked for its time limit`); continue; }
    const st = (j.steps ?? []).find((x) => x.name === step);
    if (!st) { problems.push(`\`${job}\` has no step "${step}", so its time limit could not be checked`); continue; }
    const t = st['timeout-minutes'];
    if (!/^[1-9]\d*$/.test(String(t ?? ''))) problems.push(`"${step}" (\`${job}\`) has no \`timeout-minutes\` (${t === undefined ? 'none' : JSON.stringify(t)}), so a hang holds the job for GitHub's six-hour default`);
  }
  return problems;
};

/** ARM 10 (#3881): every step with a `run:` that could not fail its job, and every job holding one that could not fail
 *  the run, by job and `- name:`. A `continue-on-error` is sound only as a literal `false`; a step-level `if:` on a
 *  step that runs a command is sound only as the docs-only exemption's exact text, and `exemptionGaps` holds where that
 *  one may sit (#4108). Empty when every gate step can fail. */
export const neuteredStepGaps = (tree: YamlValue): string[] => {
  const jobs = (tree as { jobs?: Record<string, Record<string, YamlValue> & { steps?: Record<string, YamlValue>[] }> }).jobs ?? {};
  const problems: string[] = [];
  const soundCoe = (v: YamlValue | undefined): boolean => v === undefined || String(v).trim() === 'false';
  // #4201 item 1: the program a `run:` is handed to. Only the two shells that run the text as a script are sound.
  const soundShell = (v: YamlValue | undefined): boolean => v === undefined || /^(bash|sh)$/.test(String(v).trim());
  const defaultShell = (holder: YamlValue | undefined): YamlValue | undefined =>
    ((holder as { defaults?: { run?: Record<string, YamlValue> } } | undefined)?.defaults?.run ?? {}).shell;
  const workflowShell = defaultShell(tree);
  for (const [k, j] of Object.entries(jobs)) {
    const gateSteps = (j.steps ?? []).filter((st) => typeof st.run === 'string' && st.run.trim());
    if (gateSteps.length && !soundCoe(j['continue-on-error']))
      problems.push(`job \`${k}\` carries \`continue-on-error: ${String(j['continue-on-error'])}\`, so its ${gateSteps.length} gate step(s) cannot fail the run`);
    const jobShell = defaultShell(j);
    if (gateSteps.length && !soundShell(jobShell))
      problems.push(`job \`${k}\` sets \`defaults.run.shell: ${String(jobShell)}\`, so its ${gateSteps.length} gate step(s) are handed to that program, not run as a script`);
    if (gateSteps.length && !soundShell(workflowShell))
      problems.push(`the workflow sets \`defaults.run.shell: ${String(workflowShell)}\`, so job \`${k}\`'s ${gateSteps.length} gate step(s) are handed to that program, not run as a script`);
    for (const st of gateSteps) {
      const name = typeof st.name === 'string' ? st.name : '(unnamed)';
      if (!soundCoe(st['continue-on-error'])) problems.push(`"${name}" (\`${k}\`) carries \`continue-on-error: ${String(st['continue-on-error'])}\`, so GitHub reports it as \`success\` when the gate fails`);
      if ('if' in st && String(st.if).trim() !== EXEMPTION_IF) problems.push(`"${name}" (\`${k}\`) carries a step-level \`if: ${String(st.if)}\`, so the gate runs only when that holds`);
      if (!soundShell(st.shell)) problems.push(`"${name}" (\`${k}\`) carries \`shell: ${String(st.shell)}\`, so its \`run:\` is handed to that program and the gate passes whatever it says`);
    }
  }
  return problems;
};

/** ARM 12 (#3039): THE PLUGIN SHIM SHARDS. `ci.yml`'s `plugin-shim` job runs the plugin's shim tests as a matrix, one job per
 *  shard, and `apps/plugin/suites.json` says how many shards the suites are split into. Held here: the job exists; its
 *  matrix is exactly the shards 1..N the table declares (a shard dropped from the matrix leaves its suites running in no
 *  job, which no job result can show); its one `Plugin shim tests` step passes `SUITE_SHARD` the matrix value, and
 *  nothing else in the workflow sets `SUITE_SHARD` or runs the plugin `test` script beside it (a second whole-chain
 *  run would not be a gap, but it would be the double the split exists to remove). Which suite is in which shard is
 *  `run-suites.ts`'s check, read from the directory in every shard; this holds only the other half, what `ci.yml` runs.
 *  `declared` is the table's `shards`, read from the file by the caller. Empty when sound. */
export const PLUGIN_SHARD_JOB = 'plugin-shim';
export const PLUGIN_SHARD_STEP = 'Plugin shim tests';
export const pluginShardGaps = (tree: YamlValue, declared: unknown): string[] => {
  const jobs = (tree as { jobs?: Record<string, { strategy?: { matrix?: Record<string, YamlValue> }; steps?: Record<string, YamlValue>[] }> }).jobs ?? {};
  const problems: string[] = [];
  if (!Number.isInteger(declared) || (declared as number) < 2) return [`apps/plugin/suites.json declares shards ${JSON.stringify(declared)}, not a count of 2 or more, so the \`${PLUGIN_SHARD_JOB}\` matrix has nothing to be held to`];
  const want = Array.from({ length: declared as number }, (_, i) => String(i + 1));
  const job = jobs[PLUGIN_SHARD_JOB];
  if (!job) return [`no \`${PLUGIN_SHARD_JOB}\` job in ci.yml, so the plugin shim tests run in no shard`];
  const m = job.strategy?.matrix?.shard;
  const got = Array.isArray(m) ? m.map(String) : [];
  if (got.join(',') !== want.join(',')) problems.push(`\`${PLUGIN_SHARD_JOB}\`'s matrix is shard: [${got.join(', ')}], not the ${want.length} shards suites.json declares ([${want.join(', ')}]), so ${want.filter((k) => !got.includes(k)).map((k) => `shard ${k}'s suites run in no CI job`).concat(got.filter((k, i) => got.indexOf(k) !== i).map((k) => `shard ${k} runs twice`)).join(', ') || 'the shards are out of order'}`);
  const steps = (job.steps ?? []).filter((x) => x.name === PLUGIN_SHARD_STEP);
  if (steps.length !== 1) problems.push(`\`${PLUGIN_SHARD_JOB}\` has ${steps.length} "${PLUGIN_SHARD_STEP}" step(s), not one`);
  else {
    const env = (steps[0].env ?? {}) as Record<string, YamlValue>;
    if (String(env.SUITE_SHARD ?? '').replace(/\s+/g, '') !== '${{matrix.shard}}') problems.push(`"${PLUGIN_SHARD_STEP}" sets SUITE_SHARD to ${JSON.stringify(env.SUITE_SHARD ?? null)}, not \`\${{ matrix.shard }}\`, so every shard would run the same suites (or all of them)`);
  }
  for (const [k, j] of Object.entries(jobs)) {
    if (k === PLUGIN_SHARD_JOB) continue;
    for (const st of j.steps ?? []) {
      if (typeof st.run === 'string' && /npm run (-w|--workspace)[ =]@prism3\/plugin test\s*$/m.test(st.run)) problems.push(`\`${k}\` also runs the plugin shim tests ("${st.name}"), so every suite runs there and in a shard`);
      if (st.env && typeof st.env === 'object' && 'SUITE_SHARD' in (st.env as object)) problems.push(`\`${k}\` sets SUITE_SHARD ("${st.name}"), which only \`${PLUGIN_SHARD_JOB}\` may`);
    }
  }
  return problems;
};

/** ARM 11 (#4115, #5222 review S2): THE INSTALL, ONE DEFINITION. Every job that runs `npm ci` installs through the same
 *  three steps (restore the cached `node_modules`, `npm ci` only on a miss, save at once), with the same key and paths.
 *  The key is copied into each job, so one job could drop an input (the lockfile, say), save its own entry, and after
 *  the next lockfile change restore a stale tree with every check green. The definition is typed here, not read from
 *  ci.yml (docs/34): each installing job is compared with it field by field, and `INSTALL_KEY_INPUTS` holds the key
 *  itself to everything `npm ci` reads (an action is compared by name: its version is `actionPinGaps`' to hold), so the definition cannot lose the lockfile either without this list saying so.
 *  WHAT IT CANNOT SEE: an input `npm ci` starts to read that nobody adds to `INSTALL_KEY_INPUTS` (an `.npmrc`, say). */
export const INSTALL_KEY_INPUTS: readonly string[] = ['.node-version', 'package-lock.json', 'package.json', 'apps/*/package.json', 'packages/*/package.json'];
const INSTALL_PATHS = 'node_modules\napps/*/node_modules\npackages/*/node_modules';
export const INSTALL_STEPS: readonly Readonly<Record<string, string>>[] = [
  {
    name: 'Restore the installed workspace (#4115)', id: 'node-modules', uses: 'actions/cache/restore', 'with.path': INSTALL_PATHS,
    'with.key': "node-modules-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('.node-version', 'package-lock.json', 'package.json', 'apps/*/package.json', 'packages/*/package.json') }}",
  },
  {
    name: 'Install workspace deps', 'env.RESTORED': '${{ steps.node-modules.outputs.cache-hit }}',
    run: 'if [ "$RESTORED" = true ]; then echo "node_modules restored for this lockfile and these manifests (#4115): npm ci skipped"; else npm ci; fi',
  },
  {
    name: 'Save the installed workspace (#4115)', if: "${{ steps.node-modules.outputs.cache-hit != 'true' }}", uses: 'actions/cache/save',
    'with.path': INSTALL_PATHS, 'with.key': '${{ steps.node-modules.outputs.cache-primary-key }}',
  },
];
/** What the one install definition's key leaves out of what `npm ci` reads. Empty when it hashes every input. */
export const installDefinitionGaps = (def: readonly Readonly<Record<string, string>>[] = INSTALL_STEPS): string[] =>
  INSTALL_KEY_INPUTS.filter((input) => !(def[0]?.['with.key'] ?? '').includes(`'${input}'`))
    .map((input) => `the one install definition's key (INSTALL_STEPS) does not hash \`${input}\`, which \`npm ci\` reads, so a change to it restores a stale \`node_modules\``);
/** What differs from the one install definition, by job, step and field, and the jobs it checked, so a scope that read
 *  nothing is visible. Empty `problems` when every installing job matches. */
export const installGaps = (tree: YamlValue, def: readonly Readonly<Record<string, string>>[] = INSTALL_STEPS): { problems: string[]; jobs: string[] } => {
  const jobs = (tree as { jobs?: Record<string, { steps?: Record<string, YamlValue>[] }> }).jobs ?? {};
  const problems: string[] = [];
  const checked: string[] = [];
  const field = (st: Record<string, YamlValue>, f: string): string | undefined => {
    const [a, b] = f.split('.');
    const v = b === undefined ? st[a] : (st[a] as Record<string, YamlValue> | undefined)?.[b];
    return v === undefined ? undefined : String(v).trim();
  };
  const withOf = (st: Record<string, YamlValue>) => (st.with ?? {}) as Record<string, YamlValue>;
  for (const [k, j] of Object.entries(jobs)) {
    const steps = j?.steps ?? [];
    const runsNpmCi = steps.some((st) => typeof st.run === 'string' && /\bnpm ci\b/.test(st.run));
    const cachesModules = steps.some((st) => /node_modules/.test(String(withOf(st).path ?? '')) || /^node-modules-/.test(String(withOf(st).key ?? '')));
    if (!runsNpmCi && !cachesModules) continue;
    checked.push(k);
    const at = steps.findIndex((st) => st.name === def[0].name);
    if (at < 0) { problems.push(`job \`${k}\` installs without the step "${def[0].name}", so it does not install through the one definition`); continue; }
    def.forEach((d, i) => {
      const st = steps[at + i];
      if (!st || st.name !== d.name) { problems.push(`job \`${k}\`: step ${i + 1} of the install is ${st ? `"${String(st.name)}"` : 'missing'}, not "${d.name}"`); return; }
      for (const [f, want] of Object.entries(d)) {
        if (f === 'name') continue;
        const named = (v: string): string => (f === 'uses' ? v.replace(/@.*$/, '') : v);
        const got = field(st, f);
        if (got === undefined || named(got) !== named(want.trim())) problems.push(`job \`${k}\`, "${d.name}": \`${f}\` is ${got === undefined ? 'missing' : JSON.stringify(got)}, not the one install definition's ${JSON.stringify(want)}`);
      }
      const extra = Object.keys(st).filter((f) => !(f in d) && !Object.keys(d).some((g) => g.startsWith(`${f}.`)));
      if (extra.length) problems.push(`job \`${k}\`, "${d.name}": carries ${extra.map((f) => `\`${f}\``).join(', ')}, which the one install definition does not`);
    });
    steps.forEach((st, i) => {
      if ((i < at || i >= at + def.length) && typeof st.run === 'string' && /\bnpm ci\b/.test(st.run)) problems.push(`job \`${k}\`: "${String(st.name)}" runs \`npm ci\` outside the one install definition`);
    });
  }
  return { problems, jobs: checked };
};

/** ARM 13 (#6152): THE CHECKOUT, ONE DEFINITION. Every job checks out through the same three steps: a first try whose
 *  failure does not end the job, a step that clears the workspace and waits, and one more try whose failure does. The
 *  hazard is `continue-on-error`: arm 10 reads only steps with a `run:`, so on a `uses:` step nothing else sees it, and on
 *  the second checkout, or on any other action, it would let a job run on without what that step was to provide. So it
 *  is allowed on the first checkout and on no other `uses:` step in the workflow. The definition is typed here, not read
 *  from ci.yml (docs/34). An action is compared by name; both tries must name one ref and pass one `with:`.
 *  Every job but `gates` then asks whether its merge group is still queued, as its next step. `gates` must not: it is
 *  the job that reports. Empty when sound. */
export const CHECKOUT_ACTION = 'actions/checkout';
export const CHECKOUT_FIRST = 'Check out the repository';
export const CHECKOUT_PAUSE = 'Clear a failed checkout and wait (#6152)';
export const CHECKOUT_RETRY = 'Check out again after a failed checkout (#6152)';
export const CHECKOUT_PAUSE_RUN = `if [ "$CHECKOUT" = success ]; then exit 0; fi
echo "::warning::The checkout ended '$CHECKOUT'. Clearing the workspace, then trying once more in a minute (#6152)."
find "$GITHUB_WORKSPACE" -mindepth 1 -delete
sleep 60`;
export const QUEUE_EXIT_STEP = 'This merge group is still in the queue (#6152)';
export const QUEUE_EXIT_RUN = 'bash .github/scripts/queue-exit.sh';
export const checkoutGaps = (tree: YamlValue): { problems: string[]; jobs: string[] } => {
  type Step = Record<string, YamlValue>;
  const jobs = (tree as { jobs?: Record<string, { steps?: Step[] }> }).jobs ?? {};
  const problems: string[] = [];
  const isCheckout = (st: Step | undefined): boolean => typeof st?.uses === 'string' && st.uses.split('@')[0] === CHECKOUT_ACTION;
  const keys = (st: Step | undefined, allowed: string[]): string[] => Object.keys(st ?? {}).filter((k) => !allowed.includes(k));
  for (const [k, j] of Object.entries(jobs)) {
    const steps = j?.steps ?? [];
    const say = (p: string): void => { problems.push(`job \`${k}\`: ${p}`); };
    for (const st of steps) if (st.uses !== undefined && 'continue-on-error' in st && st.name !== CHECKOUT_FIRST) say(`"${String(st.name ?? st.uses)}" carries \`continue-on-error\`, which only the first checkout may, so the job runs on when that step fails`);
    const [first, pause, retry, queue] = steps;
    if (steps.filter(isCheckout).length !== 2 || !isCheckout(first) || !isCheckout(retry)) { say('does not check out through exactly two tries, its first and third steps'); continue; }
    if (first.name !== CHECKOUT_FIRST || first.id !== 'checkout' || String(first['continue-on-error']).trim() !== 'true' || keys(first, ['name', 'id', 'continue-on-error', 'uses', 'with']).length)
      say(`its first step is not "${CHECKOUT_FIRST}" with \`id: checkout\` and \`continue-on-error: true\`, so a first failure ends the job or the retry cannot read it`);
    if (pause.name !== CHECKOUT_PAUSE || String((pause.env as Step | undefined)?.CHECKOUT ?? '').trim() !== '${{ steps.checkout.outcome }}' || String(pause.run ?? '').trim() !== CHECKOUT_PAUSE_RUN || keys(pause, ['name', 'env', 'run']).length)
      say(`its second step is not "${CHECKOUT_PAUSE}" as typed in \`CHECKOUT_PAUSE_RUN\``);
    if (retry.name !== CHECKOUT_RETRY || String(retry.if ?? '').trim() !== "${{ steps.checkout.outcome != 'success' }}" || keys(retry, ['name', 'if', 'uses', 'with']).length)
      say(`its third step is not "${CHECKOUT_RETRY}", run whenever the first try did not succeed and able to fail the job`);
    if (first.uses !== retry.uses || JSON.stringify(first.with ?? null) !== JSON.stringify(retry.with ?? null)) say('its two checkouts differ, so a retry could test another tree or another depth of history');
    const asks = steps.filter((st) => st.name === QUEUE_EXIT_STEP);
    for (const st of asks) if (st.run !== QUEUE_EXIT_RUN) say(`"${QUEUE_EXIT_STEP}" does not run \`${QUEUE_EXIT_RUN}\``);
    if (k === AGGREGATOR_JOB && asks.length) say(`carries "${QUEUE_EXIT_STEP}", and it is the job that reports, so it never stops early`);
    if (k !== AGGREGATOR_JOB && queue?.name !== QUEUE_EXIT_STEP) say(`does not ask "${QUEUE_EXIT_STEP}" right after its checkout, so a dropped group's job holds a runner to its end`);
  }
  return { problems, jobs: Object.keys(jobs) };
};

/** Parse ci.yml's flat step list: `- name: <name>` (quoted or bare — a bare name containing a colon,
 *  e.g. "Plugin main.js has 0 node: builtins", is exactly the trap #298's original edit hit, so a
 *  quoted name must have its quotes stripped without truncating at an interior colon) followed by
 *  either a single-line `run: <cmd>` or a block-scalar `run: |` with indented lines beneath it. */
export const parseSteps = (yaml: string): Step[] => {
  const lines = yaml.split('\n');
  const steps: Step[] = [];
  let i = 0;
  while (i < lines.length) {
    const nameMatch = /^(\s*)- name:\s*(.+?)\s*$/.exec(lines[i]);
    if (!nameMatch) { i++; continue; }
    const stepIndent = nameMatch[1].length;
    const raw = nameMatch[2];
    const name = /^".*"$/.test(raw) ? raw.slice(1, -1) : raw;
    i++;
    let run = '';
    while (i < lines.length) {
      const line = lines[i];
      const indent = (/^\s*/.exec(line))![0].length;
      if (line.trim() && indent <= stepIndent) break; // next step, or dedent out of the steps list
      const runMatch = /^\s*run:\s*(\|-?)?\s?(.*)$/.exec(line);
      if (runMatch && runMatch[1]) {
        // Block scalar: collect lines indented deeper than the `run:` line itself.
        const runIndent = indent;
        i++;
        const block: string[] = [];
        while (i < lines.length) {
          const l = lines[i];
          const li = (/^\s*/.exec(l))![0].length;
          if (l.trim() && li <= runIndent) break;
          block.push(l);
          i++;
        }
        run = block.join('\n');
        continue;
      }
      if (runMatch) { run = runMatch[2]; i++; continue; }
      i++;
    }
    steps.push({ name, run });
  }
  return steps;
};

/**
 * A STRICT parse of the block-YAML subset `ci.yml` is written in (#1213). `parseSteps` above is a scrape:
 * it finds `- name:` lines and reads beneath them, and it matched #1205's new step happily while the file
 * was unparseable — a step name with an unquoted `: ` inside it, which YAML refuses, so GitHub dispatched
 * 0 jobs and the PR showed NO `gates` check rather than a red one. `verify.ts` runs the gates directly,
 * never through `ci.yml`, so the whole local suite was green on a tree whose CI was dead.
 *
 * Dependency-free per repo convention, so this is not a YAML implementation — it is the SUBSET, and it
 * refuses everything outside it rather than guessing: block mappings and sequences, `|`/`>` block scalars,
 * single-line plain / single-quoted / double-quoted scalars, one-line flow sequences of scalars, and
 * comments. Anchors, tags, multi-line flow, multi-line plain scalars, `? ` keys and tabs are all refused.
 * Being STRICTER than YAML is the safe direction here: a false refusal is a loud, local failure that asks
 * for a rewrite; a false acceptance is #1205.
 *
 * Returns the tree, or throws `YamlSubsetError` naming the 1-based line. The tree is also what makes the
 * scrape checkable: the real run compares `parseSteps`' step names against this tree's, two readers of one
 * file that share no code.
 */
export class YamlSubsetError extends Error {}
type YamlValue = string | null | YamlValue[] | { [k: string]: YamlValue };

export const parseYamlSubset = (text: string): YamlValue => {
  type Line = { no: number; indent: number; body: string };
  const raw = text.split('\n');
  const fail = (no: number, why: string): never => { throw new YamlSubsetError(`ci.yml:${no}: ${why}`); };
  // Lines that carry structure — blanks and whole-line comments are skipped here, but NOT inside a block
  // scalar, which reads `raw` directly.
  const lines: Line[] = [];
  raw.forEach((l, i) => {
    if (/^\s*\t/.test(l) || /^ *\t/.test(l)) fail(i + 1, 'a tab in indentation — YAML forbids it');
    const t = l.trim();
    if (!t || t.startsWith('#')) return;
    lines.push({ no: i + 1, indent: l.length - l.trimStart().length, body: l.trimStart().replace(/\s+$/, '') });
  });
  let pos = 0;
  // Block scalars are read from `raw` and advance `pos` past every structural line they swallowed.
  const blockScalar = (keyLine: Line, parentIndent: number): string => {
    const out: string[] = [];
    let i = keyLine.no; // index into raw of the line after the key (raw is 0-based, `no` 1-based)
    let contentIndent = -1;
    for (; i < raw.length; i++) {
      const l = raw[i];
      if (!l.trim()) { out.push(''); continue; }
      const ind = l.length - l.trimStart().length;
      if (ind <= parentIndent) break;
      if (contentIndent < 0) contentIndent = ind;
      if (ind < contentIndent) fail(i + 1, `a block scalar line indented less than its first line (${ind} < ${contentIndent})`);
      out.push(l.slice(contentIndent));
    }
    if (contentIndent < 0) fail(keyLine.no, 'a block scalar with no content');
    while (pos < lines.length && lines[pos].no <= i) pos++;
    return out.join('\n').replace(/\n+$/, '\n');
  };
  const stripComment = (no: number, v: string): string => {
    // ` #` starts a comment in a plain scalar; `#` without a preceding space is content (`#123`).
    const m = /(^|\s)#/.exec(v);
    return (m ? v.slice(0, m.index) : v).trim();
  };
  const scalar = (no: number, v0: string): YamlValue => {
    const v = v0.trim();
    if (v.startsWith('"')) {
      const m = /^"((?:[^"\\]|\\.)*)"(.*)$/.exec(v);
      if (!m) fail(no, 'an unclosed double-quoted scalar (multi-line quoted scalars are outside the subset)');
      if (stripComment(no, m![2])) fail(no, `text after a closing quote: ${m![2].trim()}`);
      return m![1].replace(/\\(.)/g, (_, c: string) => ({ n: '\n', t: '\t', '"': '"', '\\': '\\' } as Record<string, string>)[c] ?? `\\${c}`);
    }
    if (v.startsWith("'")) {
      const m = /^'((?:[^']|'')*)'(.*)$/.exec(v);
      if (!m) fail(no, 'an unclosed single-quoted scalar (multi-line quoted scalars are outside the subset)');
      if (stripComment(no, m![2])) fail(no, `text after a closing quote: ${m![2].trim()}`);
      return m![1].replace(/''/g, "'");
    }
    const p = stripComment(no, v);
    if (p.startsWith('[')) {
      const m = /^\[(.*)\]$/.exec(p);
      if (!m) fail(no, 'a flow sequence that does not close on its own line');
      return m![1].trim() ? m![1].split(',').map((x) => {
        const item = x.trim();
        if (!item || /[[\]{}]/.test(item)) fail(no, 'a flow sequence item outside the subset (empty, or nested)');
        return scalar(no, item);
      }) : [];
    }
    if (/^[{&*!%@`|>]/.test(p)) fail(no, `a value starting with '${p[0]}' — a flow mapping, anchor, alias, tag, directive or misplaced block indicator, all outside the subset`);
    if (/^[-?:](\s|$)/.test(p)) fail(no, `a value starting with '${p[0]} ' — YAML reads that as structure, not text; quote it`);
    // THE #1205 CASE: a plain scalar may not contain `: ` or end in `:`. YAML reads it as a nested mapping
    // and refuses ("mapping values are not allowed here"). Quote the value.
    if (/:(\s|$)/.test(p)) fail(no, `an unquoted ': ' inside a plain value — YAML refuses it (this is exactly how #1205 killed CI); quote the whole value: ${p}`);
    return p === '' || p === '~' || p === 'null' ? null : p;
  };
  const KEY = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"[\]{},&*!|>%@`?-][^:#]*?|-[^\s:#][^:#]*?)\s*:(?:\s+(.*))?$/;
  const node = (minIndent: number): YamlValue => {
    if (pos >= lines.length) return null;
    const first = lines[pos];
    if (first.indent < minIndent) return null;
    const ind = first.indent;
    if (first.body === '-' || first.body.startsWith('- ')) {
      const seq: YamlValue[] = [];
      while (pos < lines.length && lines[pos].indent === ind && (lines[pos].body === '-' || lines[pos].body.startsWith('- '))) {
        const l = lines[pos];
        const rest = l.body.slice(1).trimStart();
        if (!rest) { pos++; seq.push(node(ind + 1)); continue; }
        // `- key: v` opens a mapping whose keys sit at the column after `- `: rewrite this line as that.
        const col = ind + (l.body.length - rest.length);
        if (KEY.test(rest)) { lines[pos] = { no: l.no, indent: col, body: rest }; seq.push(node(col)); continue; }
        pos++;
        seq.push(scalar(l.no, rest));
      }
      return seq;
    }
    const map: { [k: string]: YamlValue } = {};
    while (pos < lines.length && lines[pos].indent === ind) {
      const l = lines[pos];
      if (l.body === '-' || l.body.startsWith('- ')) fail(l.no, 'a sequence entry where a mapping key was expected');
      const m = KEY.exec(l.body);
      if (!m) fail(l.no, `not a 'key: value' line and not a sequence entry — outside the subset: ${l.body}`);
      const key = scalar(l.no, m![1].trim()) as string;
      if (key === null || Object.prototype.hasOwnProperty.call(map, key)) fail(l.no, `duplicate key '${key}' — YAML refuses it`);
      const v = (m![2] ?? '').trim();
      pos++;
      if (/^[|>][-+]?(\s+#.*)?$/.test(v)) map[key] = blockScalar(l, ind);
      else if (!v || v.startsWith('#')) {
        const next = lines[pos];
        map[key] = next && (next.indent > ind || (next.indent === ind && (next.body === '-' || next.body.startsWith('- ')))) ? node(next.indent) : null;
      } else map[key] = scalar(l.no, v);
    }
    return map;
  };
  const tree = node(0);
  if (pos < lines.length) fail(lines[pos].no, `unexpected indentation — this line belongs to no parent the subset can see: ${lines[pos].body}`);
  return tree;
};

/** The identifying tokens a step's `run:` text asks the docs to represent — one array per distinct
 *  invocation (a step could in principle chain more than one, though none here do today). Empty
 *  return means "not a candidate gate" per the SCOPE note above. */
export const gateTokensOf = (run: string): string[][] => {
  const out: string[][] = [];
  for (const m of run.matchAll(/npx\s+(?:--yes\s+)?tsx(?:@\d+)?\s+(?:\S*\/)?([\w.-]+\.ts)\b/g)) out.push([m[1]]);
  // #1934: the workspace flag in all three spellings npm accepts (`-w X`, `--workspace X`, `--workspace=X`), before or
  // after the script. The old pattern knew only `-w X`, so `npm run --workspace X s` gave the tokens `["--workspace"]`
  // and `npm run s --workspace=X` dropped the workspace. Restated here, not imported from `canonicalArgv` (arm 5's),
  // so the prose arm and the argv arm do not share one reading of a command (docs/34).
  for (const m of run.matchAll(/npm run((?:[ \t]+[^\s;&|]+)+)/g)) {
    const words = m[1].trim().split(/\s+/);
    let ws: string | undefined, script: string | undefined;
    for (let i = 0; i < words.length && words[i] !== '--'; i++) {
      const w = words[i];
      if ((w === '-w' || w === '--workspace') && i + 1 < words.length) ws = words[++i];
      else if (w.startsWith('--workspace=')) ws = w.slice('--workspace='.length);
      else if (!w.startsWith('-') && script === undefined && /^[\w:.-]+$/.test(w)) script = w;
    }
    if (script) out.push(ws ? [script, ws] : [script]);
  }
  // #2981: a script run by `sh`/`bash` at the start of a line, by its repo path. Before this, the
  // freshness battery's step was invisible to the prose arm, and so would a new script gate have been.
  for (const m of run.matchAll(/^\s*(?:ba)?sh\s+(\S+\.sh)\b/gm)) out.push([m[1]]);
  return out;
};

/** Extract a declared region's lines. Returns `[]` when the start boundary no longer matches — a
 *  missing region must be LOUD (the floor in the real run below), never "nothing to check". */
export const sliceRegion = (text: string, region: { start: RegExp; end: RegExp }): string[] => {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => region.start.test(l));
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex((l) => region.end.test(l));
  return to < 0 ? rest : rest.slice(0, to);
};

/**
 * Which of `tokens` are absent from `lines`. THE ONE PLACE MEMBERSHIP IS DECIDED — `docHas`, `findGaps`
 * and the README pointer check all drive this, so a change to what "mentioned" means moves all of them
 * together instead of leaving a copy behind (`docs/34`, shape 2).
 *
 * Present means: SOME SINGLE LINE carries every token (#728). Order-agnostic within the line, so
 * `npm run typecheck -w @prism3/studio` and `npm run -w @prism3/studio typecheck` both match — but a
 * `test` in one paragraph and a `@prism3/studio` in another no longer combine into a match for a gate
 * neither mentions. A single-token set degenerates to a plain substring search over the region, which
 * is what the `.ts` filenames and the README pointers want.
 *
 * Takes LINES rather than a blob precisely so a caller cannot pass a whole file by accident and get the
 * old file-wide behavior back: the type makes the #704 mistake awkward to re-make.
 */
export const missingTokens = (lines: string[], tokens: string[]): string[] => {
  if (lines.some((l) => tokens.every((t) => l.includes(t)))) return [];
  // Nothing matched together — report only the tokens that are absent ENTIRELY, so the message says
  // "no mention of X" when X is missing, and names every token when they merely fail to co-occur.
  const absent = tokens.filter((t) => !lines.some((l) => l.includes(t)));
  return absent.length ? absent : tokens;
};

/** A region "represents" a token set when `missingTokens` finds nothing missing. */
export const docHas = (lines: string[], tokens: string[]): boolean => missingTokens(lines, tokens).length === 0;

type Finding = { step: string; doc: string; missing: string[] };

/** The one function both the self-check and the real run drive — never a copy of it (`docs/34`,
 *  shape 2: a self-check that samples a reimplementation validates the reimplementation, not the
 *  gate that ships). Each doc arrives as the LINES OF ITS PROMISE REGION, already sliced, and `label`
 *  names the document AND the section so the failure message points at the passage to edit (#704). */
export const findGaps = (steps: Step[], docs: { label: string; lines: string[] }[]): Finding[] => {
  const findings: Finding[] = [];
  for (const step of steps) {
    if (NOT_A_DISTINCT_GATE.has(step.name) || NOT_A_RUNNABLE_GATE.has(step.name)) continue;
    const tokenSets = gateTokensOf(step.run);
    for (const tokens of tokenSets) {
      for (const doc of docs) {
        const missing = missingTokens(doc.lines, tokens);
        if (missing.length) findings.push({ step: step.name, doc: doc.label, missing });
      }
    }
  }
  return findings;
};

// ---- ARM 6: a RETIRED gate is named in none of the five places (UI redesign S8.3) ------------------
/**
 * The five comparisons above all ask "is every gate CI runs named everywhere?". None asks the converse of a
 * gate that was DELETED: a checklist line for a gate that no longer exists names no `ci.yml` step, so every
 * arm passes over it, and a contributor following the checklist runs a command that fails (or worse, a
 * script that still exists and gates nothing). Measured when S8.3 deleted `mode-audit.mjs` (#1897): with its
 * `audit:modes` line left in CONTRIBUTING.md §3, this file printed "clean".
 *
 * A REGISTER, NOT A SCAN FOR "ANY COMMAND NOT IN CI": the regions also name commands that are not gates
 * (`npm run verify`, `regen.ts` before `--check`), so the general converse would need an exception list as
 * long as the regions. Each row is a literal written when its gate is deleted, never read from the files it
 * checks (`docs/34`), and it names the slice that retired it. The five places are the ones the plan names:
 * `ci.yml` and `verify.ts` whole, and the two checklist regions.
 */
export const RETIRED_GATES: readonly { token: string; retired: string }[] = [
  { token: 'audit:modes', retired: '`mode-audit.mjs`, deleted in UI redesign S8.3 (#1897): the web has no legacy page or mode strip left to audit' },
  { token: 'mode-audit', retired: '`mode-audit.mjs`, deleted in UI redesign S8.3 (#1897): the web has no legacy page or mode strip left to audit' },
];
export type RetiredFinding = { place: string; line: number; token: string; retired: string };
/** Every line of every place that names a retired gate's token. */
export const retiredMentions = (places: { label: string; lines: string[] }[], retired: typeof RETIRED_GATES): RetiredFinding[] =>
  places.flatMap((pl) => pl.lines.flatMap((l, i) => retired.filter((r) => l.includes(r.token))
    .map((r) => ({ place: pl.label, line: i + 1, token: r.token, retired: r.retired }))));

/**
 * ARM 8 (#3240) — THE ESCAPE REVIEW, IN STEP ACROSS THE THREE PLACES THAT CARRY IT. Owner decision Q-SI1 A:
 * a PR that closes a `type:bug` issue answers two questions in its body (which check should have caught the
 * bug, and what now stops it escaping that way), the reviewer checks the answers, and CONTRIBUTING says
 * why. Each place is useless without the others: a template section nobody is told to fill, or a review
 * step with no section to read, reads as a process while doing nothing. So each place must still carry
 * its own marker. The markers are authored literals here, never read from one document to check another
 * (`docs/34` shape 2): the template's is its HEADING, because the heading is what a PR body inherits.
 * Not a gate on PR bodies: a PR body is not in the tree, so whether a given bug fix filled it in is the
 * reviewer's to check.
 */
export const ESCAPE_REVIEW_PLACES: readonly { label: string; path: string; marker: RegExp }[] = [
  { label: '.github/pull_request_template.md', path: resolve(repo, '.github/pull_request_template.md'), marker: /^## Escape review$/m },
  { label: 'CONTRIBUTING.md', path: resolve(repo, 'CONTRIBUTING.md'), marker: /\*\*Escape review\*\* section/ },
  { label: '.claude/commands/review-pr.md', path: resolve(repo, '.claude/commands/review-pr.md'), marker: /\*\*Escape review\*\* section/ },
];
/** The labels of the places whose text no longer carries their escape-review marker. */
export const escapeReviewGaps = (places: readonly { label: string; text: string; marker: RegExp }[]): string[] =>
  places.filter((pl) => !pl.marker.test(pl.text)).map((pl) => pl.label);

// ---- SELF-CHECK: can the gate still see what it claims to, and can it still fail? ------------------
// Every sample below drives `parseSteps`/`gateTokensOf`/`findGaps` directly — the functions the real
// run below also calls — never a reimplementation of the parsing or matching logic. Each sample is
// phrased to test one specific claim this file makes, in both directions where the claim has two.
const SAMPLE_YAML = `
jobs:
  gates:
    steps:
      - uses: actions/checkout@v7

      - name: Install workspace deps
        run: npm ci

      - name: Sample unit tests
        run: npx --yes tsx@4 packages/engine/sample-test.ts

      - name: Typecheck sample
        run: npm run -w @prism3/sample typecheck

      - name: "Sample gate: has a colon"
        run: |
          set -euo pipefail
          if grep -q "x" sample.js; then
            exit 1
          fi

      - name: Drift gate still covers the full artifact set
        run: |
          set -euo pipefail
          count=$(npx --yes tsx@4 packages/engine/sample-test.ts | grep -oE '[0-9]+ things')
`;

const selfFails: string[] = [];
const steps = parseSteps(SAMPLE_YAML);

// 1. Parsing: the right step COUNT and NAMES, including the quoted-colon trap (#298's original bug)
//    and the block-scalar form, before trusting anything built on top of it.
const names = steps.map((s) => s.name);
if (!names.includes('Sample gate: has a colon')) selfFails.push('a quoted step name with an interior colon is truncated or dropped');
if (steps.some((s) => s.name === 'Install workspace deps' && s.run !== 'npm ci')) selfFails.push('a single-line `run:` is parsed wrong');
const driftStep = steps.find((s) => s.name === 'Drift gate still covers the full artifact set');
if (!driftStep || !driftStep.run.includes('npx --yes tsx@4 packages/engine/sample-test.ts')) selfFails.push('a block-scalar `run: |` step is parsed wrong');

// 2. Candidacy: `npm ci` and a grep-only block script must NOT be candidates; `npx tsx` and `npm run`
//    steps MUST be, and the named exclusion must suppress a step that would otherwise match by shape.
if (gateTokensOf(steps.find((s) => s.name === 'Install workspace deps')!.run).length) selfFails.push('`npm ci` is wrongly treated as a gate step');
if (gateTokensOf(steps.find((s) => s.name === 'Sample gate: has a colon')!.run).length) selfFails.push('a grep-only block script is wrongly treated as a gate step');
if (!gateTokensOf(steps.find((s) => s.name === 'Sample unit tests')!.run).length) selfFails.push('an `npx tsx` step is no longer detected as a gate step');
if (!gateTokensOf(steps.find((s) => s.name === 'Typecheck sample')!.run).length) selfFails.push('an `npm run` step is no longer detected as a gate step');
// #1934: every spelling of the workspace flag, before or after the script, gives the script and the workspace.
for (const run of ['npm run --workspace @prism3/plugin test:start', 'npm run test:start --workspace=@prism3/plugin',
  'npm run -w @prism3/plugin test:start', 'npm run test:start -w @prism3/plugin', 'npm run --workspace=@prism3/plugin test:start -- --flag']) {
  const got = JSON.stringify(gateTokensOf(run));
  if (got !== JSON.stringify([['test:start', '@prism3/plugin']])) selfFails.push(`#1934 the npm run tokens of \`${run}\` are ${got}, not the script and its workspace`);
}
// #2981: a script a step runs by `sh` or `bash` is a gate step, named by its path; one merely mentioned is not.
for (const run of ['sh tools/Sample/mutations.sh', 'bash .github/scripts/test-Sample.sh']) {
  if (JSON.stringify(gateTokensOf(run)) !== JSON.stringify([[run.split(' ')[1]]])) selfFails.push(`a script step is not detected as a gate step by its path: ${run}`);
}
if (gateTokensOf('echo see bash .github/scripts/x.sh').length) selfFails.push('a script named mid-line is wrongly treated as a gate step');
if (findGaps([{ name: 'Install Chromium for the browser gates (#2323)', run: 'bash .github/scripts/install-Sample.sh' }], [{ label: 'D', lines: [] }]).length) {
  selfFails.push('the prose arm demands documentation for a named install step');
}

// 3. Token extraction: the `.ts` filename for npx-tsx; script+workspace, ORDER-AGNOSTIC, for npm run.
const tsTokens = gateTokensOf(steps.find((s) => s.name === 'Sample unit tests')!.run);
if (!tsTokens.some((t) => t.length === 1 && t[0] === 'sample-test.ts')) selfFails.push('the npx-tsx filename token is wrong');
const npmTokensCiOrder = gateTokensOf('npm run -w @prism3/sample typecheck');
const npmTokensDocOrder = gateTokensOf('npm run typecheck -w @prism3/sample');
const setsEqual = (a: string[][], b: string[][]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
if (!setsEqual(npmTokensCiOrder, npmTokensDocOrder)) selfFails.push('npm-run token extraction is sensitive to `-w` argument order');

// 4. docHas: substance match, ORDER-AGNOSTIC WITHIN A LINE — both directions.
if (!docHas(['the sample workspace runs typecheck via @prism3/sample'], ['typecheck', '@prism3/sample'])) {
  selfFails.push('docHas no longer accepts tokens present out of order on one line');
}
if (docHas(['the sample workspace runs typecheck only'], ['typecheck', '@prism3/sample'])) {
  selfFails.push('docHas is satisfied when a required token is actually missing (false pass)');
}

// 4a. #728's defect, as an assertion: tokens scattered across UNRELATED LINES must NOT match. The
//     `test`/workspace pair is the real case — three ci.yml steps have `test` as their script token,
//     and both words occur in all three documents for reasons that have nothing to do with the step.
if (docHas(
  ['Run the plugin tests before pushing.', 'The @prism3/sample workspace also builds a bundle.'],
  ['test', '@prism3/sample'],
)) {
  selfFails.push('docHas accepts tokens assembled from two unrelated lines (#728 reintroduced)');
}
// ...and the co-occurrence rule must not turn the tolerance above into a false positive: the same two
// tokens ON one line still match, in either argument order.
for (const spelling of ['npm run test -w @prism3/sample', 'npm run -w @prism3/sample test']) {
  if (!docHas([spelling], ['test', '@prism3/sample'])) {
    selfFails.push(`docHas rejects a genuinely documented step written as \`${spelling}\``);
  }
}
// When tokens fail only to CO-OCCUR, the report must name them rather than claim nothing was found —
// otherwise the message reads "no mention of test" about a document that says `test` twice.
const scatter = missingTokens(['a test somewhere', 'and @prism3/sample elsewhere'], ['test', '@prism3/sample']);
if (scatter.length !== 2) selfFails.push('a co-occurrence failure does not report both tokens');

// 4b. sliceRegion — the #704 fix's own boundary logic, in both directions, plus the empty case that
//     the region floor depends on being detectable.
const SAMPLE_DOC = [
  '## 2. Something else',
  'mentions sample-test.ts in passing — this is OUTSIDE the promise region',
  '## 3. The gates',
  'run npx tsx packages/engine/other-test.ts',
  '## 4. After',
  'trailing prose',
].join('\n');
const region = sliceRegion(SAMPLE_DOC, { start: /^## 3\. The gates\b/, end: /^## \d+\./ });
if (region.length !== 1 || !region[0].includes('other-test.ts')) {
  selfFails.push('sliceRegion does not stop at the next sibling heading');
}
if (region.some((l) => l.includes('sample-test.ts'))) {
  selfFails.push('sliceRegion leaks content from BEFORE the region — the #704 false pass');
}
if (sliceRegion(SAMPLE_DOC, { start: /^## 9\. Nope\b/, end: /^## / }).length !== 0) {
  selfFails.push('sliceRegion invents content for a region whose start boundary does not match');
}
// The whole point of #704, stated as an assertion at the predicate level: a mention OUTSIDE the region
// must not satisfy a gate. Same tokens, same document, two different scopes, two different answers.
const wholeFile = SAMPLE_DOC.split('\n');
if (!docHas(wholeFile, ['sample-test.ts'])) selfFails.push('the sample doc no longer mentions the token at all — this sample cannot test #704');
if (docHas(region, ['sample-test.ts'])) {
  selfFails.push('a gate mentioned OUTSIDE the promise region still satisfies the check (#704 reintroduced)');
}

// 4c. The README pointer contract — both directions, driven through `missingTokens`, the same
//     function the real check below calls. A pointer check that cannot fail is worse than no pointer
//     check, because it makes the README look covered. Note the pointers are two ONE-token sets, so
//     they may legitimately sit on different lines — see REQUIRED_POINTERS.
if (lostPointersIn(['summary only; the gates live elsewhere']).length !== REQUIRED_POINTERS.length) {
  selfFails.push('the README pointer check passes a doc naming neither authority (it cannot fail)');
}
if (lostPointersIn(['the full list is in .github/workflows/ci.yml', 'the checklist is in CONTRIBUTING.md']).length) {
  selfFails.push('the README pointer check flags a doc that names both authorities on separate lines (false positive)');
}
if (!lostPointersIn(['see .github/workflows/ci.yml for the full list']).includes('CONTRIBUTING.md')) {
  selfFails.push('the README pointer check is satisfied by naming only one of the two authorities');
}

// 5. findGaps end to end — the core "can this gate actually fail" proof (docs/34's central test).
//    A doc missing a real gate's token must produce a finding NAMING that step and that doc; the same
//    doc, once it mentions the token, must produce none for it. And the named exclusion must survive
//    all the way through `findGaps`, not just `gateTokensOf` in isolation.
const docsMissingSample = [
  { label: 'DocA §Gates', lines: ['nothing relevant here'] },
  { label: 'DocB §Gates', lines: ['run sample-test.ts before pushing'] },
];
const gapsMissing = findGaps(steps, docsMissingSample);
if (!gapsMissing.some((f) => f.step === 'Sample unit tests' && f.doc === 'DocA §Gates')) {
  selfFails.push('findGaps does not flag a doc that never mentions a real gate step (the gate cannot fail)');
}
if (gapsMissing.some((f) => f.step === 'Sample unit tests' && f.doc === 'DocB §Gates')) {
  selfFails.push('findGaps flags a doc that DOES mention the gate step (false positive)');
}
// The finding must carry the SECTION, not just the file — "missing from CLAUDE.md" sends a reader to a
// 25,000-character document; "missing from CLAUDE.md §4" sends them to the checklist (#704's Do list).
if (!gapsMissing.every((f) => f.doc.includes('§'))) {
  selfFails.push('a finding names a document without naming the section inside it');
}
if (gapsMissing.some((f) => f.step === 'Drift gate still covers the full artifact set')) {
  selfFails.push('the named exclusion did not survive into findGaps — the meta-check step is being required in the docs');
}
if (gapsMissing.some((f) => f.step === 'Install workspace deps' || f.step === 'Sample gate: has a colon')) {
  selfFails.push('a non-gate step (npm ci / grep-only script) produced a finding');
}

// 6. ARM 3 — the runner-list comparison, in BOTH directions, over the sample steps rather than the
//    real ones, so these assertions do not depend on what ci.yml happens to contain today. Each
//    direction must fail on its own defect and stay silent on the other's.
const sampleRunnable = runnableCiSteps(steps).map((s) => s.name);
if (sampleRunnable.includes('Install workspace deps')) {
  selfFails.push('the named install exclusion leaked into arm 3 — verify.ts would be required to run `npm ci` as a gate');
}
if (!sampleRunnable.includes('Sample gate: has a colon')) {
  selfFails.push("arm 3's scope excludes the inline-script step — a runner would not be required to implement it, which is how the node:-builtin check would go unrun");
}
const agreeing = runnerListDiff(steps, sampleRunnable);
if (agreeing.unrun.length || agreeing.extra.length) {
  selfFails.push('arm 3 reports a disagreement between two identical lists (false positive)');
}
const dropped = runnerListDiff(steps, sampleRunnable.filter((n) => n !== 'Typecheck sample'));
if (!dropped.unrun.includes('Typecheck sample') || dropped.extra.length) {
  selfFails.push('arm 3 misses a ci.yml step the runner does not run — the direction that lets the runner go short');
}
const invented = runnerListDiff(steps, [...sampleRunnable, 'A gate CI does not have']);
if (!invented.extra.includes('A gate CI does not have') || invented.unrun.length) {
  selfFails.push('arm 3 misses a runner gate ci.yml does not have — the direction that makes ci.yml checkable at all (#789)');
}

// 7. ARM 4 — the orphan check, driven through the SHIPPED function from `verify.ts` (never a copy of
//    its matching logic), over hand-made inputs. Both directions: a named file must not be flagged, an
//    unnamed one must be.
if (orphanGateFiles('        run: npx tsx packages/engine/lint-known.ts', ['packages/engine/lint-known.ts']).length) {
  selfFails.push('arm 4 flags a gate file ci.yml names directly (false positive)');
}
if (!orphanGateFiles('        run: npx tsx packages/engine/lint-known.ts', ['packages/engine/lint-orphan.ts']).includes('packages/engine/lint-orphan.ts')) {
  selfFails.push('arm 4 misses a gate file named nowhere in ci.yml — the one case no comparison of lists can reach');
}

// 8. ARM 5 (#1919) — the argv comparison. Every expectation below is a LITERAL array or a literal step
//    name, never `canonicalArgv` applied to the other side: the normalizer is the one thing both sides
//    of this arm go through, so it is pinned from outside (docs/34, shape 11). The literals are MIXED
//    CASE on purpose (#1933's review): with all-lowercase literals, a normalizer that lowercased every
//    word passed every check here while making `--Check` and `--check` the same flag.
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// 8a. The word split: setup lines are skipped, the invocation is split, a block scalar parsed by the
//     shipped `parseSteps` reaches it intact.
const ARGV_YAML = `
jobs:
  gates:
    steps:
      - name: Sample audit
        run: |
          npx playwright install --with-deps chromium
          npm run -w @prism3/Sample audit:Sample -- --check-Sample
`;
const auditStep = parseSteps(ARGV_YAML).find((s) => s.name === 'Sample audit');
if (!auditStep || !same(ciInvocationsOf(auditStep.run), [['npm', 'run', '-w', '@prism3/Sample', 'audit:Sample', '--', '--check-Sample']])) {
  selfFails.push('arm 5 does not read a block-scalar step as one invocation with its flag (setup line skipped, `--` and the flag kept)');
}
if (!same(ciInvocationsOf('npx --yes tsx@4 packages/engine/Regen.ts --Check'), [['npx', '--yes', 'tsx@4', 'packages/engine/Regen.ts', '--Check']])) {
  selfFails.push('arm 5 splits an `npx tsx` invocation wrong');
}
if (!same(ciInvocationsOf('bash .github/scripts/test-Sample.sh'), [['bash', '.github/scripts/test-Sample.sh']])) {
  selfFails.push('arm 5 does not see a `bash` invocation (#2981)');
}
if (!same(ciInvocationsOf('sh tools/Sample/mutations.sh'), [['sh', 'tools/Sample/mutations.sh']])) {
  selfFails.push('arm 5 does not see an `sh` invocation');
}
// 8b. The one normalization, both directions: workspace placement and spelling collapse to ONE form;
//     the `--` separator, the tsx pin and the case of every word do NOT.
const CANON = ['npm', 'run', '-w', '@prism3/Sample', 'audit:Sample', '--', '--check-Sample'];
for (const spelling of [
  ['npm', 'run', 'audit:Sample', '-w', '@prism3/Sample', '--', '--check-Sample'],
  ['npm', 'run', '--workspace', '@prism3/Sample', 'audit:Sample', '--', '--check-Sample'],
  ['npm', 'run', 'audit:Sample', '--workspace=@prism3/Sample', '--', '--check-Sample'],
]) {
  if (!same(canonicalArgv(spelling), CANON)) selfFails.push(`arm 5 does not normalize the equivalent spelling \`${spelling.join(' ')}\``);
}
if (same(canonicalArgv(['npm', 'run', '-w', '@prism3/Sample', 'audit:Sample', '--check-Sample']), CANON)) {
  selfFails.push('arm 5 treats `s --flag` (a flag npm reads) as `s -- --flag` (a flag the script reads)');
}
if (!same(canonicalArgv(['npx', '--yes', 'tsx@4', 'A.ts', '--Check']), ['npx', '--yes', 'tsx@4', 'A.ts', '--Check'])) {
  selfFails.push('arm 5 rewrites an `npx tsx` argv it should leave literal');
}
// 8c. runnerArgvDiff end to end over hand-made steps and rows: silent on agreement and on an
//     equivalent spelling; fires BY STEP NAME on #1919's R7 in both directions, on a positional
//     argument, on a case difference, on an `sh` argument, on an env prefix or `export` line, on shell
//     syntax, on two invocations and on every second-command shape #1933's review found; skips a
//     derive row; and reports each row it reached a verdict on in `checked`.
const S = (name: string, run: string): Step => ({ name, run });
const A = 'Sample audit';
const ROW = { ciStep: A, cmd: ['npm', 'run', '-w', '@prism3/Sample', 'audit:Sample', '--', '--check-Sample'] };
const CMD = 'npm run -w @prism3/Sample audit:Sample -- --check-Sample';
const argvCase = (run: string, row: { ciStep: string; cmd?: string[] } = ROW) => runnerArgvDiff([S(A, run)], [row]).findings;
const agree = runnerArgvDiff([S(A, CMD)], [ROW]);
if (agree.findings.length) {
  selfFails.push('arm 5 flags a ci.yml step and runner row that run the same argv (false positive)');
}
if (!same(agree.checked, [A])) selfFails.push('arm 5 does not report a row it compared in `checked` — the scope assertion would have nothing to count');
if (argvCase('npx playwright install --with-deps chromium\n' + CMD).length) {
  selfFails.push('arm 5 refuses the allow-listed Playwright setup line (false positive)');
}
if (argvCase('npm run audit:Sample --workspace=@prism3/Sample -- --check-Sample').length) {
  selfFails.push('arm 5 flags an equivalent workspace spelling (false positive)');
}
if (!argvCase('npm run -w @prism3/Sample audit:Sample').some((f) => f.step === A && f.problem.includes('only in verify.ts: -- --check-Sample'))) {
  selfFails.push('arm 5 misses a flag dropped from ci.yml only — #1919\'s R7');
}
if (!argvCase(CMD, { ciStep: A, cmd: ['npm', 'run', '-w', '@prism3/Sample', 'audit:Sample'] }).some((f) => f.step === A && f.problem.includes('only in ci.yml: -- --check-Sample'))) {
  selfFails.push('arm 5 misses a flag dropped from verify.ts only');
}
if (!argvCase('npm run -w @prism3/Sample audit:Sample -- --check-sample').some((f) => f.step === A && f.problem.includes('only in ci.yml: --check-sample'))) {
  selfFails.push('arm 5 treats two flags that differ only in case as one');
}
if (!runnerArgvDiff([S('Drift', 'npx --yes tsx@4 packages/engine/regen.ts')], [{ ciStep: 'Drift', cmd: ['npx', '--yes', 'tsx@4', 'packages/engine/regen.ts', '--check'] }]).findings.some((f) => f.step === 'Drift')) {
  selfFails.push('arm 5 misses `regen.ts` vs `regen.ts --check` on an npx-tsx step');
}
const shCase = runnerArgvDiff([S('Fresh', 'sh tools/Fresh/mutations.sh --quick')], [{ ciStep: 'Fresh', cmd: ['sh', 'tools/Fresh/mutations.sh'] }]);
if (!shCase.findings.some((f) => f.step === 'Fresh' && f.problem.includes('only in ci.yml: --quick')) || !same(shCase.checked, ['Fresh'])) {
  selfFails.push('arm 5 misses an argument added to an `sh` step, or does not count it as checked');
}
for (const prefix of ['GITHUB_EVENT_NAME=push ' + CMD, 'export GITHUB_EVENT_NAME=push\n' + CMD]) {
  if (!argvCase(prefix).some((f) => f.step === A && f.problem.includes('neither the step\'s command nor allow-listed setup'))) {
    selfFails.push(`arm 5 compares past environment set inside run: instead of refusing it: ${JSON.stringify(prefix)}`);
  }
}
for (const extra of [
  'node apps/studio/scripts/extra-gate.mjs',
  'npx playwright test apps/studio/e2e',
  'zsh tools/extra/gate.sh',
  'npm test -w @prism3/Sample',
  'npm run-script -w @prism3/Sample extra',
  'set +e',
]) {
  if (!argvCase(`${CMD}\n${extra}`).some((f) => f.step === A && f.problem.includes(`allow-listed setup (SETUP_LINES): ${extra}`))) {
    selfFails.push(`arm 5 lets a second, unlisted line ride along with the step's command: ${extra}`);
  }
}
if (!argvCase(`set +e\n${CMD}\ntrue`).some((f) => f.step === A && f.problem.includes('SETUP_LINES): set +e'))) {
  selfFails.push('arm 5 lets `set +e` … `true` wrap the step\'s command');
}
if (!argvCase('npm run -w @prism3/Sample audit:Sample -- "--check-Sample"').some((f) => f.step === A && f.problem.includes('shell syntax'))) {
  selfFails.push('arm 5 word-splits a quoted argument instead of refusing it');
}
if (!argvCase(`${CMD}\nsh tools/x.sh`).some((f) => f.step === A && f.problem.includes('2 invocation line(s)'))) {
  selfFails.push('arm 5 pairs a runner row with one of two ci.yml invocations');
}
const deriveCase = runnerArgvDiff([S(A, 'set -euo pipefail\ngrep -q x y.js')], [{ ciStep: A }]);
if (deriveCase.findings.length || deriveCase.checked.length) {
  selfFails.push('arm 5 compares a `derive` row, which runs no command');
}

// 5. The strict parse (#1213): the sample above parses, and #1205's break — an unquoted `: ` inside a step
//    name — is refused BY THE RULE THAT NAMES IT, not by some other rule that happens to trip.
try { parseYamlSubset(SAMPLE_YAML); } catch (e) { selfFails.push(`the strict YAML parse refuses the valid sample: ${(e as Error).message}`); }
const refusal = (yaml: string): string => { try { parseYamlSubset(yaml); return ''; } catch (e) { return (e as Error).message; } };
if (!/unquoted ': ' inside a plain value/.test(refusal(SAMPLE_YAML.replace('- name: Sample unit tests', '- name: Sample unit tests: all of them')))) selfFails.push("the strict YAML parse accepts #1205's break — an unquoted ': ' inside a step name");
if (!/unexpected indentation/.test(refusal(SAMPLE_YAML.replace('        run: npm ci', '          run: npm ci')))) selfFails.push('the strict YAML parse accepts a line indented under no parent');
if (!/duplicate key/.test(refusal(SAMPLE_YAML.replace('        run: npm ci', '        run: npm ci\n        run: npm ci')))) selfFails.push('the strict YAML parse accepts a duplicate key');
if (!/unclosed double-quoted/.test(refusal(SAMPLE_YAML.replace('"Sample gate: has a colon"', '"Sample gate: has a colon')))) selfFails.push('the strict YAML parse accepts an unclosed quote');

// 6b. THE AGGREGATOR (Q503 A), driven through the shipped `aggregatorGaps` over a hand-made workflow: silent
//     when sound, and each way of letting a failed job through named.
{
  const AGG = `jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: true
  b:
    runs-on: ubuntu-latest
    steps:
      - run: true
  gates:
    needs: [a, b]
    if: \${{ always() }}
    runs-on: ubuntu-latest
    steps:
      - name: Every gate job succeeded
        run: bash ${AGGREGATOR_SCRIPT}
`;
  const gaps = (yaml: string): string[] => aggregatorGaps(parseYamlSubset(yaml));
  if (gaps(AGG).length) selfFails.push(`the aggregator check flags a sound workflow: ${gaps(AGG).join('; ')}`);
  if (!gaps(AGG.replace('needs: [a, b]', 'needs: [a]')).some((p) => p.includes('does not need `b`'))) selfFails.push('the aggregator check misses a job left out of `needs`');
  if (!gaps(AGG.replace('needs: [a, b]', 'needs: [a, b, c]')).some((p) => p.includes('needs `c`'))) selfFails.push('the aggregator check misses a `needs` entry that is no job');
  if (!gaps(AGG.replace(/ {4}if: .*\n/, '')).some((p) => p.includes('always()'))) selfFails.push('the aggregator check misses a missing `if: always()`');
  if (!gaps(AGG.replace(`bash ${AGGREGATOR_SCRIPT}`, 'true')).some((p) => p.includes(AGGREGATOR_SCRIPT))) selfFails.push('the aggregator check misses a `gates` job that does not run the script');
  if (!gaps(AGG.replace('  gates:', '  other:')).some((p) => p.startsWith(`no \`${AGGREGATOR_JOB}\` job`))) selfFails.push('the aggregator check misses a workflow with no `gates` job');
}

// 6c. THE DOCS-ONLY EXEMPTION (#3698 R4, #4108), driven through the shipped `exemptionGaps` over a hand-made workflow.
{
  const IF = `        if: ${EXEMPTION_IF}\n`;
  const DECIDE = `      - name: ${DECISION_STEP}
        id: docs-only
        env:
          EVENT: \${{ github.event_name }}
          BASE: \${{ github.event.pull_request.base.sha }}
          HEAD: \${{ github.event.pull_request.head.sha }}
        run: bash ${DOCS_ONLY_SCRIPT}
`;
  const W = `jobs:
  engine:
    steps:
      - name: Sample engine gate
        run: true
  web:
    outputs:
      docs_only: ${EXEMPTION_OUTPUT}
    steps:
      - uses: actions/setup-node@v1
${DECIDE}      - name: Install
${IF}        run: bash .github/scripts/install-chromium.sh
      - name: Sample web gate
${IF}        run: npm run sample
  gates:
    if: \${{ always() }}
    steps:
${DECIDE}      - name: Every gate job succeeded
        env:
          DOCS_ONLY: ${EXEMPTION_OUTPUT}
          NEEDS: ${AGGREGATOR_NEEDS}
        run: bash ${AGGREGATOR_SCRIPT}
      - name: ${AGGREGATOR_EXEMPT_STEPS[1]}
${IF}        run: npm run sample-shards
`;
  const SCRIPT = 'EXEMPT_JOBS="web"\n';
  const gaps = (yaml: string, script = SCRIPT): string[] => exemptionGaps(parseYamlSubset(yaml), script);
  const named = (yaml: string, text: string, script = SCRIPT): boolean => (yaml !== W || script !== SCRIPT) && gaps(yaml, script).some((p) => p.includes(text));
  if (gaps(W).length) selfFails.push(`the exemption check flags a sound workflow: ${gaps(W).join('; ')}`);
  if (!named(W.replace('Sample engine gate\n', `Sample engine gate\n${IF}`), '`engine` step "Sample engine gate" carries the docs-only `if:`')) selfFails.push('the exemption check misses the docs-only `if:` on a job that is not exempt');
  if (!named(W, '`engine` has no step', 'EXEMPT_JOBS="web engine"\n')) selfFails.push('the exemption check misses a listed job that decides nothing');
  if (!named(W.replace('run: bash .github/scripts/install-chromium.sh', 'run: true'), '`web` is in EXEMPT_JOBS and is not a browser job')) selfFails.push('the exemption check misses an exempt job that is not a browser job');
  if (!named(W, 'EXEMPT_JOBS lists `gone`', 'EXEMPT_JOBS="web gone"\n')) selfFails.push('the exemption check misses a listed job that does not exist');
  if (!named(W, '`web` step "Sample web gate" carries', 'EXEMPT_JOBS="other"\n')) selfFails.push('the exemption check misses an exempting job the script does not list');
  if (!named(W.replace(`Sample web gate\n${IF}`, 'Sample web gate\n'), '`web` step "Sample web gate" comes after the docs-only decision without')) selfFails.push('the exemption check misses a step that would run unbuilt on a docs-only PR');
  if (!named(W.replace('    outputs:\n      docs_only: ' + EXEMPTION_OUTPUT + '\n', ''), '`web` does not output `docs_only')) selfFails.push('the exemption check misses an exempt job that does not say it skipped');
  if (!named(W.replace('  web:\n', "  web:\n    if: ${{ failure() }}\n"), 'job `web` carries `if:')) selfFails.push('the exemption check misses a job that can be skipped whole');
  if (!named(W.replace(DECIDE, DECIDE.replace('pull_request.head.sha', 'pull_request.base.sha')), "`web`'s \"" + DECISION_STEP)) selfFails.push('the exemption check misses a decision made on the wrong SHAs');
  if (!named(W.replace(`          DOCS_ONLY: ${EXEMPTION_OUTPUT}\n`, '          OTHER: x\n'), '`gates` does not pass its own decision')) selfFails.push('the exemption check misses a `gates` job that takes the others at their word');
  for (const [how, line] of [['typed in', `          NEEDS: '{"engine":{"result":"success"}}'\n`], ['dropped', '']] as const)
    if (!named(W.replace(`          NEEDS: ${AGGREGATOR_NEEDS}\n`, line), "`gates` does not hand")) selfFails.push(`the exemption check misses a \`gates\` job whose NEEDS is ${how} (#6208)`);
  if (!named(W.replace('Every gate job succeeded\n', `Every gate job succeeded\n${IF}`), '`gates` step "Every gate job succeeded" carries')) selfFails.push('the exemption check misses a `gates` step that skips the roll-up itself');
  if (!named(W, 'no EXEMPT_JOBS', 'nothing\n')) selfFails.push('the exemption check reads a script with no EXEMPT_JOBS line as sound');
}

// 6d. THE EXACT PINS (#3698 R4), driven through the shipped `pinGaps` over hand-made files.
{
  const W = `jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v7
        with:
          node-version-file: ${NODE_VERSION_FILE}
      - run: npx tsx verify.ts
`;
  const PKG = '{"devDependencies":{"tsx":"4.23.15"}}';
  const gaps = (yaml = W, pkg = PKG, node = '22.23.4\n'): string[] => pinGaps(parseYamlSubset(yaml), pkg, node);
  if (gaps().length) selfFails.push(`the pin check flags sound pins: ${gaps().join('; ')}`);
  if (!gaps(W, '{"devDependencies":{"tsx":"^4.23.15"}}').some((p) => p.includes('pins tsx as "^4.23.15"'))) selfFails.push('the pin check misses a tsx range in package.json');
  if (!gaps(W, '{}').some((p) => p.includes('pins tsx as undefined'))) selfFails.push('the pin check misses a missing tsx pin');
  if (!gaps(W, PKG, '22\n').some((p) => p.includes('not an exact x.y.z'))) selfFails.push('the pin check misses a floating .node-version');
  if (!gaps(W.replace('npx tsx verify.ts', 'npx --yes tsx@4 verify.ts')).some((p) => p.includes('`tsx@` spec'))) selfFails.push('the pin check misses a `tsx@` spec on a CI step');
  if (!gaps(W.replace(`node-version-file: ${NODE_VERSION_FILE}`, 'node-version: 22')).some((p) => p.includes('does not read'))) selfFails.push('the pin check misses a setup-node step that does not read .node-version');
  if (!gaps(W.replace(`node-version-file: ${NODE_VERSION_FILE}`, `node-version-file: ${NODE_VERSION_FILE}\n          node-version: 22`)).some((p) => p.includes('names its own'))) selfFails.push('the pin check misses a setup-node step that also names node-version');
}

// 6d2. THE ACTION PINS (#5999), through the shipped `actionPinGaps` over hand-made workflows.
{
  const SHA = 'a'.repeat(40);
  const W = `jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@${SHA} # v7.0.1\n      - name: c\n        uses: actions/cache/save@${SHA} # v6.1.0\n      - uses: ./.github/actions/own\n`;
  const gaps = (text: string, more: { name: string; text: string }[] = []): string[] => actionPinGaps([{ name: 'w.yml', text }, ...more]);
  if (gaps(W).length) selfFails.push(`the action-pin check flags sound pins: ${gaps(W).join('; ')}`);
  for (const bad of ['v7', 'main', SHA.slice(0, 12), 'A'.repeat(40)]) if (!gaps(W.replace(`checkout@${SHA} # v7.0.1`, `checkout@${bad}`)).some((p) => p.includes(`actions/checkout@${bad}\` is not pinned`))) selfFails.push(`the action-pin check takes \`@${bad}\` as a pin`);
  if (!gaps(W.replace(`checkout@${SHA} # v7.0.1`, 'checkout')).some((p) => p.includes('is not pinned'))) selfFails.push('the action-pin check misses an action with no version');
  if (!gaps(W.replace(' # v6.1.0', '')).some((p) => p.includes('cache/save') && p.includes('comment naming its release'))) selfFails.push('the action-pin check misses a pin with no release comment');
  if (!gaps(W + `      - uses: actions/checkout@${SHA}\n`).some((p) => p.includes('checkout') && p.includes('comment naming its release'))) selfFails.push('the action-pin check misses a pin with no release comment beside one that has it');
  if (!gaps(W, [{ name: 'x.yml', text: W.replace(`checkout@${SHA}`, `checkout@${'b'.repeat(40)}`) }]).some((p) => p.startsWith('x.yml: actions/checkout is pinned to bbbbbbbbbbbb'))) selfFails.push('the action-pin check misses one action pinned to two commits');
}

// 6e. THE TRIGGERS (#3698 R3), through the shipped `triggerGaps` over hand-made `on:` maps.
{
  const ON = `on:
  pull_request:
  workflow_call:
  merge_group:
    types: [checks_requested]
env:
  MERGE_GROUP_BASE_SHA: \${{ github.event.merge_group.base_sha }}
jobs:
  a:
    runs-on: ubuntu-latest
    if: \${{ needs.changes.outputs.docs_only != 'true' }}
    steps:
      - name: s
        run: true
`;
  const gaps = (yaml: string): string[] => triggerGaps(parseYamlSubset(yaml));
  if (gaps(ON).length) selfFails.push(`the trigger check flags a sound workflow: ${gaps(ON).join('; ')}`);
  if (!gaps(ON.replace('  merge_group:\n    types: [checks_requested]\n', '')).some((p) => p.includes('`merge_group`'))) selfFails.push('the trigger check misses a dropped `merge_group` trigger');
  if (!gaps(ON.replace('[checks_requested]', '[other]')).some((p) => p.includes('checks_requested'))) selfFails.push('the trigger check misses a `merge_group` without `checks_requested`');
  if (!gaps(ON.replace('  pull_request:\n', '')).some((p) => p.includes('`pull_request`'))) selfFails.push('the trigger check misses a dropped `pull_request` trigger');
  if (!gaps(ON.replace('  workflow_call:\n', '')).some((p) => p.includes('push to `main`'))) selfFails.push('the trigger check misses a workflow the push run can no longer call');
  if (!gaps(ON.replace('  workflow_call:\n', '  workflow_call:\n  push:\n    branches: [main]\n')).some((p) => p.includes('also starts on `push`'))) selfFails.push('the trigger check misses a second start on `push`');
  // #4106 — the merge-group base and the event-reading `if:`.
  if (!gaps(ON.replace(/env:\n {2}MERGE_GROUP_BASE_SHA: .*\n/, '')).some((p) => p.includes('does not set `MERGE_GROUP_BASE_SHA'))) selfFails.push('the trigger check misses a dropped `MERGE_GROUP_BASE_SHA` env');
  if (!gaps(ON.replace('merge_group.base_sha', 'merge_group.head_sha')).some((p) => p.includes('does not set `MERGE_GROUP_BASE_SHA'))) selfFails.push('the trigger check misses `MERGE_GROUP_BASE_SHA` set to the wrong field');
  if (!gaps(ON.replace("needs.changes.outputs.docs_only != 'true'", "github.event_name == 'pull_request'")).some((p) => p.includes('job `a` runs'))) selfFails.push('the trigger check misses a job `if:` that reads the event');
  if (!gaps(ON.replace('        run: true\n', "        if: github.base_ref == 'main'\n        run: true\n")).some((p) => p.includes('step "s" runs'))) selfFails.push('the trigger check misses a step `if:` that reads a base ref');
  if (!gaps(ON.replace('        run: true\n', '        env:\n          MERGE_GROUP_BASE_SHA: x\n        run: true\n')).some((p) => p.includes('step "s" sets'))) selfFails.push('the trigger check misses a step that sets `MERGE_GROUP_BASE_SHA` again');
}

// 6e1. THE PUSH TO `main` (#6147): the committed file is sound, and each edit that could let a push pass unrun is named.
{
  const W = readFileSync(resolve(repo, MAIN_PUSH_WORKFLOW), 'utf8');
  // An unsound file is reported by name further down; editing it again here can only crash on a key it already has.
  const unsound = mainPushGaps(parseYamlSubset(W)).length > 0;
  const named = (from: string, to: string, text: string): void => {
    if (unsound) return;
    const t = W.replace(from, to);
    if (t === W || !mainPushGaps(parseYamlSubset(t)).some((p) => p.includes(text))) selfFails.push(`the main-push check misses ${JSON.stringify(from)} made ${JSON.stringify(to)}`);
  };
  named('branches: [main]', 'branches: [dev]', '`on` is');
  named("run == '' }}", "run != '' }}", '`jobs.all` is');
  named('!cancelled() && ', '', '`jobs.all` is');
  named('uses: ./.github/workflows/ci.yml', 'uses: ./.github/workflows/other.yml', '`jobs.all` is');
  named('if: ${{ always() }}', 'if: ${{ failure() }}', '`jobs.gates.if` is');
  named('    if: ${{ always() }}\n', '    if: ${{ always() }}\n    continue-on-error: true\n', '`gates` carries `continue-on-error`');
  named('    outputs:\n', '    continue-on-error: true\n    outputs:\n', '`lookup` carries `continue-on-error`');
  named('          GH_TOKEN: ', '          PRISM3_API: http://localhost\n          GH_TOKEN: ', "`lookup`'s script step's env carries `PRISM3_API`");
  named('needs: [lookup, all]', 'needs: [lookup]', '`jobs.gates.needs` is');
  named('push-relies.sh decide', 'push-relies.sh lookup', '`gates` does not check out and then run');
  named('      actions: read', '      actions: write', '`jobs.lookup.permissions` is');
  named('\njobs:\n', '\nenv:\n  PRISM3_API: http://localhost\njobs:\n', 'the workflow carries `env`');
  named('\njobs:\n', '\ndefaults:\n  run:\n    shell: true {0}\njobs:\n', 'the workflow carries `defaults`');
}

// 6e2. THE TOKEN SCOPE (#4126), through the shipped `permissionGaps` over hand-made workflows.
{
  const W = `on:
  pull_request:
permissions:
  contents: read
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: true
`;
  const gaps = (yaml: string): string[] => permissionGaps(parseYamlSubset(yaml));
  if (gaps(W).length) selfFails.push(`the permissions check flags a sound workflow: ${gaps(W).join('; ')}`);
  if (!gaps(W.replace('permissions:\n  contents: read\n', '')).some((p) => p.includes('no top-level `permissions:`'))) selfFails.push('the permissions check misses a workflow with no top-level `permissions:`');
  if (!gaps(W.replace('contents: read', 'contents: write')).some((p) => p.includes('top-level `permissions:` is'))) selfFails.push('the permissions check misses `contents: write` at the top');
  if (!gaps(W.replace('  contents: read\n', '  contents: read\n  pull-requests: write\n')).some((p) => p.includes('top-level `permissions:` is'))) selfFails.push('the permissions check misses an extra scope at the top');
  if (!gaps(W.replace('permissions:\n  contents: read\n', 'permissions: write-all\n')).some((p) => p.includes('top-level `permissions:` is'))) selfFails.push('the permissions check misses `permissions: write-all`');
  if (!gaps(W.replace('    runs-on: ubuntu-latest\n', '    runs-on: ubuntu-latest\n    permissions:\n      statuses: write\n')).some((p) => p.includes('job `a` sets'))) selfFails.push('the permissions check misses a job that widens with no registered grant');
}

// 6f. THE FOLD BOT (#3698 R1), through the shipped `foldWorkflowGaps` over mutations of the real file.
{
  const real = readFileSync(resolve(repo, FOLD_WORKFLOW), 'utf8');
  const gaps = foldWorkflowGaps;
  if (gaps(real).length) selfFails.push(`the fold-bot check flags the real workflow: ${gaps(real).join('; ')}`);
  if (!gaps(real.replace(/GH_TOKEN: \$\{\{ secrets\.FOLD_TOKEN \}\}/g, 'GH_TOKEN: ${{ github.token }}')).some((p) => p.includes('GITHUB_TOKEN/github.token'))) selfFails.push('the fold-bot check misses the default token');
  if (!gaps(real.replace('if [ -z "$FOLD_TOKEN" ]; then', 'if false; then')).some((p) => p.includes('unset'))) selfFails.push('the fold-bot check misses a missing token check');
  if (!gaps(real.replace('startswith("fold/")', 'startswith("x/")')).some((p) => p.includes('already open'))) selfFails.push('the fold-bot check misses a dropped open-fold refusal');
  // A refusal that exits 0 must not borrow the next step's `exit 1` (review of #3749, mutation C).
  const tokenExit0 = real.replace(/(if \[ -z "\$FOLD_TOKEN" \]; then[^]*?)exit 1/, '$1exit 0');
  if (tokenExit0 === real || !gaps(tokenExit0).some((p) => p.includes('unset'))) selfFails.push('the fold-bot check misses a token check that exits 0');
  const openExit0 = real.replace(/(startswith\("fold\/"\)[^]*?)exit 1/, '$1exit 0');
  if (openExit0 === real || !gaps(openExit0).some((p) => p.includes('already open'))) selfFails.push('the fold-bot check misses an open-fold refusal that exits 0');
  if (!gaps(`${real}\n          gh pr merge --squash\n`).some((p) => p.includes('merges'))) selfFails.push('the fold-bot check misses a bot that merges');
  // #5986: the cadence, and what a run with nothing to open does.
  const swap = (from: string, to: string): string => { const t = real.replace(from, to); if (t === real) selfFails.push(`the fold-bot drill found nothing to change: ${from}`); return t; };
  if (!gaps(swap("  schedule:\n    - cron: '37 8 * * *'\n", '')).some((p) => p.includes('once a day (cron: none)'))) selfFails.push('the fold-bot check misses a dropped schedule');
  if (!gaps(swap("'37 8 * * *'", "'37 8 * * 1'")).some((p) => p.includes('once a day'))) selfFails.push('the fold-bot check misses a weekly schedule');
  if (!gaps(swap("'37 8 * * *'", "'37 18 * * *'")).some((p) => p.includes('US Central'))) selfFails.push('the fold-bot check misses a daytime schedule');
  if (foldBotRuns(real).length) selfFails.push(`the fold-bot run flags the real workflow: ${foldBotRuns(real).join('; ')}`);
  const NO_TOKEN = 'a scheduled run with no FOLD_TOKEN', ONE_OPEN = 'a scheduled run with a fold PR open';
  const quiet = 'if [ "$GITHUB_EVENT_NAME" = "schedule" ]; then';
  if (!foldBotRuns(swap(quiet, 'if false; then')).some((p) => p.startsWith(NO_TOKEN))) selfFails.push('the fold-bot run misses a red scheduled run with no token');
  if (!foldBotRuns(real.split(quiet).join('if false; then')).some((p) => p.startsWith(ONE_OPEN))) selfFails.push('the fold-bot run misses a red scheduled run with a fold open');
  if (!foldBotRuns(real.split(quiet).join('if true; then')).some((p) => p.startsWith('a run by hand with no FOLD_TOKEN'))) selfFails.push('the fold-bot run misses a green run by hand with no token');
  if (!foldBotRuns(swap("        if: steps.open.outputs.clear == 'true'\n        run: |", '        run: |')).some((p) => p.includes('"Plan the fold"'))) selfFails.push('the fold-bot run misses a second fold opened while one is open');
  // #6277's review: a fork's branch, a third trigger, the token on disk or in a step that installs, a merge through the API.
  if (!foldBotRuns(swap('(.isCrossRepository | not) and ', '')).some((p) => p.startsWith('a scheduled run while a fork'))) selfFails.push('the fold-bot run misses a fork that stops the fold');
  if (!foldBotRuns(swap('--json headRefName,isCrossRepository', '--json headRefName')).some((p) => p.startsWith('a scheduled run while a fork'))) selfFails.push('the fold-bot run misses a field the filter reads and the list does not ask for');
  if (!foldBotRuns(swap('          gh auth setup-git\n', '')).some((p) => p.startsWith('the push ran'))) selfFails.push('the fold-bot run misses a push with no credentials');
  if (!gaps(swap('  workflow_dispatch:\n', '  workflow_dispatch:\n  pull_request_target:\n')).some((p) => p.includes('pull_request_target'))) selfFails.push('the fold-bot check misses a trigger a fork can start');
  if (!gaps(swap('          persist-credentials: false\n', '')).some((p) => p.includes('persist-credentials'))) selfFails.push('the fold-bot check misses credentials left on disk');
  if (!gaps(swap('        run: npm ci\n', '        env:\n          T: ${{ secrets.FOLD_TOKEN }}\n        run: npm ci\n')).some((p) => p.includes('the token reaches'))) selfFails.push('the fold-bot check misses the token in the install step');
  if (!gaps(`${real}\n          gh api -X PUT repos/o/r/pulls/1/merge\n`).some((p) => p.includes('gh api'))) selfFails.push('the fold-bot check misses a merge through the API');
  if (!foldBotRuns(swap('n > 60000', 'n > 600000')).some((p) => p.includes('120,000 bytes'))) selfFails.push('the fold-bot run misses a PR body too long for GitHub');
}

// 6b. ARM 9 — a step with its limit is clean; the limit dropped, zero, or the step renamed is named.
{
  const T = `
jobs:
  chrome:
    runs-on: ubuntu-latest
    steps:
      - name: Sample suite
        timeout-minutes: 30
        run: npm test
`;
  const R = [{ job: 'chrome', step: 'Sample suite' }];
  const gaps = (yaml: string): string[] => stepTimeoutGaps(parseYamlSubset(yaml), R);
  if (gaps(T).length) selfFails.push(`arm 9 flags a step that has its time limit: ${gaps(T).join('; ')}`);
  if (!gaps(T.replace(/ {8}timeout-minutes: 30\n/, '')).some((p) => p.includes('has no `timeout-minutes`'))) selfFails.push('arm 9 misses a step whose `timeout-minutes` was dropped (it cannot fail)');
  if (!gaps(T.replace('timeout-minutes: 30', 'timeout-minutes: 0')).some((p) => p.includes('has no `timeout-minutes`'))) selfFails.push('arm 9 accepts `timeout-minutes: 0`');
  if (!gaps(T.replace('Sample suite', 'Renamed suite')).some((p) => p.includes('has no step "Sample suite"'))) selfFails.push('arm 9 misses a registered step that is no longer there');
}

// 6c. ARM 10 (#3881) — a plain gate step is clean; `continue-on-error`, a step `if:`, or a job `continue-on-error` is named.
{
  const T = `
jobs:
  engine:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - name: Sample gate
        run: npx tsx sample.ts
`;
  const gaps = (yaml: string): string[] => neuteredStepGaps(parseYamlSubset(yaml));
  const step = (key: string): string => T.replace('        run: npx tsx sample.ts', `        ${key}\n        run: npx tsx sample.ts`);
  if (gaps(T).length) selfFails.push(`arm 10 flags a plain gate step: ${gaps(T).join('; ')}`);
  if (gaps(step('continue-on-error: false')).length) selfFails.push('arm 10 flags `continue-on-error: false`, which neuters nothing');
  if (!gaps(step('continue-on-error: true')).some((p) => p.includes('"Sample gate"') && p.includes('continue-on-error'))) selfFails.push('arm 10 misses a gate step with `continue-on-error: true` (it cannot fail)');
  if (!gaps(step("continue-on-error: ${{ github.event_name == 'push' }}")).some((p) => p.includes('"Sample gate"'))) selfFails.push('arm 10 misses a gate step with an expression `continue-on-error`');
  if (gaps(step(`if: ${EXEMPTION_IF}`)).length) selfFails.push('arm 10 flags the docs-only exemption, which `exemptionGaps` holds');
  if (!gaps(step(`if: ${EXEMPTION_IF.replace(' }}', ' && false }}')}`)).some((p) => p.includes('"Sample gate"'))) selfFails.push('arm 10 accepts an `if:` that only starts like the docs-only exemption');
  if (!gaps(step('if: false')).some((p) => p.includes('"Sample gate"') && p.includes('if: false'))) selfFails.push('arm 10 misses a gate step with `if: false`');
  if (!gaps(T.replace('    runs-on: ubuntu-latest', '    runs-on: ubuntu-latest\n    continue-on-error: true')).some((p) => p.includes('job `engine`'))) selfFails.push('arm 10 misses a job-level `continue-on-error: true` over gate steps');
  // #4201 item 1: `shell:` hands the `run:` text to another program.
  for (const sound of ['shell: bash', 'shell: sh']) if (gaps(step(sound)).length) selfFails.push(`arm 10 flags \`${sound}\`, which runs the step as a script`);
  if (!gaps(step('shell: true {0}')).some((p) => p.includes('"Sample gate"') && p.includes('shell: true {0}'))) selfFails.push('arm 10 misses a gate step with `shell: true {0}` (it cannot fail)');
  if (!gaps(T.replace('    runs-on: ubuntu-latest', '    runs-on: ubuntu-latest\n    defaults:\n      run:\n        shell: true {0}')).some((p) => p.includes('job `engine`') && p.includes('defaults.run.shell'))) selfFails.push('arm 10 misses a job-level `defaults.run.shell: true {0}` over gate steps');
  if (!gaps(T.replace('jobs:', 'defaults:\n  run:\n    shell: true {0}\njobs:')).some((p) => p.includes('the workflow') && p.includes('defaults.run.shell'))) selfFails.push('arm 10 misses a workflow-level `defaults.run.shell: true {0}` over gate steps');
}


// ARM 12 (#3039) — a matrix that is exactly shards 1..N is clean; a shard dropped, doubled or a wrong env is named.
{
  const T = `
jobs:
  plugin-shim:
    strategy:
      matrix:
        shard: [1, 2, 3]
    steps:
      - name: Plugin shim tests
        env:
          SUITE_SHARD: \${{ matrix.shard }}
        run: npm run -w @prism3/plugin test
  plugin:
    steps:
      - name: Typecheck plugin
        run: npm run -w @prism3/plugin typecheck
`;
  const gaps = (yaml: string, n: unknown = 3): string[] => pluginShardGaps(parseYamlSubset(yaml), n);
  if (gaps(T).length) selfFails.push(`arm 12 flags a matrix that is exactly the declared shards: ${gaps(T).join('; ')}`);
  if (!gaps(T.replace('[1, 2, 3]', '[1, 2]')).some((p) => p.includes("shard 3's suites run in no CI job"))) selfFails.push('arm 12 misses a shard dropped from the matrix (its suites run in no job)');
  if (!gaps(T.replace('[1, 2, 3]', '[1, 2, 2]')).some((p) => p.includes("shard 3's suites run in no CI job") && p.includes('shard 2 runs twice'))) selfFails.push('arm 12 misses a shard doubled in the matrix');
  if (!gaps(T, 4).some((p) => p.includes('not the 4 shards'))) selfFails.push('arm 12 misses a table that declares more shards than the matrix has');
  if (!gaps(T.replace('\${{ matrix.shard }}', '1')).some((p) => p.includes('SUITE_SHARD'))) selfFails.push('arm 12 misses a step that no longer passes the matrix value');
  if (!gaps(T.replace('  plugin:\n    steps:', '  plugin:\n    steps:\n      - name: Again\n        run: npm run -w @prism3/plugin test')).some((p) => p.includes('also runs the plugin shim tests'))) selfFails.push('arm 12 misses a second job running the whole chain');
  if (!gaps(T.replace('plugin-shim:', 'plugin-shims:')).some((p) => p.includes('no `plugin-shim` job'))) selfFails.push('arm 12 misses a missing job');
  if (!gaps(T, 1).some((p) => p.includes('not a count of 2 or more'))) selfFails.push('arm 12 accepts an undeclared shard count');
}
// ARM 11 (#4115, #5222 review S2) — the install, one definition: a job that matches is clean, and each way a job can
// drift from it, or the definition from what `npm ci` reads, is named.
{
  const install = `      - name: Restore the installed workspace (#4115)
        id: node-modules
        uses: actions/cache/restore@v6
        with:
          path: |
            node_modules
            apps/*/node_modules
            packages/*/node_modules
          key: node-modules-\${{ runner.os }}-\${{ runner.arch }}-\${{ hashFiles('.node-version', 'package-lock.json', 'package.json', 'apps/*/package.json', 'packages/*/package.json') }}
      - name: Install workspace deps
        env:
          RESTORED: \${{ steps.node-modules.outputs.cache-hit }}
        run: |
          if [ "$RESTORED" = true ]; then echo "node_modules restored for this lockfile and these manifests (#4115): npm ci skipped"; else npm ci; fi
      - name: Save the installed workspace (#4115)
        if: \${{ steps.node-modules.outputs.cache-hit != 'true' }}
        uses: actions/cache/save@v6
        with:
          path: |
            node_modules
            apps/*/node_modules
            packages/*/node_modules
          key: \${{ steps.node-modules.outputs.cache-primary-key }}
`;
  const job = (name: string, body: string) => `  ${name}:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n${body}      - name: Sample gate\n        run: npx tsx sample.ts\n`;
  const T = `jobs:\n${job('engine', install)}${job('studio', install)}  gates:\n    runs-on: ubuntu-latest\n    steps:\n      - name: Aggregate\n        run: bash all-gates.sh\n`;
  // The planted jobs are compared with a definition flattened from the planted steps themselves, so this tests the
  // comparer and stays true when the real definition changes (a change `installDefinitionGaps` and the real file judge).
  const flatten = (st: Record<string, YamlValue>): Record<string, string> => Object.fromEntries(Object.entries(st).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v as Record<string, YamlValue>).map(([k2, v2]) => [`${k}.${k2}`, String(v2).trim()]) : [[k, String(v).trim()]]));
  const sampleDef = ((parseYamlSubset(`jobs:\n  x:\n    steps:\n${install}`) as { jobs: { x: { steps: Record<string, YamlValue>[] } } }).jobs.x.steps).map(flatten);
  const gaps = (yaml: string, def: readonly Readonly<Record<string, string>>[] = sampleDef) => installGaps(parseYamlSubset(yaml), def);
  if (sampleDef.length !== 3 || !sampleDef[0]['with.key']?.startsWith('node-modules-')) selfFails.push('arm 11 self-check: the planted install does not flatten to its three steps');
  const clean = gaps(T);
  if (clean.problems.length) selfFails.push(`arm 11 flags two jobs that match the one install definition: ${clean.problems.join('; ')}`);
  if (clean.jobs.join(',') !== 'engine,studio') selfFails.push(`arm 11 checked ${clean.jobs.join(', ') || 'no job'}, not the two installing jobs (and not \`gates\`, which installs nothing)`);
  // The review's mutation, planted: one job's key loses the lockfile.
  const noLock = T.replace(`'.node-version', 'package-lock.json', 'package.json'`, `'.node-version', 'package.json'`);
  if (!gaps(noLock).problems.some((p) => p.includes('job `engine`') && p.includes('with.key'))) selfFails.push("arm 11 misses one job's cache key without the lockfile");
  if (gaps(noLock).problems.some((p) => p.includes('job `studio`'))) selfFails.push('arm 11 blames a job whose install still matches');
  const onePath = T.replace('            apps/*/node_modules\n', '');
  if (!gaps(onePath).problems.some((p) => p.includes('with.path'))) selfFails.push("arm 11 misses a job caching fewer paths");
  const bare = T.replace(install, '      - name: Install workspace deps\n        run: npm ci\n');
  if (!gaps(bare).problems.some((p) => p.includes('job `engine`') && p.includes('installs without'))) selfFails.push('arm 11 misses a job that runs a bare `npm ci`');
  const stray = T.replace('        run: npx tsx sample.ts\n', '        run: npm ci && npx tsx sample.ts\n');
  if (!gaps(stray).problems.some((p) => p.includes('outside the one install definition'))) selfFails.push('arm 11 misses a second `npm ci` outside the definition');
  const extraKey = T.replace("        uses: actions/cache/restore@v6\n", "        uses: actions/cache/restore@v6\n        continue-on-error: true\n");
  if (!gaps(extraKey).problems.some((p) => p.includes('`continue-on-error`'))) selfFails.push('arm 11 misses a key the definition does not carry');
  const loseDef = INSTALL_STEPS.map((d, i) => (i === 0 ? { ...d, 'with.key': d['with.key'].replace(", 'package-lock.json'", '') } : d));
  if (!installDefinitionGaps(loseDef).some((p) => p.includes('does not hash `package-lock.json`'))) selfFails.push("arm 11 misses a definition whose key no longer hashes the lockfile");
  if (installDefinitionGaps(INSTALL_STEPS.map((d, i) => (i === 0 ? { ...d, 'with.key': "x-${{ hashFiles('.node-version', 'package-lock.json', 'package.json', 'apps/*/package.json', 'packages/*/package.json') }}" } : d))).length) selfFails.push('arm 11 flags a definition whose key hashes every input');
}
// ARM 13 (#6152) — three jobs that check out through the one definition are clean; each way out of it is named.
{
  const co = (extra = ''): string => `      - name: ${CHECKOUT_FIRST}
        id: checkout
        continue-on-error: true
        uses: actions/checkout@v1
        with:
          fetch-depth: 0
      - name: ${CHECKOUT_PAUSE}
        env:
          CHECKOUT: \${{ steps.checkout.outcome }}
        run: |
${CHECKOUT_PAUSE_RUN.split('\n').map((l) => `          ${l}`).join('\n')}
      - name: ${CHECKOUT_RETRY}
        if: \${{ steps.checkout.outcome != 'success' }}
        uses: actions/checkout@v1
        with:
          fetch-depth: 0
${extra}`;
  const ask = `      - name: ${QUEUE_EXIT_STEP}\n        run: ${QUEUE_EXIT_RUN}\n`;
  const T = `jobs:\n  engine:\n    steps:\n${co(ask)}      - uses: actions/setup-node@v1\n  gates:\n    steps:\n${co()}`;
  const gaps = (t: string) => checkoutGaps(parseYamlSubset(t)).problems;
  const names = (t: string, ...parts: string[]): boolean => t !== T && gaps(t).some((p) => parts.every((x) => p.includes(x)));
  if (gaps(T).length) selfFails.push(`arm 13 flags jobs that check out through the one definition: ${gaps(T).join('; ')}`);
  if (checkoutGaps(parseYamlSubset(T)).jobs.join(',') !== 'engine,gates') selfFails.push('arm 13 did not read both sample jobs');
  const retryAt = `      - name: ${CHECKOUT_RETRY}\n`;
  if (!names(T.replace(retryAt, `${retryAt}        continue-on-error: true\n`), 'job `engine`', CHECKOUT_RETRY, 'only the first checkout may')) selfFails.push('arm 13 misses a retry that cannot fail the job');
  if (!names(T.replace('      - uses: actions/setup-node@v1\n', '      - uses: actions/setup-node@v1\n        continue-on-error: true\n'), 'actions/setup-node@v1', 'only the first checkout may')) selfFails.push('arm 13 misses `continue-on-error` on another action');
  if (!names(T.replace(co(ask), `      - uses: actions/checkout@v1\n${ask}`), 'job `engine`', 'exactly two tries')) selfFails.push('arm 13 misses a job with a bare checkout and no retry');
  if (!names(T.replace("outcome != 'success'", "outcome == 'cancelled'"), 'job `engine`', 'third step')) selfFails.push('arm 13 misses a retry whose `if:` no longer reads a failure');
  if (!names(T.replace('          sleep 60\n', ''), 'job `engine`', 'second step')) selfFails.push('arm 13 misses a retry with no wait before it');
  if (!names(T.replace(/fetch-depth: 0(?=\n {6}- name: This)/, 'fetch-depth: 1'), 'job `engine`', 'two checkouts differ')) selfFails.push('arm 13 misses a retry at another depth');
  if (!names(T.replace(ask, ''), 'job `engine`', 'does not ask')) selfFails.push('arm 13 misses a job that never asks whether its merge group is still queued');
  if (!names(T + ask, 'job `gates`', 'never stops early')) selfFails.push('arm 13 lets `gates` stop early');
}
// 7. ARM 6 — a retired gate's token is found in a place, and a place without it is clean.
{
  const R = [{ token: 'audit:Sample', retired: 'the sample audit' }];
  const hit = retiredMentions([{ label: 'sample §3', lines: ['npm run test -w @prism3/sample', 'npm run audit:Sample -w @prism3/sample'] }], R);
  if (hit.length !== 1 || hit[0].line !== 2 || hit[0].place !== 'sample §3') selfFails.push('arm 6 does not find a retired gate named in a checklist (it cannot fail)');
  if (retiredMentions([{ label: 'sample §3', lines: ['npm run test -w @prism3/sample'] }], R).length) selfFails.push('arm 6 flags a checklist that names no retired gate (false positive)');
}

// 7b. THE TEST FILES (#3727) — a file dropped from its script is named; a helper must be imported by a run test.
{
  const scripts = { test: 'npx tsx test-a.ts && npx tsx test-b.ts', 'test:x': 'node test-c.mjs', 'test:off': 'npx tsx test-d.ts' };
  const imports = (f: string): string => (f === 'test-c.mjs' ? "import { h } from './test-helper.mjs';" : '');
  const disk = ['test-a.ts', 'test-b.ts', 'test-c.mjs', 'test-helper.mjs', 'README.md'];
  const H = { 'test-helper.mjs': 'shared' };
  const clean = unrunTestFiles(disk, scripts, ['test', 'test:x'], H, imports);
  if (clean.length) selfFails.push(`the test-file arm flags a sound workspace: ${clean.join('; ')}`);
  const dropped = unrunTestFiles(disk, { ...scripts, test: 'npx tsx test-a.ts' }, ['test', 'test:x'], H, imports);
  if (dropped.length !== 1 || !dropped[0].startsWith('test-b.ts ')) selfFails.push(`the test-file arm does not name a file dropped from its script (got ${JSON.stringify(dropped)})`);
  if (!unrunTestFiles([...disk, 'test-d.ts'], scripts, ['test', 'test:x'], H, imports).some((p) => p.startsWith('test-d.ts '))) selfFails.push('the test-file arm passes a file whose only script CI does not run');
  if (!unrunTestFiles(disk, scripts, ['test'], H, imports).some((p) => p.startsWith('test-helper.mjs '))) selfFails.push('the test-file arm passes a helper no running test imports');
  if (!unrunTestFiles(disk, scripts, ['test', 'test:x'], { ...H, 'test-a.ts': 'x' }, imports).some((p) => p.startsWith('test-a.ts is listed'))) selfFails.push('the test-file arm passes a helper entry for a file a script runs');
  // #1066: a script that runs the suite runner runs the suites its table lists, and only those.
  const viaRunner = { test: 'npx tsx ../../run-suites.ts', 'test:x': 'node test-c.mjs' };
  const table = (f: string): string[] => (RUNNER.test(f) ? suitesRunByRunner('{"suites":[{"file":"test-a.ts","floor":1},{"file":"test-b.ts","floor":1}],"elsewhere":{}}') : [f]);
  if (unrunTestFiles(disk, viaRunner, ['test', 'test:x'], H, imports, table).length) selfFails.push('the test-file arm does not read the suites a run-suites.ts script runs');
  const viaRecords = (f: string): string[] => (RUNNER.test(f) ? suitesRunByRunner('{"elsewhere":{}}', ['test-a.json', 'test-b.json']) : [f]);
  if (unrunTestFiles(disk, viaRunner, ['test', 'test:x'], H, imports, viaRecords).length) selfFails.push('the test-file arm does not read the suites listed one file each in suites/ (#6148)');
  const tableDropped = (f: string): string[] => (RUNNER.test(f) ? ['test-a.ts'] : [f]);
  if (!unrunTestFiles(disk, viaRunner, ['test', 'test:x'], H, imports, tableDropped).some((p) => p.startsWith('test-b.ts '))) selfFails.push('the test-file arm passes a file dropped from the runner\'s suites.json');
  if (JSON.stringify(ciScriptsFor('      - name: A\n        run: npm run -w @prism3/sample test\n        # npm run -w @prism3/sample test:gone\n', '@prism3/sample')) !== '["test"]') selfFails.push('ciScriptsFor reads a script from a comment, or misses a run line');
}

// 8. ARM 8 — a place that lost its marker is named, and a place that keeps it is clean.
{
  const P = [
    { label: 'sample template', text: '## Summary\n\n## Escape review\n\n## Gates', marker: /^## Escape review$/m },
    { label: 'sample guide', text: 'fills the template\'s **Escape review** section.', marker: /\*\*Escape review\*\* section/ },
  ];
  if (escapeReviewGaps(P).length) selfFails.push('arm 8 flags places that carry their escape-review marker (false positive)');
  const lost = escapeReviewGaps([{ ...P[0], text: '## Summary\n\n## Gates' }, P[1]]);
  if (lost.length !== 1 || lost[0] !== 'sample template') selfFails.push('arm 8 does not name a place that lost its escape-review marker (it cannot fail)');
  const demoted = escapeReviewGaps([{ ...P[0], text: '### Escape review — see below' }]);
  if (demoted.length !== 1) selfFails.push('arm 8 accepts a template whose Escape review is no longer its own section');
}

// 9. THE SCRIPT TESTS (#3736) — a test a step runs is clean; one only named in a comment, or mid-line, is unrun.
{
  const T = ['.github/scripts/test-Sample.sh', '.github/scripts/test-Other.sh'];
  const steps = [
    { name: 'Sample', run: 'bash .github/scripts/test-Sample.sh' },
    { name: 'Other', run: 'echo see bash .github/scripts/test-Other.sh\nbash .github/scripts/test-Other.sh --extra' },
  ];
  const unrun = unrunScriptTests(steps, T);
  if (unrun.length !== 1 || unrun[0] !== T[1]) selfFails.push(`the script-test arm does not name a test that only a comment or a mid-line mention reaches (got ${JSON.stringify(unrun)})`);
  if (unrunScriptTests([...steps, { name: 'Other', run: 'sh .github/scripts/test-Other.sh' }], T).length) selfFails.push('the script-test arm flags a test a step runs by `sh` (false positive)');
  if (unrunScriptTests([], T).length !== 2) selfFails.push('the script-test arm passes with no steps at all');
}

if (selfFails.length) {
  console.error("\n❌ the doc/CI gate-sync check's own detection is broken — it cannot see what it claims to:\n");
  for (const f of selfFails) console.error(`    ${f}`);
  process.exit(1);
}

// ---- SCOPE FLOOR: did it look? -----------------------------------------------------------------
// Missing files must be loud, not read as "nothing to check." Mirrors `lint-skills.ts`'s "zero
// skills means the layout moved" and `lint-us-english.ts`'s REQUIRED_SURFACES — assert
// representation, not just proceed past an absence.
if (!existsSync(CI_PATH)) {
  console.error(`\n❌ ${resolve(repo, '.github/workflows/ci.yml')} not found — this gate has nothing to compare against.`);
  process.exit(1);
}
const missingDocs = [...GATE_REGIONS, ...POINTER_DOCS].filter((d) => !existsSync(d.path));
if (missingDocs.length) {
  console.error('\n❌ required doc(s) not found — this gate cannot check what it never opened:');
  for (const d of missingDocs) console.error(`    ${d.label}`);
  process.exit(1);
}

// ---- THE PRECONDITION: the workflow parses (#1213) -----------------------------------------------
// Before any scrape. A workflow GitHub cannot parse runs NO jobs, so every comparison below would be
// against a file CI never executes.
let ciTree: YamlValue;
try { ciTree = parseYamlSubset(readFileSync(CI_PATH, 'utf8')); } catch (e) {
  console.error(`\n❌ .github/workflows/ci.yml does not parse — GitHub would dispatch NO jobs, so the PR would show no`);
  console.error(`   \`gates\` check at all rather than a red one, while \`npm run verify\` stays green (#1205, #1213):\n`);
  console.error(`    ${(e as Error).message}\n`);
  console.error('   If the file is valid YAML the parser does not understand, it is outside the subset this gate reads');
  console.error('   (see parseYamlSubset) — rewrite it inside the subset rather than widening the parser to guess.');
  process.exit(1);
}

// ---- THE REAL RUN --------------------------------------------------------------------------------
const realSteps = parseSteps(readFileSync(CI_PATH, 'utf8'));

// The scrape and the parse are two readers of one file that share no code, so they must agree on which
// steps exist. A scrape that has drifted from the structure (a step it skips, or a `- name:` it finds
// that is not a step) disagrees here rather than quietly narrowing every arm below.
{
  const jobs = (ciTree as { jobs?: Record<string, { steps?: { name?: YamlValue }[] }> }).jobs ?? {};
  const treeNames = Object.values(jobs).flatMap((j) => (j.steps ?? []).map((st) => st.name).filter((n): n is string => typeof n === 'string'));
  const scrapeNames = realSteps.map((st) => st.name);
  if (!treeNames.length || JSON.stringify(treeNames) !== JSON.stringify(scrapeNames)) {
    const onlyTree = treeNames.filter((n) => !scrapeNames.includes(n));
    const onlyScrape = scrapeNames.filter((n) => !treeNames.includes(n));
    console.error(`\n❌ the step scrape and the YAML parse disagree about ci.yml's steps (${scrapeNames.length} scraped, ${treeNames.length} parsed):`);
    if (onlyTree.length) console.error(`    parsed but not scraped: ${onlyTree.join(' | ')}`);
    if (onlyScrape.length) console.error(`    scraped but not a step: ${onlyScrape.join(' | ')}`);
    if (!onlyTree.length && !onlyScrape.length) console.error('    same names, different order');
    process.exit(1);
  }
}
// THE AGGREGATOR (Q503 A): the one check the merge rule reads must wait for every job and fail on any of them.
{
  const problems = aggregatorGaps(ciTree);
  if (problems.length) {
    console.error(`\n❌ the \`${AGGREGATOR_JOB}\` job would let a failed gate job through (Q503 A):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error(`\n  The merge rule reads ONE check, \`${AGGREGATOR_JOB}\`. A job it does not wait on, or waits on without`);
    console.error('  `if: always()`, can go red while that check reads green. Fix the `gates` job in ci.yml.');
    process.exit(1);
  }
}
// THE FOLD BOT (#3698 R1), on the real file.
{
  const text = readFileSync(resolve(repo, FOLD_WORKFLOW), 'utf8');
  const problems = [...foldWorkflowGaps(text), ...foldBotRuns(text)];
  console.log(`    fold bot: ${FOLD_WORKFLOW} checked for its token, its refusals, its daily run and the fold sequence`);
  if (problems.length) {
    console.error(`\n❌ ${FOLD_WORKFLOW} is out of shape (#3698 R1):\n`);
    for (const p of problems) console.error(`    ${p}`);
    process.exit(1);
  }
}
// THE DOCS-ONLY EXEMPTION (#3698 R4), on the real files: each exempt job decides for itself, says so, and is on the aggregator's list.
{
  const problems = exemptionGaps(ciTree, readFileSync(resolve(repo, AGGREGATOR_SCRIPT), 'utf8'));
  console.log(`    docs-only exemption: ${exemptJobsOf(readFileSync(resolve(repo, AGGREGATOR_SCRIPT), 'utf8'))?.length ?? 0} exempt job(s) checked against ci.yml's steps, outputs and decision, both directions`);
  if (problems.length) {
    console.error('\n❌ the docs-only exemption (#3698 R4) is out of shape:\n');
    for (const p of problems) console.error(`    ${p}`);
    console.error(`\n  A browser job decides in "${DECISION_STEP}", outputs the answer, and carries \`if: ${EXEMPTION_IF}\``);
    console.error(`  on every step after it. EXEMPT_JOBS in ${AGGREGATOR_SCRIPT} names the same jobs.`);
    process.exit(1);
  }
}
// THE EXACT PINS (#3698 R4), on the real files: package.json's tsx, .node-version, and every setup-node step and run in ci.yml.
{
  const problems = pinGaps(ciTree, readFileSync(resolve(repo, 'package.json'), 'utf8'), readFileSync(resolve(repo, NODE_VERSION_FILE), 'utf8'));
  console.log('    exact pins: tsx in package.json, .node-version, and every setup-node step and run in ci.yml');
  if (problems.length) {
    console.error('\n❌ the Node and tsx pins (#3698 R4) are not exact:\n');
    for (const p of problems) console.error(`    ${p}`);
    process.exit(1);
  }
}
// THE ACTION PINS (#5999), on every real workflow.
{
  const dir = resolve(repo, '.github/workflows');
  const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort().map((name) => ({ name, text: readFileSync(resolve(dir, name), 'utf8') }));
  const held = files.filter((f) => !(f.name in UNPINNED_WORKFLOWS));
  const uses = held.reduce((n, f) => n + (f.text.match(/^\s*(?:- )?uses:/gm)?.length ?? 0), 0);
  const problems = actionPinGaps(held);
  for (const [f, why] of Object.entries(UNPINNED_WORKFLOWS)) {
    const own = files.find((x) => x.name === f);
    if (!own) problems.push(`UNPINNED_WORKFLOWS names ${f}, which does not exist`);
    else if (!actionPinGaps([own]).length) problems.push(`${f} is pinned now, so drop it from UNPINNED_WORKFLOWS (${why})`);
  }
  // SCOPE FLOOR: ci.yml alone has dozens, so fewer means the files or their `uses:` lines stopped being read.
  if (!held.some((f) => f.name === 'ci.yml') || uses < 30) problems.push(`only ${uses} \`uses:\` line(s) read, below the floor of 30`);
  console.log(`    action pins: ${uses} \`uses:\` in ${held.length} workflow(s) checked for a commit SHA and its release (#5999); not checked: ${Object.keys(UNPINNED_WORKFLOWS).join(', ') || 'none'}`);
  if (problems.length) {
    console.error('\n❌ a workflow names an action that can change under it (#5999):\n');
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  Pin it as `actions/<name>@<40-character sha> # vX.Y.Z`, the commit the release tag points at.');
    process.exit(1);
  }
}
// THE TRIGGERS (#3698 R3), on the real file: pull request, the call from `main-push.yml`, and the merge queue.
{
  const problems = triggerGaps(ciTree);
  console.log('    triggers: pull_request, workflow_call and merge_group checked; MERGE_GROUP_BASE_SHA set once, no `if:` reads the event (#4106)');
  if (problems.length) {
    console.error('\n❌ ci.yml does not start on every event the merge rule needs (#3698 R3):\n');
    for (const p of problems) console.error(`    ${p}`);
    process.exit(1);
  }
}
// THE PUSH TO `main` (#6147), on the real file.
{
  const problems = mainPushGaps(parseYamlSubset(readFileSync(resolve(repo, MAIN_PUSH_WORKFLOW), 'utf8')));
  console.log(`    push to main: ${MAIN_PUSH_WORKFLOW} names the merge-queue run it relies on, or runs ci.yml (#6147)`);
  if (problems.length) {
    console.error(`\n❌ ${MAIN_PUSH_WORKFLOW} could report a push green having run nothing (#6147):\n`);
    for (const p of problems) console.error(`    ${p}`);
    process.exit(1);
  }
}
// THE TOKEN SCOPE (#4126), on the real file: top-level `permissions: contents: read`, no job widened unregistered.
{
  const problems = permissionGaps(ciTree);
  console.log('    token scope: top-level permissions is `contents: read`; no job widens it without a registered grant (#4126)');
  if (problems.length) {
    console.error('\n❌ ci.yml\'s GITHUB_TOKEN scope is not the least it needs (#4126):\n');
    for (const p of problems) console.error(`    ${p}`);
    process.exit(1);
  }
}
// THE SCRIPT TESTS (#3736), on the real files: every `test-*.sh` beside the CI scripts is run by a ci.yml step.
{
  const tests = readdirSync(resolve(repo, SCRIPT_TEST_DIR)).filter((f) => /^test-.+\.sh$/.test(f)).sort().map((f) => `${SCRIPT_TEST_DIR}/${f}`);
  // SCOPE FLOOR: an empty directory listing would report every test as run.
  if (tests.length < 3) {
    console.error(`\n❌ the script-test arm found only ${tests.length} test-*.sh file(s) in ${SCRIPT_TEST_DIR}, expected at least 3 — the directory moved or the read failed.`);
    process.exit(1);
  }
  const unrun = unrunScriptTests(realSteps, tests);
  console.log(`    script tests: ${tests.length} test-*.sh file(s) in ${SCRIPT_TEST_DIR} checked for a ci.yml step that runs each`);
  if (unrun.length) {
    console.error(`\n❌ ${unrun.length} script test(s) run in no ci.yml step (#3736):\n`);
    for (const t of unrun) console.error(`    ${t} — no step's \`run:\` starts a line with \`bash ${t}\``);
    console.error('\n  A test that no step runs gates nothing: a change to the script it tests is checked only by whoever');
    console.error('  remembers to run it. Add a step that runs it (and its verify.ts row and the two checklist lines,');
    console.error('  which this gate then demands), or delete it. A mention in a comment does not count.');
    process.exit(1);
  }
}
// ARM 9 (#3044), on the real file: every registered step carries its time limit.
{
  const problems = stepTimeoutGaps(ciTree, STEP_TIME_LIMITS);
  console.log(`    time limits: ${STEP_TIME_LIMITS.length} step(s) checked for \`timeout-minutes\``);
  if (problems.length) {
    console.error(`\n❌ ${problems.length} step(s) that can hang have no time limit (#3044):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  A step that hangs without one holds its job for six hours, and its log cannot be read until it ends.');
    console.error('  Give the step a `timeout-minutes` above its slowest healthy run, or retire its row in STEP_TIME_LIMITS.');
    process.exit(1);
  }
}
// ARM 10 (#3881), on the real file: no gate step that cannot fail.
{
  const problems = neuteredStepGaps(ciTree);
  console.log('    neutered steps: every job and every step with a `run:` checked for `continue-on-error`, a step `if:` and a `shell:` other than bash or sh');
  if (problems.length) {
    console.error(`\n❌ ${problems.length} gate step(s) or job(s) in ci.yml cannot fail (#3881):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  The gate is still listed, documented and run by verify.ts, so every check here agrees while CI stays green');
    console.error('  whatever it says. Remove the key. A step that must not block a merge goes in its own non-required job (#888).');
    process.exit(1);
  }
}
// ARM 12 (#3039), on the real file: the plugin shim matrix is exactly the shards the suite table declares.
{
  const declared = (JSON.parse(readFileSync(resolve(repo, 'apps/plugin/suites.json'), 'utf8')) as { shards?: unknown }).shards;
  const problems = pluginShardGaps(ciTree, declared);
  console.log(`    plugin shards: \`${PLUGIN_SHARD_JOB}\`'s matrix checked against the ${String(declared)} shards apps/plugin/suites.json declares`);
  if (problems.length) {
    console.error(`\n❌ ${problems.length} plugin shard problem(s) in ci.yml (#3039):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  A shard missing from the matrix leaves its suites running in no CI job while every other check agrees.');
    process.exit(1);
  }
}
// ARM 11 (#4115), on the real file: every job that installs does it through the one definition.
{
  const { problems: jobProblems, jobs } = installGaps(ciTree);
  const problems = [...installDefinitionGaps(), ...jobProblems];
  console.log(`    install: ${jobs.length} job(s) checked against the one install definition (${jobs.join(', ') || 'none'})`);
  if (!jobs.length) problems.push('no job in ci.yml installs through `npm ci` or caches `node_modules`, so arm 11 read nothing; the scope is lost, not clean');
  if (problems.length) {
    console.error(`\n❌ ${problems.length} install(s) in ci.yml differ from the one definition (#4115):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  A job whose cache key drops an input saves its own entry, and after that input changes it restores a stale');
    console.error('  node_modules with every check green. Install through the three steps typed in INSTALL_STEPS, or change them there.');
    process.exit(1);
  }
}
// ARM 13 (#6152), on the real file: every job checks out through the one definition, then asks about its merge group.
{
  const { problems, jobs } = checkoutGaps(ciTree);
  console.log(`    checkout: ${jobs.length} job(s) checked for the one retry, for \`continue-on-error\` on no other action, and for the merge-queue question`);
  if (!jobs.length) problems.push('ci.yml has no jobs, so arm 13 read nothing; the scope is lost, not clean');
  if (problems.length) {
    console.error(`\n❌ ${problems.length} checkout problem(s) in ci.yml (#6152):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  A job checks out through the three steps typed beside `checkoutGaps`, and `continue-on-error` is on the first of');
    console.error('  them only. Copy the steps from another job, or change the definition there.');
    process.exit(1);
  }
}
const realDocs = GATE_REGIONS.map((r) => ({
  label: r.label,
  section: r.section,
  path: r.path,
  lines: sliceRegion(readFileSync(r.path, 'utf8'), r),
}));

// ---- REGION FLOOR: did it find the promise, or just fail to find it? ----------------------------
// A region whose `start` no longer matches slices to ZERO LINES, and a zero-line region satisfies
// nothing — so this would fail loudly on every gate at once rather than pass silently. Loud is already
// the right direction, but the message would blame the docs for a heading that merely got renamed. This
// names the real cause instead, and is the same "assert you looked" shape as the candidate floor below.
const emptyRegions = realDocs.filter((d) => d.lines.length === 0);
if (emptyRegions.length) {
  console.error('\n❌ a declared gate region is EMPTY — its start boundary no longer matches, so this gate is');
  console.error('   reading nothing where it promised to read a checklist:\n');
  for (const d of emptyRegions) console.error(`    ${d.label} — no line matched the region's start pattern`);
  console.error('\n  Either the heading was renamed (update the boundary in GATE_REGIONS, same PR), or the');
  console.error('  checklist moved out of the section that promises to hold it.');
  process.exit(1);
}

const candidates = realSteps.filter((s) => !NOT_A_DISTINCT_GATE.has(s.name) && !NOT_A_RUNNABLE_GATE.has(s.name) && gateTokensOf(s.run).length > 0);
// A parser that silently stopped matching would report "clean" over zero candidates — a floor here
// is what makes that loud instead of quiet (the same shape as `lint-skills.ts`'s "zero skills found").
if (candidates.length < 10) {
  console.error(`\n❌ only ${candidates.length} contributor-facing gate step(s) found in ci.yml — expected well over 10.`);
  console.error('    Either the workflow genuinely shrank (update this floor in the same PR), or the parser broke.');
  process.exit(1);
}

const findings = findGaps(realSteps, realDocs);

// ---- ARM 3 + ARM 4: the runner list, and the orphan case (#789) ---------------------------------
const ciText = readFileSync(CI_PATH, 'utf8');
const runnerDiff = runnerListDiff(realSteps, GATES.map((g) => g.ciStep));
const gateFiles = trackedGateFiles();
const orphans = orphanGateFiles(ciText, gateFiles);

// SCOPE FLOOR on arm 4, the same shape as the candidate floor above: `trackedGateFiles()` returning
// nothing would report "no orphans" over an empty set — a clean bill of health from a scan that looked
// at nothing. `git ls-files` failing (not a git tree) reads identically to a repo with no gate files,
// which is why this asserts a floor rather than trusting the empty answer.
if (gateFiles.length < 8) {
  console.error(`\n❌ arm 4 found only ${gateFiles.length} tracked gate file(s) — expected at least 8.`);
  console.error('    Either the `lint-*` naming convention moved (update `gateFilePattern` in verify.ts,');
  console.error('    same PR), or `git ls-files` failed and this arm just scanned nothing.');
  process.exit(1);
}

// The README's and CLAUDE.md's weaker contract — see POINTER_DOCS above for why it is not held to enumeration, and
// REQUIRED_POINTERS for why its two pointers are checked as separate one-token queries.
const lostPointers = POINTER_DOCS.flatMap((d) => lostPointersIn(readFileSync(d.path, 'utf8').split('\n')).map((p) => ({ doc: d.label, p })));

console.log(
  `Doc/CI gate-sync check — ${candidates.length} contributor-facing gate step(s) in ci.yml, checked against ` +
    `${realDocs.length} declared gate region(s) + ${POINTER_DOCS.map((d) => d.label).join(' and ')} (pointers only).`
);
for (const d of realDocs) console.log(`    region: ${d.label} — ${d.lines.length} line(s)`);
console.log(
  `    runner: verify.ts — ${GATES.length} gate(s) vs ${runnableCiSteps(realSteps).length} runnable ci.yml step(s), both directions`
);
console.log(`    orphans: ${gateFiles.length} tracked gate file(s) checked against ci.yml`);

if (runnerDiff.unrun.length || runnerDiff.extra.length) {
  console.error('\n❌ `verify.ts` and `ci.yml` disagree about what the gates are:\n');
  for (const n of runnerDiff.unrun) console.error(`    ci.yml runs "${n}" — \`verify.ts\` does NOT. A contributor running \`npm run verify\` would ship this unverified.`);
  for (const n of runnerDiff.extra) console.error(`    \`verify.ts\` runs "${n}" — ci.yml does NOT. Either CI is missing a gate, or the runner invented one.`);
  console.error('\n  Joined on the `- name:` string VERBATIM: the runner is code, not prose, so a renamed CI step');
  console.error('  fails here on purpose. Fix the name in whichever file is wrong.');
  console.error('  This is the arm that makes ci.yml checkable at all (#789) — until it existed, a gate missing');
  console.error('  from ci.yml left four artifacts in perfect agreement and fired nothing.');
  process.exit(1);
}

// ARM 5 runs only once arm 3 has passed, so every row with a `cmd` has a step to pair with.
const commandRows = GATES.filter((g) => g.cmd);
const { findings: argvFindings, checked: argvChecked } = runnerArgvDiff(realSteps, GATES);
// SCOPE FLOOR, the same "did it look" shape as the others: a GATES that lost its `cmd` fields would
// compare nothing and pass.
if (commandRows.length < 50) {
  console.error(`\n❌ arm 5 found only ${commandRows.length} verify.ts row(s) with a command — expected well over 50.`);
  console.error('    Either the runner genuinely shrank (update this floor in the same PR), or its rows stopped carrying `cmd`.');
  process.exit(1);
}
// SCOPE EQUALITY (#1933's review): the rows this arm REACHED A VERDICT ON must be exactly the rows that
// carry a command. Counting the input instead let a skip inside `runnerArgvDiff` shrink the comparison
// while the summary line still printed the full count (`docs/34`, shapes 14 and 21).
{
  const want = commandRows.map((g) => g.ciStep).sort();
  const got = [...argvChecked].sort();
  if (JSON.stringify(want) !== JSON.stringify(got)) {
    const unchecked = want.filter((n) => !got.includes(n));
    const extra = got.filter((n) => !want.includes(n));
    console.error(`\n❌ arm 5 compared ${got.length} of the ${want.length} verify.ts row(s) that run a command — it skipped some:\n`);
    for (const n of unchecked) console.error(`    "${n}" runs a command in verify.ts and was NOT compared to its ci.yml step`);
    for (const n of extra) console.error(`    "${n}" was compared but is not a verify.ts row with a command`);
    if (!unchecked.length && !extra.length) console.error('    same names, different multiplicity — a row was compared twice or a ciStep is duplicated');
    process.exit(1);
  }
}
console.log(`    argv: ${argvChecked.length} runner command(s) compared to their ci.yml step, word for word`);
if (argvFindings.length) {
  console.error(`\n❌ ${argvFindings.length} gate(s) run with different arguments in ci.yml and verify.ts (#1919):\n`);
  for (const f of argvFindings) console.error(`    "${f.step}": ${f.problem}`);
  console.error('\n  Same step name, different command — so CI and a local `npm run verify` are running different');
  console.error('  gates and both report it under one name. Make the two agree, in whichever file is wrong.');
  console.error('  If you meant to drop the flag from BOTH, this arm cannot see that (#1919, R6): check the three');
  console.error('  checklists still describe what the step now does.');
  process.exit(1);
}

if (orphans.length) {
  console.error(`\n❌ ${orphans.length} gate file(s) exist in the repo and are named in NOTHING:\n`);
  for (const o of orphans) console.error(`    ${o}`);
  console.error('\n  Not in ci.yml directly, and not via any workspace script ci.yml runs — so it runs nowhere,');
  console.error('  and no comparison of the five gate lists can see it: they all agree by being silent.');
  console.error('  Add it to ci.yml (and to verify.ts + the two checklists, which this gate will then demand),');
  console.error('  or delete it. A gate nobody runs is worse than no gate — it reads as coverage.');
  process.exit(1);
}
if (lostPointers.length) {
  console.error(`\n❌ ${[...new Set(lostPointers.map((l) => l.doc))].join(' and ')} point(s) at the gates without naming each place that holds the real list (${REQUIRED_POINTERS.join(', ')}):\n`);
  for (const l of lostPointers) console.error(`    ${l.doc}: ${l.p}`);
  console.error('\n  The README and CLAUDE.md summarize on purpose and are not required to enumerate');
  console.error('  every step — but a summary that no longer points at the authority is how it drifted to');
  console.error('  4 gates against CI\'s 21. Keep the pointers, or move the doc into GATE_REGIONS and');
  console.error('  accept the full enumeration.');
  process.exit(1);
}
// THE TEST FILES (#3727), on the real files: every test file in each workspace runs in a script ci.yml runs.
{
  const problems: string[] = [];
  let checked = 0;
  for (const ws of TEST_WORKSPACES) {
    const dir = resolve(repo, ws);
    const pkg = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8')) as { name: string; scripts?: Record<string, string> };
    const onDisk = readdirSync(dir).sort();
    const tests = onDisk.filter(isTestFile);
    // SCOPE FLOOR: a listing that found no tests, or a ci.yml that runs no script here, would report every file as run.
    const ciScripts = ciScriptsFor(ciText, pkg.name);
    if (tests.length < 5 || !ciScripts.length) problems.push(`${ws}: found ${tests.length} test file(s) and ${ciScripts.length} script(s) ci.yml runs — the arm read nothing`);
    checked += tests.length;
    const expand = (f: string): string[] => (RUNNER.test(f) ? suitesRunByRunner(readFileSync(resolve(dir, 'suites.json'), 'utf8'), existsSync(resolve(dir, 'suites')) ? readdirSync(resolve(dir, 'suites')) : []) : [f]);
    for (const p of unrunTestFiles(onDisk, pkg.scripts ?? {}, ciScripts, TEST_HELPERS[ws] ?? {}, (f) => readFileSync(resolve(dir, f), 'utf8'), expand))
      problems.push(`${ws}/${p}`);
  }
  console.log(`    test files: ${checked} test file(s) in ${TEST_WORKSPACES.join(', ')} checked against the scripts ci.yml runs`);
  if (problems.length) {
    console.error(`\n❌ ${problems.length} test file(s) run in no script ci.yml runs (#3727):\n`);
    for (const p of problems) console.error(`    ${p}`);
    console.error('\n  Each workspace lists its test files by hand, so a merge that drops one leaves it unrun with every other gate');
    console.error('  green. Add the file back to its script, or, if it is a helper the suites import, to TEST_HELPERS with why.');
    process.exit(1);
  }
}
// ARM 7 (#3216), on the real files: each sharded gate in `verify.ts` runs exactly the shards CI's matrix runs.
const shardProblems = shardMapProblems(GATES, ciText, SHARD_MAPS);
const shardedGates = GATES.filter((g) => g.shards);
console.log(`    shards: ${shardedGates.map((g) => `${g.id} (${g.shards!.ids.join(', ')})`).join('; ') || 'none'} checked against ci.yml's matrix`);
if (shardProblems.length) {
  console.error(`\n❌ ${shardProblems.length} problem(s) with the shards verify.ts runs (#3216):\n`);
  for (const p of shardProblems) console.error(`    ${p}`);
  console.error('\n  `npm run verify` runs the chrome suite in the shards CI runs, so the two runs check the same sections.');
  console.error('  Make the gate\'s `shards.ids`, ci.yml\'s `shard: [...]` matrix and the shard map name the same shards, once each.');
  process.exit(1);
}
// ARM 6, on the real files: `ci.yml` and `verify.ts` whole, and the two checklist regions.
const retiredFound = retiredMentions([
  { label: '.github/workflows/ci.yml', lines: ciText.split('\n') },
  { label: 'verify.ts', lines: readFileSync(resolve(repo, 'verify.ts'), 'utf8').split('\n') },
  ...realDocs.map((d) => ({ label: d.label, lines: d.lines })),
], RETIRED_GATES);
console.log(`    retired: ${RETIRED_GATES.length} retired gate token(s) checked against ${realDocs.length + 2} place(s)`);
if (retiredFound.length) {
  console.error(`\n❌ ${retiredFound.length} line(s) still name a RETIRED gate:\n`);
  for (const f of retiredFound) console.error(`    ${f.place} (line ${f.line} of its region) names "${f.token}" — retired: ${f.retired}`);
  console.error('\n  A deleted gate leaves every other arm green (it names no ci.yml step to compare). Remove the line,');
  console.error('  or, if the gate came back, delete its row from RETIRED_GATES in the same PR.');
  process.exit(1);
}
// ARM 8, on the real files (#3240).
{
  const missing = ESCAPE_REVIEW_PLACES.filter((pl) => !existsSync(pl.path)).map((pl) => pl.label);
  const lost = escapeReviewGaps(ESCAPE_REVIEW_PLACES.filter((pl) => existsSync(pl.path))
    .map((pl) => ({ label: pl.label, text: readFileSync(pl.path, 'utf8'), marker: pl.marker })));
  console.log(`    escape review: ${ESCAPE_REVIEW_PLACES.length} place(s) checked for their marker`);
  if (missing.length || lost.length) {
    console.error(`\n❌ the escape review (#3240) is no longer carried by all ${ESCAPE_REVIEW_PLACES.length} places that hold it in step:\n`);
    for (const l of missing) console.error(`    ${l} — file not found, so it could not be checked`);
    for (const l of lost) console.error(`    ${l} — no longer carries its escape-review marker`);
    console.error('\n  The PR template asks a bug fix the two questions, CONTRIBUTING.md §4 says when they are owed, and');
    console.error('  review-pr.md has the reviewer check the answers. Restore the missing one, or retire all three in one PR');
    console.error('  together with ESCAPE_REVIEW_PLACES.');
    process.exit(1);
  }
}
if (findings.length) {
  console.error(`\n❌ ${findings.length} gate(s) undocumented:\n`);
  for (const f of findings) console.error(`    "${f.step}" is missing from ${f.doc} (not on any one line there: ${f.missing.join(' + ')})`);
  console.error('\n  Every CONTRIBUTING.md/PR-template checklist must equal what ci.yml actually runs —');
  console.error('  #601 and #602 both shipped `lint:classes` silently broken by following a shorter, stale checklist.');
  console.error('\n  Note WHERE this is checked (#704): only the section that carries the promise, named above.');
  console.error('  Mentioning the gate elsewhere in the same file will not satisfy it — that leniency is what let');
  console.error('  #703 add two CI steps and leave CLAUDE.md §4 short with this gate green. And the tokens must');
  console.error('  appear ON ONE LINE (#728): `test` in one paragraph plus a workspace name in another is not a');
  console.error('  documented step. Argument order does not matter.');
  process.exit(1);
}
console.log(`  ✓ clean — every npm-run/npx-tsx gate in ci.yml is documented in all ${realDocs.length} gate regions, and verify.ts runs each with ci.yml's arguments.`);
