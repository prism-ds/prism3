# Gate reference

The per-gate rationale moved here from [`CONTRIBUTING.md` §3](../CONTRIBUTING.md#3-the-gates) (#5397 L3). §3 keeps the
list, the run order and the rules for a run. This file keeps the why: each gate under a heading that is its
command as §3 writes it, in §3's order, with the comment that followed it there. A gate's own header is the
fuller statement where it has one.

## The runner (`npm run verify`)

**The chrome suite runs in CI's shards, side by side (#3216).** It is the longest gate by far, and CI has
run it as one job per shard since #2898. `verify.ts` now does the same: its `chrome` row starts one
process per shard at once, each with `CHROME_SHARD=<n>`, reads the shard list from
`apps/studio/chrome-shards.mjs` (the file CI's shards read, not a copy), and prints one row that is a
PASS only when every shard passed, with a line per shard beneath it. `chrome-shards` then reads the
shards' records, as CI's `gates` job does. `lint-doc-gates` (and `verify.ts` itself, before it runs anything)
fails by name if the shards `verify.ts` runs and the `shard: [...]` matrix in `ci.yml` differ: a shard
dropped, doubled, or missing from the map. Parallel is the default because it measured faster in a
cloud container with no change in the result (the numbers are in `verify.ts`); `--unsharded` runs the
suite whole, the way it ran before, for a machine where three browsers at once contend.

CI also runs each shard as two processes, its lanes, inside the shard's one job (#4520): `CHROME_LANES: both` in
`ci.yml`, read by `apps/studio/chrome-lanes.mjs`. The sections are the same, so `verify.ts` leaves it out and starts
three browsers, not six. Each lane writes its own record, and `chrome-shards` holds the lanes to every section exactly once.

Five properties, each of them a defect that has actually shipped in this repo, and all five are
stated in `verify.ts`'s header:

1. **The exit status is captured with nothing between it and the command.** `npx tsx gate.ts 2>&1 |
   tail -2; echo $?` reports **`tail`'s** status — `tail` succeeds at tailing a failure — which is how
   a `lint-us-english.ts` that exited 1 got reported as a pass. The runner spawns each gate with
   `shell: false` and reads its status and output from one call, so there is no pipeline for a status
   to get lost in.
2. **Output is buffered per gate.** Dozens of gates interleaving thousands of lines is how a real failure gets
   read past. A clean run is a table; a red run is a table plus exactly the failing output. `--verbose`
   prints everything.
3. **Ordering is declared per gate and checked before anything runs.** Three orderings are
   load-bearing and each one, violated, yields a *pass* rather than an error: the prose gates scan the
   built bundle (run early they scan a stale one — #302, #310), the exporter gate executes TokenPress's
   real exporter, and the `node:`-builtin check reads the plugin's `dist/main.js`.
4. **A gate that did not run is never printed as a pass** — SKIP is its own outcome, a skipped gate
   makes the whole run non-green, and a table shorter than the list is itself a failure. A gate a signal
   ended from outside (an out-of-memory kill, a container stop) is **KILLED**, naming the signal, and is
   never a pass or a SKIP either (#5151). Represented,
   not counted, the same discipline `lint-us-english.ts` applies to its own surfaces.
5. **A gate that hangs fails at its time limit, by name (#2537).** A full run once sat in `smoke` for
   two hours. Each gate has a limit, a default plus longer ones for `chrome` (each shard gets it) and
   `plugin-test` (#3183), all set from the slowest
   healthy runs on record (the numbers and where they came from are in `verify.ts`, and only there). Past it, the gate and every process it started are killed, and its
   row reads FAIL, with its elapsed time and "timed out". On a slower machine, set
   `VERIFY_TIMEOUT_SCALE` (for example `2`) to scale every limit. CI runs each gate as its own step and
   is unaffected.

Two things it deliberately does *not* do. It does not run bare `regen.ts` before `regen.ts --check`:
that is the **authoring** sequence (regenerate → review the diff → commit), and doing it here would
leave `--check` comparing the fresh output against itself, passing unconditionally with the drift
still in `HEAD`. And it does not treat a dirty `out/` as a pass — `--check` reports **SKIP** with the
reason, because with uncommitted artifacts that gate is a statement about your working tree rather
than about `HEAD`.

**One more thing it does before any of the above, and it is not a gate (#935).** A fresh container can
fail both browser suites (`smoke`, `plugin-verdict`) for reasons that have nothing to do with a diff —
`playwright` missing entirely (a container provisioned before #775/#883 simply never installed it), or
the pre-baked browser cache holding the wrong revision for the pinned playwright version. Three PRs in
a row hit this, each correctly declined to fix an environment problem inside an unrelated change, and
each then had to argue in its own PR body that a red run was fine. The runner now checks both — once,
before anything runs, and only when `smoke` or `plugin-verdict` is actually selected — and reports
`ENVIRONMENT NOT READY` in a message shape that cannot be read as a PASS or a FAIL, because it never
enters the per-gate table at all: nothing has been checked yet, so nothing has a verdict. The remedy is
always one of two commands, named in the message itself: `npm ci`, or `npx playwright install chromium
chromium-headless-shell` — the one-off browser download CLAUDE.md's worktree paragraph already
sanctions, since it writes outside `node_modules`. On a healthy environment this prints nothing at all;
a check that always has something to say is one nobody reads.

Its `GATES` array is the **fourth** authored statement of what the gates are, beside `CONTRIBUTING.md` §3,
the PR template and `ci.yml` — and `lint-doc-gates.ts` compares it against `ci.yml` in
**both** directions, joined on each step's `- name:` verbatim, and then compares each joined pair's
command word for word (#1919): a flag dropped from one of the two files fails by name. A flag dropped
from both does not, because the two copies then agree. That is what makes `ci.yml` checkable
at all: that gate's other comparisons take `ci.yml` as ground truth, so before #789 a gate
*missing* from `ci.yml` left four artifacts in perfect agreement and fired nothing. Measured, not
assumed — deleting the `lint-paint.ts` step from `ci.yml` left the previous gate exiting 0. Its
sibling arm covers the last case no list can see: a `lint-*` file that exists in the repo and is named
in **nothing**. Adding a gate is therefore a five-file edit, which is the `payload-manifest` reasoning
— the friction is the feature.


## The engine and doc gates

### `npx tsx packages/engine/test.ts`

unit tests — report the N/N

### `npx tsx packages/engine/mcp-test.ts`

the MCP surface over real stdio — report the N/N

### `npx tsx packages/engine/ref-legacy-regression.ts`

must exit 0 (the Ref Legacy reproduction)

### `npx tsx packages/engine/emit-dtcg.ts`

The rationale is in the gate's own header: [`packages/engine/emit-dtcg.ts`](../packages/engine/emit-dtcg.ts).

### `npx tsx packages/engine/emit-figma.ts`

The rationale is in the gate's own header: [`packages/engine/emit-figma.ts`](../packages/engine/emit-figma.ts).

### `npx tsx packages/engine/regen.ts --check`

The rationale is in the gate's own header: [`packages/engine/regen.ts`](../packages/engine/regen.ts).

### `npx tsx packages/engine/token-contract.ts --check`

the token-NAME contract hasn't broken (#464)

### `npx tsx packages/engine/lint-contract-version.ts`

The rationale is in the gate's own header: [`packages/engine/lint-contract-version.ts`](../packages/engine/lint-contract-version.ts).

### `npx tsx packages/engine/component-contract.ts --check`

The rationale is in the gate's own header: [`packages/engine/component-contract.ts`](../packages/engine/component-contract.ts).

### `npx tsx packages/engine/emit-agent-reference.ts --check`

The rationale is in the gate's own header: [`packages/engine/emit-agent-reference.ts`](../packages/engine/emit-agent-reference.ts).

### `npx tsx packages/engine/emit-figma-conventions.ts --check`

docs/public/reference/figma-conventions.json matches the code (#2647): the page taxonomy, each component set's name and properties, the icon namespace, native slots, variable collections and modes, and the canvas furniture, regenerated in memory and compared, reported per page, component, glyph, slot, collection and template. A promised section that comes out empty fails by name. Same posture as the agent reference: served docs, not emission. regen.ts also writes it, in its own list (REFERENCE_ARTIFACTS), so the habitual regenerate moves it.

### `npx tsx packages/engine/lint-skills.ts`

The rationale is in the gate's own header: [`packages/engine/lint-skills.ts`](../packages/engine/lint-skills.ts).

### `npx tsx packages/engine/lint-motion-literals.ts`

The rationale is in the gate's own header: [`packages/engine/lint-motion-literals.ts`](../packages/engine/lint-motion-literals.ts).

### `npx tsx packages/engine/lint-doc-gates.ts`

The rationale is in the gate's own header: [`packages/engine/lint-doc-gates.ts`](../packages/engine/lint-doc-gates.ts).

### `npx tsx packages/engine/lint-layout-claims.ts`

the docs describe the repo that EXISTS (#670), both directions: every claimed path resolves — from the doc's own directory, against `git ls-files` — and every tracked layer is named in the layout tables. The second half is the point: two of the three defects that filed this were ABSENCES, and no sweep for wrong strings finds a row that is not there. Adding a workspace under `apps/` or `packages/` therefore requires editing CLAUDE.md's layer table, README.md and docs/09 §3 in the SAME PR — #669 shipped a README.md with no `skills/` row at all

### `npx tsx packages/engine/lint-context-nodes.ts`

a context node (since #1140, the one top-level `inverse` group) is a GROUP unless named in LEAF_OK with a reason (#892). The default is asymmetric-cost, not taste: a leaf that later needs siblings is a MAJOR break, a group with one child is verbosity. Both directions — an unadmitted leaf fails, AND an entry whose node has since gained siblings fails as stale. The reason must say whether the node is single-valued BY CONCEPT or merely so far; those age differently. Arm C is #1140 Rule 2: `on-` takes a GROUND (a fill, or a status colour), never a role or a rank — so `on-fill` and `on-brand` pass and `on-inverse`, `on-primary`, `on-disabled` are refused by name

### `npx tsx packages/engine/lint-ratio-truth.ts`

The rationale is in the gate's own header: [`packages/engine/lint-ratio-truth.ts`](../packages/engine/lint-ratio-truth.ts).
Arm H (#1063) holds every role's minimum to a table typed in the gate, so a family that loses its minimum fails by name instead of leaving the checks.

### `npx tsx packages/engine/lint-description-claims.ts`

The rationale is in the gate's own header: [`packages/engine/lint-description-claims.ts`](../packages/engine/lint-description-claims.ts).

### `npx tsx packages/engine/lint-emission-version.ts`

The rationale is in the gate's own header: [`packages/engine/lint-emission-version.ts`](../packages/engine/lint-emission-version.ts).

### `npx tsx packages/engine/lint-component-surface.ts`

The rationale is in the gate's own header: [`packages/engine/lint-component-surface.ts`](../packages/engine/lint-component-surface.ts).

### `npx tsx packages/engine/lint-component-renames.ts`

a def, an axis or a variant value that leaves schema/component-axes.json is declared in COMPONENT_RENAMES — renamed or dropped (#2265). The update dry run matches members by coordinate, which cannot see a rename: an undeclared one reads as a drop plus an add, and a dropped member breaks its instances once the library is published. The `from` side is the baseline at the MERGE BASE, read with git, so it needs history and FAILS with no base ref; its in-tree arm checks the baseline is current

### `npx tsx packages/engine/lint-push-base.ts`

The rationale is in the gate's own header: [`packages/engine/lint-push-base.ts`](../packages/engine/lint-push-base.ts).

### `npx tsx apps/plugin/lint-executor-revision.ts`

The rationale is in the gate's own header: [`apps/plugin/lint-executor-revision.ts`](../apps/plugin/lint-executor-revision.ts).

### `npx tsx apps/plugin/lint-executor-reach.ts`

The rationale is in the gate's own header: [`apps/plugin/lint-executor-reach.ts`](../apps/plugin/lint-executor-reach.ts).

### `npx tsx packages/engine/lint-materialization-renames.ts`

a materialization rename — one the CONTRACT cannot see, because a Figma collection name and a namespace folder are not guaranteed paths and never touch DEPRECATIONS — is recorded as a RULE in MATERIALIZATION_RENAMES, and the accounting over it is total (#1039, docs/44 §5). A rule proposes the PAIRING a diff cannot supply; the diff supplies the COMPULSION a rule cannot. Every rule is evaluated over the WHOLE before-set, never over the diff: a rule claiming a rename that did not happen is never exercised by a diff-driven walk, so it reports clean. Measured over the corpus — 1368 contradicted claims whole-set against TOTAL diff-driven. The `from` side is the committed emission at the MERGE BASE: names from a different revision of the emitter, which is what makes it an oracle rather than a mirror (docs/34 shape 11). NEEDS GIT HISTORY — the only gate here that does, hence fetch-depth: 0 in ci.yml — and it FAILS rather than skips when it has no base ref

### `npx tsx packages/engine/lint-axis-values.ts`

every axis VALUES set is declared in AXIS_VALUE_SETS with a reason, and stands in the relation it declares (#934). `VARIANT_AXES` closed axis NAMES after #756 found four spellings of one axis, each defensible, caught by a census that ran after all three shipped; one level down there was no census at all. NOT a uniformity rule — switch's `[off, on]` diverges from checkbox's and is correct (#930) — so divergence is made WEIGHABLE instead: both directions (an undeclared set fails, a declared set no def uses fails as stale), plus a third arm comparing the DECLARED relation against the one set algebra computes, so the expensive `overlapping` case cannot be filed as a cheap `subset` one. EXPECTED is the authored register, ACTUAL is the defs' `variants`, and the ORACLE is `git ls-files` over `components/` — never the registry, which would only confirm a list agrees with itself. Never generate the register: a gate allowed to rewrite what it reads has no memory

### `npx tsx packages/engine/lint-decisions-index.ts`

The rationale is in the gate's own header: [`packages/engine/lint-decisions-index.ts`](../packages/engine/lint-decisions-index.ts).

### `npx tsx packages/engine/lint-progress-order.ts`

The rationale is in the gate's own header: [`packages/engine/lint-progress-order.ts`](../packages/engine/lint-progress-order.ts).

### `npx tsx packages/engine/lint-payload-manifest.ts`

The rationale is in the gate's own header: [`packages/engine/lint-payload-manifest.ts`](../packages/engine/lint-payload-manifest.ts).

### `npx tsx packages/engine/typecheck-components.ts`

The rationale is in the gate's own header: [`packages/engine/typecheck-components.ts`](../packages/engine/typecheck-components.ts).

### `npx tsx packages/engine/lint-overlay-completeness.ts`

each mode's overlay carries EXACTLY the leaves that vary in it (#708). Both directions: a varying leaf missing, and a non-varying leaf present. The defect was invisible to every other gate because the base+overlay cascade means every token is always present in every mode — base supplies it — so a dropped override resolves to a real value, just the WRONG one: 28 mode-varying shadows were absent from every overlay in all four brands and consumers rendered light shadows in dark. Its independence is the design: EXPECTED is derived from the projector's INPUT (the canonical `modes` extension) by this file's own traversal, ACTUAL is read from the projector's OUTPUT. Deriving EXPECTED by re-running buildOverlay, or from the overlays themselves, is the gate agreeing with itself — do not "simplify" the duplicated walk away; it IS the gate

### `npx tsx packages/engine/lint-overlay-provenance.ts`

The rationale is in the gate's own header: [`packages/engine/lint-overlay-provenance.ts`](../packages/engine/lint-overlay-provenance.ts).

### `npx tsx packages/engine/lint-figma-destination.ts`

The rationale is in the gate's own header: [`packages/engine/lint-figma-destination.ts`](../packages/engine/lint-figma-destination.ts).

### `npx tsx packages/engine/lint-stranded-collections.ts`

The rationale is in the gate's own header: [`packages/engine/lint-stranded-collections.ts`](../packages/engine/lint-stranded-collections.ts).

### `npx tsx packages/engine/lint-ramp-steps.ts`

The rationale is in the gate's own header: [`packages/engine/lint-ramp-steps.ts`](../packages/engine/lint-ramp-steps.ts).

### `npx tsx packages/engine/lint-ramp-values.ts`

The rationale is in the gate's own header: [`packages/engine/lint-ramp-values.ts`](../packages/engine/lint-ramp-values.ts).

### `npx tsx packages/engine/lint-paint.ts`

the component tier's colour bindings (#758), in two arms — because #758's OWN stated acceptance ("Button's 648-member paint is byte-identical: regen --check reports 104") cannot fail. figmaAnatomySet is called by no emitter and no component payload is committed under out/, so component paint is outside regen's universe: repointing destructive.outline.icon at color.interactive.neutral.text.rest — a token that RESOLVES — left regen --check at 104 AND test.ts at 2192/0, with a destructive icon painting neutral ink. ARM 1 is a RULE at zero: a key led by an axis VALUE points at a ref carrying that value (90/90). EXPECTED from the key, ACTUAL from the ref — two authored halves, deliberately NOT paintOf's own lookup, which would agree with itself in the mutated case too. Its 4 exceptions are named per key with a reason and checked BOTH ways, so a stale one fails. ARM 2 is a CHARACTERIZATION on an authored baseline, because a uniform loss (1926 -> 1782 assignments) crosses no intent boundary and arm 1 stays green. It is taken over the FULL DECLARED GRID, never over figmaAnatomySet: icon's variantAxes is ['size'] while its paint axis is `tone`, so a set-based census pins icon at 0 — a number no mutation can move, in a file that reads as coverage. schema/paint-census.json is AUTHORED, not a regen artifact, same reason as token-contract.json. Grammar ORDER is gated in component-schema.ts instead, per BINDING: reversing focus-ring's templates strands the authored stroke.inverse (#656's invisible ring), and no census can see it — focus-ring has no `size` axis, so it cannot be projected at all. ARM 7 (#5564) is a RULE with literal exceptions: a border role paints only a stroke, a text role only text, an icon role only an icon, a surface or fill role only a fill, at every coordinate and every projected member. The kind of paint is read off the emitted plan and never off the def's slot names; EXPECTED is a table typed in the gate. The Figma scopes alone would not do: they admit an icon role on a shape. Each approved crossing is an exact row under the decision that allowed it, and fails when it is no longer drawn. A new crossing is a question for the owner, never a new row. ARM 8 (#2305) is a RULE at zero: no text part below WCAG's large-text size (24px, or 18.67px bold) takes an ink contracted below 4.5:1. The size and weight come from the committed Figma text styles, at each brand's smallest; the thresholds are typed in the gate; disabled inks are exempt, as WCAG exempts inactive controls. `--accept` prints each def's old and new counts and paint hash before it writes, and writes nothing when nothing moved (#1081). ARM 9 (#3038) is COMBINED CONTRAST: every other check measures a component on its own ground, so a host could fill itself with a solid color and nest a button, a link and a close icon that each pass alone and cannot be read there. It opens each nested component where its host puts it, in every state it can reach, under every brand setting that recolors a component, and holds text to 4.5:1 and glyphs and focus rings to 3:1 on the fill behind them, in every corpus brand and mode. IT CARRIES ITS OWN FIXTURE: a banner filled with the solid tones and given no inks has to fail on eight named parts, and the same banner with the on-tone inks has to pass. Rule and limits: `combined-contrast.ts`

### `npx tsx packages/engine/lint-paint-placement.ts`

which NODE carries the colour (#933). The gate above asks whether a binding is painted AT ALL — its arm 3 collects every variable of every coordinate into one flat set and DISCARDS the node — so nothing held an answer to "did the paint land on the part the def nominated". The projector's box branch read role === 'target', which means "what does the user click", to decide "what carries colour". Every anatomy in the corpus is ONE box and ONE target and they are the same part, so nothing exercised it; a switch is where they come apart (its whole ROW is clickable, the fill belongs to the TRACK), and the configuration a hit-area author reaches for painted the track's `on` fill across the entire label row. Both configurations validated with ZERO errors — #802's class. Measured with the defect restored: test.ts 2331/0 and lint-paint.ts GREEN. EXPECTED is `allowed()` here, restating per kind which properties a part may carry and reading a box's own paintSlots; ACTUAL is which nodes came back with paints.fills/strokes. The restatement IS the gate — importing the dispatch would put one expression on both sides (docs/34 shape 1). IT CARRIES ITS OWN TWO-BOX FIXTURE because the corpus CANNOT express the shape: restoring the coupling leaves every corpus arm legitimately green (measured), so a corpus-only run is shape 15 — the comparison right, the SET excluding the only case that can fail it. The excluded member is not a member (no def has two boxes), so the fix is to BUILD one, not to relate it. Its load-bearing arm is metamorphic: moving role 'target' between two boxes must not change the placement map at all. WHICH VARIABLE is lint-paint.ts's, not this file's — re-deriving paintOf here would be a second bad copy of a resolver, agreeing with the first wherever it is wrong. No characterization baseline: a uniform loss is caught by arm B, so an authored one would buy nothing and read as coverage

### `npx tsx packages/engine/lint-rung-names.ts`

a def's size enum names the ENGINE's rungs, not a brief's (#756). The KB briefs and the emitted tier use the SAME rung names for DIFFERENT values, offset by one and agreeing on every value over the overlap, so a def adopting the brief's names makes icon.size.md mean 24 in the token layer and 20 in the component API — both halves valid, every other gate green, visible only by reading two files side by side. #708's shape: a wrong value that RESOLVES. ARM 1 (every enum value resolves to an emitted rung, per brand) is NECESSARY AND NOT SUFFICIENT and says so in its own output: ['sm','md','lg','xl'] against a five-rung tier passes it trivially — all real paths, the wrong four. ARM 2 is the arm that SEES the divergence, in lint-paint.ts arm 1's shape: a def states its ladder TWICE, in props/variants (`small`) and in tokens (`sm`), so EXPECTED and ACTUAL are two independently-authored halves of one line. Both directions of enum<->binding, plus order-preservation per tier family. MONOTONIC, not strict, and measured: type.label emits two rungs so button's `large` legitimately clamps to md — a repeat is a clamp against a shorter tier, a reversal never is, and strictness would have forced an exception list. ARM 3 is the DEFAULT RULE (#756's third bullet): a default resolves to `md`. Found in the corpus (5/5), not invented, and settled by composition — button/icon-button at their own default bind icon.size.md = 24, so preserving the brief's VALUE would render a standalone icon 20 and the same icon inside a default-size button 24. Do NOT widen an enum to go green: that turns a missing binding into a size that resolves to nothing

### `npx tsx packages/engine/lint-shape-index.ts`

The rationale is in the gate's own header: [`packages/engine/lint-shape-index.ts`](../packages/engine/lint-shape-index.ts).

### `npx tsx packages/engine/lint-schema-classification.ts`

The rationale is in the gate's own header: [`packages/engine/lint-schema-classification.ts`](../packages/engine/lint-schema-classification.ts).

### `npx tsx packages/engine/lint-absolute-inset.ts`

an absolutely-positioned part carrying an `inset` leaves a VISIBLE GAP between itself and its parent (#801, the first instance of #802) — the GAP, not the coordinate, and that distinction is the whole finding. Button's focus ring shipped FLUSH against the component. Both causes #801 named were wrong, AND SO WAS THE THIRD: the offset resolves (0 misses over the real 648-member set), its miss path is reachable and COUNTED (108 misses with the variable removed), and `focus.ring.offset` is 2 in every brand — so "nothing read the NUMBER" was measured and false. The actual cause, found by comparing against the Prism2 reference (which sites the same ring at -4, not -2): strokeAlign is INSIDE at both executors — correct for a border, since an outside stroke grows the auto-layout footprint — so the ring's own 2px stroke is drawn back inward across the whole 2px gap. Visible separation = offset − strokeWidth = ZERO, from a component that is otherwise perfect: right positioning, constraints and paints, 0 misses. NOTHING ANYWHERE KNEW THE RING CARRIED A STROKE. EXPECTED walks the DEF (part → inset + strokeInset keys → tokens → refs → variable names, restating the convention rather than calling `varOf`), and asks the NESTED def whether it draws inward, so a host cannot answer that about itself; ACTUAL is the plan's absoluteInset/absoluteStrokeInset and the FLOATs they resolve to in each brand's COMMITTED export. C computes gap = offset − stroke and re-derives it from the sited coordinate, so a compensation applied backwards fails even though offset > 0 still holds. It does NOT re-derive the executors' arithmetic: test.ts compares that against its own stub's two inputs, including an unequal-halves case a doubling could not produce. Both directions, so it cannot pass over an empty set — every declared inset part must be REPRESENTED, one gated by `when:` must carry its inset at that state and NO other, and MUST_CLEAR_STROKE asserts the compensation was EXERCISED (without it the arithmetic degrades to gap = offset — #801 exactly — and every other check still passes). A legitimately-zero gap (ring.offset-field is 0 by design) is admitted in ZERO_OK with a reason: AUTHORED, same argument as payload-manifest.json — a gate choosing its own exemptions would have waved #801 through. Its LIMIT: no browser and no Figma file, so a host that accepts a write and discards it is caught by the executors' own read-backs, not here (#802's Figma half is open). And the LESSON, docs/34 shape 16: this gate's FIRST version was fully independent, falsifiable, and measured the wrong quantity — it printed a pass on the shipped ring while test.ts's parity gate confirmed both executors agreed on the same wrong formula.

### `npx tsx packages/engine/lint-lineheight-bake.ts`

The rationale is in the gate's own header: [`packages/engine/lint-lineheight-bake.ts`](../packages/engine/lint-lineheight-bake.ts).

### `npx tsx packages/engine/lint-cut-binding.ts`

The rationale is in the gate's own header: [`packages/engine/lint-cut-binding.ts`](../packages/engine/lint-cut-binding.ts).

### `npx tsx packages/engine/lint-size-override-coherence.ts`

The rationale is in the gate's own header: [`packages/engine/lint-size-override-coherence.ts`](../packages/engine/lint-size-override-coherence.ts).

### `npx tsx packages/engine/lint-standalone-floor.ts`

The rationale is in the gate's own header: [`packages/engine/lint-standalone-floor.ts`](../packages/engine/lint-standalone-floor.ts).

### `npx tsx packages/engine/lint-glyph-geometry.ts`

a `vector` part submits an outline that DRAWS SOMETHING — filled, non-zero box area, one per glyph, across every member of the set, on a SQUARE artboard the document DECLARES rather than leaves to the importer. #802's class again, and its largest instance (#864): `icon` built FOUR EMPTY ARTBOARDS and every gate in this list was legitimately green, because an empty artboard exists, its refs resolve, its count matches and nothing throws — which is all any of them ask. The artboard half was found WHILE fixing the first, and generalizes: a node whose box IS its content cannot be a member of a set whose consumers bind a square. A Figma VectorNode is sized to its ink; only 19 of 39 glyphs are square (minus is 14×2), and both hosts bind ONE size.{size}.icon to width AND height, so a 14×2 main component in that slot is a bar 7× too thick — builds fine, renders wrong. EXPECTED is the VOCABULARY (ICON_PATHS, and ICON_VIEWBOX RE-PARSED here — calling the projector's own viewBoxDims would make both halves one derivation, so the duplicated parse IS the gate); ACTUAL is the document the plan hands to createNodeFromSvg, read back by parsing it. The ink is measured by this gate's own path walker, which FLATTENS curves rather than hull-bounding them and THROWS on an unmodelled command — both because the error either shortcut introduces points toward "measures nothing and calls it clean". Ten mutations; two are the argument: all 39 members drawing `check` leaves test.ts green with no failure (its sample member IS check), and fill="none" everywhere leaves every area and count check green. The finding is "the suite did not fail", not a total: an absolute count goes stale with the next assertion added anywhere (#1111). MUST_COVER and DUPLICATE_SHAPES are AUTHORED, both directions, same argument as ZERO_OK: three -fill files draw their -line sibling (a pure stroke has no filled form), so 39 names are 37 distinct path STRINGS and 36 distinct SHAPES. That gap WAS the gate's own stated blind spot, since the arm compared strings; #917 closed it by keying the arm on glyph-shape.ts's canonical rendered shape, which collapses start vertex, whole-shape direction, subpath order and H/V. It proves sameness and cannot prove difference, so it is an under-approximation of render equivalence, not a rasterizer — the new limit is stated in both headers. Two defects found in the gate itself, both worth knowing before copying it: the exemption list was wrong on first run and the gate said so, and the no-vector-part arm shipped `catch { stray = [] }` for one revision — "I could not look" reported as "I looked and found nothing", docs/34 shape 9, inside a gate written to avoid exactly that. Its LIMIT: createNodeFromSvg has no Node implementation, so nothing here verifies the SUBTREE Figma returns. That is the executors' runtime NO VECTOR miss, which fails loudly rather than building a plausible empty frame.

### `npx tsx packages/engine/lint-icon-count.ts`

The rationale is in the gate's own header: [`packages/engine/lint-icon-count.ts`](../packages/engine/lint-icon-count.ts).

### `npx tsx packages/engine/lint-icon-cap.ts`

The rationale is in the gate's own header: [`packages/engine/lint-icon-cap.ts`](../packages/engine/lint-icon-cap.ts).

### `npx tsx packages/engine/lint-tile-glyphs.ts`

The rationale is in the gate's own header: [`packages/engine/lint-tile-glyphs.ts`](../packages/engine/lint-tile-glyphs.ts).

### `npx tsx packages/engine/lint-mark-provenance.ts`

The rationale is in the gate's own header: [`packages/engine/lint-mark-provenance.ts`](../packages/engine/lint-mark-provenance.ts).

### `npx tsx packages/engine/lint-mark-colors.ts`

The rationale is in the gate's own header: [`packages/engine/lint-mark-colors.ts`](../packages/engine/lint-mark-colors.ts).

### `npx tsx packages/engine/lint-mark-slots.ts`

The rationale is in the gate's own header: [`packages/engine/lint-mark-slots.ts`](../packages/engine/lint-mark-slots.ts).

### `npx tsx packages/engine/lint-nesting.ts`

The rationale is in the gate's own header: [`packages/engine/lint-nesting.ts`](../packages/engine/lint-nesting.ts).

### `npx tsx packages/engine/lint-property-order.ts`

The rationale is in the gate's own header: [`packages/engine/lint-property-order.ts`](../packages/engine/lint-property-order.ts).

### `npx tsx packages/engine/lint-conventions-properties.ts`

The rationale is in the gate's own header: [`packages/engine/lint-conventions-properties.ts`](../packages/engine/lint-conventions-properties.ts).

### `npx tsx packages/engine/lint-hit-target.ts`

The rationale is in the gate's own header: [`packages/engine/lint-hit-target.ts`](../packages/engine/lint-hit-target.ts).

### `npx tsx packages/engine/lint-lever-sweep.ts`

The rationale is in the gate's own header: [`packages/engine/lint-lever-sweep.ts`](../packages/engine/lint-lever-sweep.ts).

### `npx tsx packages/engine/lint-figma-descriptions.ts`

The rationale is in the gate's own header: [`packages/engine/lint-figma-descriptions.ts`](../packages/engine/lint-figma-descriptions.ts).

### `npx tsx packages/engine/lint-tool-neutral-prose.ts`

The rationale is in the gate's own header: [`packages/engine/lint-tool-neutral-prose.ts`](../packages/engine/lint-tool-neutral-prose.ts).

### `npx tsx packages/engine/lint-consumer-build.ts`

The rationale is in the gate's own header: [`packages/engine/lint-consumer-build.ts`](../packages/engine/lint-consumer-build.ts).

### `npx tsx packages/engine/lint-advisory-expiry.ts`

The rationale is in the gate's own header: [`packages/engine/lint-advisory-expiry.ts`](../packages/engine/lint-advisory-expiry.ts).

### `npx tsx packages/engine/lint-component-docs.ts`

The rationale is in the gate's own header: [`packages/engine/lint-component-docs.ts`](../packages/engine/lint-component-docs.ts).

### `npx tsx packages/engine/lint-ecosystem.ts`

The rationale is in the gate's own header: [`packages/engine/lint-ecosystem.ts`](../packages/engine/lint-ecosystem.ts).

### `npx tsx packages/engine/lint-guide-claims.ts`

The rationale is in the gate's own header: [`packages/engine/lint-guide-claims.ts`](../packages/engine/lint-guide-claims.ts).

### `npx tsx packages/engine/lint-release-notes.ts`

every release's notes in docs/public/releases/ list exactly the changes git shows between its fold and the fold before (#2650), classified by docs/30's rule: a breaking change missing, a change claimed and not in the diff, a removal or a moved default called a fix, a required prop called new, a renamed set called removed (#6620), a change note's reader summary dropped or reworded (#2875), a page that drifts from its JSON and a version from 0.234.0 on with no release each fail by name. The diff is re-derived from the committed records with the gate's own code, never the generator. Needs git history.

### `npx tsx packages/engine/lint-naming.ts`

The rationale is in the gate's own header: [`packages/engine/lint-naming.ts`](../packages/engine/lint-naming.ts).

### `npx tsx packages/engine/lint-fill-under-hug.ts`

The rationale is in the gate's own header: [`packages/engine/lint-fill-under-hug.ts`](../packages/engine/lint-fill-under-hug.ts).

### `npx tsx packages/engine/lint-token-consumers.ts`

The rationale is in the gate's own header: [`packages/engine/lint-token-consumers.ts`](../packages/engine/lint-token-consumers.ts).

### `npx tsx packages/engine/lint-code-only-classes.ts`

The rationale is in the gate's own header: [`packages/engine/lint-code-only-classes.ts`](../packages/engine/lint-code-only-classes.ts).

### `npx tsx packages/engine/lint-locale-order.ts`

no comparison in the engine, a test or a tool depends on the host's locale (#3698, #3701): no bare localeCompare, ICU collator or locale-aware case fold. Order goes through localeFreeCompare (locale-free-order.ts).

### `npx tsx packages/engine/lint-design-md-round-trip.ts`

The rationale is in the gate's own header: [`packages/engine/lint-design-md-round-trip.ts`](../packages/engine/lint-design-md-round-trip.ts).

### `npx tsx packages/engine/lint-engine-facade.ts`

The rationale is in the gate's own header: [`packages/engine/lint-engine-facade.ts`](../packages/engine/lint-engine-facade.ts).

### `npx tsx packages/engine/lint-theme-split.ts`

theme.ts is named re-exports from its theme-*.ts axis modules and nothing else (#3698 F4); no module imports the barrel or an entry; the modules' value imports form no cycle; every module is re-exported, over a floor of 10.

### `npx tsx packages/engine/lint-part-union.ts`

The rationale is in the gate's own header: [`packages/engine/lint-part-union.ts`](../packages/engine/lint-part-union.ts).

### `npx tsx packages/engine/lint-projector-def-ids.ts`

The rationale is in the gate's own header: [`packages/engine/lint-projector-def-ids.ts`](../packages/engine/lint-projector-def-ids.ts).

### `npx tsx packages/engine/lint-control-shape-reach.ts`

The rationale is in the gate's own header: [`packages/engine/lint-control-shape-reach.ts`](../packages/engine/lint-control-shape-reach.ts).

### `npx tsx packages/engine/lint-test-arms.ts`

The rationale is in the gate's own header: [`packages/engine/lint-test-arms.ts`](../packages/engine/lint-test-arms.ts).

### `npx tsx packages/engine/lint-format-history.ts`

The rationale is in the gate's own header: [`packages/engine/lint-format-history.ts`](../packages/engine/lint-format-history.ts).

### `npx tsx packages/engine/lint-client-ids.ts`

The rationale is in the gate's own header: [`packages/engine/lint-client-ids.ts`](../packages/engine/lint-client-ids.ts).

### `npx tsx packages/engine/lint-reference-trees.ts`

The rationale is in the gate's own header: [`packages/engine/lint-reference-trees.ts`](../packages/engine/lint-reference-trees.ts).

### `npx tsx packages/engine/shadcn-vars.ts --check`

The rationale is in the gate's own header: [`packages/engine/shadcn-vars.ts`](../packages/engine/shadcn-vars.ts).

### `npx tsx packages/engine/lint-shadcn-contract.ts`

the shadcn map follows the component contract (#2997): each anchored variable maps to the role Button, Text Field, Select, Focus Ring, Popover or Menu binds; every row anchored or declared unanchored; every mapped role guaranteed.

### `npx tsx packages/engine/lint-shadcn-contrast.ts`

the shadcn theme clears its contrast floors (#2997), measured in Chromium on the emitted CSS: a typed pair list, each floor the higher of WCAG and the engine's own min. Needs Chromium (CI: the studio job).

### `npx tsx packages/engine/lint-shadcn-roundtrip.ts`

The rationale is in the gate's own header: [`packages/engine/lint-shadcn-roundtrip.ts`](../packages/engine/lint-shadcn-roundtrip.ts).

### `npx tsx packages/engine/lint-mobile-type.ts`

the token CSS gives a phone the phone type sizes (#4152), measured in Chromium: every `type.*` style's computed size, line height, letter spacing, slant and weight, at 767, 767.98, 768 and 1280px and at two widths browser zoom gives, in every theme and import order, for the example brands and two planted ones. EXPECTED is the canonical tree's own phone and desktop sizes. Needs Chromium (CI: the studio job).

### `npx tsx packages/engine/lint-brand-css.ts`

brand and color mode switch separately in the token CSS (#4472), measured in Chromium: `data-brand` and `data-theme` nested in each other up to six deep, in a light and a dark system, with reduced motion and on a phone, in both import orders, for Prism3 with Brand B and two planted files. Each element's computed values are its nearest brand's in its nearest mode, found by a walk down its ancestors; and Prism3's colors are the Figma emission's. Needs Chromium (CI: the studio job).

### `npx tsx packages/engine/lint-spec-supplement.ts`

The rationale is in the gate's own header: [`packages/engine/lint-spec-supplement.ts`](../packages/engine/lint-spec-supplement.ts).

## The web, plugin, TokenPress, exporter, tokens and repo gates

### `npm run typecheck    -w @prism3/studio`

tsc --noEmit — esbuild does NOT typecheck

### `npm run test         -w @prism3/studio`

every suite in suites.json, through run-suites.ts, each held to its assertion floor (#3904). NOT covered by typecheck: tsconfig.json includes `src` only, so the test files are never compiled — this step runs them

### `npm run build        -w @prism3/studio`

(No note beyond the command.)

### `npm run test:smoke   -w @prism3/studio`

the headless DOM/interaction suite (#767, deciding #333). Run it AFTER build — it drives the built dist/main.js in Chromium: every page in every mode across both corpus brands (72 states), the mode switch, an override picker and an export, asserting 0 console errors plus DOM and RENDERED-contrast invariants. Deliberately a SEPARATE script from `test` above: those are pure modules with no browser, and a browser flake must not be able to take them down. This is the only coverage src/main.ts has or can have — it touches `document` at import time, so no Node harness can load it at any granularity, which is why both pure suites cover modules EXTRACTED from it. In CI it GATES, since 2026-08-20 — #775, flipped on runner evidence that was read rather than assumed. Its browser download gates too, so a CDN blip blocks: cache it, never restore continue-on-error. Needs a browser: `npx playwright install chromium` once (playwright is an apps/studio devDependency; the engine core stays dependency-free and buildless)

### `npm run check:ignore -w @prism3/studio`

Vercel ignore list still matches the real bundle

### `npm run test:chrome  -w @prism3/studio`

the new shell's chrome, measured as RENDERED (UI redesign S1.2): host × theme × width over BOTH bundles, so run it AFTER the web and plugin builds. Text 4.5:1, edges and indicators 3:1, focus rings, 24px targets, the fonts drawn (CDP, not document.fonts.check), no shadows, no runtime inline values outside [data-content], no horizontal scroll at 640, controls represented by hook, the IA-2 layer order, and the legacy frame map. Its colors are read from the render; lint:contrast reads the declaration — partners, not copies. Same one-off browser as test:smoke. CI runs it in shards (#2898, chrome-shards.mjs), and so does verify, side by side (#3216); every run writes its record to apps/studio/chrome-record/. A section with no progress for 600 s fails by name and ends the run, and CI's step stops at 30 minutes (#3044)

### `npm run test:chrome-shards -w @prism3/studio`

#2898: AFTER test:chrome. Every section the unsharded suite lists (test-chrome.mjs --list) ran exactly once across the records, by name: a section in no shard or in two fails. Over shard records (CI's or verify's) it then runs the suite's end-of-run checks once (--merge); over a whole run (verify --unsharded, or test:chrome by hand) it checks that run made them itself

### `npm run test:export-parity -w @prism3/studio`

#2351 gap 1: the web and plugin token exports of every committed brand a UI can load are BYTE-IDENTICAL to each other and to out/<id>.tokens.json. Downloads from BOTH built bundles (start screen → Export → Download), so run it AFTER the web and plugin builds. The expected file is the engine's Node CLI emission, so a defect both bundles share still fails. Same one-off browser as test:smoke

### `npm run test:plays-the-data -w @prism3/studio`

#4571 PR 3: the motion stage plays the engine's data. Each element Motion's stage moves has, as Chromium computes it, the duration, curve and delay its track's preset resolves to in the emitted token tree, in every mode: the example brands against the committed out/, and a fixture brand the gate compiles with the engine's CLI. It also holds that each surface the stage draws (Dialog, Toast, Tooltip, Popover, the step cards) can be seen against what is behind it, in all five example brands (#5816). Run it AFTER the web build. Same one-off browser

### `npm run lint:contrast -w @prism3/studio`

studio chrome clears its own contrast floors — STATIC, the token VALUES. Its complement is test:smoke above, which measures what RENDERS; neither subsumes the other (a legal token faded through opacity is invisible to this one, and a token used in a state no sweep visits is invisible to that one)

### `npx tsx apps/studio/lint-messages.ts`

The rationale is in the gate's own header: [`apps/studio/lint-messages.ts`](../apps/studio/lint-messages.ts).

### `npx tsx packages/engine/lint-folded-tree.ts`

The rationale is in the gate's own header: [`packages/engine/lint-folded-tree.ts`](../packages/engine/lint-folded-tree.ts).

### `npm run lint:live-css -w @prism3/studio`

no LIVE styles.css rule was removed (#2201) — STATIC against live-css.json, the rules the four browser suites' pages were seen to draw. Keyed per rule, not per selector; property names, not values. The baseline moves only by `-- --accept`, which re-sweeps and refuses to forget a rule the DOM still draws unless it is named with `--allow '<key>'`

### `npm run check:live-css-accept -w @prism3/studio`

that accept path, end to end (#4902): `--accept --dry-run` over test:smoke, test:verdict and test:start, which reach all four corners. Writes nothing. Fails by name when a suite opens no frame the sweep recognizes, a corner drew no frame, or the sweep would forget a live rule. #4894's first head broke the accept (fingerprint read from the source, not the shipped CSS) with every gate green. AFTER BOTH BUILDS; it rebuilds them, as an accept does. CI: the `surfaces` job.

### `npm run typecheck -w @prism3/plugin`

BOTH contexts — main (no DOM) and ui (no figma.*)

### `npm run test      -w @prism3/plugin`

write / readback / persist / float / styles shims

### `npm run build     -w @prism3/plugin`

dist/main.js must contain 0 `node:` builtins — asserted by build.mjs as of #804, where it had been a CI-ONLY step and a green local run therefore shipped a red PR. The string arrived as bundled $description PROSE, not an import ("…a Figma node: the engine…"), so the check stays a whole-file grep rather than parsing imports: a builtin reached another way would slip past a syntax-aware check, and a false positive costs one dash

### `npm run build:release -w @prism3/plugin`

THE RELEASE BUILD (#2530, owner Q239 A): release/, with PRISM3_DEV false so every dev-only branch is dropped (the agent link's desktop bridge relay, any dev command; minifySyntax, so a dead branch leaves no text; minifyWhitespace since #4232, names kept), and a manifest.json with no devAllowedDomains. Run after `build`; dist/ is untouched.

### `npm run test:start -w @prism3/plugin`

the plugin's START MOMENT (#1197): "+ New brand" and a fresh file both surface the same start screen the web does — start-from-color, start-blank, example chips, design.md upload. A SEPARATE browser suite from test:verdict for the same reason that one is separate from smoke: the subject is a plugin-only TRIGGER. The web knows at boot that nothing is stored (localStorage is synchronous); the plugin learns it from a host message that lands after boot, so the behaviour does not exist in the web bundle at any effort. Its load-bearing assertion is the NEGATIVE one — a file that already holds a brand must still hydrate (#1184) — because every other case makes the start screen appear MORE often and that is the one a too-eager trigger breaks. Written positively (the editor rendered, the brand chip names the restored brand) so "nothing rendered at all" cannot pass as "hydrated". ALSO the plugin bundle's RENDERED-LEGIBILITY pass (§8, #1041) — the only gate that measures dist/ui.html: the shell's resolved color-scheme must not name dark (the arm that fails if #1031's `light dark` opt-in returns), and every text node and form control at the bars test:smoke holds the web bundle to, in both emulated schemes × Figma's stubbed light and dark themes, on every rail page this host offers (the plugin-only Components page included) and the brand menu. Needs the same one-off `npx playwright install chromium` as test:smoke

### `npm run test:open-speed -w @prism3/plugin`

THE PLUGIN DOESN'T GET SLOWER TO OPEN (owner decision 2026-12-26, #5041). It builds this tree's release and main's, and fails a PR that makes opening over 10% slower. The main thread is counted: machine instructions to launch `release/main.js` in QuickJS under valgrind. The panel is counted first (script run and elements made before the first paint that shows the app view, so a loading line isn't read as the panel) and timed only when a count rises over 10%, because its counts are steady but don't follow the time. It needs valgrind, QuickJS and Chromium, so a machine without them (a Mac, for valgrind) skips it in `verify`, and CI's run is the answer. Main not found or not built, a panel that never shows, or a reading of 0 on either side fails as `cannot run`. The rationale is in the gate's own header: [`apps/plugin/test-open-speed.ts`](../apps/plugin/test-open-speed.ts).

The other half of that decision, the size of each shipped file, is `test-size-budget.ts`, inside `npm run test -w @prism3/plugin`: over its number in `size-budget.json` is a warning, and over 50,000 bytes added to one file by one PR is a failure.

### `npm run test:roundtrip -w @prism3/plugin`

THE COMPONENT ROUND-TRIP (#874): build every projected def, read the result back out of the host, diff it against the plan that built it. docs/14 §4 specified this on 2026-07-03 and nothing built it. The argument is NOT the two defects #874 cites — both are now caught by read-backs the executor grew afterwards. It is that FOUR writes in write-components.ts could be deleted with every gate green, because each of the executor's nine retention read-backs was written by the same author immediately below the write it checks: a field the writer forgets to WRITE is a field the writer forgets to READ BACK, and nothing can tell. Those nine are a ledger of past defects; this is the rule — it iterates the PLAN's fields, not the writer's branches, so a field added to FigmaNodePlan next year is covered with no new gate code. ORACLE = figmaAnatomySet(def), the executor's own INPUT; SUBJECT = what the host holds afterwards. Sharing the plan is not shape 1 — sharing the writer's TRAVERSAL would be, which is why children are matched BY NAME and never in build order. Plan-driven and ONE-directional on fields (the host holds vastly more than any def declares; #865 is a separate allowlist-shaped check), TWO-directional on members (an extra member is #869's class). It caught #1202 on its first clean run — 108 Button members whose spinner swap slot named the wrong property. Stated limits in its header: accept-and-discard is real-host-only (a shim reproduces only the discards it was taught), a WRONG plan round-trips perfectly, and one predicate (effectStyle) compares 0 nodes because no def declares one — reported as "not a pass" rather than counted as coverage

### `npm run test:verdict -w @prism3/plugin`

every terminating condition of a component build reaches a VISIBLE verdict (#870) — clean, with misses, errored, already-built, unknown-def. Runs after `build` above: it drives the built dist/ui.html, loaded TOP-LEVEL so `parent === window` and the harness can stand in for the main thread over the real bridge. A SECOND browser suite rather than more cases in the studio's test:smoke, because the subject is a different BUNDLE: the Components page is figmaOnly, so railNav() omits it from the web rail and the studio bundle has no route to this control at any effort. WHY IT EXISTS: a build completed correctly — nodes in the file, misses computed — and the panel stayed on "⋯ Building…" and disabled until the plugin was restarted. The verdict line is the ONLY place a build's misses are reported, so a permanent "Building…" converts a reporting build into a silent one; #866's four DISCARDED refs were visible solely because that summary rendered. The state machine was never wrong (componentState left 'pending' on every path), which is why nothing caught it: a check asking the UI whether it considered itself done would have PASSED on the defect. So EXPECTED is authored per condition as the label and enabled-state a designer reads, and ACTUAL is read out of the rendered DOM — docs/34 shape 16's remedy, state the quantity a human would check in the units they would check it in. Its stated limit: no Figma and no main thread, so it proves the panel renders a verdict for every terminal MESSAGE, not that the main thread sends one. Needs a browser, same one-off install as test:smoke above

### `npx tsx apps/plugin/lint-unclaimed-defaults.ts`

THE SECOND DIRECTION (#865). Every write the component executor makes is verified by a READ-BACK; nothing verified what it did NOT write, and an unset property has no write to read back. A Figma node is never silent, so a property no def mentioned kept Figma's own default wearing our name: createFrame() returns an opaque white box, combineAsVariants() a set with a 5px radius and a purple dashed border, a text node top-left. 523 of 973 member root frames carried the white fill, and it was found BY EYE on four components before anyone looked for the class. So this asks the converse: does every visually-significant property a built node carries trace to a decision — from a plan entry, or written explicitly AS Figma's default so the value has an address? ACTUAL is RECORDED, not read: the real applyComponentPlan runs against a Proxy host whose `set` trap records property names, so a mechanism that merely LOOKS like it supplies a property cannot be credited with one. Three drafts of the expected table were wrong in exactly that way — setTextStyleIdAsync() carries no alignment field on either axis, and write-text-styles.ts sets neither leadingTrim nor paragraphSpacing. EXPECTED is authored IN THE GATE from @figma/plugin-typings, and claimDefaults carries a comment forbidding an import of its table: a gate reading the subject's own list asserts `table === table` (docs/34 shape 2). The duplication IS the gate. The three exemptions are ASSERTED, not assumed — an INSTANCE is exempt only where some plan node nominated the component it came from (A6); auto-layout properties only where a layoutMode exists (A4); imported glyph ink only below Figma's SVG importer (A5) — and each arm must be shown to have both fired and not fired, since a blanket skip lets a mutation deleting the layoutMode write silence the padding checks too. Plus corpus reach (A0), node-type representation (A2) and row exercise (A3): a sweep that builds no VECTOR reports its VECTOR rows as passing. LIMITS, stated: values are not compared (fills: [] and fills: [white] are both "decided"), and the shim's createNodeFromSvg returns one vector under one artboard, which is glyphDocument's shape — a deeper subtree from Figma's real importer is not seen. First gate outside packages/engine/, which is why verify.ts's orphan scope now admits apps/*/lint-*.ts

### `npx tsx apps/plugin/lint-sandbox-reject.ts`

THE FIGMA MAIN-THREAD SANDBOX REJECT SCAN (#1461). Figma's plugin sandbox (rejectImportExpressions) scans the built main.js SOURCE TEXT — string literals included — for `import` followed by `(` and refuses to load the WHOLE plugin. A shipped $description carrying "the Figma import (2026-09-15)" bricked the plugin with 58 gates + CI green (PR #1460): nothing read main.js the way Figma does — plugin-no-node-builtins scans it for `node:` builtins, the verdict/start suites drive the UI, us-english/voice read it as prose. EXPECTED is authored here from Figma's documented sandbox rules, not the bundle (docs/34). Runs after the plugin build; scoped to main.js (ui.html is a browser iframe where import() is valid syntax). Mutation: reintroduce `import (` into any shipped $description, rebuild — it fires by name.

### `npx tsx apps/plugin/lint-bundle-prose.ts`

WHAT THE BUILT PLUGIN SHIPS OF A COMPONENT DEF (#1623 sign-off). A def's `notes` and `anatomy.codeOnly` are maintainer-only and `strip-maintainer-prose.mjs` removes them on the way into dist/; this reads both bundles against the REAL defs (the strip is not imported), so a strip that did nothing fails by name. Also: no "Prism 2" inside any component module region, and every def's one-line `summary` (the Figma description's first line) present. Runs after the plugin build. Mutation: drop the plugin from build.mjs's main entry, rebuild — arm A fires once per notes/codeOnly string. Arm D (#5710): no brand-setting tip or description in dist/main.js, where nothing reads them, and every one in dist/ui.html, which draws them. Mutation: drop slimLeverManifestPlugin from build.mjs, rebuild — arm D fires once per string. Arm E (#5783): no token description in dist/main.js, where nothing reads them. Mutation: drop dropTokenProsePlugin from build.mjs, or one file from its filter, rebuild — arm E names each string.

### `npx tsx apps/plugin/lint-bundle-prose.ts --web`

THE SAME THREE ARMS OVER THE WEB SPECS CHUNK (#3429). The web builds the defs into apps/studio/dist/component-specs.js through the same strip; `--web` reads that one file. Runs after the WEB build, in the studio job. Mutation: drop maintainerProsePlugin from apps/studio/build.mjs, rebuild — arm A fires by name.

### `npx tsx apps/plugin/lint-release-bundle.ts`

THE RELEASE BUILD CARRIES NO DEV-ONLY CODE (#2530). Each dev-only marker, authored in the gate (docs/34), must be FOUND in dist/, so it names real code, and ABSENT from release/; and release/manifest.json must be manifest.json less devAllowedDomains, its bundle paths beside it. Runs after both plugin builds. Mutation: drop the relay's `if (PRISM3_DEV)` guard, rebuild the release — [bridge-relay-url] and [bridge-relay] fire by name.

### `npx tsx apps/plugin/lint-network-reach.ts`

The rationale is in the gate's own header: [`apps/plugin/lint-network-reach.ts`](../apps/plugin/lint-network-reach.ts).

### `npm run test      -w @prism3/tokenpress`

the ported 263 assertions, held file by file to the vitest baseline, plus those added since, on tsx rather than the vitest it arrived with. The runner asserts a PER-FILE census against the pre-port vitest baseline, so a test quietly vanishing in a refactor fails here too — a total alone would let one file lose a test and another gain one

### `npm run lint      -w @prism3/tokenpress`

TokenPress's own ESLint config over its `src`: errors fail, warnings don't (#6047). It failed on a clean clone, and nothing ran it. Mutation: put `var x = 1;` in `src/constants.ts` — it names `no-var` at that line.

### `npm run build     -w @prism3/tokenpress`

not just a build: build.mjs asserts five properties of what it WROTE — the __PLUGIN_VERSION__ stamp substituted (it is a bare identifier with no runtime declaration, so an absent define ships a plugin that throws on first export), the iife wrapper, no `?.` or `??` (the es2018 target, #6155), 0 `node:` builtins, jszip's setImmediate shim. dist/ is gitignored, so a regression there is invisible to lint and to every source grep. There is deliberately NO typecheck step: TokenPress arrived without one and its tsconfig.json mis-wires @figma/plugin-typings via typeRoots, so tsc reports 232 errors, almost all `Cannot find name 'figma'`. Identical count in the source repo — pre-existing, out of scope for the port. Don't add the step until the tsconfig is fixed, or you are only pinning 232 errors

### `npx tsx tools/exporter-comparison/gate.ts`

the two DTCG exporters agree where a difference would be a DEFECT (#697). Runs after the TokenPress build because it executes TokenPress's real TokenExporter in memory over prism3's own Figma emission — two separate codebases sharing no code, which is as independent as a comparison here gets. Seven arms, on every brand with a Figma emission (discovered by scanning out/figma/, count asserted >= 3): a `$type` disagreement on a shared path, the same on a path a pairing RULE relates (#747), a pairing that compares NO types at all, an emitted collection whose mode axis nobody DECLARED (#697), a path TokenPress emits that prism3 does not, the float32 cleanup REWRITING a value instead of restoring it (#703's prediction), and #709's opacity 100× at the integration level. Its sibling `compare.ts` is a MEASUREMENT and always exits 0 — most of what it reports is a difference that is right for its host, so categories 3-5 stay reporting-only until #697's byte-for-byte question is answered. The prism3-only arm is a MEMORY of paths WITH CAUSES, not a count, and fails in both directions: a third unreachable path fails, and a gradient becoming reachable fails too (aurora's 2, #731). The three type arms are one claim at three widths: the original saw only paths appearing verbatim on BOTH sides, so retyping an axis-collapsed path left it green (#747, 71-73 blind per brand). Now 0 and ASSERTED — each rule declares a `counterpart` and the expectation is read from the CANONICAL TREE, never from the rule's own claim. Closing it needed #697's axis call, DECLARED in axes.ts: an unclassified collection fails rather than defaulting. Read the bound with the 0: the arm compares `$type`, so it falsifies a rule's `reason` only when the error CHANGES A TYPE. Swapping the grid rule's gutter<->margin orphans nothing, keeps both sides `dimension`, and passes FULLY GREEN — while ref-legacy's two values differ at 3 of its 5 breakpoints. A green `paired types` means the two sides agree on type, NOT that the pairing is right

### `npm run test:readback-parity -w @prism3/plugin`

#2351 gap 2 (offline): the plugin's Apply Theme, written into the file shim (apps/plugin/file-shim.ts), exports through TokenPress's real exporter to the same DTCG as the engine's committed Figma emission. Differences print by path (ADDED / REMOVED / RETYPED / VALUE / DESCRIPTION), each count asserted at 0; the one tolerance is half an 8-bit step inside a color. Grid and gradient styles, which no exporter reads, are compared as written; each tinted wash is also held to the emission's own color at its opacity (#2365). Run after the exporter gate above, which holds the emission's export to the engine's DTCG.

### `npm run check:consumability -w @prism3/tokens`

a STOCK Style Dictionary over EVERY emitted brand — characterization gate: pins each brand's mode collapse (permanent, #609); asserts as a RULE that the conforming projection carries ZERO non-DTCG $types, checked against the spec list not a corruption count, and pins at 2 the standard types SD cannot serialize (#635, split by #642); asserts the base+overlay projection reads back, and refuses custom preprocessors. Then check-platforms.mjs (#2424): the same stock SD builds every brand to CSS, SCSS, JS + .d.ts, Swift, Android XML and Compose; every token reaches every platform, literal values per brand match, and the per-platform x type verdicts are pinned (the native gaps tagged with their issues). Which SD versions behave this way: tools/sd-version-matrix/ (a tool)

### `npm run check:dtcg-shape -w @prism3/tokens`

#636: every committed `packages/engine/out/*.tokens.json` through a DTCG validator copied from TokenPress (`packages/tokens/dtcg-validator.mjs`) with one rule corrected to the spec (a single font name as a string, Format §8.3), which checks each token's `$type` and `$value` shape. [PROOF] authored bad trees, at least one for every code that can fail the gate, each raise their own code at their own path; [SCOPE] every promised file is present and holds tokens, and a file no promise names fails; [REACH] in a copy of each file the first and last token take a type DTCG doesn't define, and both must be reported; [SHAPE] no error, and no warning but EXPERIMENTAL_TYPE, outside the held list; [HELD] known findings on the canonical files, pinned by file kind, code, path and written form, each failing when nothing matches it. Green doesn't cover the values of `duration`, `cubicBezier`, `strokeStyle`, `transition`, `gradient` or `border` tokens: the validator doesn't read them. It also doesn't report typography properties the spec doesn't list (`textDecoration`, `textCase`, `fontStyle`; #4128). The run prints the count of each. `OPACITY_OUT_OF_RANGE` is a house check, not a DTCG rule

### `npm run check:package -w @prism3/tokens`

#3408 S1, docs/35 §9.3: the SHIPPABLE side of the package. `npm pack` runs prepack (sd.ship.mjs, the same stock SD) to build the house brand's token CSS; the tarball installs into a temp folder OUTSIDE the repo; the installed CSS, resolved through `exports`, must define every guaranteed name in token-contract.json under `--pds3-` (Q98 A) in `:root` and each promised `[data-theme]` block. The contract, prefix and mode list are the oracle, never read off the build. [VALUE] (#3563): each name holds the engine's value for its mode, read from out/prism3.tokens.json, which the build never reads. [OWN FILE] (#3877): each per-mode file (prism3/<mode>.css) runs the same arms itself. Then check-code-syntax.mjs (#4667): every Figma variable in out/figma/prism3 whose property that CSS declares carries it as its WEB code syntax, every code syntax names a declared property, and every variable without one is on the owner's UNSHIPPED list

### `npm run check:shadcn -w @prism3/tokens`

#2997 gate 5: the engine's Tailwind v4 theme, compiled by the stock Tailwind CLI pinned in this package against a typed fixture (bg-primary, text-muted-foreground, outline-ring, shadow-md, rounded-lg, p-2, font-sans); each utility resolves to the brand's own value, and each color and shadow is set in :root and .dark. Then qa/registry-css.test.mjs (#4785): the render QA writes a registry item's css the way `shadcn add` merges it, every committed item's value shapes included.

### `npm run check:bound-loads -w @prism3/tokens`

#4657: loads @prism3/engine/shadcn-browser under plain node, the way qa/render-qa.mjs does, and fails by name when the load breaks (exports entry, extensionless import).

### `npx tsx packages/engine/lint-us-english.ts`

run AFTER the web AND plugin builds — its scope is both built bundles: apps/studio/dist/*.js and, since #937, apps/plugin/dist (main.js + ui.html), where the component defs' description/note/aria prose actually ships. Both prose gates also read packages/engine/changes/*.md (Q181 A, #3574), so a note is clean before it merges; a release page's carried notes ("In detail") are then the dated record, like CHANGELOG.md, and are not re-read

### `npx tsx packages/engine/lint-voice.ts`

The rationale is in the gate's own header: [`packages/engine/lint-voice.ts`](../packages/engine/lint-voice.ts).

### `sh tools/claude-md-freshness/mutations.sh`

the mutation battery for the CLAUDE.md-freshness SessionStart hook (#1110), wired into CI as #1123 — the one tools/ battery that is a gate. NAMED FOR THE DETECTOR, never for this tree: docs/34 shape 17 is explicit that a stale checkout is internally consistent, so CI (which runs inside the tree) can never check that THIS checkout is current. What it checks is that the detector still fires on a stale world, goes SILENT when its fetch is dropped (M2 — a mutant that still fired would prove the fetch decoration), and says CANNOT DETERMINE when the oracle is unavailable (M3). Two arms invert the usual direction, so read the battery's header before adding one. SHALLOW-CLONE SAFE: it builds its own bare repo + clones in $TMPDIR (local file:// git, no network, no git history), so it runs under CI's depth-1 checkout — unlike the git-HISTORY gates that need fetch-depth: 0. Confirmed from a depth-1 clone before wiring

### `bash .github/scripts/test-docs-only.sh`

The rationale is in the gate's own header: [`.github/scripts/test-docs-only.sh`](../.github/scripts/test-docs-only.sh).

### `bash .github/scripts/test-all-gates.sh`

the base cases of all-gates.sh, the `gates` step the merge rule reads (#3736): failure, cancelled, skipped, empty and unset NEEDS each fail by job name. No git, no network

### `bash .github/scripts/test-queue-exit.sh`

The rationale is in the gate's own header: [`.github/scripts/test-queue-exit.sh`](../.github/scripts/test-queue-exit.sh).

### `bash .github/scripts/test-push-relies.sh`

The rationale is in the gate's own header: [`.github/scripts/test-push-relies.sh`](../.github/scripts/test-push-relies.sh).

### `npx tsx .github/scripts/test-deploy-freshness.ts`

The rationale is in the gate's own header: [`.github/scripts/test-deploy-freshness.ts`](../.github/scripts/test-deploy-freshness.ts).

### `npx tsx .github/scripts/test-registry-served.ts`

The rationale is in the gate's own header: [`.github/scripts/test-registry-served.ts`](../.github/scripts/test-registry-served.ts).

### `bash .github/scripts/test-install-chromium.sh`

the test for install-chromium.sh, which all four browser jobs run (#2981). A stand-in install and dpkg lock in $TMPDIR: no browser, no network. Its stall/… cases also pass where PID 1 does not reap orphans
