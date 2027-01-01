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

### Split the requirements before you write the def

Do this once, after reading the brief and before opening a def file. List every requirement in the brief, in the
request and in the decisions on its issue, one row each, and give each row one place:

| Goes to | What belongs there | The row names |
|---|---|---|
| **The def carries it** | what a projection or a gate reads: a prop, an axis, a state, a part, a binding, a relation | the field, from the mapping below (`props`, `variants`, `anatomy`, `tokens`, `composition` …) |
| **Docs or notes** | guidance for a reader, or a rule only the code can keep | the field that holds the words: `docs` (`usage`, `do`, `dont`, `implementation`), `content`, `accessibility`, or `anatomy.codeOnly` and `notes` for what doesn't ship |
| **Out of scope** | what this component won't do | where it goes instead: another component's id, an issue, or "not built" |

For example, for a field: "shows an error" is carried, in `variants` (`status`); "write the error as an instruction" is
docs, in `content` (`errorPattern`); "announce the error once" is code-only, in `anatomy.codeOnly`; "check the value
against a server" is out of scope, because the host does it. A row that fits two places is two requirements: split it.
A row with no field to name isn't understood yet, or it needs a schema change, which is the owner's.

**Decisions to confirm.** Under the table, number everything the sources leave open or disagree on, so the owner can
answer "1 A, 2 B". Each one gives its options and a recommendation, labeled as one. Check
[`docs/42-current-decisions.md`](../../docs/42-current-decisions.md) and the `rules-*.md` files first: a settled call
isn't a question. Component API, variant sets, names, copy and visual design are always the owner's.

**A suggestion isn't a requirement.** Build nothing from a line that says "could", "consider", "nice to have" or
"suggested", or from an example, unless the owner asked for it. List it under the decisions, or leave it out of scope.

Put the table and the numbered decisions on the component's issue, beside the wireframe. Don't write the def past a
decision that changes its props, axes, states or parts until it is answered.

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
| 4–5 | A specialization of a top-level component for a narrower place | the flush icon button |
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
value that is already a statement is `figmaProperties.booleans` ([`icon-presence`](rules-slots.md#icon-presence)). Never write `brandGlyphs`: `applyIconMap`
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
`builtSize.grow` names a `box` or `nest` child (#3779), and `builtSize.lock` the members that keep their built proportion (Skeleton's circle). A `builtSize` width of `'hug'` leaves that value's members as wide as their content, and nothing in them fills (Steps across). `role`, `optional` and `note` go on any kind.

**The root part is named for its role, never `root` and never the component's own id.** Pick it
from the role list in the naming table ([`rules-naming.md`](rules-naming.md), §6) (`container` for most controls, `row` for the Rows, `track`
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

### Part fields beyond the basics

Most parts need only `layout`, `padding`, `gap`, `size`, `radius`, a paint slot and `presentWhen`. Reach for these when the case is
yours. `packages/engine/component-schema.ts` documents each on `PartFields`, with the kinds that refuse it.

| Field | When |
|---|---|
| **Size and placement** | |
| `placementWidth` | a root that fills its placement: the literal px width the Figma component is built at |
| `placementHeight` | the same for height. Author it through `builtSize`, never by hand |
| `minWidth` | a literal px floor on a box: a comfortable Figma default (320 on Select), not a token |
| `maxWidth` | a box that hugs one text: the px it grows to before the text wraps, padding included (Tooltip's bubble). The text says `wrap: 'hug'` |
| `minWidthKey` | a minimum width that is a token's value |
| `minWidthRatio` | a minimum width as a multiple of the box's own bound height (Tag: 1.5) |
| `leastHeight` | the least px a bound `minHeight` is built at, per size (Sign-in button: small at 36). The build writes `minHeightPx` from it where the brand's own height is lower; never write that one by hand |
| `sizingWhen` | a box that hugs at some members and not at others (Divider's vertical label) |
| `directionWhen` | one box that is a row at some members and a column at others (Button group's slot) |
| `positionWhen` | one part that sits at the start, center or end by member (a switch's thumb). Never two parts gated to one value each |
| `center` | a root that centers its children in a full-width bar at one value of an axis (Tabs) |
| `rowGap` | the space between the lines of a wrapping row |
| `grid` | equal columns that add their own rows, each child filling its column (Card row). Never the native slot itself, which Figma refuses as a grid: put the grid inside the slot |
| `overlap` | the step a box's children overlap by, in place of `gap`: a negative gap in Figma, a negative margin in code |
| `paddingTop` | the space above a part a boolean hides, so the space hides with it |
| `firstLine` | a glyph beside a text that can wrap, centered on the text's first line |
| `verticalAlign` | where the glyphs sit in a text's own box, when it isn't centered |
| `textAlign` | `end`: the lines of a text that wraps end at the row's end edge (a progress bar's value) |
| **Edges and surface** | |
| `strokeEdges` | a stroke that differs by side: one key per side, never beside `strokeWidth` |
| `radiusEdges` | corners that differ top and bottom, or start and end, never beside `radius` |
| `elevation` | a shadow, bound to a `shadow.*` step and projected as an effect style |
| `gradient` | a box whose fill fades to a second role at some values of an axis (Veil) |
| `paintGroup` | boxes that are one surface drawn in pieces, so they may share a paint slot (Divider's lines) |
| `flush` | a member whose inline paddings go to zero, by axis value (the text button) |
| `tileEdge` | a glyph that is a tile of its own: its frame draws the corner radius and the edge (a payment mark) |
| **Out of the flow** | |
| `drawnInside` | a nested ring drawn on the host's own bounds on purpose. The stated alternative to `strokeInset` |
| `stackCentered` | a glyph drawn over its sibling, centered (Progress's arc on its track), or centered alone in a fixed cell at its own size (Select's caret). A nested icon button may take it too (Banner's close button) |
| `strut` | an invisible line of text in a glyph's cell, so a row aligned on the baseline centers the glyph on the first line of the text beside it (Banner's icon and close button) |
| `atNextStart` | a box drawn over the start of the next sibling (the field's caret) |
| `scaleWithParent` | a glyph that keeps its proportion when the parent is resized. The parent must be aspect-locked |
| `pin` | a slot held to one inline edge of its row, however wide the row grows (Button's icons locked to the edges) |
| `corner` | a glyph held in the parent's bottom-right corner, taking no cell (Textarea's resize grip) |
| `glyphPx` | a glyph at a literal px size no icon rung reaches |
| `hiddenWhenAbsent` | a box holding a slot, gated by `presentWhen`: built hidden instead of left out, so a designer's content survives a variant switch |
| **Nested components and slots** | |
| `preferredWhenBuilt` | components a slot offers only when the file has them |
| `prefersWhenBuilt` | a sibling the instance is made from when the file has it, else from `nests` |
| `nestItemPrefers` | the same, for a default item inside the component you nest (Dialog's Cancel) |
| `nestTexts` | the older way to set a nested instance's text. A new def uses `overrides` |
| `nestPaddingBlock` | the nested instance's own block padding, overridden in Figma only (Password field's Show) |
| `nestFill` | the layers inside the nested instance, down to its texts, fill the width its host gives it, so a row that hugs alone wraps a long label in its group (Checkbox group) |
| `hostInk` | the host's colors a nested component takes, because the host lays a ground under it: a map from what is inside it, `text`, `icon` or `ring` (its focus ring), to one of the host's own paint slots, as in Banner's `{ text: 'label' }`. One color in every state of the nested component. Figma nests a member at rest, so `ring`, and the `icon` of one that shows no glyph at rest, are rules for code |
| `hostInkWhen` | the members `hostInk` is pushed at, by variant axis, for a host that lays a new ground under some of them only (Banner in Bold: the four status tones) |
| `hostInkStates` | the states `hostInk` is pushed at, for a host that also keys `icon` at rest (Number input: `disabled`) |
| `fixedPaint` | content that keeps its own colors, such as a provider's logo |
| `aspectLock` | a slot or nest whose width follows its content's proportion (a payment tile) |
| `swapDefault` | the icon a slot's swap starts at |
| `characters` | the placeholder copy of a text inside a `contentSlot` box, where a text property can't reach |
| **Text direction** | |
| `mirror` | what the part does right to left: `reverses`, `mirrors`, `never` or `per-glyph`. It must agree with the def's right-to-left prose, or the `#3986` test fails |
| **Written for you** | |
| `footShare` | `applyCurrentIndicator` writes it. Author `foot` |
| `mappedGlyphs` | `applyIconMap` writes it. Author `glyph` |

`LayoutDef` is `direction`, `align`, `justify`, `sizing` and `wrap`. `PaddingDef` takes `block`, `inlineLabel` and
`inlineVisual`, plus `inlineEnd` or `blockEnd` where the trailing or bottom side differs. A prop's `values` list what an
enum takes and its `default` names one of them; `requiredOneOf`
names a group of which a consumer sets exactly one, and `deprecated` marks a prop on its way out.

**A field of the text-field family comes from the factory.** `makeTextField` in
`packages/engine/components/text-field.ts` builds Text field, Password field, Search field and Card number field from
one token block, so a specialization passes its identity, props and prose and never copies the bindings. Its `edge`
picks the end of the box: `trailing-glyph`, `toggle` or `mark`. A new edge is a change to the factory. Each `codeOnly`
`description` is written out as a string literal in the def's own file, because the plugin build refuses one it
can't read as a constant.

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
  members. When to expose, and what every host exposes on its label, are rules, in
  [`rules-nesting.md`](rules-nesting.md).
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

## Props, axes and content

The settled naming, props and slot rules are in [`rules-naming.md`](rules-naming.md) (§6),
[`rules-props.md`](rules-props.md) and [`rules-slots.md`](rules-slots.md). This section is the reference they lean on.

Before a def names a prop, read `docs/public/reports/props-vocabulary.md`: it lists every prop name in use with its types and value sets, so a new prop reuses a name and a value list that already exist.

**Axis and state names are closed vocabularies.** `VARIANT_AXES` in
`packages/engine/component-schema.ts` closes the axis names (the validator refuses any other, and
`lint-axis-values` holds its register to them), and `STATES` in
`packages/engine/component-schema.ts` closes the state names — it has no `selected`, for example. Axis values stay open. A component that seems to need a new name (a table
`density` axis, a `selected` state for a tag or a segmented control) is asking for a schema change,
which is an owner decision: flag it in the PR with the case for it, and never add it to either list
to clear a validator error.

**A sparse grid.** A variant set is the full cross product of its axes unless the def says otherwise. When
one axis value has no meaning at a value of another (Badge's count and dot have no `subtle` emphasis), list
the missing coordinates in `figmaProperties.excludeCoordinates` as partial coordinates —
`[{ type: ['count', 'dot'], emphasis: ['subtle'] }]` — instead of projecting members that cannot honor the
value. The validator refuses an entry naming an axis or value the set does not have, an exclusion that
empties the set or leaves a declared value on no member, and one that removes the first member or the code
default. `packages/engine/components/badge.ts` is the worked example.

### What a content prop holds: `contentModel` (#822)

`content` is prose for a writer. `contentModel` is the same facts as data, for a block, an agent or a CMS asking
"can this hold a 60-character heading, and what happens at 200?". It is keyed by prop name and carries only what the
def does not already state: `kind` (`text`, `richText`, `url`, `number`, `media`, `items`, `region`), a `budget`
(`{ unit: 'words' | 'chars' | 'sentences', target, max? }`, text kinds only) and `overflow` (text: `wrap`, `clamp`,
`truncate`, `grow`, `scroll`; `richText` takes only `wrap` and `clamp`; items: `wrap`, `scroll`, `collapse`, `stack`; region: `grow`, `scroll`). Never restate `required`,
`anyOf`, `minItems`/`maxItems` or the text part: the emitter joins them from `props` and `figmaProperties.texts`
(`joinContentModel`). A `region` names its native slot box in `part`, since nothing else links `children` to it.

- **A budget comes from the brief or the def's own prose, never a guess.** "≤3 words" is `{ unit: 'words', target: 3 }`.
  No number stated, no budget: the number is the owner's.
- **Overflow is held against the anatomy.** `wrap` needs the text part to wrap, `truncate`, `grow` and `scroll` need it not to,
  `scroll` is for a native single-line input only, `clamp` needs `lines`, a scrolling region needs `scroll: 'vertical'` and `clipsContent`. A label that wraps in code
  while the file holds one line (Button, Breadcrumb.Item) is an admission in `packages/engine/test.ts`, with its reason.
- **The Figma placeholder must fit the budget** (its `max`, or its `target` without one).
- **A def with a TEXT property, a slot prop with `anyOf` or a native slot box needs a model.** `packages/engine/test.ts`
  fails a def without one, and has no list to defer it to. A slot box or a text that no prop or kind can describe is
  admitted there by name, with its reason.
- `max` is advisory, checked only against the Figma placeholder, and a single icon slot is not content.

### The `figmaProperties` fields beyond the basics

Most defs need only `variantAxes`, `swaps`, `texts` and `booleans`. Reach for the others when the case
below is yours, and read the field's comment in `packages/engine/component-schema.ts` first:

| Field | When |
|---|---|
| `stateAxis` | the def's `states` project as a variant axis; name it and list the projected values (a code-only state stays out) |
| `slotAxes` | slot presence moves the box's padding (Button only, above) |
| `panelFirst` | the switch the properties panel lists before everything else, where the owner chose one (Banner: `icon`). A key of `booleans` |
| `gridAxis` | which axis runs across the set's columns; absent, the axis with the most values does |
| `variantAxisNames` | a variant axis whose panel name differs from its code name |
| `excludeCoordinates` | a sparse grid (above) |
| `footprintVaries` | an axis along which the box legitimately changes size, because a `presentWhen` part sits in the flow or an `aspectRatio` lock reads it; it exempts that axis from the build's footprint check |
| `emitAsComponents` | standalone parts rather than one set (§3) |
| `pressState` | a set with hover but no `pressed` look: the state its press goes to in a prototype (Code input's cell goes to its active one) |
| `notStandalone` | a def whose projection is no use alone on a canvas: the reason, in prose. No def declares it today |
| a `booleans` entry's `together` | one toggle over several parts that build in the same member and show and hide as one (Dialog's `dividers`) |
| a `texts` entry's `also` | further text parts that must spell the same string ([the selected-weight reserve](rules-paint.md#bold-label-for-peers-in-a-row)) |
| a `texts` entry's `byVariant` | the placeholder copy changes with an axis (FieldMessage's error copy) |

`variantWhen` is not a `figmaProperties` field: it sits on a nesting relation (§3).
