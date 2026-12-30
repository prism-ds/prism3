# tools/ — measurement harnesses

This file is an index. Each tool's detail, history and traps live in its own `README.md`. Read it
before you run a tool or quote a number from it.

## Tool versus gate

**A tool answers a question and exits 0. A gate asserts an answer and fails.** Everything here is
runnable and committed, but only two gates under `tools/` are wired into `ci.yml`:
`exporter-comparison/gate.ts` and `claude-md-freshness/mutations.sh`.

- **Keep the two in separate files.** `exporter-comparison/compare.ts` (the tool) and `gate.ts` (the
  gate) share one analysis but make different promises. If you merge them, the tool's honest "here is
  what differs" reads as the gate's "here is what is wrong."
- **No gate is a decision, not an oversight.** Most tools have no gate sibling, each for a reason its
  README states. Read the reason before you add one.
- **Gate-shaped is not wired.** Some batteries assert and exit non-zero (`restore-autostash/`,
  `stash-guard/`) but are not in `ci.yml`. Wiring one in is a separate decision, the way #1123 wired
  `claude-md-freshness/`.
- **A gate is only as strong as the independence of what it compares** (`docs/34-gate-independence.md`).
  Mutate the subject and confirm the gate fails by name.

## Adding a tool

1. Put it in `tools/<name>/` with a `README.md`: the question it answers, how to run it, and how to
   read its output.
2. Say whether it has a gate. If not, say why. If it does, put the gate in its own file, or name where
   it lives (several tools' gates sit under `apps/plugin/` or `packages/tokens/`).
3. Add one line below. Name the tools; don't count them, because a count goes stale.
4. Wiring a gate into `ci.yml` also means updating the gate lists that `lint-doc-gates.ts` checks
   (`CONTRIBUTING.md` §3).

## The tools

Each line says what the tool measures and names its gate, if it has one. Details: the tool's `README.md`.

- `agent-adherence/` — whether an agent following a skill builds what the skill says, in code and in
  Figma. The scorer never reads the skill. No gate.
- `binding-audit/` — how a Figma file's layers bind to tokens, with a ledger and a reconcile pass
  (#1511, #1523). No gate: the mis-bind pass is a heuristic.
- `block-capture/` — the shape of each block variant, for the layout-axes corpus (#693, #946).
- `claude-md-freshness/` — the mutation battery for the CLAUDE.md-freshness SessionStart hook (#1110).
  **A gate, wired into CI** (#1123). It is named for the detector, not for this tree.
- `component-roundtrip/` — builds component defs and reads them back, offline and in a host (#1218).
  Gate: `apps/plugin/test-roundtrip.ts`.
- `conformance-scan/` — a Figma file against what the engine expects, every difference classified, with
  a fixer limited to a safe set (#1569). Has its own selftests and `mutations.sh`.
- `docs-sheets/` — pictures of the plugin's Docs parts and sheets, drawn offline by the plugin's own code (#4488). No gate:
  a picture is looked at.
- `executor-reach/` — which sets each executor revision redrew (#3101). Gate:
  `apps/plugin/lint-executor-reach.ts`.
- `exporter-comparison/` — prism3's DTCG emitter against TokenPress's over one brand (#697). `compare.ts`
  is the tool and `axes.ts` a recorded decision. **Gate: `gate.ts`, wired into CI.**
- `figma-bridge/` — a stdio MCP server plus a local WebSocket that lets an agent drive the plugin. Gate:
  `apps/plugin/test-agent-bridge.ts`. Its port, the manifest's allowed domains and `ALLOWED` in
  `apps/plugin/lint-network-reach.ts` change together.
- `figma-canary/` — whether a new Figma host release breaks the plugin (#3215). No gate; the CI
  counterpart is `test-loose-host.ts`.
- `figma-mcp/` — the plan, report and runbook for pasting through the hosted Figma MCP. Gates:
  `apps/plugin/test-mcp-paste.ts` and `apps/plugin/test-agent-link.ts`.
- `moved-rings/` — which focus rings in a Figma file look moved by hand, for a file built before the plugin recorded it (#6294).
  Read-only. Has a selftest. No gate: it is run on a person's file.
- `file-seed-comparison/` — the file-seed answer key and scan (#2075). Gate:
  `apps/plugin/test-scan-facts.ts`. External reports stay out of the repo.
- `forward-claim-check/` — present-tense claims about mutable issue state in tracked prose, checked
  against each issue's real state. No gate, for three reasons its README gives.
- `nest-exposed-cost/` — what a `nest-exposed` nested part would cost its parent (#681). No gate: nobody
  has decided the ceiling.
- `orchestration/` — the merge-queue, mechanical-refresh and DRAFT-marker-strip checks an orchestrator
  session runs as scripts (#5397 C3). `test.sh` and `test.sh --mutations` assert and exit non-zero, but
  are not in `ci.yml` yet: that is a separate decision.
- `release/` — `prepare.ts`, which prepares a plugin release and never publishes (#3147). Gate:
  `apps/plugin/test-git-stamp.ts`.
- `resolve-generated/` — settles merge conflicts in generated files by running their generators again (#6151). It has a
  test and no gate: the gates on those files check what it writes.
- `restore-autostash/` — the mutation battery for the restore auto-stash hook (#1050). The hook is
  live: #4064 added its entry to `.claude/settings.json`. The battery is gate-shaped and not in CI.
- `sd-version-matrix/` — which Style Dictionary versions and platforms consume the emission. Gate:
  `packages/tokens/check-platforms.mjs`.
- `stash-guard/` — the mutation battery for the stash-guard hook (#923). The hook is not live until the
  owner adds its entry to `.claude/settings.json`. The battery is gate-shaped and not in CI.
