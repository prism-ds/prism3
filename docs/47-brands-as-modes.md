# 47 — Brands as modes

**Status:** decided by the owner; phases 2 and 3 of §3 are built, phase 5's engine side (the
brand layer in the Figma emission), and phase 6's writer (Apply Theme writes the layer, and the prism3 example is two brands, §4.5); the rest is
not. Of #5642's four decisions of 2026-12-21, §4.7, §4.8 and §4.6's engine side are built. On 2026-12-09 the owner set the multi-brand
model in Figma: a `brand` layer under today's collections (§2.16, §2.17), which replaces §2.2's color pairs and the
per-collection modes phase 2 first built. This is the design record for #4472: it holds the owner's decisions, the model
they set, the build plan, and the questions still open. The proposal the decisions answer
is #4472's comment of 2026-11-26 (7200650159); the decisions are the owner's comment of the same day
(7203991436). Read from `origin/main` at `a573ee8`.

---

## 1. What changes, in one paragraph

Today a file holds one brand. A second brand can only arrive by replacing the first (Apply Theme) or by
rebuilding it by hand in a custom mode copied from light or dark. After this work, a designer adds a second
brand from its design.md, and the file holds both: each brand's colors, typefaces, corners, shadows, density
and motion, in every appearance the file has on, every pair contrast-checked. In Figma a frame picks a brand
and an appearance, and every component on it follows without being rebound. A report names anything in the
design.md that the file can't hold per brand, and the value it kept instead.

This is the model `docs/11-multi-brand-vision.md` aimed at ("brand as a selectable axis alongside mode"), on
the foundation `docs/11` §1 describes: names are the contract, values are the fill. A brand is another column
of values over the same names.

**Numbering.** The owner's decision comment numbers the questions one higher than the proposal did, because it
puts the architecture choice first as Q1. This record uses the owner's numbering throughout.

## 2. The decisions

### 2.1 Decided (2026-11-25, #4472): brands as modes — a new mode can start from a design.md and take its colors, type, shape and motion

The issue first asked for a mode started from a design.md. The owner chose the wider option, B: one file can
hold several brands, and a new brand takes its colors, type, shape and motion from its design.md. The owner
accepted that this is bigger than the issue: type, shape and motion become per-brand where today they are one
per file, which reaches the token structure, the Figma variables, components, contrast checks and Studio. The
decision required a design proposal before any build; §2.2 to §2.10 are the owner's answers to it.

### 2.2 Decided (2026-11-26, #4472): a brand axis next to the appearance axis, with a new `brand` collection, and components not rebound

Owner Q1, A (the proposal's option B of its §3). The engine learns a **brand** axis beside the existing
appearance axis.

- **Type, shape and motion vary by brand.** **Color varies by brand × appearance**, because the engine picks
  each role's shade per brand by contrast, so color can't be split into a brand part and an appearance part.
- **Tokens:** the consumer handoff becomes `base` + a brand overlay (type, shape, motion) + a brand-and-appearance
  overlay (color). This is the cross-axis composition `packages/engine/emit-dtcg-overlay.ts`'s header already
  plans for; only the theme axis is built today. Token names don't change.
- **Figma (superseded on 2026-12-09 by §2.16 and §2.17):** `color` stays one collection whose modes are the brand-and-appearance pairs. The non-color families
  gain one new `brand` collection whose modes are the brands. The existing `radius`, `core` font, `motion` and
  other variables keep their names and alias into `brand`, so **components bind the same variables and are not
  rebound**. A designer sets two things on a frame: the brand, and the color mode.
- **Rejected:** a flat model where each pair is one custom mode (it copies each brand's type, shape and motion
  once per appearance, and they drift apart; consumer CSS can't set brand and theme separately), and separate
  collections per brand (a component binds one brand's collections, so switching brand would mean a rebind,
  which breaks one set of components for several brands, and `docs/46-never-detach.md`'s direction).

### 2.3 Decided (2026-11-26, #4472): each brand gets every appearance the file has on, high contrast included

Owner Q2, A. A second brand is not light only, and it does not pick its own appearances: it gets each
appearance the file has on, including the high-contrast ones. The full contrast check runs for every
brand-and-appearance pair.

### 2.4 Decided (2026-11-26, #4472): colors, type, corners, shadow, density and motion vary per brand; spacing and breakpoints stay shared

Owner Q3, A. The per-brand families are colors, type, corners (radius), shadow, density and motion. The spacing
scale and the breakpoints stay one per file, shared by every brand.

### 2.5 Decided (2026-11-26, #4472): component style choices stay one per file until each is brought to the owner

Owner Q4: decide later, setting by setting. Settings that change component variants rather than values
(control shape, field style and the like) stay **one per file, shared by every brand**. The build does not
choose a per-brand answer for any of them. Each one comes to the owner as its own question when the build
reaches it.

### 2.6 Decided (2026-11-26, #4472): a field a brand can't hold is imported anyway, the file's value is kept, and the report names it

Owner Q5, A. When a design.md carries a field the file can't hold per brand (the proposal's examples: type
scale, display ceiling, logo and marks), the import still goes ahead. The file keeps its own value for that
field, and the import report names each dropped field. The import is not refused, and per-brand support for
each such field is not a precondition for shipping.

### 2.7 Decided (2026-11-26, #4472): a collection named `brand` whose modes are brand names, and color modes named like "B · dark"

Owner Q6, A. Designers see a collection named `brand` in the variables panel, whose modes are the brands'
names. The color collection's modes name a brand and an appearance, like "B · dark". The color half is superseded by
§2.17: `color`'s modes stay the appearances, and the brand is picked on `brand` alone.

### 2.8 Decided (2026-11-26, #4472): Studio shows one brand at a time with a switcher

Owner Q7, for the MVP. Studio shows one brand at a time, with a switcher between them. The two-brand compare
view is a future state, logged in #4616.

### 2.9 Decided (2026-11-26, #4472): the file's original brand stays the default brand

Owner Q8, A. CSS `:root` and Figma's first mode carry the file's original brand. An added brand is never the
default.

### 2.10 Decided (2026-11-26, #4472): the contract version is settled by docs/30's policy when the build reaches it

The owner made the contract version a technical call, not a design one. When a phase changes what a consumer
can observe, `docs/30-versioning-and-compatibility.md` decides whether `CONTRACT_VERSION` moves. The proposal's
reading, for whoever reaches it: guaranteed token names don't change, the new brand ramps are brand-dependent,
and `data-brand` is an additive change to the shipped CSS. That is a reading, not a decision; the phase that
emits them applies the policy to what it actually emits.

### 2.11 Decided (2026-11-29, #4472): the default brand's modes keep today's names; only an added brand's modes carry its name

Owner, on §4 question A (comment 7251233031), A. In a file with two brands, the default brand's color modes stay
`light` and `dark` (and the rest of today's names), so a single-brand file stays byte-identical and gaining a brand
renames nothing. Only an added brand's modes carry the brand's name. The owner's note: a multi-brand system may later
want every mode named after its brand (`harbor-light`), so the naming rule lives in one place and that change stays
small. It lives in `brandModeName` (`packages/engine/brand-mode.ts`); the later change drops its default-brand branch.

### 2.12 Decided (2026-11-29, #4472): converting a custom mode used as a brand follows docs/44 §9.1, with new modes added beside it

Owner, on §4 question B (comment 7251233031), A. Conversion adds the brand's new modes beside the old custom mode and
never renames it in place. The old mode keeps its values and its frames until the designer moves them and Clean up
removes it, and the plugin names every move. This decision is about converting a mode the file already has. What
happens when a second brand's new modes would take a name the file already has is not part of it: that is §2.15.

### 2.13 Decided (2026-11-29, #4472): an added brand's modes are named `<brand>-<appearance>`

Owner, on §4 question C (PR #4696, comment 7256043709), A: `harbor-light` and `harbor-dark`. Under the brand layer
(§2.16) these are the engine's internal per-appearance modes of an added brand. They are not Figma mode names, since
`color`'s modes stay the appearances, and a consumer meets them only in a two-brand file's DTCG and in the older `data-theme` names of its CSS,
where `data-brand` (§3 step 8) is the way to pick a brand. The rule lives in `brandModeName`.

### 2.14 Decided (2026-11-29, #4472): an added brand may add new color and font primitives; its sizes, radius, spacing and motion come from the shared scales

Owner, on §4 question D and the clarification that followed (PR #4696, comments 7256180944 and 7256445983). An added
brand's palettes go into the file's existing primitives, never a collection of their own, named `<brand>-<palette>`
(`harbor-primary`) by default, which the person can rename at import. A name another color already holds is refused.
New color palettes and new font family and font weight tokens are allowed ("expected and fine"), not required. In Figma each font
family a brand uses is a `core` variable, `core/font/typeface/<name>`, and `brand` points at it (§4.7). New
dimension, radius, spacing and motion tokens are to be avoided: an added brand picks from the scales the file already
has, so the token set doesn't grow without limit. Status palettes are ideally shared, but more than one is allowed. The palette rule lives in
`brandPaletteName`. `test.ts` #4472 holds the shared scales over the example brands, motion durations included since
§4.3's snap.

### 2.15 Decided (2026-11-29, #4472): a re-import of the same brand updates it in place; a different brand whose names collide is refused

Owner, on §4 question E and its copy (PR #4696, comment 7256043709): E is B for a re-import of the same brand and A for
a different brand. A re-import updates the brand's modes and palettes in place: each keeps its name and its place, so
frames on them follow. A different brand whose mode or palette names the file already has is refused, the clash is
named, and nothing is renamed. The refusal reads as the copy-B draft: "the file already has a mode named
'harbor-light', the name harbor's light mode takes, so harbor is not added. Rename or remove that mode, then add harbor
again." The brand is recognized by its record (§2.16), not by its name.

**What somebody changed on the brand's modes stays (#6876; the owner is asked on its PR).** Updating in place reads two ways where a
page color, an override or a brand setting was changed in the file, and this decision settles neither, so the file's is kept. Each mode
records what its design.md last gave it (`customModes[].imported`). A setting that differs from the record was changed in the file: it
stays, and the add names it. Every other one takes the new design.md's value. A setting the engine refuses beside the new design.md
takes its value and is named too (`addBrand`, `packages/engine/brand-mode.ts`). With no record, as for a brand made in Studio, nothing says who set a
value, so each one the file has stays and is named, on that add and on every later one. Each one the design.md sets and the file's mode
lacks is taken, and named too (`brought`): somebody may have turned it off. The brand's own colors still change to match the design.md, and the add names them (Q-PG.3 A, #6781).

### 2.16 Decided (2026-12-09, #4472): a `brand` layer under today's collections, with one mode per brand, named after the brand

Owner, #4472 comments 7561990911 and 7562207972, settling the collection model left open on 2026-11-29 (§4 F, K).
Today's collections keep their names and bindings: `color`, `radius`, `motion`, type and the rest. A new `brand`
collection sits under them, with one mode per brand, and they alias into it, so one mode switch changes a frame's brand.
No component is rebound and no token name changes. Primitives stay one shared set and are never copied per brand
(§2.14). Each brand's mode is named after the brand, the default brand's included (`prism3`, not `default`). Its
variables are hidden from publishing with empty scopes (§2.18).

- **It appears automatically.** A single-brand file stays as it is today. Adding a second brand converts the file once
  and adds the layer. There is no user toggle.
- **An added brand can differ in everything** that §2.14 allows.
- **Mode limits.** Current plans allow many more modes than before: Enterprise 40 or more, Organization and Professional
  10 or more. The layer grows by one mode per brand, and `color` keeps its appearances.
- **Proven.** Mac JOB 137 (PR #4696, comment 7604938971) built a two-brand layer in a duplicate template. The alias
  chain, independent brand and color pickers, a text style's family and an effect style's color and blur all followed
  the brand switch. Its lessons for the plugin: write text styles with `setTextStyleIdAsync`, load each resolved cut
  before setting a style, and give a component's own family binding (the Button label's) its own brand twin.

The engine records which custom modes belong to an added brand in `customModes[].brand`, its slug. A brand's modes
each have a different base and hold the same non-color settings, because those are the brand's, not an appearance's.
The brand layer's mode name lives in `brandLayerModeName`, and a twin's path in `brandTwinName` (§4.1).

**Editing them (owner decision 2026-12-22, #5734, option B).** In the Studio and the plugin, a non-color setting edited
while an added brand is picked is written to all of that brand's modes at once. Color stays in the appearance edited.

### 2.17 Decided (2026-12-09, #4472): appearance stays a separate, file-wide axis on `color`; a brand starts from light, dark is generated, high contrast is always generated

Owner, #4472 comment 7561990911. Light, dark, hc-light and hc-dark stay on `color`, and the brand sits on the brand
layer, so a frame has two independent pickers. Appearances apply to the whole file: every brand has each appearance,
generated unless it is customized. A new brand starts from light, optionally as a copy of an existing brand's light.
Dark is generated from light and can be customized. High contrast is always generated and can't be customized.
Light-first stays the default. A dark-first example brand is a later idea. The Studio IA for brand building (the Brand
tab, possibly its own left-rail section) is a design item for later (#5231).

### 2.18 Decided (2026-12-11, #4472): the brand layer's variables are hidden from publishing, with empty scopes

Owner, PR #4696 comment 7609774991, confirming as the rule what JOB 137 set up (§2.16, its check 7). Every `brand/*`
variable is hidden from publishing and has no scopes, so it stays out of designers' pickers and out of a library
consumer's. Designers reach a brand through the `brand` collection's mode, never by binding a `brand/*` variable.

## 3. The build plan

From the proposal's §5, with the owner's answers applied. Each phase is one or two PRs off `main` that merge
on their own; none is based on another unmerged PR. **With no second brand declared, every artifact stays
byte-identical**, and each engine phase proves it with `regen --check` and `ref-legacy-regression`.

1. **Design record.** This page, its rows in `docs/42-current-decisions.md` and `packages/engine/schema/decisions-index.json`,
   and its entry in `REQUIRED_DECISION_DOCS` (`packages/engine/lint-decisions-index.ts`). Merged as #4673.
2. **design.md → mode.** A pure translator from a parsed design.md to today's per-mode fields (`brandColors`,
   `modePalettes`, `modeLevers`, `surfaces`), with a named list of dropped fields (§2.6). It delivers the issue's
   original ask on today's modes. Tested by a round trip, and by a test that every dropped field is named.
   **Built:** `addBrandAsModes` in `packages/engine/brand-mode.ts`. It adds the second brand as one custom mode per
   appearance a custom mode can hold (light and dark), and holds its primary, its colors that share a name with the
   file's, radius, density, tempo, easing roles, shadow, font families, weight roles, heading sizes, surfaces, and
   its light and dark `overrides` and `modeAnchors` (each override's palette swapped as the mode swaps it).
   Everything else comes back named, with the value the file kept. That includes a field the file sets and the
   design.md leaves at the default, such as the file's `outlineInteraction`: the new modes take the file's value, so
   it is named (§2.6), and marked `unset`: a report lists only what the design.md set (`droppedSet`). Its gate is `test.ts` #4472: the round trip against the second brand compiled on its own,
   over all six ordered pairs of the example brands, and a probe that removes each schema field in turn, from the
   design.md and from the file. Since phase 3 it holds the second brand's grays and status colors too.
   **Reworked onto the brand layer (2026-12-11).** The translator stamps each added mode with the brand's record
   (`customModes[].brand`, §2.16), and a re-import of the same brand updates it in place (§2.15). Compiling its output
   still emits the added brand's modes into each collection whose values it changes (`color`, `core` fonts, `motion`,
   and `radius` for aurora), as the owner's JOB 106 note found. The brand-layer emission replaces that (step 5). Nothing
   calls the translator before then.
3. **Close the per-brand gaps.** Neutral and status palette swaps (today only `primary` and `brandColors` swap
   per mode) and high contrast per brand (§2.3). The other §2.4 families already vary per mode through
   `modeLevers`; this phase checks each one reaches every surface and fills any gap it finds.
   **High contrast, built (2026-12-22, Q-HC1 A).** `brandTheme` adds each brand's `<brand>-hc-light` and
   `<brand>-hc-dark` (`brandHighContrastModes` in `packages/engine/brand-mode.ts`), one per high-contrast mode the file has
   on. They are generated on every resolve and never stored: a saved file needs no edit, and no per-mode setting may name
   one. Each takes its brand's palettes and non-color settings, high contrast's own bars, and its brand's own light or dark
   page. HC light comes from the brand's light and HC dark from its dark; a brand with no dark gets HC dark from its light.
   Since #5642 that brand's dark is generated too, where the file has Dark on (§4.6).
   As in the file's own high contrast, a brand's color overrides and anchors in light and dark don't reach it. A name the
   file already holds is refused. In Figma every hc-light and hc-dark color role but a tinted wash aliases
   `brand/hc-light/color/…` or `brand/hc-dark/color/…`, whether or not a brand differs, so a color edit never creates or
   deletes variables. `shadow-hc-dark/*` binds its own twins, `brand/hc-dark/shadow/…`, never dark's: a file's dark can set a
   shadow HC dark does not take. HC light uses light's shadows, as the file does. In Prism3 with Brand B the collection goes
   from 568 variables to 1,100. A third or fourth brand adds none for high contrast. Studio marks a brand's high contrast as
   derived, and the plugin's color override check refuses an edit to one. Gates: `test.ts` #4472 arms (c), (i) and j1 to
   j8, `test-write-brand.ts` arms A and H, `test-verdict-count.ts`, and `test-agent-link.ts`.
   **A brand's own grays and status colors, built (2026-12-22, Q-HC1 A).** `addBrandAsModes` brings a brand's grays in as
   `<brand>-neutral` when any shade differs from the file's, and a status color as `<brand>-<status>` only when its
   design.md sets it and a shade differs. Each is 20 variables in `core`, so at most 100 per brand, and the brand's modes
   swap it in through `modePalettes`, high contrast included. A status color it leaves out is the file's, and the import
   report names it (`status.danger`) where the two brands' would differ. One whose role either brand points at another
   palette is named too, not added. The stored color carries `brandColors[].ramp`, what it stands in for, so the ramp is
   built as the brand's own file builds it: a gray from hue and chroma, or pinned (`pinned-neutral`), a status from hue
   and chroma. Grays that follow the primary are stored as the hue they follow. Only an added brand's mode may swap
   `neutral` or a status, and only for a color marked to stand in for it. The brand's page and tiers sit on its own grays,
   and its shadow takes the tint those grays give it, unless its design.md sets one; grays with no hue can't say so in a
   mode, so there the shadow keeps the file's tint and the report names it. The Studio's pickers read the palettes the
   mode shown uses. A brand added before this keeps the file's grays until its design.md is added again. Gates: `test.ts`
   #4472 arms (b), (c) and k1 to k7, `test-write-brand.ts` arm M, and `test-fills-input.ts`.
   **A saved custom mode on one of those names (2026-12-22, Q-HC2 A).** It is renamed as the file opens, to the name with
   `-2` (or the next free number), its settings with it, and a note says so (`renameClashingModes`,
   `packages/engine/mode-clash.ts`). Update file renames the Figma mode and its shadow styles in place
   (`apps/plugin/src/rename-modes.ts`). A design.md with such a name is still refused, and Studio doesn't let one be typed.
4. **Engine brand axis.** Resolution stays on the per-mode machinery: an added brand is resolved as one internal mode
   per appearance, grouped by its record (§2.16), so contrast, palette swaps and levers are reused. For DTCG, overlays
   per axis with a composition gate (`base` + brand overlay + appearance overlay equals a direct resolve) arrive with
   phase 8's consumers.
5. **Figma emission (rewritten 2026-12-09).** The `brand` collection, one mode per brand (§2.16). Every value a brand
   changes moves into it, and the original variable aliases it: color per appearance, radius, families, weights, motion,
   heading sizes in `type-sets`, and a shadow's color and blur, which the effect styles bind. `color` keeps its
   appearance modes (§2.17). A component's own family binding gets its own twin. A mode-count report. Heading sizes
   here means `modeLevers.typeSizes`, a size per heading rung, which a mode can hold. It is not
   `typography.typeScale`, which moves which rungs exist and so stays one per file: that is the "type scale" §2.6
   lists as a field a brand can't hold. Unblocked by §4.1 and §4.2.
   **Built, engine side (2026-12-11):** `applyBrandLayer` in `packages/engine/emit-figma-brand.ts`, run by `figmaArtifacts`.
   With a `customModes[].brand` record, the added brand's internal modes leave every collection, and a `brand` collection
   holds one mode per brand, the file's own first. In `color`, every light and dark role except a tinted wash aliases its
   twin, and since step 3 every hc-light and hc-dark role too; wireframe is unchanged, and every custom mode has an owner since §4.6. In `core` fonts, `radius` and
   `motion`, a row aliases its twin when a brand's value differs from the file's, and every `core/font/family/*` row
   always does (§4.2), so every family a text style binds, and through it each component's, follows the brand. Every twin
   is hidden from publishing with no scopes and no code syntax (§2.18). The summary line counts the layer's modes and
   variables. With no record nothing changes: `regen --check` and `test.ts` #4472 hold every one-brand emission to its
   committed bytes. `test.ts` #4472's phase-5 arms hold the rest on prism3 + harbor and prism3 + aurora.
   **Shadows, built (#5278, 2026-12-13).** Effect styles have no modes, so each layer of every style in `shadow/*` (light)
   and `shadow-dark/*` (dark) binds its color and blur to two twins, `brand/<appearance>/shadow/<step>/<layer>/{color,blur}`
   (the layer counted from 1, in the style's effect order), each brand's mode holding that brand's own layer, as JOB 137
   check 6 proved in Figma. An added brand's `shadow-<internal mode>/*` set is no longer emitted, so no style name
   carries an internal mode. Every layer is twinned in a two-brand file, as every color role is. Only color and blur
   vary between brands (tint and softness); a brand whose layer differs in offset, spread or count is refused. The
   HC dark set (`shadow-hc-dark/*`) has its own twins since step 3. `applyBrandLayer` does the regrouping, given the
   effect styles beside the variable collections, and `figmaLayered` carries the result to the emission and to Apply
   Theme. A shadow twin is bound by its style and aliased by no variable, so the writer's orphan rule counts an effect
   style's binding as a use. Its gates: `test.ts` #5278 (each brand's twins against its shadow compiled on its own),
   `test-write-brand.ts` arm H, and `test:readback-parity`'s effect-style arm, which compares each layer's bindings as
   written, since no exporter reads a local binding.
   **Density, built (#5279, 2026-12-27).** A brand's own density moves its `size/*` and `control/*` rows through twins, as
   its radius does (§4.13). **Not carried:** per-brand heading sizes and text spacing, which Prism3 names instead. The plugin writer (step 6) is what puts the layer in a file.
6. **Plugin.** Add a brand from a design.md, or from a copy of a brand's light (§2.17). The one-time conversion when a
   second brand arrives: save a named version, create `brand` with the file's brand as its first mode, copy each value
   the layer carries, re-point the originals (their ids stay, so every binding holds), then add the new brand, and name
   every re-pointed variable in the report. A capacity preflight that counts brand modes. JOB 137's lessons
   (§2.16).
   **The conversion is not one-time only (#5281).** Every brand add, and every re-import (§2.15), can change which rows
   the layer carries, because the emission twins a non-color row only where some brand differs (step 5). A third brand
   that differs on a row the first two share moves that plain row into `brand`: the writer creates its twin and re-points
   the row. A re-import that makes a brand match the file again moves rows back out: the writer writes each row's own
   value over its twin alias, then removes the twin nothing reads any more, and names each removal. A twin some variable
   still aliases is kept and named, never removed.
   **Built, the writer (2026-12-11):** Apply Theme writes the layer (`apps/plugin/src/write-brand.ts`). Its plans come
   from the same regrouping the emission writes (`figmaLayered` in `packages/engine/write-plan.ts`), so the file and the
   committed emission agree, which `test:readback-parity` holds on the prism3 example with no exemption. The twins are
   written first, with their values and no aliases, so every row that aliases one finds it; their own aliases bind last,
   after motion, when every primitive exists; then the orphaned twins go. Because every executor finds by name and
   updates in place, applying a two-brand file to a one-brand one is the conversion: the rows keep their ids and are
   re-pointed. Apply Theme saves a named version before it writes, as every apply does. The capacity preflight refuses
   before any write: the plan's mode cap, which now counts the `brand` collection's modes and names it when it is the one
   over, and Figma's 5,000-variable cap per collection. JOB 137's lessons: each brand's family is crossed with the cut of
   every text style bound to it and loaded first; every family a text style or a component binds aliases its twin (step
   5); text styles were already set with `setTextStyleIdAsync` wherever the plugin sets one. The paste path writes the
   same layer (`runBrand`) after the same capacity check (`runCapacity`), and so does the CLI materialiser (`brand`, `brand-aliases`). The boot read-back reads the
   layer, so a two-brand file's aliases resolve and its declared modes leave out the internal ones. Its gate is
   `apps/plugin/test-write-brand.ts`: the conversion, a third brand moving a row in, a re-import moving rows out with the
   orphans removed and a still-bound twin kept, a component family following the brand, both capacity refusals, and the
   fonts.
   **Not yet:** Add a brand called ready for designers (§4.4: high contrast per brand is built, and its check in Figma is
   still to run). A brand is removed in Studio since §4.12.
7. **Studio.** The brand switcher (§2.8), Add a brand, and contrast per pair.
8. **Consumers and MCP.** `data-brand` CSS, shadcn and Tailwind per brand, `theme_brand` taking brands, contrast
   failures keyed by brand and appearance.
   **`data-brand` in the token CSS, built (2026-12-23).** `@prism3/tokens`, `cli.ts --css` and `export_theme`'s `css` answer
   `data-brand="<brand>"` beside `data-theme="light|dark|hc-light|hc-dark"`, each on any element at any depth. An element
   takes its nearest brand in its nearest mode. A brand's name is its mode in Figma's `brand` (§2.16), and the token names
   don't change. With no `data-theme` above it a brand follows the OS.
   - **How.** "Nearest" can't be said with descendant selectors, so each brand and mode has one `@scope` rule
     (`brandSelectors`, `packages/tokens/sd.ship.mjs`). It holds only the names that can differ between the file's brands and
     modes (`buildBrandScope`), 286 of Prism3's 940, since every other is inherited. Prism3's CSS goes from 165 KB to
     179 KB gzipped.
   - **Compatibility.** Every rule and selector from before is unchanged, so `data-theme="brand-b-dark"` still works, and is
     what a browser without `@scope` falls back on. A file with one brand ships the same bytes. No guaranteed name moves, so
     `CONTRACT_VERSION` stays (§2.10).
   - **The engine says which mode is whose** in the canonical tree (`$extensions.prism3.brands`), so whatever holds the tree
     can write CSS per brand.
   - **A brand without one of the file's modes** shows its light there. Only a mode started from dark in a file with Dark off
     makes one (§4.6).
   - Gates: `lint-brand-css.ts` nests both attributes in Chromium and compares each element with its nearest pair and with
     the Figma emission; `check-package.mjs` [BRAND] holds each rule to the engine's tree.
   **shadcn, Tailwind and the MCP, built (2026-12-23).** The shadcn/ui and Tailwind themes answer the same `data-brand`, on any
   element, beside shadcn's `.dark` (`brandRules`, `packages/engine/web-themes.ts`). They set only what differs. A radius,
   font or easing two brands don't share is read from `--<key>-value`, as shadows are (#4309), because Tailwind writes a
   literal into each utility. Light inside dark stays out, as in stock shadcn, and so does high contrast, which those
   themes don't carry (§4.10). A file with one brand ships the same bytes.
   `theme_brand` and `export_theme` take `brands`, a list added to `brand` by `addBrandAsModes`. The result lists every brand
   with its modes and what the file kept, and each contrast failure carries `brand` and `appearance` (§4.11).
   A call with one brand returns what it did.
   Gates: `lint-brand-css.ts` [THEME] compiles both themes in stock Tailwind and compares each nested element with the token
   CSS; `lint-shadcn-contrast.ts` measures Brand B; `test.ts` #4472 MCP brands (a) to (e).
9. **Guides and skills.** `prism3-theme`, `prism3-build-ui`, and a public guide.

The proposal's risks and its gates per phase are in #4472's comment 7200650159 and not restated here: the color
collection's growth (brands × appearances, high contrast included), Figma's per-plan mode limits, and the proof that
the alias layer round-trips.

The proposal's §2 survey of what exists today (custom modes, `modePalettes`, `modeLevers`, the per-mode
non-color collections, the shadow style sets, the plugin's capacity preflight) is the starting point for
phases 3 to 6, and is not restated here: it describes code that moves, and a copy here would go stale.

## 4. The brand-layer questions

Questions A and B were answered on 2026-11-29 and are now §2.11 and §2.12. C, D and E were answered the same day and
are §2.13, §2.14 and §2.15. F, one brand switch or several, and the collection model after it were answered on
2026-12-09: one switch, on the brand layer (§2.16), with appearance on its own picker (§2.17).

The brand-layer rework raised five more (Q-BL1 to Q-BL5, PR #4696 comment 7605063334). The owner answered all five on
2026-12-11 (comment 7609774991), each with the recommended option, A.

#5642 raised four more, on how `core` can still gain a second mode (investigation comment 7925145969). The owner answered
all four on 2026-12-21 (comment 7926329647), each A: §4.6 to §4.9. None was built when they were recorded. Q-AM1, what
Studio's Add custom mode becomes, was answered on 2026-12-23: §4.12.

### 4.1 Decided (2026-12-11, #4472): the variable paths inside `brand` put appearance first, then mirror the variable they feed

Q-BL1 A, JOB 137's form: color under its appearance, `brand/light/color/text/primary`, and every other variable at the
path of the one it feeds, `brand/radius/md`. The rule lives in one function, `brandTwinName` in
`packages/engine/emit-figma-brand.ts`. A twin keeps the brand root every variable name starts with
(`pds3/brand/light/color/text/primary`), the convention `emit-figma.ts`'s header states.

### 4.2 Decided (2026-12-11, #4472): `brand` holds each brand's font family name, and `core/font/family/*` aliases it

Q-BL2 A. No new `core` family variable per brand: the existing `core/font/family/<category>` aliases
its `brand/*` twin, named by §4.1's path rule, whose value in each brand's mode is that brand's family name.

**Changed in part (2026-12-21, #5642): §4.7 replaces "no new `core` family variable" and the family name held as text in
`brand`.** `core/font/family/<category>` still aliases its `brand/*` twin. The twin aliases that brand's
`core/font/typeface/<name>`.

### 4.3 Decided (2026-12-11, #4472): an added brand's durations snap to the nearest step the file already has, and the import report names each snap

Q-BL3 A. A brand's durations at its own tempo take the nearest `motion.duration-ms` step the file already emits, the
shorter on a tie, so adding a brand adds no duration variable (§2.14). Two of a brand's durations can land on one
step: relaxed harbor's 1040ms `slower` and 1170ms `long` both become prism3's 1100ms. `brandTheme` snaps every
added mode, since each is a brand's (§4.6). Dark's own tempo keeps its exact ramp. The translator's
`snapped` names each one, by token, from and to.

### 4.4 Decided (2026-12-11, #4472): designers don't get Add a brand until each brand's high contrast is generated

Q-BL4 A. The plugin's Add a brand ships after phase 3 generates high contrast per brand, so no brand ever shows the
default brand's high-contrast colors.
**High contrast per brand is built (§3 step 3).** One check in Figma remains before Add a brand is called ready: switch
brand in HC light and HC dark on a duplicate file, and look at a component, a text style and an HC dark shadow.

### 4.5 Decided (2026-12-11, #4472): the prism3 example becomes a real two-brand file, with `brand-b` as a brand in the layer

Q-BL5 A. When the brand-layer emission lands, the prism3 example's `brand-b` demo moves from a custom mode to a brand
in the layer. Files that already hold a `brand-b` mode keep it (§2.12).
**Offered for removal (2026-12-14, #5356, owner decision A).** After a conversion, Apply Theme's run log names each old
per-collection brand mode (`brand-b` on `color` and `core`, or a brand's `<brand>-light` and `<brand>-dark`) and offers
Clean up, which lists it with the other stale modes. Nothing is removed silently. A mode a layer still pins is kept and
named with the layers, before and after the removal, so no layer loses its pin.
**Applied (2026-12-11), in the plugin-writer PR** (Q-BL5-S A, #4472 comment 7616354483): Brand B's modes carry the record
`brand: brand-b`, one per appearance, named `brand-b-light` and `brand-b-dark` (§2.13). Its light is byte for byte the old
`brand-b` mode; its dark is generated from dark (§2.17). In Figma it is the `brand` collection's second mode, and the old
`brand-b` color mode and `core` font mode are gone from the emission. A file already holding them keeps them: Apply Theme
leaves a mode it does not plan as it is.

### 4.6 Decided (2026-12-21, #5642): every added mode is a brand

#5642 Q1 A. A custom mode with no `customModes[].brand` record is to be treated as its own brand, named after the mode,
and Studio's Add custom mode becomes adding a brand, the engine change first. So an added mode never gives `core` a mode of its own.

**Built, engine side (#5642 PR 5, 2026-12-22).** `modesAsBrands` (`packages/engine/brand-mode.ts`) gives a mode with no record
its own on every resolve, and nothing is stored, so a saved file needs no edit. The mode keeps its name, so its tokens and
its `[data-theme]` selector do too. What the code does with it:

- **Its missing appearances are generated** (`generatedBrandModes`), each one the file has on (§2.3, §2.17): dark for a mode
  started from light, light for one started from dark, and high contrast. A generated dark takes the brand's palettes, type,
  corners, motion and shadow on Dark's default page. Overrides and surfaces set in the brand's light don't reach it. It is
  read-only, as high contrast is, until Studio adds brands rather than modes. A brand recorded with one appearance gets the
  other the same way.
- **Its brand is named after the mode,** as a slug (`a--b` is `a-b`). Where the file's own brand or a recorded one has the name,
  the mode's takes the next number (`harbor-2`), and the theme's notes say so. A generated mode's name steps aside the same
  way (`promo-dark-2`), so no file that compiled before is refused. A recorded brand's high contrast keeps its name (Q-HC2).
- **No input gives `core` a second mode.** `test.ts` 5642-1 tries each way one could, and fails by name.
- **A mode started from dark in a file with Dark off** is in the token files and not in Figma, which has no Dark to show it in.
  The theme's notes say so. In a file an earlier version wrote, its `brand` mode is the generated light, and the old modes are
  the only copy of its dark colors in the file: Clean up does not offer them, and no run-log line says `brand` holds them.
- **Adding a brand a mode is already named as** is refused (`addBrandAsModes`), since the added brand would take that mode's
  place in `brand` and the frames set to it. Rename or remove the mode first. Whether to rename it instead is open (#5875).
- **An existing file.** The next Theme run adds the brand to `brand`, and in light it looks as the old mode did. The old modes on
  `color`, `core`, `radius` and `motion` keep their values for Clean up (§4.5, §4.9). Until that run Clean up does not offer
  them, since they are the file's only copy (`unmovedModesOf`, `apps/plugin/src/prune-figma.ts`). A mode renamed for Q-HC2 is
  still renamed in place, then left beside its brand like the others.

**Studio (#5642 PR 6):** Add custom mode is gone, and a brand is added as §4.12 says.

### 4.7 Decided (2026-12-21, #5642): a font family is a token in the one `core` set

#5642 Q2 A. Each font family is one hidden `core/font/typeface/<name>` variable, and the family variables and each
brand's values point at it, as the token files already do (`core.font.typeface.instrument-serif`). An added family is one
more variable in `core`, never a mode on it. This replaces the "no new `core` family variable" part of §4.2.

**Built in #5679.** Existing variables keep their ids. Two different font names that share a `<name>` are refused. That text
styles follow the longer alias chain still needs a check in Figma; #5679 carries the job.

### 4.8 Decided (2026-12-21, #5642): Figma uses Light's type in Dark, and the run log says so

#5642 Q3 A. Dark with its own family, weight or default italic adds no `dark` mode to `core`. Figma shows
Light's type in Dark, and Apply Theme's run log says so. Code keeps Dark's own type, so for such a brand Figma and code
differ, as they do for heading sizes and text spacing (§4.13).

**Built in #5677.** The Figma emission writes no `dark` mode on `core`. Since §4.6 no custom mode adds one either.

### 4.9 Decided (2026-12-21, #5642): an extra `core` mode in a file is never removed without a confirm, and the run log names every one

#5642 Q4 A. Apply Theme keeps every `core` mode the theme no longer writes. Its run log is to name each one and point to
Clean up, which removes one only on the designer's confirm and keeps one a layer still pins (§4.5, #5356, #5360). The owner
expects to rebuild the Prism3 template, which clears its extra modes there.

**Not built when recorded.** The run log named an old mode only where its name matched a brand in the file (#5356).

**Whose values an extra mode holds (#6782).** Theme fills an extra `core` mode only when the mode stamp shows an apply wrote it.
In any other, a person's values stay as they are, and Theme writes there only as it makes a variable, so nothing new reads as
blank. A mode found in a file with no stamp is listed under `modes:presumed` as well: Clean up offers it, and no write touches it.

The cost is Prism3's own modes in such a file, in any collection. One the theme stops writing and later writes again, such as a
`layout` breakpoint, steps aside as `lg-2`: layers set to it keep the old values and stop following the theme until they are set
to the new `lg`. Claiming it by name could destroy a person's values, so this is the safer guess. The run log says it was renamed,
and that Prism3 can't tell who made it. With the stamp in place, the mode is taken back.

### 4.10 Decided (2026-12-24, #4472): the shadcn theme keeps shadcn's own dark rule, so a light section inside a dark page stays out

Q-WB1 A. The shadcn/ui and Tailwind themes switch dark on shadcn's `.dark` alone. An element inside `.dark` can change brand
and can't go back to light, and neither theme carries high contrast. The token CSS does both (§3 step 8).

**Built in #6138.**

### 4.11 Decided (2026-12-24, #4472): the MCP takes a `brands` list beside `brand`

Q-WB2 A. `theme_brand` and `export_theme` take the added brands as `brands`. A call with one brand returns exactly what it did.

**Built in #6138.**

### 4.12 Decided (2026-12-23, #4472): Studio's custom modes list becomes "Brands in this file", one row per brand

Q-AM1 A (question 7968275930, answer 7982724425). Brand › Modes lists the brands: each has its name and Remove, which removes
the whole brand. The button is **Add a brand** and starts from a copy of the main brand's Light. "Start from" goes. The new
brand's dark is generated, and can then be edited, as Brand B's can.

**Built:** `apps/studio/src/state/file-brands.ts`. The choices the decision left open:

- **The main brand** is listed and has no Remove: every other brand stands on it.
- **A copy takes** its own copy of the main brand's primary and brand colors, named as an import names them (§2.14), and every
  per-mode setting Light holds. Without its own colors it could not be recolored without recoloring the main brand. It doesn't
  take Dark's settings, or another added brand's colors. Grays, status colors, type, corners, density, shadow and motion stay
  the file's until it sets its own.
- **Its dark is stored** as it is added, with the values the engine would generate, so it can be edited. A brand added while
  Dark is off gets its dark when Dark is turned on, and so does an imported one that has none.
- **An older custom mode** gets a row like any other. Its generated appearances stay read-only: nothing rewrites a saved file.
  It has no colors of its own, since nothing records that it brought any, so Remove and a rename leave the file's colors alone.
- **Remove always asks**, and **Undo remove** puts the brand back until the next edit or load, a reload of the web
  Studio included. It takes the brand's modes,
  settings and colors, and leaves a color something else in the file uses. Other unsaved edits stay. A limit: if the brand's page
  was moved onto a main brand color whose name starts with the brand's, that color counts as the brand's.
- **A rename** changes the brand's modes, settings and colors, so its names in code change. A name another brand, a mode or a
  generated mode has is refused, and the field says so. Names are stored as slugs, so a name's own capitals are not kept.
- **Reset puts a gradient that was turned off back on its own colors**, or on primary, and then says so. It takes a color only
  where the saved brand has it with the same name and the same value, so an order Studio didn't see (another window's save) can
  cost a gradient a color, and never gives it another one. The line's words are DRAFT.
- **In Figma** a rename made in the panel is followed: the brand's mode is renamed in place, so frames set to it stay on it
  (#5828, owner decision A, 2026-12-24, which supersedes `docs/44` §9.1 for an added mode). A brand removed and another added
  under its name are two: the old mode steps aside as `‹name›-2`. A rename the panel never saw, in a design.md opened there,
  still adds a brand and leaves the old mode. Update file's Theme row names each brand it adds or stops writing.
  With the last added brand gone, frames set to it show the main brand. With another left, they keep
  their colors and fonts, and lose the weights, corners, control heights and motion only that brand differed on. The run log names the mode it
  left, and Undo remove takes that mode again. Clean up keeps the mode while a layer pins it, and since this change
  the colors that mode shows. `test-write-brand.ts` arm P holds these against the file. No later update removes the mode, used or not:
  it goes only when a person ticks it in Clean up, which loads every page to look for layers on it, and says other files may
  use it when the collection is published, since Figma counts only this file's layers. `test-prune-main.ts` holds that.

### 4.13 Decided (2026-12-27, #5279): a mode's own density reaches Figma; its heading sizes and text spacing don't, and Prism3 says so

#5279 A. Density has a place in Figma: `size` and `control` are plain numbers, so each takes a mode, as `radius` does. Heading
sizes don't yet: `type-sets` already uses its modes for desktop and mobile, so they need a design first. Text spacing is a fixed
percent on each text style, which has no modes.

**Built.**

- **Dark with its own density** adds a `dark` mode to `size` and `control`. Switching a frame's `color` mode doesn't move it: the
  frame's `size` and `control` modes are set too, as `radius` works today.
- **An added brand's density** goes through its `brand` twins, so the frame's `brand` mode moves it.
- **Heights only** (`28` §5.4.3): a component's padding and gaps stay at the brand's density. An option row's label inset does
  move, since it is worked out from the control's height.
- **High contrast** adds no mode: it has no density of its own.
- **A mode with no density of its own** changes no file. Its other settings add nothing to `size` or `control`.
- **A mode a person made by hand** under a name Prism3 now writes, such as `dark` on `size`, steps aside as `dark-2` under its own
  id, in every collection Theme writes, `radius` included. The mode stamp tells the two apart. The run log names it.
- **Density taken off again** leaves the mode, at the heights it had, and the run log names it (§4.9's rule).
- **What stays behind is said** in three places: under the settings on Type, in Update file's run log, and in the guides. The
  words are DRAFT.

---

*Cross-refs: `11` (the multi-brand north star this realizes), `30` (§2.10's policy), `44` §9.1 (no mode
renames, §2.12), `46` (never detach, why components are not rebound), #4616 (the compare view).*
