# 30 — Versioning & compatibility

> The engine's whole purpose is to *change* token values — that is what regenerating a brand means.
> So the usual instinct, "version the output", is exactly wrong here: it would fire on every brand
> tweak and teach everyone to ignore it. This file records what is actually versioned, why it is the
> token **names** rather than their values, and how a breaking change is prevented from merging
> quietly.

---

## Two versions, deliberately independent

Both live in `packages/engine/version.ts`, which is a leaf module (it imports nothing from the engine)
so that `tree.ts` can stamp a version into every emitted artifact without an import cycle.

| | question it answers | bumps when | where you see it |
|---|---|---|---|
| `ENGINE_VERSION` | *what code produced this file?* | any behavior change, **including a pure value change** — and the observable surface is wider than `out/` (see the next section) | `$extensions.generator.version` in every emitted tree; MCP `serverInfo.version`; gated against the projected component surface in `packages/engine/schema/component-surface.json` |
| `CONTRACT_VERSION` | *can my app still resolve the names it references?* | **only** when the guaranteed token-name surface moves | `contractVersion` in `packages/engine/schema/token-contract.json` |
| `COMPONENT_CONTRACT_VERSION` | *can my file and my code still resolve the component API they reference?* | **only** when the component contract moves: a def's names, props, defaults, values, states, variants or slots | `componentContractVersion` in `packages/engine/schema/component-contract.json` (#1325, below) |
| `COMPONENT_SCHEMA_VERSION` | *can my reader still parse a component contract?* | **only** when the component schema's shape moves | `componentSchemaVersion` there too; its MAJOR.MINOR is the export's `format` |

The last two are the token pair's pattern one layer over, and they have their own section below.

The split is the useful part. A consumer app writes `prism.color.text.primary` into a stylesheet. It
does not care that the brand's primary hue moved four degrees — that is the engine doing its job. It
cares enormously if `text.primary` stops existing, because the reference then resolves to nothing,
silently, with no build error anywhere in the chain. Tying the two versions together would either
cry wolf on every brand tweak or stay silent through a rename. Separating them lets each be strict.

`ENGINE_VERSION` starts at `0.1.0` and `CONTRACT_VERSION` at `1.0.0`. The inversion is intentional
rather than a typo: **the code is young, the names are settled.**

### Decided (2026-09-30, #1807): a PR declares the engine bump in a change note, and a fold assigns one version per batch

Every PR used to write `ENGINE_VERSION`, the changelog above it, the stamp in every emitted tree and
the top of `docs/00-progress.md`. So every open PR conflicted with every other, lanes reserved version
numbers to avoid colliding, and `main`'s sequence landed with gaps and out of order.

> **A PR never edits `ENGINE_VERSION`.** A PR that owes a bump adds a change note,
> `packages/engine/changes/<slug>.md`, whose front matter declares the class
> (`engine: patch|minor|major`) and whose body is the changelog prose. After a batch of merges,
> `fold.ts` assigns **one version per fold**, at the highest class declared, writes the changelog,
> deletes the notes and restamps the corpus.

The changelog is `packages/engine/CHANGELOG.md` (Q319.3, 2026-10-15). It was the comment above the
constant in `version.ts` until then, and moved out verbatim; `version.ts` keeps the two constants.

What this changes about the rule above, stated plainly, because the owner accepted it as a cost:

- **A version names a fold, which may cover several PRs.** It names a state that existed on `main`
  and was stamped into every emitted tree. One number per note would mint numbers no build ran as.
- **`main` briefly runs new behavior under the previous number.** Between a merge and the next fold,
  the MCP `serverInfo.version` and the studio's stamp read the older version. The plugin's staleness
  stamp pairs the version with `planStamp`, and `planStamp` still moves, so a stale member is still
  detected.
- **`CONTRACT_VERSION` stayed with the PR until 2026-12-23.** The 2026-12-23 decision below moves it to the fold.

The two version gates keep their subjects and take the note as the bump: `lint-emission-version.ts`
asks whether the diff adds a note declaring one, and `lint-component-surface.ts` asks the same of its
arm B and its `--accept`. A fold still passes by the forward-only version rule (#1271). The first gate
also holds the version line to one writer: a PR that is not a fold fails for editing the constant, its
changelog or a pending note, and a fold fails unless its version is exactly the next one and every
note it deleted appears under it. The semantic-conflict net is the fold PR's own CI, the first run of
every gate over `main` plus the whole batch. How to fold: `CONTRIBUTING.md` §2.

### Decided (2026-11-12, #3698): the fold runs from a bot, and live output carries a build identity (R1)

The rule above accepted that `main` runs new behavior under the previous number between folds. The cost
grew with the gap: #3698 counted 303 pending notes under one `ENGINE_VERSION`. The owner's answer has two
parts.

- **The fold runs from a bot.** `.github/workflows/fold.yml` runs `fold.ts` and opens the fold PR, which
  then passes review and `gates` like any other. It runs once a day, at 08:37 UTC (2:37am in US Central time,
  3:37am in summer), and by hand (owner decision, 2026-12-23, choice 1 A on #5976). It merges nothing. With a
  fold open, nothing pending, or its `FOLD_TOKEN` secret not set, a scheduled run says so once and ends green.
- **Live output carries a build identity:** `<ENGINE_VERSION>+pending.<n>`, where `n` is the number of
  change notes pending, and the plain version when none are (`packages/engine/build-identity.ts`). It is
  semver build metadata, so a reader comparing versions ignores it, and `generator.version` keeps meaning
  the release. It appears in three places:
  - the MCP server's `serverInfo.version`;
  - `$extensions.generator.build` in a token tree the MCP or the CLI writes for a brand;
  - `build` in a brand's component-defs export written the same way. This is new in format
    `prism3-component-defs/1.3`, a minor format bump, because a field was added.

> **The committed corpus carries no build identity.** Each PR that adds a change note would otherwise
> rewrite every committed tree's stamp. That is the shared line #1807 took away, and
> `lint-emission-version.ts` fails a PR that edits an `out/` stamp. A committed file is identified by its
> commit. `cli.ts --committed`, which regen passes, writes the plain version.

**Classification.**
- An additive `$extensions` field and an added optional export field: **minor** for the engine.
- The format moves `1.2 → 1.3`.
- The guaranteed name surface does not move, so `CONTRACT_VERSION` does not either.

### Decided (2026-12-23, #5976): a PR declares the class of a contract change, and the fold assigns one number per release

Choice 2 B of the architecture review. #1807 left the two contract numbers with the PR, because contract bumps
were rare. They stopped being rare: 23 in the 30 days before this, ten of them MAJOR. Two PRs that took the same
number merged with no conflict (#5520), so the later one had to take a new number, and record its baseline again,
each time.

> **A PR never edits `CONTRACT_VERSION` or `COMPONENT_CONTRACT_VERSION`.** It records the surface with `--accept`, and
> its change note declares the class: `token-contract:` or `component-contract:`, each `fix`, `additive` or
> `breaking`. The fold raises each number **once per release**, by the highest class declared.

- **The class is checked, not trusted.** `lint-contract-version.ts` compares the surface at the base with this
  tree's, and fails a class that is too low, a class for a contract that didn't move, and a number raised in a PR.
  On a fold it requires exactly the next number, and that the number covers everything since the last fold.
- **`fix` is a PATCH**, which only a prop's default earns. `additive` is a MINOR and `breaking` a MAJOR, by the
  tables below, which don't change.
- **The two numbers stay two.** A token consumer and a component consumer hold different names (below).
- **`COMPONENT_SCHEMA_VERSION` stays with the PR.** It is the published `format`, and a reader parses by it, so a file
  built between two releases has to carry the shape it is in.

**Between two releases.** `main` carries contract changes under the last release's number, the cost #1807 accepted
for `ENGINE_VERSION`. A file built then is still read correctly:

- A contract change always comes with an engine bump, so the next fold moves `ENGINE_VERSION` too. The library's
  About frame compares both numbers, and reads as due after the fold.
- The published component contracts and a generated token tree carry `build`, `<ENGINE_VERSION>+pending.<n>`, which
  says that the file is ahead of the release its `contractVersion` names.
- A rename made since the last release has `since: '{{CONTRACT_VERSION}}'` (`PENDING_CONTRACT`), and `rename-map.ts` reads
  it as newer than every numbered one. The fold fills it, in `version.ts` and in the baseline.
- The record on each built component holds the engine version, the plan and the executor revision, and never a contract
  number, so nothing there changes.

**The switch.** The numbers the earlier PRs took stand, and the next fold counts on from them. Six open PRs had
already raised a number. `TOOK_A_NUMBER` in the gate lists them by change note, and they land as they are.

A contract change described in this document from here on names its PR and class. The changelog has the number.

### Decided (2026-09-02, #1252): the ENGINE surface is everything a consumer can observe — emitted trees AND the projected component surface; `out/` movement is one trigger, not the definition

It had gone unstated and two merged PRs answered it opposite ways on the same shape.

> **The engine surface is everything a consumer can observe: the emitted trees AND the projected
> component surface.** Movement in `out/` is **one trigger**, not the definition.

`ENGINE_VERSION` answers *"what code produced this?"*, and a consumer of Prism3 is not only an app
resolving token names. A designer opens the Figma sets the plugin builds, and a developer reads the
variant axes those sets expose. That surface is projected from the component defs at run time and
**is not committed under `out/` at all** — so a def change moves it while every emitted artifact stays
byte-identical.

Which is why the disagreement was invisible. `lint-emission-version.ts` is scoped to the regen
artifacts, so over a pure def change it reports *0 artifacts moved* and is right; its silence is a fact
about its scope rather than evidence that behavior held still. Under that gate alone:

| PR | what moved | bumped? |
|---|---|---|
| #1251 | `field-label` gains a `tone` axis and a third size rung — its Figma set goes 4 → 12 members | yes |
| #1224 | button's `intent` axis splits into `button-destructive` + `button-neutral` — two new defs, 864 new projected members | **no** |

Both were legal at the time. Under this decision the second is an **under-bump**, and it is recorded as
one in `docs/00-progress.md` rather than corrected: **#1224 is deliberately not retro-bumped**, because
restamping a merged artifact would assert something that was not true at ship time. A changelog records
what shipped at a version — the same rule `DEPRECATIONS` follows for its `path` field.

The rule is enforced by `lint-component-surface.ts` against `packages/engine/schema/component-surface.json`
— per def, the projected member count and a digest over the sorted `planComponentName|planStamp` rows of
the **default** projection. Three properties of it are decisions rather than implementation:

- **Brand-independent, and therefore strictly cleaner than the emission arm.** `figmaAnatomySet` takes a
  def and no theme, so the baseline moves when the *engine* moves and never when a *brand input* does.
  Compare `lint-emission-version.ts`, which states as its own limit that editing a brand file moves
  `out/` and demands a bump with no engine code changed.
- **The default projection only.** `applyControlShape` (the `controlShape` lever) and `swapTarget`
  materialize a def *before* projection, so folding either in would make the baseline a cross product of
  the surface with a caller's choices — and a lever's default flipping would then read as a surface
  change.
- **Deliberately over-sensitive.** The digest reuses `planStamp`, the shipped hash, which covers
  `JSON.stringify(plan)` wholesale rather than a hand-picked field list. So a plan field no executor
  reads still moves it, and the gate will sometimes demand a bump for a change no designer sees.
  Accepted: it errs safe, and it is the same trade `lint-emission-version.ts` already makes by taking
  `out/**` wholesale. A curated field list would be a second statement of what a member is, and would go
  silently blind the next time a plan field is added (`docs/34` shape 8).

Like the contract baseline below, it is **never a `regen.ts` artifact** and only an explicit `--accept`
writes it — for the identical reason, spelled out in that section.

### Host executors: the bump follows where the change lives (#1396)

> **A change to a host executor bumps `ENGINE_VERSION` if and only if it changes engine behavior, which
> means it touches `packages/engine/`.** An executor change confined to a surface bundle (`apps/plugin/*`,
> `apps/studio/*`) does not bump: the engine produced the same plan, and the surface consumed it
> differently.

The worked pair, both executor changes with a byte-identical emitted plan:

| PR | what changed | bumped? |
|---|---|---|
| #1394 | only `apps/plugin/*` — the plugin executor, its shim and its test | no (the #1386 / #1390 precedent) |
| #1395 | `packages/engine/anatomy-figma.ts` — the engine's paste payload | yes, 0.75.0 → 0.76.0 |

No gate makes this call. An executor-only change moves nothing under `out/**` except the
`$extensions.generator.version` stamp that the bump itself moves, and nothing in the projected component
surface, so `lint-emission-version.ts` and `lint-component-surface.ts` pass either way. It is a versioning
judgment, and this is the rule for making it.

## What "guaranteed" means, and why it needed defining

The emitted token set is input-dependent. A brand declaring three extra brand colors emits three
extra palettes; a brand with six breakpoint floors emits a `breakpoint.xs` that a five-floor brand
does not. So "the list of paths the engine emits" is not a well-formed promise — it is a function of
the input.

What *is* well-formed is the **intersection across a corpus** chosen to span the ways an input can
vary:

| corpus member | what it varies |
|---|---|
| `ref-legacy` | the hand-built legacy system — `refds.*` dialect, `rgb()` color format |
| `aurora` | engine-native brief, an extra brand color, 3:1 icon contrast (compact density until #1215) |
| `harbor` | engine-native brief, a different lever combination |
| `ref-standard` | **standard dialect** — a flat `colors:` map classified into anchors; a different typeface |
| `minimal` | the three required fields and **nothing else** — the sparsest input the engine accepts |
| `minimal-levers` | the sparsest input with `outlineInteraction: 'none'` and `displayCeiling: 'sm'` — the two levers that remove paths (#957, below) |
| `minimal-bp2` | the sparsest input with a **two-breakpoint layout**, demoting the upper breakpoint and grid tiers (#1479) |
| `minimal-weights` | the sparsest input with **narrowed weight sets**, demoting the declined weight roles (#1632, below) |
| `minimal-compact` | the sparsest input at **compact density** — a test-only fixture, the corpus's only compact member since aurora moved to comfortable (#1215) |
| `minimal-weight-swap` | the sparsest input with **eyebrow and code swapping their single weight**, demoting the swapped-out roles (#1639) |
| `minimal-solid-tint` | the sparsest input on the **tinted outline wash**, `outlineInteraction: 'solid-tint'`, so its `subtle-fill.hover\|pressed` family is a brand-dependent name (#5208) |

That intersection was **485 paths** when this section was written, with zero `$type` disagreements
between any two members. The `guaranteed` set in `token-contract.json` holds the live count; a copy
of it in prose goes stale (see #1180 below).

Two details are load-bearing:

**Paths are compared *below* the configurable root.** The root is itself a lever (`refds`, `ads`,
`hds`), so comparing with it included yields an intersection of exactly zero — which is how this was
nearly defined into meaninglessness on the first pass. A gate that computes an empty set passes
everything.

### The root namespace: `prism` and `pds3` are RESERVED, and moving one is contract-invisible (#1283)

Every brand roots its tokens at a single segment. Ref Legacy uses `refds`, and each shipped brand
takes a `<brand>ds` root of its own: **aurora is `ads`, harbor is `hds`, ref-standard is `rsds`**.
Before #1283, all three sat on `prism` — none of them by choosing it. Aurora and
harbor inherited the engine default; ref-standard is a *standard-spec* brief, and that dialect had no way to
declare a root at all until this change added one to its `x-prism3` extension block. Three of the four
brands sharing one namespace is what made a read path that hardcoded `prism/` correct in three cases
out of four: the #1097 defect class, one layer up, with `refds` the only thing keeping any of it honest.

`prism` and `pds3` are now held for a future **canonical default theme**. The default theme is
deliberately **not** authored here — this is the reservation, so the namespace is not taken before it
exists.

**#1296 authored it: `prism3`, rooted at `pds3`.** It is the one brand the gate admits at a reserved
root, by name, in `RESERVED_ROOT_OK` (`test.ts`), which admits only `pds3` and at most one brand. `prism`
stays the fallback and is never admitted. `prism3` is **not** a corpus member: the corpus spans input
variation, and a rich brand demotes nothing attributable to one lever. `test.ts` checks instead that it
emits the committed guaranteed surface. The one gap that check found, `core.font.weight.700`, is #1718.

**The reservation is scoped to the SHIPPED CATALOG, and the scope is the whole mechanism.** It is a
naming policy over the brands this repo publishes, not an input validation, so it is *not* enforced in
`brandTheme`:

- **`input.root ?? 'prism'` is untouched.** `prism` is still what an undeclared root resolves to.
  Reserving a namespace is not retiring it — the fallback is exactly what the reservation is *for*.
- **An arbitrary `BrandInput` may still declare `prism` or `pds3`.** A caller building a theme in a
  test, a host, or a client's own repo is not publishing an example brand. An earlier cut of #1283 threw
  in `brandTheme` and refused ~235 harness fixtures for a policy that has nothing to say about them.
- **The catalog is the subject, and it is discovered rather than authored.** "The brands the engine
  ships" is exactly the set producing a committed `out/<id>.tokens.json`. The gate (in `test.ts`, search
  `#1283 RESERVED ROOTS`) enumerates that directory, reads each tree's own emitted root, and asserts
  none is reserved and each is *declared* rather than inherited. A fifth brand joins the check by
  existing.
- **It reads the EMITTED root, not the declared one.** That is what makes it cover the case that needed
  covering: ref-standard declared nothing and arrived at `prism` through the fallback, which no reading of
  `input.root` can see.

**Moving a brand's root does not move the contract, and that is a property rather than a coincidence.**
The guaranteed set is keyed below the root (above), so `<old>.color.text.primary` and
`<new>.color.text.primary` are the same guaranteed path. The move was verified this way rather than
asserted: with all three roots already swapped, `token-contract.ts --check` reported the guaranteed
surface **unchanged** — no numeral quoted here, because the committed baseline is where that count
lives and a copy of it in prose goes stale silently (#1180). Had it moved, the finding would have been
that the contract is *not* keyed below the root, which is a defect to report and not something to
`--accept` past.

**What it *does* move is the materialization.** Every Figma variable the brand owns is renamed, first
segment only, so the move is recorded in `MATERIALIZATION_RENAMES` as `brand-roots-1283` — the register
for renames the contract cannot see. See `docs/44` and that module's header.

**`minimal` is what stops the number over-claiming.** Without it the intersection would be "whatever
four richly-specified brands happen to share", which is a much weaker promise wearing the same
label. It is worth recording that adding `minimal` removed **zero** paths: every one of the 485
survived the sparsest possible input. `ref-standard` earns its place by removing exactly one —
`font.typeface.inter`, a slug derived from a *value* — which is precisely the class of path that
should never have been promised.

Everything else the engine can emit is recorded as `brandDependent` (234 paths when this was written;
the baseline holds the live count). Those are
informational: they exist for some inputs only, and they **never** force a version bump.

### Sparse is not suppressed: levers that remove paths (#957)

`minimal` leaves every optional field unset, so every lever runs at its **default**, and a default
is a value like any other. #957 swept every toggle and enum option away from its default and found
two levers deleting paths the contract called guaranteed. Neither went the way #895's `inverse` did
(retire the lever). In both cases, removing the paths is the lever's declared purpose. So the contract
changed, not the lever: the `minimal-levers` corpus member (`token-contract.ts`) pulls both levers, and
the paths drop out of the intersection. They are still emitted by every brand that doesn't pull the
lever. They are no longer promised. Landed in #1115, under `CONTRACT_VERSION` 7.0.0.

The cost is stated rather than hidden: a `brandDependent` path never forces a version bump, so a
future rename of one of these families is no longer a MAJOR. That trade was made on purpose, because a
guarantee that a supported setting breaks is not a guarantee.

#### Decided (2026-08-27, #957): `outlineInteraction` keeps its `none` and `solid-tint` settings, and `interactive.*.overlay.*` is brand-dependent

`outlineInteraction: 'none'` means "no overlay tokens", and `solid-tint` emits the
`subtle-fill` family instead. The two families are mutually exclusive by design. The overlay wash
(`interactive.<c>.overlay.*` and its `inverse.` twin; 27 paths at the time, across the tiers that then
existed) is demoted to `brandDependent`. It is not made
unconditional, and the lever stays. A component that binds the wash is materialized per brand instead
(`applyOutlineInteraction`, #1608).

#### Decided (2026-08-27, #957): `typography.displayCeiling` keeps capping the display ramp, and the rungs above the lowest are brand-dependent

A brand that stops at `display.md` has declined `display.xl`; it is not missing it. The 3
`type.display.{xl,lg,md}.strong` paths a ceiling below `xl` removes are demoted to `brandDependent`.
Only `display.sm`, the rung no ceiling can trim, stays guaranteed. (Its `.strong` weight doesn't: #1632,
below, demotes it with the other weight roles a brand can decline.)

#### Decided (2026-09-24, #1632): a brand that narrows `typography.weights` drops the styles for the weights it doesn't use, and those paths are brand-dependent

`typography.weights` says which weight roles each type category ships. Narrowing a set is the lever's
purpose, so a brand that doesn't use a weight gets no styles for it. The owner's rule: "if we are
removing anything we are removing unused weights." No corpus member pulled this lever, so the default
sets' `strong` composites stayed guaranteed, and ref-legacy-redesign missed 17 of them at its own settings:
`type.{body,caption}.<size>.strong` and `-strong-link`, `type.display.sm.strong`, and
`type.title.<size>.strong`. They're `brandDependent` now. The `minimal-weights` corpus member carries
ref-legacy-redesign's weight sets verbatim on the sparse input, so the demotion is exactly the case that was
found. Landed under `CONTRACT_VERSION` 12.0.0 (MAJOR, a guaranteed removal with no migration).

Components already cope: `field-label` resolves its `bold`/`regular` weight by intent against the roles
the brand ships (#1601/#1602), and every other def binds `body.*.default`, `caption.md.default` or
`label.*.emphasis`, which this member keeps. `lint-lever-sweep.ts` arm (b) checks ref-legacy-redesign's
materialized bindings against its own emission under every setting.

The residual: the `label`, `eyebrow` and `code` defaults (`emphasis`, `emphasis`, `default`) are
single-role sets, so a brand can only replace them, not narrow them, and no corpus member did. Their
composites stayed guaranteed on the same "nobody pulled the lever" footing. Filed as #1639 and decided
below.

#### Decided (2026-09-26, #1639): every type category keeps a weight, label keeps `emphasis`, and eyebrow and code may swap theirs

The owner's disposition:

- **Every category keeps at least one weight, for now.** Removing weights is never how a text-style
  category disappears. The engine refuses an empty set for any category, naming it
  (`typography.weights.<category>: … needs at least one weight role`).
- **`label` keeps `emphasis`.** `tag` and `badge` bind `type.label.*.emphasis` by name, and so does
  `button` unless `buttonLabelWeight` is `'default'` (#1752), so the engine refuses a label set without it
  and says why. `REQUIRED_WEIGHT_ROLES` in `theme.ts` holds the rule. A
  label set may gain roles. Its three `emphasis` composites stay guaranteed.
- **`eyebrow` and `code` may swap their single weight**, as long as each keeps one. So
  `type.eyebrow.{sm,md,lg}.emphasis` and `type.code.inline.default` are `brandDependent` now. The
  `minimal-weight-swap` corpus member swaps both sets on the sparse input (eyebrow → `strong`, code →
  `emphasis`), so the demotion is attributable to the swap alone. No component binds either family by
  name. Landed under `CONTRACT_VERSION` 13.0.0 (MAJOR, a guaranteed removal with no migration).

The studio's category table disables the two unticks the engine refuses (the last weight a category
ships, and label's `emphasis`), with the reason on hover.

The residual from #1632 (above) was still open after this: `body.*.default` and `caption.md.default`
had no refusal behind them, only the fact that `minimal-weights` keeps them. Filed as #1681 and
decided below.

#### Decided (2026-09-26, #1681): body and caption keep `default`, the same way label keeps `emphasis`

The owner picked refusal over demotion. `text-field`, `select`, `textarea` and the checkbox, radio
and switch rows bind `type.body.*.default` by name (`field-label` reaches it through its `regular`
weight intent instead, #1602, so it would not break); `textarea` and `field-message` bind
`type.caption.md.default`. So `body` and `caption` join `label` in `REQUIRED_WEIGHT_ROLES`, and the
engine refuses a body or caption set without `default`, naming the controls. Either set may still gain
weights (`body: ['default', 'strong', 'emphasis']` is accepted). The contract doesn't move: these paths
were guaranteed already, and the refusal is what keeps that true (`CONTRACT_VERSION` stands at 13.0.0,
`token-contract --check` level `none`). The studio disables body's and caption's `default` boxes too,
with the same reason on hover. That closes the residual: every weight a component binds by name is
one the engine refuses to drop, and `field-label`'s `bold` still resolves by intent (#1602).

**The gate that closes the class, not just these two instances**, is `lint-lever-sweep.ts` (#957). It
sweeps every toggle and enum option, one at a time, over three brands. It fails on any guaranteed path
a setting removes or retypes unless an allowlist entry, with its reason, names exactly that removal.
The allowlist is exact in both directions, so a stale entry fails too. It also fails when a component,
materialized for the setting, binds something the setting doesn't emit. Its header lists what it does
not sweep: sliders, structured levers and combinations. `typography.weights`, the structured lever
that removes paths, is covered by the `minimal-weights` and `minimal-weight-swap` corpus members instead (#1632, #1639, above).

#### Decided (2026-10-27, #3073): a brand's own glass roles are brand-dependent

Prism3 ships one glass role, `color.glass.surface` (white or black glass by mode), in every brand, and it
stays guaranteed. A brand adds its own through the `glassRoles` lever as `color.glass.<name>` (owner Q806,
Q807 A), each a palette color or a semantic role's palette color at an alpha, emitted as a palette alpha
step (`core.palette.<palette>-<step>-alpha.<n>`). Those roles and the alpha steps behind them exist only
for the brands that add them, so they're `brandDependent`: adding or removing one never moves
`CONTRACT_VERSION`. The reference brand adds `color.glass.card`; it and its two alpha steps are listed in
the baseline's `brandDependent`, and `token-contract --check` reads level `none`. A component that binds a
brand glass role binds a name only that brand emits, so an engine def binds `glass.surface` or nothing.
`test.ts` holds the guaranteed set's glass group to `color.glass.surface` alone.

#### Decided (2026-10-27, #3071): the opaque outline hover fill is brand-dependent

`outlineInteraction: opaque-fill` (owner Q824 A, the proposal's option B) adds an opaque hover and pressed fill
for outline and text controls, `color.interactive.<color>.hover-fill.{hover,pressed}` and the
`color.inverse.interactive.<color>.hover-fill.*` twins, beside the wash, which stays emitted for the controls that
keep it. The family exists only for a brand that sets the method, so it is `brandDependent`: setting or unsetting
it never moves `CONTRACT_VERSION`. The reference brand sets it; its twelve paths are listed in the baseline's
`brandDependent`, and `token-contract --check` reads level `none`. The method also moves VALUES on existing paths,
which docs/30 does not version: the outline label and icon (`interactive.<color>.{text,icon}.{hover,pressed}`) are
clamped along their own ramp where they miss their floor on the fill. An engine def binds the outline overlay ref;
`applyOutlineInteraction` rebinds it on Button, Icon button and Flush icon button only, so no def binds a
`hover-fill` name directly. `test.ts` ("#3071 (E)") holds the guaranteed set free of the family.

#### Decided (2026-12-08, #5185): `statusSubtleInks` removes the subtle inks, and they are brand-dependent (slice B)

The same shape as `outlineInteraction` and `typography.displayCeiling` above: a lever whose off setting removes paths.
The twenty exist only for a brand that sets `statusSubtleInks: true`, so setting or unsetting it never moves
`CONTRACT_VERSION` after 18.0.0. The reference brand sets it; its twenty paths are listed in the baseline's
`brandDependent`. No engine def binds a subtle ink, so no component changes with the input.

### The spacing tokens leave the size tier (14.0.0, the spacing model)

The owner's spacing model (`docs/28` §5.4, 2026-09-29) removes the shared size scale's spacing:
`size.{xs,sm,md,lg,xl}.{padding-x,padding-x-visual,padding-y,gap}`, 20 guaranteed paths, from DTCG, the
Figma `size` collection and every other emission. `size.*` keeps the heights and `size.md.min-height`. A
guaranteed removal with no replacement path, so MAJOR: `CONTRACT_VERSION` 13.2.0 → 14.0.0, accepted with
`token-contract.ts --accept` after the bump. The owner confirmed there are zero consumers. No
`DEPRECATIONS` entry: there is no one path to point at. The migration is to bind the `space.*` step the
component's spec names (a medium Button: `space.200` on the label side, `space.150` on the icon side,
`space.100` between), moved one step for a compact or spacious brand.

### Additions since 14.0.0 (MINOR)

Every bump after 14.0.0 has added guaranteed paths and removed or retyped none, so each is MINOR:

| `CONTRACT_VERSION` | PR | guaranteed paths added |
|---|---|---|
| 14.1.0 | #1885 (#1852) | `radius.{xl,2xl,3xl}`, the container rungs that follow the radius lever |
| 14.2.0 | #2059 (#2053) | `radius.hairline`, always emitted once the `radiusHairline` switch was retired |
| 14.3.0 | #2312 (#2266) | `type.body.xs.default` and `-link`, the 12px body rung |
| 14.4.0 | #2338 (#2322) | three `core.font.letter-spacing-role.*` roles and three `core.font.letter-spacing.*` steps |
| 14.5.0 | #2349 (#2324) | `type.label.{sm,md,lg}.emphasis-link` |
| 14.6.0 | #2528 | `type.label.{sm,md,lg}.default` and `-link`: labels always ship the default weight |
| 14.7.0 | #2590 (#2586) | `type.label.{sm,md,lg}.line-box` |
| 14.8.0 | #2791 (#2670) | `motion.duration.sweep`, `motion.duration-reduced.sweep` and the primitive `motion.duration-ms.1600`: the progress bar's indeterminate sweep |
| 14.9.0 | #2973 (#2971) | `container.min`, the 320px narrowest column Banner's width floor binds |
| 14.10.0 | #2792 (#2669) | `border-width.x-heavy`, the 6px track of the large Slider |
| 14.11.0 | #3019 (#2869) | `blur.glass` and `color.glass.surface`, the glass treatment's blur radius and translucent fill |
| 14.12.0 | #3049 | `color.foreground.raised`, the panel over the scrim that Dialog binds: the card surface unless the brand's `raisedSurface` says otherwise (white by default in light since #3103, a value change) |
| 14.13.0 | #3153 | `type.body.{xs,sm,md,lg}.line-box` and `control.size.{sm,md,lg}.label-inset`: an option row's control cell follows its label's own line box, and the label sets down where the control is taller |
| 14.14.0 | #3402 (#3346) | `color.interactive.{primary,neutral,destructive}.indicator.{rest,hover,pressed}` and their `color.inverse.interactive.*` twins: the selection mark |
| 14.15.0 | #3501 (#3475) | `type.caption.{md,lg}.line-box`, the caption twin of the label and body line boxes |

### Letter spacing becomes a number, and `container.fluid` leaves (15.0.0, #2434 with #2423)

Owner decision Q175 A (2026-11-11). The engine emitted two `dimension` tokens in units DTCG 2025.10
doesn't allow (the spec allows `px` and `rem`): the letter-spacing ladder in `em` and `container.fluid` as
`100%`. Stock native transforms read `-0.04em` as rem and wrote an absolute `-0.64`, which is right only
at a 16px font size.

- The 18 guaranteed `core.font.letter-spacing.*` steps and `core.font.letter-spacing-role.*` roles keep
  their names and change `$type` to `number`, a multiplier of the font size (`-0.04em` → `-0.04`). A
  retype is MAJOR. Each platform applies the multiplier itself (`packages/tokens/README.md`).
- `container.fluid` is removed with no replacement path. Full width is a layout's default, not a value to
  bind. No `DEPRECATIONS` entry: there is no one path to point at, the 14.0.0 precedent.

`CONTRACT_VERSION` 14.15.0 → 15.0.0, accepted with `token-contract.ts --accept` after the bump. The Figma
half of the decision (#2423, the same primitives as Figma number variables) moves no DTCG name, so it
lands without a second bump.

### Additions since 15.0.0 (MINOR)

| `CONTRACT_VERSION` | PR | guaranteed paths added |
|---|---|---|
| 15.1.0 | (#3408, Q-HT1 A) | `space.550`, the 44px step beside the half steps `space.150` and `space.250`: the hit-target floor a medium or large Button binds in code |
| 15.2.0 | #4332 (#2857, Q-MP7 option 3) | `motion.duration.{long,longer,longest}` and their `motion.duration-reduced.*` twins: the three long steps past `slower`, 900, 1100 and 1300ms at the standard tempo |
| 15.3.0 | (#4110, OD-A3 A) | `icon.size.2xl`, 64px: Avatar's x-large size, one on-grid step past the icon ladder's five control-paired steps |
| 15.4.0 | (#3510, Q-SP1 E) | `motion.spring-easing.{snappy,gentle,bouncy}` and `motion.spring-duration.{snappy,gentle,bouncy}`: each spring as CSS plays it, a `linear()` curve and its settle time |

### The contract and the token CSS (#3510)

The contract names the canonical tree's surface. The token CSS (`@prism3/tokens`) carries every guaranteed name
but the three `motion.spring.*` springs. Their damping and stiffness are physics no CSS property can run, so they
stay in the DTCG and JSON (`<brand>.tokens.json`) and in Figma, where a spring is native. CSS gets each spring as
`motion.spring-easing.<name>`, the spring sampled into a `linear()` curve, played over
`motion.spring-duration.<name>`, the time it takes to settle (owner decision Q-SP1 E). `packages/engine/spring.ts`
derives both, and states the sampling density, the settle threshold and the error bound `test.ts` holds the curve
to. `linearEasing` is a custom type, because DTCG has none for a `linear()` function, so the curves are not in the
conforming projection; the CSS build reads them from a CSS-only source (`packages/tokens/README.md`).

## Decided (2026-12-26): Prism3 hasn't shipped, so build the correct fix and protect no consumer it doesn't have

Owner decision. Prism3 has not shipped and has no real consumers: no coded components beyond a proof of concept, and
the design work that runs alongside it has not been handed off.

> **A breaking change costs nothing today. Recommend and build the correct fix now.** Don't choose a weaker design, add
> a compatibility step, keep a second copy of a component or deprecate a name only to protect consumers.

After Prism3 ships and has real consumers, their cost may weigh in more. Even then, Prism3 is a white-label template:
a team will more likely than not disconnect from the source at some point and run it as its own design system.

**The orchestrator's reading, not the owner's words.** The decision is about consumers and compatibility. It doesn't
permit an update to destroy hand-made work in a file silently, and the contract versions and change notes still record
what moved.

## Change classification

| change to the guaranteed set | level | why |
|---|---|---|
| a path is **removed** | MAJOR | a consumer reference resolves to nothing |
| a path's `$type` **changes** | MAJOR | same name, new meaning — breaks a consumer that did nothing |
| a path's **name is given to another step** (`REASSIGNED_PATHS`) | MAJOR | the old reference still resolves, to something else, with no error |
| a path is **added** | MINOR | a new name cannot break an existing reference |
| only `brandDependent` moved | none | says something changed about the corpus, not the promise |
| only values changed | none | that is the engine working — declare an engine bump in a change note (`fold.ts` assigns `ENGINE_VERSION`) |

### The motion preset tier, and the transitions leave (16.0.0, #2857)

Owner decisions Q-MS1 A and Q-MS8 A, and the clean break of 2026-11-24. The motion tokens are rebuilt as primitives →
roles → presets. The owner confirmed that nothing consumed the motion variables.

- The four guaranteed `motion.transition.*` composites are removed, with no replacement path: a preset composite times
  one kind of change, not one easing role. No `DEPRECATIONS` entry, the 14.0.0 precedent.
- `motion.duration-ms.50` is demoted to brand-dependent. Reduced motion is now `min(full, 100ms)` (Q-MP17 A), so the
  50ms floor every brand's reduced `normal` used to reach is gone.
- Added: each preset's `motion.preset.<name>.{duration,easing,delay,duration-reduced,transition}` (50 paths),
  `motion.delay.{show,min-show}`, `motion.distance.nudge`, `motion.spring.effects` with its `spring-duration` and
  `spring-easing`, and `motion.duration-ms.{100,400,500}`, now reached by every brand.

`CONTRACT_VERSION` 15.4.0 → 16.0.0, accepted with `token-contract.ts --accept` after the bump.

### Additions since 16.0.0 (MINOR)

| `CONTRACT_VERSION` | PR | guaranteed paths added |
|---|---|---|
| 16.1.0 | #4601 (#2857 phase 2, Q-PT3/4/7/13/14 A) | `motion.preset.{pop,press}` with their five slots each; each arriving preset's exit half (`fade`, `reveal`, `surface`, `settle`, `pop`), `motion.preset.<name>.exit.{duration,easing,delay,duration-reduced,transition}`; and `motion.delay.{hide,skip}`, 300ms at every tempo, with the `motion.duration-ms.300` primitive under them, brand-dependent until then. 38 paths |

### Code styles ship only for a brand that names a code face (17.0.0, #4806)

Owner decision, 2026-12-02 (option b on #4806): the code family is off by default, so no client developer receives a
typography family and text styles the brand never uses.

- An omitted `typography.families.code` now means what `code: null` meant: no `code` category. The brand ships no
  `core.font.family.code`, no `type.code.*` styles and no default mono face. A brand that names a code face ships all
  three, as before. Existing brands are included: the reference brand drops them, and the Prism3 template keeps its own
  because its input names `code: JetBrains Mono`.
- `minimal` now emits no code category, so two paths leave the guaranteed surface: `core.font.family.code` and the
  default face's primitive, `core.font.typeface.jetbrains-mono`. Both are demoted to `brandDependent`, not deleted:
  a brand that names that face still emits them. `type.code.*` was brand-dependent already (13.0.0, #1639).
- A demotion is a guaranteed removal with no migration, so MAJOR: `CONTRACT_VERSION` 16.1.0 → 17.0.0, accepted with
  `token-contract.ts --accept` after the bump. The 7.0.0 `DEPRECATIONS` entries pointing at the two paths stay: their
  targets still exist, conditionally, and the gate reports them as conditional migrations.
- The fallback for a brand with no code face is outside the token surface. The shadcn/ui and Tailwind themes omit
  `--font-mono`, so the consumer's own default applies (`OPTIONAL_FONT_ROWS` in `web-themes.ts`). The plugin's usage
  panels draw code spans in a system monospace that belongs to the plugin (`TOOL_MONO` in `apps/plugin/src/doc-block.ts`),
  never a token.

### Subtle inks are opt-in (18.0.0, #5185 slice B)

Owner decision, 2026-12-08 (#5185 slice B), with the input named `statusSubtleInks` on 2026-12-09: the muted status and
brand inks are off by default, so no client developer receives twenty colors no component reads.

- A new brand input, `statusSubtleInks`, emits the twenty: `color.text.<status>-subtle` and `color.icon.<status>-subtle`,
  and their `color.inverse.text|icon.<status>-subtle` forms (status: brand, success, warning, danger, info). Off, the
  default, the engine emits none of them in any output: DTCG, the Figma variables, the CSS, `.ai.json` and the MCP. On,
  the output is unchanged. The `color.foreground.<status>-subtle` tints are fills, not inks, are emitted either way, and
  stay guaranteed. The reference brand opts in, because its own Figma export carries all twenty.
- Every corpus member but the reference brand leaves it off, so the twenty leave the guaranteed surface (726 → 706)
  and are demoted to `brandDependent`, not deleted: a brand that sets the input still emits them. A demotion is a
  guaranteed removal with no migration, so MAJOR: `CONTRACT_VERSION` 17.0.0 → 18.0.0, accepted with
  `token-contract.ts --accept` after the bump.
- No `DEPRECATIONS` entry, the 14.0.0 precedent: there is no one path to point at, since what a consumer binds instead
  depends on what the ink was for. The 40 entries that point at the twenty (from 6.0.0, 8.0.0 and 9.0.0) stay: their
  targets still exist, conditionally, and the gate reports them as conditional migrations.
- The consumer migration is one of two. A brand that wants the muted inks sets `statusSubtleInks: true` and keeps every
  binding. A consumer of a brand that leaves them off binds the bold status ink, `text|icon.<status>`, where the
  color carries meaning, or `text.secondary` where it only needs to recede (`text.tertiary` until #6693 removed it). An override aimed at a subtle ink while the
  input is off is refused rather than dropped, so a brand cannot lose one without a word.

### Additions since 18.0.0 (MINOR)

| `CONTRACT_VERSION` | PR | guaranteed paths added |
|---|---|---|
| 18.1.0 | #5196 (owner decision 2026-12-19, family A, one name) | `color.track.fill`, the control track: the slider rail's fill in a new `track` group built like `field`, 3:1 on every `background.*` step and under the neutral selection ink at rest. 1 path |
| 18.2.0 | #5564 (owner decisions D3 and the name, 2026-12-21) | `color.field.caret` and `color.inverse.field.caret`, the text caret: `text.primary`'s value, scoped as a fill, gated on the field's own ground. 2 paths |
| 18.3.0 | #5637 (owner option B, 2026-12-21, and the name, 2026-12-22) | `color.border.transparent`, the transparent border: alpha 0 in every mode, the width of a border on a box that draws none in one variant or state. No inverse twin. 1 path |

### The icon size scale is renamed (19.0.0, #4017)

Owner decision 2026-12-22. **Breaking:** `icon.size.xs` was 16px and is now 18px. The 16px step is `icon.size.2xs`.

- **What a code consumer does:** replace every `icon.size.xs` with `icon.size.2xs` (in CSS, `--<root>-icon-size-xs` with
  `--<root>-icon-size-2xs`) to keep 16px. A reference left as it is still resolves and draws 2px larger. `sm` (20), `md`
  (24), `lg` (32), `xl` (40) and `2xl` (64) don't change. Icon's and Spinner's `size` move the same way: `x-small` becomes
  `2x-small`.
- **Why the names gate can't see it alone:** both paths are live, so a comparison of names reads one added path, a MINOR.
  `DEPRECATIONS` can't record it either, because an entry there says its path is gone. `REASSIGNED_PATHS` in `version.ts`
  records it instead, the baseline carries it as `reassigned`, and an entry the baseline lacks classifies MAJOR.
- **In Figma nothing changes size.** `rename-map.ts` renames the file's own `icon/size/xs` to `icon/size/2xs` and keeps its
  id, then a new `xs` is created at 18px. The two share a name across versions, so the value decides which one a file
  holds: at 18px it is the new one and is left alone. `docs/44` §11 has the cases.

### The tertiary text color is removed (#6693)

Owner decision Q-VB4 C, 2026-12-26 (`docs/06`). **Breaking**, declared in the PR's change note, so the next fold assigns the
number.

- `color.text.tertiary` and `color.inverse.text.tertiary` leave the guaranteed surface (715 → 713), from every output.
  `color.icon.tertiary` and its inverse twin stay.
- **No `DEPRECATIONS` entry**, since nothing takes their place: body text takes `text.secondary`, which is a different color.
  The four older entries that pointed at the two names go too. Each named a spelling retired by 9.0.0 or earlier, and the
  gate refuses an entry whose target is gone.
- **In a Figma file that still holds the two variables, nothing is deleted or unbound by an update.** Update file leaves
  both, with their last colors, and every layer keeps its binding. Its result counts them among the variables the brand no
  longer writes. In a file with two brands it also keeps the hidden per-brand variables behind them, and says so. Clean up lists
  the two, unticked, and removes them only if a person ticks them and confirms; a layer still
  using one is unbound then, which Clean up's line says beforehand.

### Decided (2026-12-27, #4165): a link's resting state is `rest`, as every other state family names it

**Breaking**, declared in the PR's change note, so the next fold assigns the number.

- `color.text.link.default`, `color.icon.link.default` and their two `color.inverse.*` twins are renamed `….link.rest`, the
  name every other state family gives its resting state. Four names go and four arrive (713 either way). No color changes.
- **No alias.** The old names leave every output. The four `DEPRECATIONS` entries are a record, and what `rename-map.ts` reads.
  The eight older entries that pointed at a `….link.default` point at its `….link.rest`.
- **In a Figma file, an update renames the variables in place**, with their ids, so a layer bound to one stays bound. The hidden
  per-brand variables of a two-brand file are no contract path, so `link-rest-brand-twins-4165` in
  `materialization-renames.ts` renames those.
- **A saved brand with its own resting link color** is repaired as it opens (`stored-brand.ts`): left alone, the color would
  draw nothing and the next update would change it. A brand someone brings in is refused on the old name.

## Deprecations

`DEPRECATIONS` in `version.ts` maps a retired path to its replacement and the `CONTRACT_VERSION`
that retired it. **It is not empty** — the guaranteed surface has been renamed before: #531
(`CONTRACT_VERSION` 2.0.0) renamed `motion.easing.{enter,exit,emphasized}` to
`motion.easing.{decelerate,accelerate,expressive}`, and those three renames were the table's first three
entries. It has grown with every MAJOR that renamed paths since: at `CONTRACT_VERSION` 14.7.0 it holds
682 entries, from nine MAJOR bumps (2.0.0 through 10.0.0).

It exists because without it MAJOR is a dead end: a consumer learns their build broke but not
what to write instead. With it, a removal ships its own migration, mechanically appliable by a
codemod or an agent. A deprecated removal still classifies MAJOR — it *is* a break for anyone who
has not migrated — it is merely a break that carries its own fix.

The gate refuses a `replacedBy` that is not in the *live* guaranteed set, so an entry cannot rot
into a pointer at nothing. That failure mode is what makes most deprecation tables worse than none.

## The gate, and the one rule that makes it work

```
npx tsx packages/engine/token-contract.ts --check     # fail (exit 1) if the surface moved
npx tsx packages/engine/token-contract.ts --accept    # rewrite the baseline, and print the class to declare
```

`--check` runs in CI and in the pre-push sequence. `--accept` records the surface at the number the last
fold set, and prints the class the PR's change note owes. `lint-contract-version.ts` then holds the note to
the change, so the class is enforced rather than remembered, and a class that is too low (additive for a
breaking change) is rejected just as firmly as none at all.

Both modes also compare the **numbers**, not only the paths (#1768). `CONTRACT_VERSION` must never sit
below the baseline's `contractVersion`: the baseline only records a version an `--accept` saw, so a
lower constant is a revert, a merge resolution or a hand edit, and a consumer pinned to the higher
number would read a lower one for the same surface. `--check` fails that by name and `--accept`
refuses it. The same arm fails a constant raised **above** the baseline when no guaranteed path moved:
a bump with nothing to record, which `--accept` already refused while `--check` reported "unchanged".

**An over-bump over a real change is not flagged.** `breaking` declared for an added path passes: the
rule is "at least the class the diff requires", and an
over-bump costs a consumer a needless review, never a silent miss. Tightening that to "exactly" is a
policy change for this document, not a gate edit.

**The baseline must never become a `regen.ts` artifact.** `regen` rewrites every generated file and
`regen --check` proves the committed copies match. Run that way, deleting a token would rewrite the
baseline to agree with the deletion, and *both* gates would go green. #281's lesson was **no gate
reads the committed artifact**; this is the next one along:

> **A gate allowed to rewrite what it reads has no memory, and a baseline without memory is just a
> second copy of the output.**

`--accept` is therefore a separate, deliberate act, and the only thing that ever writes that file.

**The baseline records no `ENGINE_VERSION` (#1807).** It used to carry an `engineVersion` field,
stamped from the constant. The field recorded nothing the contract promises, and its only effect was
to fail `--check` with "informational fields only" on every engine bump. So every bumping PR ran an
`--accept` that recorded no contract change, and rewrote the line next to `contractVersion`, where any
two such PRs conflicted. An engine bump now leaves the baseline alone and needs no `--accept`.
`--check` refuses a baseline that still carries the field, by name, and `--accept` writes it without
one. `lint-component-surface.ts` keeps its own baseline free of the field for the same reason.

One consequence worth knowing about: the US-English gate imports its scope from `regen.ts`, so
keeping this artifact out of regen also kept it out of that gate. It is named explicitly in
`lint-us-english.ts` to close the hole. **Anything else deliberately excluded from regen needs the
same line** — the exemption and the blind spot arrive together.

## Release notes, one per engine version (#2650, owner decision Q308.1 A)

Each fold writes `docs/public/releases/<version>.md` and `.json`, and the version's entry in `index.md`
and `index.json` beside them. `packages/engine/release-notes.ts` generates them; nobody types them. The
diff runs from the commit that set the previous version to the fold's own tree, over five committed
records: the Figma sets and their variant properties (`schema/component-axes.json`), each set's surface
digest (`schema/component-surface.json`), the coded components and their props
(`out/components/components.ai.json`), the guaranteed token names (`schema/token-contract.json`), and the files
the engine writes for a consumer (`schema/payload-manifest.json`).
Where a token's name was given to another step, each component's definition says which values read it.
`COMPONENT_RENAMES` says which disappearance is a rename. The folded change notes follow verbatim, under
"In detail".

A set that builds differently reads as the sentence its change note wrote for readers, when it wrote one (#2875,
owner decision Q479.4 B; `packages/engine/changes/README.md`, "The reader summary"). The records still decide which
sets changed and how each is classed; the sentence only says what the change looks like.

The classification widens the table above from tokens to every name a reader can hold:

| change | class | why |
|---|---|---|
| a set, variant property or value; a coded component, prop or prop value; a guaranteed token is **removed**, **renamed** or **retyped** | breaking | a reference to the old name stops resolving |
| a prop's **default** moves, a component means something else when a prop is **left out**, a token's name is **given to another step**, a prop's value that reads that token (#6644), or a file is **no longer written** (#6620) | breaking | nothing says so: the old reference still resolves, to something else, or the file isn't there |
| a prop is **added as required**, or stays and **becomes required** (#6620) | breaking | code that was right without it no longer is |
| one of those names is **added**, and nothing has to use it | new | nothing that already resolves changes |
| a set **builds differently** under names that all stay | fix | the names hold; how it is drawn moves |

A set or a coded component renamed whole (`kind: 'def'` in `COMPONENT_RENAMES`) is one line, "is now called", and its new
name is not also listed as added. What changed on it besides the name is listed under the new name. A default that is only
respelled in the records (`"99"` to `99`) is not listed.

A rename is breaking even where the plugin's Update renames members in place, because a name in code or
in an agent's notes does not move with it. A deprecated token removal stays breaking, as above, and its
line names the replacement. `brandDependent` tokens are left out, as the contract leaves them out.

`lint-release-notes.ts` re-derives every release from git with its own code and fails by name on a
breaking change missing from the notes, a change claimed that the diff does not show, or an item
classified against this table. Releases start at 0.234.0, the oldest version with all five records on
both sides of its diff. The plugin's Update check shows the version's breaking and new Figma items for
the sets it would change, read from `index.json`.

## The component contract and the component schema (#1325, owner decision Q-CC1 A, 2026-11-18)

The words follow Nathan Curtis, *Component Contracts and Schemas*: a **component contract** is one
component's spec as data, and the **component schema** is the model a contract is written in. The two
are versioned apart, and apart from the token contract. Where both kinds appear, "contract" is always
qualified: a **component contract** or a **token contract**.

Why a third and fourth number, rather than folding components into `CONTRACT_VERSION` (#1325 Option 2):
a token consumer and a component consumer hold different names. One number for both would bump for a
token-only consumer on every component rename, and the other way round, and stop meaning anything to
either. It is the same argument that split `CONTRACT_VERSION` from `ENGINE_VERSION`, one layer over.
`ENGINE_VERSION` and `component-surface.json` still detect any change to the projection; they cannot
tell an added variant from a renamed one, and these two numbers can.

**What the component contract records**, per registered def: its id, `name` and `status`; each prop's
type, whether it is required, its default, its values, `deprecated`, and a slot prop's `anyOf`,
`minItems` and `maxItems`; the def's states; its variant axes and their values; and its slot parts.
For a def built as standalone components (the icons, the provider logos, the spinner) it also records
each component's name, `icon/status-warning`, because a placed instance and an import hold that name
(#5123, owner decision of 2026-12-07). A deprecated alias, while one exists, is recorded with the name it
resolves to. An enum prop's type is recorded as `enum`, because its values already carry the
API. Prose, tokens and geometry are not recorded: they are values, and values are not versioned.

**What the component schema records** is the shape of one published entry, read from
`schema/component-defs.schema.json` with its prose left out: types, consts, enum members, required
members, property names, refs and bounds. Its MAJOR.MINOR is that schema's `$id` and the published
`format` (`prism3-component-defs/<major>.<minor>`); the gate holds the three together.

| change to the component contract | level | why |
|---|---|---|
| a component, prop, prop value, state, variant axis, axis value, slot or standalone component is **removed or renamed** | MAJOR | a reference in a file or in code resolves to nothing |
| a deprecated alias is **removed**, or resolves to a different name | MAJOR | a name that still resolved stops resolving, or resolves to something else |
| a prop is **retyped**, becomes **required**, or is added as required | MAJOR | an instance that did nothing wrong is now invalid |
| a slot's `minItems` rises, or its `maxItems` falls or appears; an `anyOf` id is removed | MAJOR | content that was valid is not |
| a status moves back to `draft` | MAJOR | a promise is withdrawn |
| any of the above is **added**; a prop becomes optional; a prop is (un)deprecated; a slot bound loosens; a status moves forward | MINOR | nothing that already resolves changes |
| a prop's **default** moves | PATCH | the name holds, the value under it moves. Still recorded, so the gate names it. The release notes list it under Breaking (#6620): the number says whether a name still resolves, and the notes say what a reader has to check |

| change to the component schema | level |
|---|---|
| a shape fact is removed (a field, a required member, an enum member; a retype removes the old type) | MAJOR |
| shape facts are only added (an optional field, a required member, an enum member) | MINOR |
| prose only (`description`, `$comment`, `title`) | none |

**Every def is recorded, `draft` included.** #1325 floated "the component contract begins guaranteeing a
component once it leaves draft". Every def is `draft` today, so that reading would gate nothing. The
status is recorded instead, so a consumer sees what is still draft. Narrowing the promise to non-draft
defs is a policy change for this section.

**The gate** is the token contract's, with the same rule: a gate allowed to rewrite what it reads has no
memory.

```
npx tsx packages/engine/component-contract.ts --check     # fail (exit 1) if either surface moved
npx tsx packages/engine/component-contract.ts --accept    # rewrite the baseline, and print the class to declare
```

`schema/component-contract.json` is not a `regen.ts` artifact; `--accept` writes it. Both modes compare the
numbers too: a constant below the baseline, or above it with nothing to record, fails by name. The fold raises
`COMPONENT_CONTRACT_VERSION`, by the class the notes declare (#5976). A PR that changes the schema's shape
raises `COMPONENT_SCHEMA_VERSION` itself, and `--accept` refuses until it has.

**Stated limit.** Both sides of that number comparison live in the tree, so writing an old number back
into `version.ts` **and** the baseline after an `--accept` passes `--check`. `lint-contract-version.ts`
closes that hole by reading the merge base, for the token contract and for both component numbers (#3978).

**Renames** keep going through `component-renames.ts`, which migrates Figma instances in place. A rename
recorded there is still MAJOR here: a name in code or in an agent's notes does not move with it.

**A renamed name can stay as a deprecated alias for one major** (#5123). While it does, it resolves to its
successor with a warning and the contract records it, so the release that removes it is its own MAJOR. The icon
set's role rename kept its 23 old names this way, and #5131 removed them (owner decision, 2026-12-21). No alias
exists today.

A removed name is refused, never ignored: `REMOVED_ICON_NAMES` (`icon-set.ts`) pairs each of the 23 with its
successor, and a brand's icon map or a def that still uses one fails with a message naming it. The Figma
component is renamed in place, so a placed instance never needed the alias, and `component-renames.ts` keeps
those entries for files that still hold the old names.

## What this does *not* cover

- **Values.** By design, per above.
- **Three typography sub-properties beyond DTCG §9.8** (owner decision A on #4128, 2026-11-20). A
  `type.*` style's `$value` carries the five sub-properties DTCG 2025.10 Format §9.8 defines, and up to
  three Prism3 extensions to it, each a literal string present only where it applies:
  - `fontStyle`: `"italic"`, on the italic styles;
  - `textDecoration`: `"underline"`, on the `*-link` styles;
  - `textCase`: `"uppercase"`, on the eyebrow styles (the engine also accepts `"lowercase"`; no brand
    emits it).

  They stay in `$value` rather than `$extensions`, because the conforming projection strips
  `$extensions` (#2552) and a moved key would not reach a consumer. A strict §9.8 reader may drop all
  three. The stock CSS `font` shorthand carries `fontStyle` today; `textDecoration` and `textCase` aren't
  in the shorthand. They are sub-values of a guaranteed name, not names, so adding, removing or changing
  one moves no `CONTRACT_VERSION`. The consumer-facing table is in `packages/tokens/README.md`.
- **The code-side prop API beyond the component contract.** `#1252` covers the FIGMA projection, which is
  what `figmaAnatomySet` computes, and since #1325 the component contract covers each def's prop names,
  types, defaults and values. What neither measures is how a code library renders those props; that
  waits for the code tier (#3408).
- **Figma property and layer names in the component contract.** A designer's override references a
  projected property or layer name. `component-surface.json` detects a move under `ENGINE_VERSION` and
  `component-renames.ts` migrates it, but the component contract does not classify it yet (#1325's open
  scope question, for the owner).
- **`brandDependent` paths.** Real tokens, but conditional on input; binding to one is the
  consumer's risk to take, and the file lists them so the risk is at least visible.
- **The `BrandInput` schema.** Versioned separately by `PERSIST_VERSION` in `persist-input.ts`,
  which guards a *stored* input blob against schema drift. Different contract, different consumer.
- **The MCP wire protocol.** Negotiated per-request against `PROTOCOL_VERSIONS` in `mcp.ts`, which
  is the protocol's own versioning, not ours.
