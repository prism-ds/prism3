# prism3

A design-tokens repository with two layers: a **legacy hand-built token set** and a
dependency-free **TypeScript generation engine** that reproduces it and generalizes to new
brands. The engine is the active surface; the hand-built layer is its regression target.

**Studio — <https://prism3-ds.vercel.app/>** — the web Studio, the engine running client-side: edit a
brand's levers and watch the ramps, the component preview and the per-mode contrast contracts
re-resolve.

> This is a signpost. The durable state — status, decisions, architecture — lives in the
> docs linked below; this file points, it doesn't restate. For agent conventions read
> [`CLAUDE.md`](CLAUDE.md); to pick up work, start with [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Layout

| Path | What it is |
|---|---|
| [`packages/engine/`](packages/engine/) | The **generation engine** — a brand is a small validated input that expands into a full token tree, AI metadata, and platform outputs (DTCG + Figma). Buildless and dependency-free; consumed by name as `@prism3/engine`. Start here for engine work. See [`packages/engine/README.md`](packages/engine/README.md). |
| [`docs/`](docs/) | The **design record** — the numbered design docs (the architecture spec, the decisions log, the open questions) plus `superpowers/` working notes. [`docs/README.md`](docs/README.md) lists every one and says whether it is current. |
| [`reference/`](reference/) | The **legacy hand-built tokens** — Prism2 (`refds.pds.*`) and Ref Legacy, in two parallel formats (Figma variable export + DTCG). The engine's regression target, not a build output. |
| [`apps/studio/`](apps/studio/) | **Studio** — the browser host over the engine's shared lever/preview contracts, deployed at the link above. See [`apps/studio/README.md`](apps/studio/README.md). |
| [`apps/plugin/`](apps/plugin/) | The **Figma plugin** — the write host over the same engine core, split across Figma's two isolated contexts (main thread + UI iframe) with a typed message bridge between them. See [`apps/plugin/README.md`](apps/plugin/README.md). |
| [`apps/tokenpress/`](apps/tokenpress/) | **TokenPress** — the Figma plugin that exports a Figma file's variables, text styles, effect styles and gradient paint styles *out* to DTCG. It runs the opposite direction from the engine, and it ships publicly in the Figma Community. Ported in whole rather than rewritten; it still has its own emitter and shares no code with `packages/engine/`. See [`apps/tokenpress/README.md`](apps/tokenpress/README.md). |
| [`packages/tokens/`](packages/tokens/) | The **consumability gate** — a stock Style Dictionary build over the emitted DTCG, kept deliberately naive so it answers whether a stranger could consume the output without code from us. It also builds the shippable token CSS a client installs (#3408). See [`packages/tokens/README.md`](packages/tokens/README.md). |
| [`skills/`](skills/) | The **shipped skills** — `prism3-theme` (authoring a brand) and `prism3-build-ui` (building UI from generated tokens), `prism3-motion` (animating UI with the brand's motion tokens), `prism3-rebind` (moving an existing Figma file onto Prism3), `prism3-bridge` (working in a Figma file through the Prism3 bridge) and `prism3-build-screens` (building screens from a brief, in code and in Figma), for an agent working with Prism3; and `prism3-build-component` (authoring a new component definition), for an agent working on the engine. Gated by `lint-skills.ts`, because a skill describing a stale API is worse than no skill. |
| [`tools/`](tools/) | **Measurement harnesses** — runnable and committed. [`exporter-comparison/`](tools/exporter-comparison/README.md) runs both DTCG exporters over the same brand and classifies every difference: the measurement (`compare.ts`) reports and always exits 0, while the assertable subset of it (`gate.ts`) is a CI gate. Kept as two files, because a tool answers a question and a gate asserts an answer. [`nest-exposed-cost/`](tools/nest-exposed-cost/measure.ts) measures what a `nest-exposed` nested part would cost the parent that exposes it — a measurement only, since nobody has decided what the ceiling ought to be. |

## Install the skills

<!-- DRAFT (#5168): wording for the owner. -->

The site serves every skill in [`skills/`](skills/). Install them into a project with the open `skills`
installer. Run in a terminal, it asks which skills to install and which agent to install them for. When an
agent runs it, it asks nothing and installs every skill, unless `--skill` names one:

```bash
npx skills@1.12.1 add https://prism3-ds.vercel.app
npx skills@1.12.1 add https://prism3-ds.vercel.app --skill prism3-build-ui   # one skill
```

**Running it again replaces the installed skill files.** Each skill it installs has its folder removed and
written again, so edits and added files there are lost. An agent isn't asked first. The version is pinned to
1.12.1, the one tested with this site.

Without the installer, copy a skill's whole folder from [`skills/`](skills/) into your agent's skills
folder (`.claude/skills/` for Claude Code). A Claude Code session opened in a clone of this repo already
loads them. The installer needs Node 22.20 or later.

## Running the engine

The engine core is **buildless** — self-contained TypeScript run via `tsx`, with no build step and
no dependencies of its own (CI runs it on Node 22):

```bash
npx tsx packages/engine/test.ts            # unit tests — color math + extreme-brand contracts + design.md/CLI
npx tsx packages/engine/ref-legacy-regression.ts   # regression: generated tokens vs the real Ref Legacy set
npx tsx packages/engine/emit-dtcg.ts       # emit the DTCG token tree; validate every alias + mode contrast contract
npx tsx packages/engine/emit-figma.ts      # emit the Figma import artifact (out/figma/<brand>/)
```

The full command list (CLI, visualize, the `emit-*` contract writers) is in
[`packages/engine/README.md`](packages/engine/README.md).

## Running the studio

The surfaces around that core — [`apps/studio/`](apps/studio/), [`apps/plugin/`](apps/plugin/),
[`packages/*`](packages/) — are npm workspaces that bundle it, so they **do** need an install:

```bash
npm ci                                   # from the repo root — resolves every workspace
npm run dev -w @prism3/studio            # esbuild dev server on http://127.0.0.1:5173
npm run build -w @prism3/studio          # bundle to apps/studio/dist/
```

[`apps/studio/README.md`](apps/studio/README.md) has the rest — what each stage of the shell does,
and the deploy contract behind the live link above.

## The gates (the correctness contract)

Validation here isn't a linter — it's a set of contracts every change must keep green before
merge. [`.github/workflows/ci.yml`](.github/workflows/ci.yml) is the authority on the full list and
runs every one of them on each PR; what follows is a summary of what they cover, not the checklist:

- **The engine** — the unit suite, the MCP surface driven over real stdio, and the Ref Legacy regression (exits non-zero on a new divergence; reports aggregate ΔE00).
- **The emitted tokens** — every DTCG `{…}` alias resolves and every per-mode contrast contract passes; committed `out/*` has not drifted; the token-**name** contract has not broken.
- **Consumability** — a stock Style Dictionary over the emitted DTCG, run with a naive config on purpose, since that's the only configuration that answers whether a stranger could consume it.
- **The surfaces** — `studio` and `plugin` typecheck and build (esbuild does not typecheck), the plugin's Figma-API shim tests, and the studio chrome held to its own contrast floors and class-name rules.
- **Shipped text** — US English and the voice standard across `out/*`, the emitted contracts, the shipped skills, this file, and the built web bundle.

A PR states their results (see the [PR template](.github/pull_request_template.md)); the runnable
checklist lives in [`CONTRIBUTING.md`](CONTRIBUTING.md) §3.

## Where to go next

- [`CONTRIBUTING.md`](CONTRIBUTING.md) — the workflow, the gates in full, how to brief an agent on this repo, and where each kind of durable state lives.
- [`docs/lane-quick-reference.md`](docs/lane-quick-reference.md) — the short card for one piece of work: worktree, gates, progress entry, comments.
- [Issue #2382](https://github.com/prism-ds/prism3/issues/2382) — what to work on next: the ranked backlog, and its latest "Owner priority" comment.
- [`docs/00-progress.md`](docs/00-progress.md) — what shipped and why, newest first. Search it and [`docs/progress/pending/`](docs/progress/pending/) (entries merged since the last fold) for your issue number, file or component; the two are too long to read through.
- [`docs/42-current-decisions.md`](docs/42-current-decisions.md) — one row per live decision, with the doc section that owns it. The component strategy is docs 38–41, starting at [`docs/38-arcs.md`](docs/38-arcs.md); read both before the older docs below, which describe the token tier and predate the component work.
- [`docs/07-e2e-journey.md`](docs/07-e2e-journey.md) — the designer ↔ developer ↔ agent pipeline and the portable-core architecture.
- [`docs/10-figma-materialization.md`](docs/10-figma-materialization.md) — the `emit-figma` contract (the Figma-target shape).
- [`docs/01-token-architecture.md`](docs/01-token-architecture.md) — the architecture spec + Theme Schema contract.

## License

<!-- DRAFT (#6048): wording for the owner. -->

All rights reserved: see [`LICENSE`](LICENSE). Fonts, icons, provider marks and code from others keep their own
licenses, which [`NOTICE.md`](NOTICE.md) lists.
