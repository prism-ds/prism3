# CLAUDE.md

Rules for Claude Code here. Each is stated once; its history lives where it points.

## What this repo is

An npm-workspace monorepo for the Prism3 design-token engine and its surfaces:

| Layer | What it is |
|---|---|
| `packages/engine/` | The engine (`@prism3/engine`): dependency-free TypeScript run with `tsx`, no build. Generates the token layer from a small brand input. Import it by name. |
| `packages/tokens/` | The consumability gate (`@prism3/tokens`): stock Style Dictionary over the emitted DTCG; also builds the shippable token CSS. |
| `apps/studio/`, `apps/plugin/` | The two surfaces that bundle the engine (`@prism3/studio`, `@prism3/plugin`). These build. |
| `apps/tokenpress/` | TokenPress (`@prism3/tokenpress`), a ported Figma-to-DTCG exporter with its own emitter. Read `apps/tokenpress/README.md` and its `agents.md` first; don't align it with the engine. |
| `docs/` | The design record. |
| `skills/` | The shipped skills, gated by `lint-skills.ts`. |
| `reference/` | Legacy hand-built token JSON: the engine's regression target, read-only in practice. |
| `tools/` | Measurement harnesses, outside CI except `exporter-comparison/gate.ts` and `claude-md-freshness/mutations.sh`. Depth: `tools/CLAUDE.md`. |

`CONTRIBUTING.md` holds the full rules; read only the section a task names.

## Where to start

- Any lane: `docs/lane-quick-reference.md`.
- Engine work: `docs/42-current-decisions.md` (each live decision and its owning doc) and `packages/engine/README.md`.
- History: search `docs/progress/pending/` and `docs/00-progress.md` for your issue number, file or component. Don't read them through.
- Surfaces: `apps/studio/README.md` and `apps/plugin/README.md`; plugin work also reads `docs/18-plugin-and-host-architecture.md` and `docs/22-plugin-plan.md`.

## Hard limits

- Work in your own worktree when another agent may be working: `git worktree add /tmp/p3-<lane> -b <branch> origin/main`, then `npm ci`. Don't point a package manager at a worktree whose `node_modules` is links: it writes into the shared checkout (`.claude/hooks/session-start-npm-ci.sh`).
- Don't check out a branch in a tree someone else is editing. `git checkout <ref> -- <path>` overwrites: the auto-stash hook saves tracked work, but an untracked file it overwrites has no recovery. Read with `git show <ref>:<path>` and `git diff <ref> -- <path>`.
- Make a `wip:` commit before each mutation; a restore reaches back to `HEAD`.
- Judge whether work landed by content, not SHA: a squash-merge rewrites it. Once a branch is in review, correct it with a follow-up PR. A push printing `* [new branch]` for a branch you didn't create has recreated a merged one (`docs/progress/archive/2026-07-08.md`).
- Every PR except a fold carries `docs/progress/pending/<branch-with-slashes-as-dashes>.md` and doesn't edit `docs/00-progress.md` (`lint-progress-order.ts`; format in `docs/progress/pending/README.md`).
- `regen --check`'s artifact floor is `ARTIFACT_FLOOR` in `verify.ts`, not restated here. The whole-catalog component exports in `UNCOMMITTED_OUT` (`regen.ts`) are generated, never committed; on a count mismatch, look for an untracked file under `packages/engine/out/`.
- `reference/`: each brand holds the same tokens in `raw-figma/*.json` and `tokens/*.json`. Change both, keep `$extensions.figma.variableId`, the `refds.pds.` prefix and each brand's modes, and check every alias resolves.
- Shipped prose is US English (fix a false positive in `NOT_EN_GB`, not by narrowing a scan) and follows `docs/voice-standard.md`: recessive, never competing with the brand.
- Quote paths with spaces; use repo-relative paths.

## Working principles

1. **Think before coding.** State assumptions and tradeoffs first. When a choice is the user's, ask.
2. **Simple implementation, rigorous correctness.** Minimum code, no dependencies; a high correctness bar.
3. **Surgical changes.** One concern per PR. A defect you find but weren't asked to fix gets its own issue; a mention in a PR body isn't filing it.
4. **Goal-driven execution with verification.** Run `npm run verify` (`npx tsx verify.ts <id> …` for chosen gates). The gate list is `CONTRIBUTING.md` §3, which `lint-doc-gates.ts` holds equal to `.github/workflows/ci.yml`; each gate's rationale is in its header. Before pushing, run the gates your change touches plus a mutation that fails one by name. CI's `gates` job on the exact head is the arbiter for the rest.

   **Who runs what (owner decision Q503 A, 2026-10-21).** A **build** lane runs the gates its change touches plus a mutation that fails *by name*, and CI's full `gates` job on the exact head is the arbiter for the rest (owner decision, 2026-12-11, usage economy). A **review, delta or refresh** lane runs the gates its change affects, plus at least one mutation of the subject that fails a gate *by name*; CI's full `gates` job on the exact head is the arbiter for everything else, and the verdict's `Gaps` names what it left to CI. A **small should-fix** found in review is closed by the fix lane's own tests plus green CI, with no second review lane. **No squash-merged stacks:** never base a PR on another unmerged PR's branch. A squash-merge rewrites the lower PR's SHAs, so the upper PR's history no longer matches `main`, and every PR above it has to be re-landed by hand (four canvas PRs, 2026-10-16 to 2026-10-22). If work depends on an unmerged PR, wait for it to merge, or merge its head into a branch off `main` with a normal merge, and say so in the PR body.

   A gate derived from its own subject can't fail. Read `docs/34-gate-independence.md` before writing one.
5. **Versioning: names are versioned, values are not.** A behavior change adds `packages/engine/changes/<branch-with-slashes-as-dashes>.md` declaring its class; `fold.ts` assigns `ENGINE_VERSION`, so a PR doesn't edit it or `packages/engine/CHANGELOG.md` (`CONTRIBUTING.md` §2). A PR that moves a contract declares the class there too (`token-contract:`, `component-contract:`), and the fold assigns `CONTRACT_VERSION` and `COMPONENT_CONTRACT_VERSION`; only `token-contract.ts --accept` records names in `packages/engine/schema/token-contract.json`. Policy: `docs/30-versioning-and-compatibility.md`.
6. **The decision boundary.** Inside an arc scoped with the owner, the agent owns the technical calls.
   - Design decisions are the owner's: component API or identity, visual and behavioral design, brand-facing names, copy, new component shapes, and any public-contract change beyond a fix's mechanical fallout. Flag, don't pick; if unsure, it's design.
   - Every merge needs independent verification, independent review, green CI and a mutation that fails by name.
   - Keep the owner oriented: plain summaries, and each held decision with enough context to answer.
   - Agents may edit this file in a PR; the owner reviews the diff. Only #2921's paragraph is the owner's to paste (Q529 A, Q-HY4 A).
   - Prism3 hasn't shipped, so a breaking change costs nothing today: recommend and build the correct fix, with no compatibility step, second copy or deprecated name kept only for consumers. The orchestrator reads this as never permitting an update to destroy hand-made work silently (`docs/30-versioning-and-compatibility.md`, Decided 2026-12-26).
   - Running a lane: `CONTRIBUTING.md` §4.
