---
name: prism3-build-component
description: >-
  Author a NEW Prism3 component definition — one `ComponentDef` the engine
  projects into the Figma shell, the docs and `.ai.json` today, with code,
  Storybook and Code Connect planned (#3408). Teaches brief-first research (the KB component
  brief is the primary source), the brief-to-def field mapping, what ships and what
  stays maintainer-only, the anatomy model (the part tree and its structure/paint
  split), the nesting relations, the naming canon, every gate list a new def joins,
  and the verification discipline a shipped def owes — including the mutation that
  must fail a surface gate by name. For an agent working ON the engine, not with
  its output.
classifies: levers
when_to_use: >-
  When adding or reshaping a component definition under
  `packages/engine/components/` — a new control, a new media component, or a new
  part kind on an existing one. Read it before writing the def, and again before
  running `npm run verify`, so every claim the def makes is grounded in the brief and
  the schema, and every gate the change touches fails by name under a mutation.
---

# prism3-build-component — authoring a component definition the engine can project

You are writing **one `ComponentDef`** — the single source every artifact projects from.
Today that is the Figma component shell, the docs and the `.ai.json` metadata. Code, Storybook
and Code Connect are planned, not built: no emitter for them exists yet, and the code proof of
concept (#3408) is where the first one is being built, as web components plus vanilla HTML/CSS.
A definition binds visual properties to **locked token names, never values**, which is what makes it brand- and mode-invariant:
brands and modes are value-columns the engine already supplies. Published, a definition is that
component's **component contract**, one entry of `out/components/component-contracts.json`, and the
model it is written in is the **component schema**. Say "component contract" or "token contract", never
a bare "contract". The type and its
runtime validator are `packages/engine/component-schema.ts`; the definitions live one file
per component under `packages/engine/components/` (read `packages/engine/components/button.ts`
as the worked substrate). Register a new def in `packages/engine/components/index.ts` — import
it, add it to `componentDefs`, and re-export it; `typecheck-components` fails by name if a
tracked def file is missing from the set, or the set names a file git does not track.

> **The bar:** every binding resolves against a real generated tree, every factual
> claim in the def's prose is checked by `lint-skills`/`lint-us-english`/`lint-voice`, and
> a change to what the def projects must make a **surface gate fail by name** under a
> mutation. A green suite that does not name your gate is silence, not a pass.

Component API, variant sets, brand-facing names and copy are the owner's decisions
(`CLAUDE.md` principle 6). Where the brief leaves one open, or where you would depart from
it, record the question in the PR and hold it rather than settling it inside the def.

**Wireframe before you build** (owner rule, #2382). Before any component build starts, the owner sees a
rough wireframe of the component as it will be built: the parts, the axes and the members, reflecting the
decisions as made, not only the proposal's options. The build starts after the owner has seen it. This holds
for a reshape too, when a decision changes a component's structure. A component already wireframed and
decided keeps its approval unless a later decision changed its structure.

## Order of operations — what to read at each step

This entry holds the rules every step shares. The rest is in packs, each read once, at the step that needs it:

1. **Split the requirements, before any def is written** (§0 of [`api-and-anatomy.md`](api-and-anatomy.md)). Sort
   each one into what the def carries, what goes in docs or notes, and what is out of scope, and name the def
   field it lands in. Number the decisions to confirm, so the owner answers by number. Build nothing from a
   suggestion unless the owner asked for it.
2. **Before the def's parts, props and nesting:** the rest of [`api-and-anatomy.md`](api-and-anatomy.md) — the
   brief → def field mapping (§0), the part tree (§2), nesting (§3) and aspect-lock (§4) — and its settled rules:
   [`rules-props.md`](rules-props.md), [`rules-anatomy.md`](rules-anatomy.md), [`rules-slots.md`](rules-slots.md),
   [`rules-nesting.md`](rules-nesting.md) and [`rules-naming.md`](rules-naming.md) (§6).
3. **Before the paint and spacing bindings:** [`styling.md`](styling.md) — the structure / paint split (§1), two
   idioms (§5) and brand settings — and [`rules-paint.md`](rules-paint.md).
4. **Before the gate run:** [`verification.md`](verification.md) — the gate lists, the whole run
   and the mutation that names your gate (§7), and which version number moves (§8).
5. **Before you open the PR:** the checklist below.

**A rule is an entry, never prose.** Each entry in a `rules-*.md` file says what a def must do, the mistake it
forbids, and the decision that settled it. A new ruling lands as an entry citing an indexed decision (add its
`Decided` heading to `docs/28-component-anatomy-schema.md` §5.7), and a declined one is recorded as **Declined**.
`lint-skills` fails a rule that cites no decision, or one the index doesn't have.

A section number (§0 to §8) names that section in whichever pack holds it.

**The gates.** A new def joins the hand-kept gate lists in §7, and `npm run verify` runs every gate:
every row PASS, no SKIP. Then a mutation of the def must fail a surface gate, `lint-component-surface`
or `lint-paint`, by name.

## Before you finish

1. The owner has seen a wireframe of the component as it will be built, before the build started. A new
   brand setting declares its `kind`, and a structural one has the owner's explicit OK in that wireframe.
2. The requirements were split before the def was written, every decision to confirm is answered or held in the
   PR, and nothing was built from a suggestion. The def is authored from its KB brief: the header cites it exactly once, `category` is the brief's,
   and every brief section has landed in its field (§0) or is recorded as an omission in `notes`.
3. Shipped fields are written for people — no brief sections, issue numbers, "def", all-caps, a code span around anything but code, or Prism 2 —
   and `summary` is one line under 100 characters. Provenance lives in `notes`, `codeOnly` and comments.
4. `composesWith` equals what the anatomy nests; hosts and slot content are in `ai.commonPartners`;
   siblings differ in keywords, `ai.avoidWhen` and priority; `status` is `draft`.
5. The root part is named for its role; `codeOnly` is non-empty, carries the brief's code-tier rules,
   gives each entry a registered class and a disposition, and no entry leads with the name of an axis or
   state the def projects.
6. Every naming choice matches the settled canon in §6: the naming table, the `_` prefix, lowercase Figma
   property names, and a first member that carries the code default on every axis. Every variant axis
   passes `variant-only-for-structure` in `rules-props.md`; a show/hide, a text, a nested choice or a width is not an axis.
7. No border binds an icon or text role; an invalid state is the `status` axis, not an `error` state; a
   state a consumer sets has its own prop; repeated children sit in an `items` slot.
8. The def is in every gate list in §7, its docs page and JSON entry are regenerated, all three baselines
   are accepted after the change note is added, and `npm run verify` is all-PASS with no SKIP.
9. A mutation of the def fails a surface gate by name, and each brief decision's own arm fails by name.
10. A progress entry, `docs/progress/pending/<slug>.md`, carries the diagnosis, the decisions held for
   the owner, and any trap, written as part of the work. The fold moves it into `docs/00-progress.md`.
