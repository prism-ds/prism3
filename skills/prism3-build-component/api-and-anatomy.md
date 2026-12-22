## 0. Start from the KB brief

**The brief is the primary source.** The knowledge base (a separate repo, `knowledge-base`)
carries one field-research brief per component at `components/<name>.md`, and every def whose
component has a brief is authored from it. Read the whole brief before the schema: it records the field's
positions, the practice's defaults, the contested points and the accessibility contract, and
its §15 is the agent-consumable projection of the prose above it.

**A Prism 2 spec is secondary.** Where one exists under `reference/Prism2/component-specs/`
(`text-field.json`, `select.json`, `toggle-switch.json`, and the rest), read it as evidence for
sizing and Figma structure, and improve on it where the brief says it falls short. Cite it in a
code comment only; no shipped field names Prism 2 (see *What ships* below).

**The header cites the brief exactly once**, in the def file's leading `/** … */` block, as
``KB brief: `components/<name>.md` ``. `packages/engine/test.ts` reads each header and fails by name
on a second citation, on a header with neither a citation nor the no-brief line below, and on a
header with both. It also checks the def's `category` against `KB_BRIEF_CATEGORY`, which it derives from
`packages/engine/schema/kb-briefs.json`, a snapshot of every KB brief's `category:` and `aliases:`
frontmatter. Never edit that file by hand: `npx tsx packages/engine/kb-briefs-refresh.ts <kb checkout>`
rewrites it (#2488). A def citing a brief the snapshot lacks fails until you refresh it, and a
`No KB brief` header is checked against the same snapshot, by id and aliases. With no brief, the header says
`No KB brief` and states the choice beside it (`Category \`foundations\`` and why), as
`packages/engine/components/veil.ts` does.

### The brief → def field mapping

The brief's sections follow one locked spine, so each lands in a known place:

| Brief section | Def field |
|---|---|
| §1 Framing | `description`, and the one-line `summary` |
| §2 Anatomy and parts | `anatomy` (§2 below) |
| §3 Properties / API | `props` |
| §4 States and variants | `states`, `variants`, `axisKinds`. A brief state or axis the def omits is a `contested` entry in `notes` that says so. A component with no interaction states of its own, including a container whose states live on its children, declares `states: []`, never `['rest']` (the validator refuses it) |
| §5 Usage guidance | `docs` (`usage`, `do`, `dont`; the build rules go in its `implementation` list, below) |
| §6 Accessibility | `accessibility` (`role`, `wcag`, `keyboard`, `focus`, `aria`) |
| §7 Content guidelines | `content` (`labelPattern`, `errorPattern`, `emptyPattern`, `dialogPattern`, `metaphorRules` — a closed key list) and `docs.contentGuidelines` for the prose; `contentModel` for what each content prop holds (below) |
| §8 Motion and transition | `motion` (`enter`, `exit`, `reduceMotion`) |
| §9 Internationalization | `accessibility` `aria` (translatable names, what mirrors) and `anatomy.codeOnly` entries led by `RTL —` or `text expansion —` (the schema has no i18n field) |
| §10 Naming | `aliases` (kebab-case ids) and `ai.triggerKeywords` (phrases) |
| §11 Implementation notes | the `docs` `implementation` list for a rule a developer acts on, `anatomy.codeOnly` for what Figma cannot carry |
| §12 Related and alternative components | `composition` and `ai` (`ai.commonPartners`, `ai.avoidWhen`) |
| §13 Field POV evolution | the `evolution` bucket of `notes` |
| §15 Agent-consumable schema | identity (`category`, `status`), and its open points into the `contested` and `unverified` buckets of `notes` |

`ai.primaryPurpose`, `ai.whenToUse` and `ai.avoidWhen` are required; `ai.avoidWhen` is the
highest-value field, because an agent otherwise uses whatever it finds.

**Siblings must be distinguishable.** When one file exports several defs (`makeButton` builds
`button`, `button-destructive` and `button-neutral`), give each its own `ai.triggerKeywords`, an
`ai.avoidWhen` that names the better-fitting sibling, and an `ai.generationPriority` for the
tiebreak. `packages/engine/test.ts` pins that the button families' sibling keyword sets differ.

**`ai.generationPriority` is a written scale.** Every def carries one, not only siblings. An agent
choosing between candidates takes the lower number. The brief sets no priority, so pick the tier
from what the component is:

| Priority | Tier | For example |
|---|---|---|
| 1 | The default pick: the one component an agent reaches for when nothing in the prompt narrows the choice | Button |
| 2 | A top-level component an agent places on its own | Text field, Select, Counter, Button group, Tabs, Dialog, Icon, Button.Neutral |
| 3 | A top-level component that supports another (a status, a separator, a wait, a wash), or a sibling that loses the tiebreak to its family's 2 | Badge, Divider, Spinner, IconButton.Destructive, Segmented control |
| 4–5 | A specialization of a top-level component for a narrower place | the three flush icon buttons |
| 6 | A part a host nests, placed alone only in the case its `whenToUse` names | the three controls, Field label, Field message, Focus ring |
| 9 | A part never generated alone: the agent generates its host instead | Tab, List item, the segment, the accordion indicator |

7 and 8 are unused. A def at 6 or 9 must be nested by a registered host. `packages/engine/test.ts`
(`#2713 generationPriority`) holds every def to its listed tier, so a new def adds itself to that
list, and a number off the scale or a 6 or 9 with no host fails by name. Flag a new def's tier in
the PR.

### Field order

Write the fields in the order the corpus uses, so a reader finds each one where the other defs keep it:
identity (`id`, `name`, `aliases`, `category`, `status`, `tileGlyph`), `inherits` where the def has one, `summary`,
`description`, then `props`, `states`, `variants`, `axisKinds`, `weightIntent`, the paint declarations
(`paintKeys`, `densitySpacing`, `visibleGaps`), `tokens`, `anatomy`, `figmaProperties`, `accessibility`, `content`, `contentModel`, `docs`, `ai`,
`composition`, `motion` and `notes`. `summary` comes before `description`. Button's factory and the Icon
button factory write them the other way round; do not copy that. Which keys to write empty is still open there; the one empty
value that is already a statement is `figmaProperties.booleans` (§6). Never write `brandGlyphs`: `applyIconMap`
attaches it from the brand input's icon art (#3076).

### What ships, and who reads it

Two channels are maintainer-only: `notes` and `anatomy.codeOnly`. The docs projection writes them
to `packages/engine/schema/component-maintainer.json`, a record that does not ship; the plugin build
strips them (`notes` whole; each `codeOnly` entry down to its leading term); and
`lint-component-docs` and `apps/plugin/lint-bundle-prose.ts` fail by name if either reaches a
shipped form. Provenance, history, issue numbers, brief section references and Prism 2 go there,
or in code comments.

**Usage or implementation.** Shipped guidance has three readers: a designer placing the component, an
agent generating UI with it, and a developer building it in code. One test sorts each rule:

- Would a designer placing it in a mockup act on it? The `docs` `do` / `dont` lists. A rule both readers act on
  (a prop the designer sets and the developer wires) stays here.
- Only someone writing the component's code (DOM and ARIA wiring, state ownership, events, CSS technique,
  what a brand setting builds)? The `docs` `implementation` list. It ships in `components.ai.json` and as the page's
  "Building it in code" section.
- The ARIA contract? The `accessibility` `aria` field.
- What Figma cannot carry, or its history? `anatomy.codeOnly` / `notes`, which do not ship.

`summary` is the first line a designer reads in Figma: the plugin writes it as the first line
of the component set's description (each component's, for an `emitAsComponents` def), followed
by the def's `ai.whenToUse` and `ai.avoidWhen` on "Use when:" and "Avoid when:" lines, and
alone as the description on the page's section header. Author it — do not cut it from `description` — at about 90
characters, at most 100, one line, ending in a period (validated).

**Every other field ships, and is written for people.** `packages/engine/regen.ts` projects each
def's documentation fields — identity, `summary`, `description`, `props`, `states`, `variants`,
`accessibility`, `content`, `docs`, `motion`, `composition` and `ai` — into
`out/components/components.ai.json` and a page per component, `out/components/<id>.md`. The page
draws the sections of the doc section model (`packages/engine/component-doc-sections.ts`) and leaves
out only the agent-only `ai.triggerKeywords` and `ai.generationPriority` and the planned components
that are not built yet. A part's `note` is its caption in the page's Anatomy section, unless the note
cites an issue, a doc path or a section sign, carries a code span, or names a tool: such a note is held
back and listed in the maintainer record's `docGaps` until it is rewritten. Everything but the two
maintainer channels, a part's `note` included, is also in the plugin bundle a designer imports. So in a shipped field:

- no "brief §N" and no "per the KB" — state the behavior, not where it came from;
- no "def" as a reader-facing word — name the component (`Button.Neutral`), not the file;
- no issue numbers;
- no all-caps emphasis;
- no Prism 2, and no "follows Prism 2";
- US English, and `docs/voice-standard.md` — its banned words, and the recessive voice;
- a WCAG criterion the gates do not check is stated as intent ("targets SC 2.5.5"), never as a
  guarantee;
- code in backticks, and only code (owner Q-UG2b A, #3552): an element (`<button>`), an attribute or
  prop with its value (`type="number"`, `surface=inverse`), an ARIA attribute, a selector, a prop name
  (`htmlFor`), a token path or a literal value, so the usage panel draws it in the code style (or the plugin's own mono, for a brand with no code face). An English
  word stays plain, even one that is also code (the role button, required, checked). `summary`,
  `description` and prop descriptions carry no span: the summary is the first line of the Figma
  description, which prints backticks as they are;
- Button's implementation `do` items are held as they are (owner Q362); the register gate exempts
  them by name until the owner decides where they belong.

A part that is never generated on its own words `ai.whenToUse` as "Only as a child of Tabs. Generate Tabs,
which places one tab per panel …", opening with the private-part wording `lint-naming` reads; a part a host nests that may stand alone words it as "Inside Checkbox.Row,
the common case. On its own only when …". The host named is a registered component that nests the part.

`packages/engine/test.ts` (`component-refs`, `component-names`, `component-prose`), `lint-us-english`
and `lint-voice` catch Prism 2, dangling names, en-GB spellings and banned words. The `#2714 component
register` block in `packages/engine/test.ts` refuses a code span that does not hold code (and any span in `summary`,
`description` or a prop description), all-caps words outside its acronym list, "brief §N",
"def" and issue numbers in the consumer fields (summary, description, prop descriptions, accessibility,
content, docs and ai's three decision fields), and `#2714 child-only whenToUse` holds the two templates.
Motion and a part's `note` ship too but are not gated, so hold them to the same rules by hand.
Write the `motion` field from the `prism3-motion` rules and recipes: token names, never numbers.

### Identity and relations — the #1700 rules

- `name` — PascalCase, or `Family.Part` inside a family, reading as the id with the separators
  removed (`checkbox-group` is `Checkbox.Group`). Name siblings in prose by that name.
- `category` — one of the seven in `COMPONENT_CATEGORIES` (foundations, layout, form, navigation,
  feedback, data, overlay), and the brief's own.
- `status` — `draft`. Every def is `draft`, whatever the brief's research status says; moving one to
  `stable` is an owner call about the engine surface.
- `aliases` — kebab-case ids (`loading-indicator`); a phrase with spaces is a trigger keyword.
- `inherits` — a registered def id, the def a reader goes to for the substrate. Nothing resolves its
  fields into yours, so restate any prop your component needs (icon-button restates `onClick` and
  `type`).
- `composition.composesWith` — exactly the components your anatomy nests: every `nests` on a `nest`,
  `absolute` or `overlay` part, and nothing else. `packages/engine/test.ts` holds it as an equality in
  both directions. Hosts that nest you, siblings that sit beside you, and a slot's usual content
  (the `icon` a button's slot carries) go in `ai.commonPartners`.
- `composition.alternativeTo`, `supersedes`, `supersededBy` and `ai.commonPartners` hold registered
  ids only. An unbuilt component goes in the `planned` list; a described pattern ("a bare <select> with
  no label wiring") in `composition.replacesPatterns`.
- `notes` — four buckets, all maintainer-only. `contested` holds only open or argued items; a sentence
  opening "Settled", "Resolved" or "CLOSED" is refused, and the settled item moves to `evolution`.
  `unverified` holds claims not yet gated or sourced. `evolution` holds the history: what changed and why.
  `projection` holds how a consumer-facing fact is carried into the design file, a Figma-only mechanic
  that would otherwise name a tool in shipped prose (a prop description, or the `usage` field of `docs`).

## 2. Materialized anatomy — the part tree

Every part declares a `kind` from a closed vocabulary (`packages/engine/component-schema.ts`,
`PartKind`):

| Kind | What it is |
|---|---|
| `box` | a layout container — the only kind carrying layout/padding/gap, and the only one that paints via `paintSlots` |
| `text` | a text node; carries a `type` binding and asks the paint grammar for an ink slot via `paintSlot` |
| `slot` | swappable content (icon / avatar / counter) — an instance-swap whose target the caller nominates per file |
| `overlay` | occupies another part's position rather than its own row cell (a spinner replacing a visual) |
| `absolute` | takes no cell in the flow — an absolutely-positioned sibling (a focus ring) |
| `nest` | an in-flow instance of another component — takes a cell like a box, content resolved from `nests` |
| `vector` | a filled outline whose content is geometry — names a `glyph` from the icon vocabulary |

A new kind is a schema change: add it to `KINDS` in `packages/engine/lint-part-union.ts` and to that gate's `ADMITS`, and raise `EXECUTOR_REVISION` in `apps/plugin/src/executor-revision.ts` if the
executor draws it (§7).

**Some fields belong to certain kinds** (#3698), and both `tsc` and the validator refuse them on any other kind:
`radius` and `children` go on a `box` only (a glyph's corners are `tileEdge.radius`), `replaces` and
`overlaysWhenAbsent` on an `overlay` only, and `when` on an `overlay` or an `absolute` (an in-flow part gates on
state through `presentWhen`), and `type` on a `text` part only (a text style goes on a text node, #3783). A root's
`builtSize.grow` names a `box` or `nest` child (#3779). `role`, `optional` and `note` go on any kind.

**The root part is named for its role, never `root` and never the component's own id.** Pick it
from the role list in §6's naming table (`container` for most controls, `row` for the Rows, `track`
for switch-control, `panel` for dialog, and so on) rather than inventing one. The list is closed: a new
role needs an owner decision (Q365).

**`anatomy.codeOnly` is required and non-empty** — what will not survive the Figma leg, stated per
def rather than discovered. It carries two kinds of entry: structure Figma cannot hold, and the
brief's code-tier rules (§9 i18n, §11 implementation) that have no other field. Both are
maintainer-only.

**Each entry is data, not a bare string**: `{ class, disposition, description }`. `class` is
an id from the declared register in `packages/engine/code-only-register.ts` (`semantics`,
`right-to-left`, `not-projected`, …), `disposition` is one of the four (`carried`, `lowered`,
`refused`, `unsupported`), and `description` is the prose, written as before. Pick the class from the
register's meanings; add a class there, with its meaning, only when none fits. An admission is classed
`not-projected`. `packages/engine/lint-code-only-classes.ts` fails an unregistered class, a missing disposition and a
register class no entry uses, by name. The plugin build cuts `description` to its subject and keeps the
class and disposition, and components.ai.json ships them as `syncBoundary`, never the prose.

**The `admits()` trap.** `codeOnly` is also how a def admits an axis or state it does not project:
an entry that leads with the name licenses dropping `pending` from the Figma state axis. Every
admission uses one template, `pending — not projected: <why Figma cannot carry it>. <what the code
does>`, and `packages/engine/test.ts` (`#2711 codeOnly admissions`) refuses any other phrasing. So an entry that merely opens with an axis or state name — a note about a
state you do project — silently permits that state to vanish from Figma with every gate green (#867).
Lead such entries with something else (`the spinner swap —`, `RTL —`); the same test refuses an
entry that leads with a name the set projects.

## 3. Nesting — how a part points at another component

A part whose content is another component declares a `NestingRelation` (`nesting`), and the
split it encodes is identity-versus-policy: which component fills the slot is a fact about the
file (the caller nominates it), whether that component's variants surface on the parent is a
fact about the design (the def declares it). Three kinds:

- **`swap`** — the whole component is replaced (an icon in a `slot`). Variants do not enter
  into it; the consumer picks a different component, not a coordinate of this one.
- **`nest-fixed`** — the nested component has variants, the parent picks one, and the consumer
  never changes it. The `variant` is required: Figma's default is its first child, an artifact
  of creation order, so inheriting it re-commits an order-not-decision error that nothing
  downstream would notice. Add `follow` to name axes whose value flows from the host member
  into the nested coordinate — select's message part carries `follow: ['status']` so an errored
  field drives its nested message to the error status, and button's ring carries
  `follow: ['surface']` so a ring under an inverse button keeps its own contrast on the dark
  band. `variant` is the fallback where the host does not carry that axis.
- **`nest-exposed`** — a nested component whose variants the consumer controls from the parent
  (#1330). It carries the same `variant` default and optional `follow` as `nest-fixed`, plus
  `expose` naming the child axes the consumer drives: those surface on the parent as Figma exposed
  nested-instance properties (and as `.ai.json` options; code props and Storybook controls are planned) rather
  than the parent re-enumerating them into its own variant matrix. The two lists are disjoint — the
  validator refuses an axis in both. `checkbox-row` nests `checkbox-control` `nest-exposed`, exposing
  `selection` + `state` and `follow`ing its own `size`, which collapses the Row's Figma set to 3
  members. A host's label is the other common case: every host that nests FieldLabel nests it
  `nest-exposed`, exposing `emphasis` and `weight`, so a designer adjusts it from the host's panel.
  Only the default differs: a field's label is regular, a group's heading bold (owner decision Q348).
- **`variantWhen`** (on either nested kind) maps a host axis value to a nested coordinate, for when
  the two axes use different words and `follow` cannot pass the value by name:
  `{ appearance: { ghost: { shape: 'round' } } }` (the schema's own illustration). A host value with
  no entry keeps `variant`'s coordinate. A host *state* uses the same field: the Password field's
  `{ state: { disabled: { state: 'disabled' } } }` shows the nested Button's disabled member at the
  field's disabled member, and its `variant` everywhere else. There is no `atState` field. The rules,
  including what it may map on a `nest-exposed` part, are on `NestingRelation` in
  `packages/engine/component-schema.ts`.

`absolute`, `nest` and `overlay` name their component in `nests`. An `absolute` sits beside the flow and
a `nest` takes a cell; both materialize as an instance, so both are `nest-fixed` or `nest-exposed` and
the validator refuses `swap` on either. Every absolute in the corpus is a focus ring, `nest-fixed`: one
shared component every host points at. `lint-nesting` fails by name on a `nests` id no def has, and
on a cycle.

**Overrides on a nested instance** (#2645). A nested instance shows its component's defaults: a nested
Button reads "Button". To set its text or its glyph, give the `nest` or `absolute` part `overrides`:
`texts` keyed by a key of the nested def's `figmaProperties.texts`, `swaps` keyed by a key of its
`figmaProperties.swaps`, each swap naming an icon glyph (`{ swaps: { icon: 'close' } }`). The same value
lands on every member. The projection refuses a key the nested def does not declare and a glyph the
icon set does not draw. List sets its items' numbers this way (`{ texts: { value: '2.' } }`). Use it
only for copy or a glyph that is already decided; a new string is the owner's.

**Overlays.** An overlay declares the state that shows it (`when`) and what it `replaces` — an
ordered candidate list, resolved to the first part present at each coordinate, with a required
candidate allowed only last. `overlaysWhenAbsent` names the fallback part to overlay out of flow, and
it is needed only when every candidate is optional (button's `['leadingVisual', 'trailingVisual']`
needs `label`; icon-button's required `['icon']` needs none). An overlay may also `nests` a whole
component (#1670): its relation is then `swap` and it must bind `size`, which picks the nested member's
rung — button's pending state swaps in `spinner` this way.

**A nested part that announces itself.** When you nest a component with its own live announcement
inside a host that announces the same event, the host's `accessibility` `aria` tells the implementer to
set `aria-hidden="true"` on the nested one. The spinner defaults to a polite "Loading" status, so Button
and IconButton each say to hide it while they announce their own busy state; otherwise a
screen reader hears it twice.

**Standalone parts and page placement.** A def whose members are standalone parts rather than one
variant set (the icon glyphs, the spinner sizes) sets `figmaProperties.emitAsComponents`: each member
becomes a top-level `<id>/<value>` component, which needs exactly one variant axis and none of the
set-only properties. Every def is placed on a page in `TAXONOMY` in `apps/plugin/src/file-taxonomy.ts`
— a family page under Components, or a page under Subcomponents for a nested part (field-label,
focus-ring, spinner). The plugin test fails by name on a def placed nowhere; which section a new
component belongs to is the owner's call.

## 4. Aspect-lock — a proportion, not two dimensions

A `box` that must hold a fixed proportion declares `aspectRatio` naming a variant axis whose
values are `W:H` strings, and binds **exactly one** nominal dimension. The projector parses
each member's ratio and both executors resize the frame and call `lockAspectRatio()`, so Figma
derives the second dimension from the first. Binding two dimensions cannot hold a lock — the
second `setBoundVariable` evicts the first — so the validator refuses `aspectRatio` alongside a
second bound dimension and requires exactly one of `size`/`width`/`height`.
`packages/engine/components/image.ts` is the worked example: a `ratio` axis of
seven proportions (`2:3` through `16:9`), `width` bound to the standalone-extent idiom below, and `clipsContent: true`.
The read-back gate `test:roundtrip` builds each projected def, reads the built `targetAspectRatio`
back out of the host shim, and diffs it against the declared proportion — the one component check
whose actual value comes from the host, not from the plan.

## 6. Naming canon — settled, not yours to re-decide

Before a def names a prop, read `docs/public/reports/props-vocabulary.md`: it lists every prop name in use with its types and value sets, so a new prop reuses a name and a value list that already exist.

**Part and layer names (owner decision Q350).** Part keys are the layer names a designer reads in
Figma, so one job takes one name across every def:

| Job | Name | Examples |
|---|---|---|
| Root part | named for its role, from this list: `container`, `row`, `control`, `track`, `message`, `ring`, `glyph`, `frame`, `wash`, `surface`, `panel`. Never the component's own id | Divider's root is `container`, not `divider` |
| Main text | `label` | Button, Tag and the Rows already use it |
| Glyph layer (a non-root `vector` part) | picked by an axis: `<value>Glyph`, the axis value it shows; fixed: `<shape>Glyph` (owner decision Q-CC27 A) | `successGlyph` and `warningGlyph` (FieldMessage and Toast pick them by status or intent); `toneGlyph` (Banner: one part templated on the tone, `status-{tone}-solid`, #2797); `checkGlyph`, `chevronGlyph`, `closeGlyph` |
| A Row's control cell (the box holding a nested `*-control`) | `controlCell` | Checkbox, Radio and Switch rows |

**The `_` prefix (owner decisions Q349, Q355, Q394).** A component that should not be used outside its
parent takes the `_` prefix on its id, which Figma reads as a building block and leaves out of a published
library. Its `ai.whenToUse` opens with one of two wordings: "Only as a child of …" or "Never directly
…". The prefixed set is `_accordion-indicator`, `_breadcrumb-separator` and `_slider-thumb`. A native slot's preferred item never takes the prefix
(Q394): a designer inserts it from the assets panel, which works only for a published set, so it stays
unprefixed even where its `ai.whenToUse` says "Only as a child of …". The slot items are `tab-item`,
`list-item`, `segmented-control-segment`, `breadcrumb-item`, `pagination-item`, `nav-item`,
`step-item`, `code-input-cell`, `radio-row` and `menu-item`. The checkbox and radio controls (`checkbox-control`,
`radio-control`) stay unprefixed because they may be used on their own.

**Figma property names are lowercase (owner decision Q345).** Every name a designer reads in the
properties panel is lowercase: each `figmaName` (or the key, when there is none), and each variant axis
under its display name. So `check icon`, `card mark`, `marker`, `label`, never `Check icon`.
Renaming a property a placed instance already uses is a rename for that instance, so it rides
`COMPONENT_RENAMES` in `packages/engine/component-renames.ts` and an update carries the instance across in place.

`packages/engine/lint-naming.ts` checks all of this except the main-text row, which is a judgment
(a dialog has a title and a description). Its rules are literals in the gate, never read off a def,
and the gate reads this section's root list, prefixed set, slot items and exempt controls back and fails if they
differ from its literals.
Breaches the gate already knows about are listed as `PENDING` in `packages/engine/lint-naming.ts`, and
leave it as their renames land. Never add one: a new def follows the table.

**Boolean props.** DOM-backed booleans are bare; synthetic-state booleans
are `is`-prefixed. So switch-row carries `readOnly` and `checked` (DOM-backed) beside `isPending`
(synthetic); button and icon-button carry `disabled` (DOM-backed) beside `isPending`/`isInactive`
(synthetic). The older `isReadOnly`/`isDisabled`/`pending` prop names no longer exist — do not
reintroduce them.

**A state a consumer sets (disabled, read-only, pending) has a prop that drives it, on the component the
consumer places** (owner decision Q351); hover, pressed and focus come from the user and need none. A Row that nests a control restates `disabled` and `readOnly` itself rather than
leaving them to the control inside it: a consumer disables a labeled checkbox, not its box. The same holds
for any declared state with no prop behind it (Textarea's `disabled` and `readOnly`, #2708). The one
exception is a part that is never placed on its own: field-label dims through its `disabled` state alone
(#1339), because its host sets that state, so it takes the state and no duplicating prop.

**Axis and state names are closed vocabularies.** `VARIANT_AXES` in
`packages/engine/component-schema.ts` closes the axis names (the validator refuses any other, and
`lint-axis-values` holds its register to them), and `STATES` in
`packages/engine/component-schema.ts` closes the state names — it has no `selected`, for example. Axis values stay open. A component that seems to need a new name (a table
`density` axis, a `selected` state for a tag or a segmented control) is asking for a schema change,
which is an owner decision: flag it in the PR with the case for it, and never add it to either list
to clear a validator error.

**A variant only when layout or structure changes (#3383, owner decision Q3 A).** Variant counts
multiply: every axis in `figmaProperties.variantAxes` multiplies the projected set by its value count, so
an axis has to earn its place by changing what the member is built from. Before you add one, sort what
actually differs between its values:

| What differs | Declare it as |
|---|---|
| Layout or structure: stacked versus side by side, a part replaced, padding that moves with a part | A variant axis |
| One part shown or hidden | A `booleans` entry (the node-visibility boolean below) |
| Text content | A `texts` entry |
| A choice the nested component already offers | `nest-exposed` on that part (§3), not an axis on the parent |
| Width only | No axis. The component fills its container; the parent, or the spacing inside it, sets the width |
| Color only, for a state or a status | A variant axis: Figma has no other way to repaint a member without an override |

Never name an axis for a viewport or a width (`desktop`/`mobile`, `wide`/`narrow`): the parent controls
the width. Where the layout really changes between breakpoints, the axis names the layout
(`stacked`/`inline`), and the parent picks the member. Where the narrow member is the wide one at a smaller
width, build one member and let the container set the width. Button's
`leading` and `trailing` slot axes hold to the rule rather than break it: the slot moves the box's
padding, which is layout. When a def you are writing seems to need an axis the table sends elsewhere,
flag it in the PR with the case for it; the exception is the owner's call.

**Selection-axis vocabulary.** Switch spells its axis `[off, on]`;
checkbox and radio spell theirs `[unchecked, checked]`, checkbox adding `indeterminate`. The
switch spelling is a decision taken, not a default inherited — a def whose axis reads
`[unchecked, checked]` is a checkbox somebody asked for. Match the family your component joins.

**Figma display names (#1380).** `slotAxes`, `swaps`, `texts` and `booleans` each take an
optional `figmaName` — the label a designer reads in the Figma properties panel, decoupled from the
code prop. The key stays the idiomatic code prop (`leadingVisual`, `label`) and is still validated
against `props[].name`; `figmaName`, when present, is the panel name and need not be a declared prop.
Absent, the key is the panel name. A variant axis whose code name is not the panel name takes its display
name in `figmaProperties.variantAxisNames` (Accordion's `iconPosition` reads `icon position`).

**The icon-property canon (#1380, #1331).** A leading/trailing icon has two Figma
properties — its presence (is the glyph there?) and its content (which glyph) — and the canon governs how
each projects. Content is always a swap: `figmaName` `↳ swap leading icon` / `↳ swap trailing icon`, the
`↳ ` prefix (U+21B3 + space) making Figma nest it beneath the presence toggle, while the key stays the
idiomatic code prop (`leadingIcon`, validated against `props`). A required single icon has no presence
toggle, so its swap takes `figmaName: 'swap icon'` — no `↳`, nothing to nest under (icon-button). The
component's text property (`label` / `entered text`) projects first, at the top of the panel. A text or a
slot that a switch shows also takes the `↳ ` and sits under its switch, and a text is named `<switch> text`
(`body`, then `↳ body text`). A text that only a variant shows takes the `↳ ` where the owner has decided it
(Textarea's `↳ count`). All lowercase.

Presence is where the split lives, and it turns on one question — does the glyph's presence move the
container's geometry?

- **Node-visibility boolean (the default).** Presence is a Figma boolean in `figmaProperties.booleans`: the
  glyph node is emitted at every member `visible: false` and the `leading icon` switch flips it in place, so
  presence does not multiply the projected set. This is the case whenever the glyph sits inside the content
  row rather than against the box edge. `select` and `text-field` use booleans for their icons (and
  text-field for `showMessage`) — see `packages/engine/components/select.ts` and
  `packages/engine/components/text-field.ts`.
- **A boolean over variant-gated parts.** A boolean's part may also carry a `presentWhen` gate on variant
  axes: the gate decides which members build the node, and the boolean toggles it there. `part` takes a list
  when one toggle governs nodes that never coexist — `tooltip`'s `arrow` is `{ part: ['topGlyph',
  'bottomGlyph', 'startGlyph', 'endGlyph'], default: true, figmaName: 'arrow' }`, one arrow per `placement`
  value. One part is enough when the node belongs to some members only — Tag's `check icon` is
  present only on a selected select tag. `figmaPropertyErrors` refuses three shapes: a `when`-gated part or a
  `presentWhen` on `state` (a boolean composes with a variant gate only); two targeted parts that both build
  at one member, including an ungated part beside a gated one (the gates must be disjoint, so the boolean
  drives one node per member); and gates that no member of the set builds (`excludeCoordinates` removed every
  such member). The gates need not cover an axis: a member with no node has nothing to toggle. See
  `packages/engine/components/tooltip.ts` and `packages/engine/components/tag.ts`.
- **Variant axis (Button only).** Presence is a true/false variant axis (`figmaProperties.slotAxes`, with
  `booleans` stated-empty) only when it drives edge-hugging asymmetric padding. On Button the #326 slot-aware
  inset sets the container's `paddingLeft = leading ? inlineVisual : inlineLabel` per side, and a boolean's
  single-node `visible` cannot touch the container above it — so Button keeps `leading` / `trailing` as
  variant axes with `figmaName` `leading icon` / `trailing icon` (see `packages/engine/components/button.ts`).

So the rule is: **variant axis only when presence drives edge-hugging asymmetric padding; a node-visibility
boolean otherwise.** Verify which case a new component is in against the actual defs before wiring it.

**Axis value order is fixed (owner decisions Q213, Q1 B and Q2 A).** A size axis leads with medium, the code default, and the rest run small to large, so an
inserted control is medium. There are two named exceptions: Field label, whose code default is small, leads
with small, and Spinner keeps the icon ladder from `2x-small` up, because it builds one component per size and
no set member is ever inserted as a default. A slot
presence axis leads with `false`, so the inserted member's slots are empty, as in code. States run in ladder
order, for example rest, hover, pressed, pending, focus-visible, disabled (the full ladder is `STATE_LADDER`
in `packages/engine/test.ts`). Figma's default member is the one at the top left of the set on the canvas,
not the first child, so axis order does not by itself pick the Figma default. The `#2501 <def>` test in
`packages/engine/test.ts` fails a def that breaks the order, and a size or state the order doesn't know
fails as unplaced. The `#2752 <def>` test fails a def whose inserted member does not carry the code default.

**A sparse grid.** A variant set is the full cross product of its axes unless the def says otherwise. When
one axis value has no meaning at a value of another (Badge's count and dot have no `subtle` emphasis), list
the missing coordinates in `figmaProperties.excludeCoordinates` as partial coordinates —
`[{ type: ['count', 'dot'], emphasis: ['subtle'] }]` — instead of projecting members that cannot honor the
value. The validator refuses an entry naming an axis or value the set does not have, an exclusion that
empties the set or leaves a declared value on no member, and one that removes the first member or the code
default. `packages/engine/components/badge.ts` is the worked example.

### Repeating content: an `items` slot, never a boolean per child (#2660, owner decision Q307)

A component that holds a variable run of like children (the rows of a group, the tabs of Tabs, the
items of a List, the segments of a Segmented control) holds them in a native Figma slot named `items`:
a `box` part with `contentSlot: true`, its children the default content. Give it `preferred` naming the
child def, and `slotSettings` with `minChildren`, `maxChildren` where the component has a limit, and
`allowPreferredValuesOnly`, so the slot offers that child only.
The default content is three items. In code it is a prop named `items` of type `slot`, with `anyOf`
naming the child def and `minItems`/`maxItems` matching the slot. `children` stays the name for open
content of any kind (Accordion's body).

A boolean is for one optional piece of content: an icon, a message, a label. Never declare a toggle
per child (`Option 3`, `Tab 4`). Those are Figma-only booleans with no code prop behind them, and the
slot replaced them. A Figma-only toggle that does not stand for a child is still fine where the
component needs one (the Segmented control's label toggle): mark it `figmaOnly: true` and give it a
`figmaName`, since it has no prop to take its panel name from.

### What a content prop holds: `contentModel` (#822)

`content` is prose for a writer. `contentModel` is the same facts as data, for a block, an agent or a CMS asking
"can this hold a 60-character heading, and what happens at 200?". It is keyed by prop name and carries only what the
def does not already state: `kind` (`text`, `richText`, `url`, `number`, `media`, `items`, `region`), a `budget`
(`{ unit: 'words' | 'chars' | 'sentences', target, max? }`, text kinds only) and `overflow` (text: `wrap`, `clamp`,
`truncate`, `grow`; items: `wrap`, `scroll`, `collapse`, `stack`; region: `grow`, `scroll`). Never restate `required`,
`anyOf`, `minItems`/`maxItems` or the text part: the emitter joins them from `props` and `figmaProperties.texts`
(`joinContentModel`). A `region` names its native slot box in `part`, since nothing else links `children` to it.

- **A budget comes from the brief or the def's own prose, never a guess.** "≤3 words" is `{ unit: 'words', target: 3 }`.
  No number stated, no budget: the number is the owner's.
- **Overflow is held against the anatomy.** `wrap` needs the text part to wrap, `truncate` and `grow` need it not to,
  `clamp` needs `lines`, a scrolling region needs `scroll: 'vertical'` and `clipsContent`. A label that wraps in code
  while the file holds one line (Button, BreadcrumbItem) is an admission in `packages/engine/test.ts`, with its reason.
- **The Figma placeholder must fit the budget** (its `max`, or its `target` without one).
- **A def with a TEXT property, a slot prop with `anyOf` or a native slot box needs a model**, or a line in
  `NOT_YET_MODELED` in `packages/engine/test.ts`, a list that only shrinks. A new def is modeled, not listed.
- `max` is advisory, checked only against the Figma placeholder, and a single icon slot is not content.

### Text wraps; it is cut off only where the full text is still available (#1758)

"Wrap by default" is a **Prism3 rule, stricter than WCAG** (owner direction on #1757, restated 2026-12-21). WCAG does
not forbid cut-off text: it accepts it when the full text is available on focus or activation, or on a linked page,
and something shows that more exists (1.4.4 Resize Text, 1.4.12 Text Spacing). A def's text wraps. An exception is
cut off, with an ellipsis or otherwise, only where it meets that WCAG condition, and says how. No shipped def
truncates or clamps (owner decision D3, 2026-12-21). Each rule below carries its reason.

- **Wrap by default.** Wrapped text stays whole at every size and needs no second control to read it. Describe the
  wrap in the text part's note and in `codeOnly`, as Tag, Select and Button do.
- **"Available" is WCAG's bar; ours is higher.** Our house test is that the full text reaches keyboard, touch, screen
  reader and 200% text zoom users alike, all four. WCAG asks for available (focus, activation or a linked page) plus
  an indication, so a miss against the house test is not by itself a WCAG failure. Say which one a note means.
- **A `title` attribute does not qualify.** It is user-agent content, outside 1.4.13, and it does not open from the
  keyboard or on touch, so two of the four groups never see the text.
- **A tooltip qualifies only if it opens on focus as well as hover, stays open while hovered (hoverable), stays until
  dismissed (persistent), and closes without moving the pointer (Escape).** That is 1.4.13 Content on Hover or Focus.
  The trigger must also show that more exists, which the ellipsis does. A hover-only tooltip fails keyboard and touch.
- **A native single-line input is exempt from the ellipsis rule, not from growing.** Its text scrolls with the caret, so
  it stays reachable and is not truncation. In Figma it clips at the edge with no ellipsis (Text field). The box still
  has to resize with its text (F80), so a text-size or spacing change must not clip the line.
- **Spacing overrides count.** Truncated or clamped text has to survive the reader's 1.4.12 spacing (line height 1.5,
  letter spacing 0.12em, word spacing 0.16em): a box sized by lines, or by a fixed width, hides more once the spacing
  grows (F104). The brand's own spacing need not reach those values.
- **Reflow is a separate test.** 1.4.10 Reflow asks for no two-direction scroll at 320 CSS px (the 400% case), and it
  allows two-dimensional parts such as tables and toolbars. 1.4.4 is the 200% test. Do not cite one for the other.
- **A gate holds it.** An `engine-test` arm fails on a `contentModel` whose overflow is `truncate` or `clamp`, and on a
  sentence, in a def or in a page or `.ai.json` generated from it, that cuts text off: `truncate`, `ellipsis`, `clamp`,
  "cut off", a line limit, `text-overflow`, `nowrap`, `overflow: hidden`, or a text that clips. A sentence passes when
  each such word is negated right before it ("rather than truncating", "never truncates", "no ellipsis"), or in a
  "don't" line. Saying the full text is reachable does not clear it.
- **Do not add an exception for a component that cuts text off.** Ask on #1758: the first one is designed with its
  reveal. The arm's literal list is for sentences that use the word for something else, such as Pagination's gap glyph
  or a clamped number, one sentence at a time with its reason, and an entry whose sentence is gone fails.

### The `figmaProperties` fields beyond the basics

Most defs need only `variantAxes`, `swaps`, `texts` and `booleans`. Reach for the others when the case
below is yours, and read the field's comment in `packages/engine/component-schema.ts` first:

| Field | When |
|---|---|
| `stateAxis` | the def's `states` project as a variant axis; name it and list the projected values (a code-only state stays out) |
| `slotAxes` | slot presence moves the box's padding (Button only, above) |
| `gridAxis` | which axis runs across the set's columns; absent, the axis with the most values does |
| `variantAxisNames` | a variant axis whose panel name differs from its code name |
| `excludeCoordinates` | a sparse grid (above) |
| `footprintVaries` | an axis along which the box legitimately changes size, because a `presentWhen` part sits in the flow or an `aspectRatio` lock reads it; it exempts that axis from the build's footprint check |
| `emitAsComponents` | standalone parts rather than one set (§3) |
| a `booleans` entry's `together` | one toggle over several parts that build in the same member and show and hide as one (Dialog's `dividers`) |
| a `texts` entry's `also` | further text parts that must spell the same string (the selected-weight reserve, §5) |
| a `texts` entry's `byVariant` | the placeholder copy changes with an axis (FieldMessage's error copy) |

`variantWhen` is not a `figmaProperties` field: it sits on a nesting relation (§3).
