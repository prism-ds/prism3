## 7. Verification — the gate lists, the whole run, and the mutation that names your gate

**A new def joins these lists by hand.** Each is authored in its gate, never derived from the registry,
so a new def fails by name until you add it — or, for a floor list, stays uncovered until you do:

| Gate | What to add |
|---|---|
| `lint-hit-target` | an interactive control in `INTERACTIVE` with the key of its hit-target binding; anything else in `EXCLUDED` with its reason. A def in neither fails. A part inside the control that is, or may be, a target of its own (Tag's × slot) carries `innerTarget: true` in the def and goes in `INNER_TARGETS`; a marked part not listed there, an entry naming an unmarked part, and a nested interactive control not listed there each fail. |
| `lint-hit-target`, a host nesting a flush icon button or a slider thumb | the nest parts in `FLUSH_NESTS`, with the pair whose centers must sit 44px apart where there are two. |
| `lint-rung-names` | a def with a size axis in `MUST_COVER`. No size axis → `NO_SIZE_AXIS` with the reason (it fails until admitted); a ladder in `props` only → `LADDER_STATED_ONCE`; size reaching only nested parts → `SIZE_BY_FOLLOW_ONLY`; a size prop that only recommends widths → `SIZE_IN_PROSE`. A default that is not the `md` rung is an owner exception (`HOST_DEFAULT_DEFS`, `ICON_OFFSET_DEFS`), not yours to add. |
| `lint-axis-values` | each (def, axis) pair in `AXIS_VALUE_SETS`: join a set's `defs`, or declare a new set with its `relation` to the canonical one and a reason. Order counts. |
| `lint-standalone-floor` | a def that projects a Figma set in `MUST_PROJECT`. A projecting def not listed fails. |
| `lint-paint-placement` | a def with an anatomy in `EXPECT_ANATOMY`; one whose box declares `paintSlots` in `EXPECT_PAINTERS`. Both are closed sets. |
| `lint-glyph-geometry` | each `vector` part as `<id>.<part>` in `MUST_COVER`; a fixed (non-templated) glyph in `FIXED_GLYPH`, a `glyphScale` in `SCALED_GLYPH`. |
| `lint-glyph-geometry`, composed or colliding glyphs | a `vector` part whose glyph is not in the icon set (drawn in layers, like the spinner's ring) in `COMPOSED_GLYPH`; a glyph template whose members draw one shape under two names in `DUPLICATE_SHAPES`, with the reason. |
| `lint-absolute-inset` | a nested focus ring as `<id>.focusRing` in `MUST_COVER` and, when it declares a `strokeInset`, `MUST_CLEAR_STROKE`. A part in neither list nor its exemption (`NOT_COVERED`, `NOT_STROKE_CLEARED`) fails. |
| `lint-paint` admissions | a paint key whose ref legitimately does not carry its axis value in `PROVENANCE_EXCEPTIONS`; an axis whose values are not color families in `NON_FAMILY_AXES`; a bound paint key no projected coordinate reaches in `UNREACHED_EXPLAINED`. Each needs a reason and fails as stale when it stops applying. |
| `packages/engine/test.ts`, field and gap floors | a def whose `densitySpacing` names a gap in `GAP_KEYS`; a def with an error, warning or success status in `SH_DEFS` (or `SH_EXEMPT` with the reason); a def with a read-only member in `RO_PINNED`. A def missing from these fails. |
| `packages/engine/test.ts` | nothing for the brief: `KB_BRIEF_CATEGORY` is derived from `schema/kb-briefs.json` (refresh it if the brief is new). A def with a `presentWhen` part in `GATED_EXPECTED`, and a def binding a `size.<size>.control`, `dot` or `track` key in `CONTROL_DEFS`: both are exact-equality lists. |
| `lint-control-shape-reach` | a def that binds a corner: a button, field or checkbox in `FAMILIES` (it then follows Control shape, so give it `levers.controlShape`), a def a claimed noun could be read to cover but the owner ruled out in `NOT_CLAIMED` with the decision (Counter, Q-CS4 B), anything else in `OUTSIDE_REASON` with the reason. Google Pay's wallet corner is held to half the height under every shape (a CLAMP failure names it). A def in none fails by name. |
| `apps/plugin/src/file-taxonomy.ts` | the def on a page in `TAXONOMY` (§3). |
| `packages/engine/anatomy-figma.ts` | a def that builds a set in `CANVAS_FURNITURE`, which gives its page the variant labels and the inverse backdrop. The plugin's canvas-furniture test fails by name without it. |
| `lint-part-union` | a new part kind (§2) in `KINDS`, and in `ADMITS` under every field that kind may carry. A kind missing from either fails by name. |
| `lint-tile-glyphs` | the def's Queue tile: `tileGlyph`, one of the drawings in `packages/engine/tile-glyphs.ts`, the glyph the plugin's Updates drawer draws beside its name. A new drawing goes to the owner for approval first; its digest goes in `APPROVED`, and the def in `DRAWS` (in `READINGS` with the reason when it draws a drawing named for another def). A def in neither fails UNREGISTERED, one with no glyph MISSING GLYPH. |
| `lint-motion-literals` | a def a `prism3-motion` recipe governs in `RECIPE_DEFS`, under that recipe, so its `motion.reduceMotion` is checked against the recipe's reduced form. |
| `lint-executor-revision`, `lint-executor-reach` (plugin) | when a new part kind or projection changes the component executor's code, raise `EXECUTOR_REVISION` in `apps/plugin/src/executor-revision.ts` and name every set it redraws in `apps/plugin/src/executor-reach.json`. A new component needs no number when the only executor code it changes is `CANVAS_FURNITURE` in `packages/engine/anatomy-figma.ts` (#5976): the gate plans and draws every existing component both ways, for minutes, and passes when all are the same. |

Studio reads two generated copies of the defs, and its tests fail while either is stale. Rewrite them with
`npx tsx apps/studio/gen-component-catalog.ts --write` and `npx tsx apps/studio/gen-used-by.ts --write`.

`lint-naming` needs no entry either: its rules (§6) apply to every registered def, so a new def that
breaks one fails by name.

`lint-fill-under-hug` needs no entry either: it walks every projected member. A part that stretches across
a column that hugs its width (`crossAxisFill`), or grows along a row that does (`grow`), fails by name,
because the host turns that width fixed when the fill is written (#2928). A bar across the bottom of a
hugging frame is a `foot` pin, not a stretched box. A part that stretches across a row that hugs its
height, or grows down a column that does, fails by name too, unless the gate's `MEASURED_SAFE` list names it:
the host keeps a hugging height, but only the shapes measured on a real file are vouched for.

`lint-component-docs` needs no entry: it reads the registry, so after `packages/engine/regen.ts` a
new def must appear in `components.ai.json`, in its own `<id>.md` page and in the maintainer record, or
the gate fails by name. Its `DEF_FLOOR` is a floor to raise as the catalog grows. The new page is one
more committed artifact. The count `packages/engine/regen.ts --check` reports grows with it, and
`ARTIFACT_FLOOR` in `verify.ts` is a floor, so it needs no edit.

Three baselines move with a new or changed projection and are rewritten only by an explicit
`--accept`: `lint-component-surface` (member count and plan digest per def), `lint-paint` (the
paint census) and `lint-component-renames` (`schema/component-axes.json`, each def's axes and values,
so it moves only when an axis, a value or a member count does). Read the diff each prints before accepting it.

**Then run `npm run verify`** (`verify.ts`) — it runs every gate in a declared, checked order and
prints a per-gate PASS/FAIL table. Run the whole list, never a subset chosen because the diff
"only touched a def": CI runs every gate on every PR, so a shorter local list is one a diligent
contributor follows and still ships broken. Regenerate first with `npx tsx packages/engine/regen.ts`.
You need every row PASS and no SKIP.

**A gate is only as strong as the independence of the two things it compares** (`docs/34`). Your
def is the subject of its surface gates, never their oracle: a gate that derived its expectation
by reading the def could only confirm the def agrees with itself, and report that as a pass. So
the test is not "does the suite go red" — it is **mutate the def and confirm your gate is among
the failures, by name.** Two surface gates guard every component:

- **`lint-component-surface`** — per def, the projected member count and a sha256 over the
  `planComponentName|planStamp` rows of the default projection. Reverting a root part key, adding
  a variant axis, or editing a `codeOnly` entry moves the digest; the gate fails naming the def.
  A part's `note` is not on the plan, so editing one moves nothing here.
- **`lint-paint`** — a paint census over every projected coordinate, independent of the def's
  own declarations, so it sees a rebind to a token that resolves (and therefore reports no miss)
  but paints the wrong ink.

For each decision the def takes from its brief, add an arm to `packages/engine/test.ts` that holds it
against a literal from the brief, and mutate the def to watch that arm fail by name. Give a new def at
least the kinds of test its nearest sibling has (paint, contrast, nesting, plugin build): siblings with
different kinds of test are not a pattern to copy. Commit a `wip:` checkpoint before each mutation so
the restore reaches your work and not a stale HEAD, mutate, confirm the named failure, restore, and confirm clean.

**Automatic in Figma — nothing to author.** The plugin writes Figma's purple dashed variant-set
border on every freshly combined set, and places a section header at the top of each
component page, titled from the page's primary def's name and described by its `summary` (#1711).

The plugin also writes each set's prototype reactions, derived from the projected `state` axis: a set whose
states include rest, hover and pressed gets them, and nothing in the def names them
(`apps/plugin/src/reactions.ts`). Rest carries *While hovering → Hover* and *While pressing → Pressed*;
Hover carries *While pressing → Pressed*; no other state is a source (owner decision Q344). Rest's press
reaction looks redundant and is not: on a desktop the pointer hovers first, so Hover's press fires, but a
touch prototype has no hover, and Rest's press is the only way to reach Pressed there. Do not chain the
states (Rest to Hover only) without a new owner decision that weighs touch prototypes. What this asks of
a def: if a component has a hover or pressed look, project rest, hover and pressed under those names.

## 8. Versioning — which number moves

`ENGINE_VERSION` answers *"what code produced this?"* and bumps on any observable change,
including the projected component surface: a designer who meets a new variant axis, or
864 members where there were 432, has met a different engine. A PR declares the bump and never
picks the number: it adds a change note, `packages/engine/changes/<slug>.md`, with `engine: minor`
(the class for any behavior change; `patch` only when no committed artifact moves) as its front matter and the changelog prose as its body. `fold.ts` assigns the
version after the merge (#1807). Do not edit `ENGINE_VERSION`. Two gates force the note, and each
sees a different part of a def:

- **`lint-emission-version`** watches everything under `packages/engine/out`, and the docs
  projection commits `out/components/**` there. So a new def's page, and any edit to a shipped
  documentation field (`summary`, `description`, `props`, `docs`, `accessibility`, `ai`, and the
  rest), moves `out/components/*` and forces the bump.
- **`lint-component-surface`** reads the projected plans, and its `--accept` refuses until a
  change note declaring the bump is in the tree. A new def is a moved surface (no set → N members). `planStamp`
  hashes the whole plan, and every plan carries the def's `codeOnly` list, so one `codeOnly` edit
  moves every member's digest at the same count; diff the plans before reading a whole-def move as a
  layout or paint change.
- **Nothing forces a bump for `notes` or a part's `note`.** The maintainer record is in
  `MAINTAINER_ARTIFACTS`, outside the watched set, and no plan carries a part `note`.

A new def therefore takes a change note declaring `engine: minor`, with its reason as the prose.
Run `npx tsx packages/engine/regen.ts` as usual; the version stamps in `out/**` stay where they are
until the fold restamps them. The token-contract baseline records no engine version, so
`npx tsx packages/engine/token-contract.ts --check` stays clean and needs no `--accept`. A
skill-only change like this file needs no note.

`CONTRACT_VERSION` answers *"can my app still resolve the names it references?"* and covers the
guaranteed **token-name** surface only. A component id, prop name or variant value is not a
token name, so binding existing roles leaves `CONTRACT_VERSION` unmoved.

The component-API surface has its own two versions (#1325, owner decision Q-CC1 A), both in
`packages/engine/version.ts`. `COMPONENT_CONTRACT_VERSION` covers the **component contract**: each
def's id and name, status, props (type, required, default, values), states, variant axes and
values, and slots. `COMPONENT_SCHEMA_VERSION` covers the **component schema**, the shape of one
published entry. Say "component contract" or "token contract", never a bare "contract".

`npx tsx packages/engine/component-contract.ts --check` fails when a def moves that surface, and
names each change with its class: a removed or renamed name is MAJOR, an added one MINOR, a moved
default PATCH (`docs/30` has the full table). A new def is a MINOR. Run
`npx tsx packages/engine/component-contract.ts --accept` to record it, and add the line it prints to
your change note, under `engine:`. For a new def that is `component-contract: additive`. Do not raise
`COMPONENT_CONTRACT_VERSION` or `CONTRACT_VERSION`: the fold assigns both, once per release.
`npx tsx packages/engine/lint-contract-version.ts` fails a class lower than the change.
