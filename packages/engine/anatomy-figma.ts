/**
 * Prism3 engine — ANATOMY → FIGMA (the structural projection, #327).
 *
 * `materialise-to-figma.ts` does this for the TOKEN tier; this is its component-tier sibling and
 * deliberately copies its shape, because that shape is the thing that made the token round-trip
 * verifiable: a **pure plan builder** the test suite can assert against, plus a thin shell that
 * turns the plan into plugin JS. The plan is what gets gated; the paste is just transport.
 *
 * WHY A PROJECTION AND NOT A FORMAT. The neutral `anatomy` vocabulary is Shoelace-derived
 * (`::part()` + named slots) because that is a standard and the real customization surface a
 * WC/CMS consumer uses. Figma is one CONSUMER of that vocabulary, not its definition — the same
 * `$value` / `$extensions.figma` split the token tier already uses. Projecting here rather than
 * authoring Figma-shaped anatomy is what keeps the code outputs from inheriting Figma's limits.
 *
 * THE ASYMMETRY IS THE POINT. A plan is built for a specific (size, leading?, trailing?)
 * combination, because the horizontal padding is SLOT-AWARE: the side a visual sits against uses
 * `padding-x-visual` and the side a label sits against uses `padding-x` (#326, Material 3's
 * `with-leading-icon-leading-space`). A projection that ignored which slots are filled could not
 * express that, and would emit a button that reads loose on the icon side at every size.
 *
 * PURE. No disk, no Figma I/O — `figmaAnatomyPlan` is a function of the def alone, so the gate
 * runs it without a live file. Verification against what the engine actually emits is a separate,
 * also-pure step (`planBindingErrors`) that takes the emitted Figma variable names as a Set.
 */
import type { AxisKind, ComponentDef, LiteralEntry, LiteralFont, NestVariantWhen, NestVariantWhere, PartDef } from './component-schema';
import { axisKindOf, weightGroupsOf, densitySizeValues, densitySpacingKeys, visibleGapKeys, fillKey, gridColumnAxis, fillPaintKey, paintKeyPlaceholders, parseRatio, PRIMARY_PAINT_SLOTS, STROKE_PAINT_SLOTS, replacesCandidates, STATE_GATE, statesOf, whenStates, variantsOf, slotAxisFigmaName, variantAxisFigmaName, swapPart, swapFigmaName, textFigmaName, booleanPartsOf, booleanFigmaName, booleanDefault, figmaVariantCount, figmaAxisNames, isExcludedCoordinate } from './component-schema';
import type { ControlShape, FieldStyle, SearchFieldStyle, TagStyle, DialogTitleSize, BannerStyle, CurrentIndicator, ButtonIcons, ButtonContentSize, ButtonLabelWeight, ButtonTextHover, ButtonBorderWeight, Density } from './scale';
import { buttonMinWidth, componentSizes, CURRENT_INDICATOR_PARTIAL_SHARE, DEFAULT_MIN_WIDTH_MULTIPLIER, densitySpacingStep, ICON_SIZES, ratioMinWidth, spacePx, strokeWeightPx, visibleGapStep } from './scale';
// #1602 — the weight-role ladder and the default per-category weights, for resolving a component's
// weight INTENT against a brand's available roles. Value + type imports from `theme.ts`, which imports
// nothing back from here (no cycle); `theme.ts` already bundles into the plugin alongside this file.
import { TYPE_WEIGHTS_DEFAULT, BUTTON_LABEL_DEFAULT_ROLE } from './theme';
import { withLabelDefault } from './theme-type';
import type { TypeGroup, WeightRoleName, Theme } from './theme';
// `outlineFillRole` (#1608) — the ONE method → family mapping, reused by `applyOutlineInteraction`
// rather than re-derived. `modes.ts` does not import this file, so there is no cycle.
import { outlineFillRole } from './modes';
// The glyph vocabulary, for `vector` parts (#864). A GENERATED module rather than the `icons/*.svg` files
// themselves, and that is a hard constraint rather than a preference: this file bundles into the Figma
// plugin sandbox, which has no filesystem — see `emit-icons.ts`'s header.
import { ICON_NAMES, ICON_PATHS, ICON_FILL_RULES, ICON_VIEWBOX } from './icon-glyphs';
import { iconSuccessor } from './icon-set';
import { PROVIDER_LOGO_BOXES, PROVIDER_LOGO_DOCUMENTS, PROVIDER_LOGO_NAMES } from './provider-logo-glyphs';
// Geometry a component owns and the icon set deliberately does not hold — the spinner (#1670).
import { componentGlyph } from './component-glyphs';
// The catalogue, read only to name the member an overlay swaps in (`nestedSwapTarget`, #1670).
import { componentDefs } from './components';
// #1318 — the CSS angle → Figma matrix conversion the brand gradient Paint Styles already use (via
// `write-plan.ts`), so a component gradient and a brand gradient read one angle the same way.
import { gradientTransformFor, type GradientTransform } from './gradient-transform';
import { codeOnlyText } from './code-only-register';

/** A value the caller has established is present: a part the anatomy declares, an entry inside its bounds. A miss
 *  is a named throw, never the silent `undefined` an unchecked index reads as (#1182, `noUncheckedIndexedAccess`).
 *  Not for the functions shipped as SOURCE (`…Src`): those close over nothing in this module. */
const must = <T>(x: T | undefined, what: string): T => {
  if (x === undefined) throw new Error(`anatomy-figma: ${what} is missing`);
  return x;
};

/** A node in the materialization plan. Property names are Figma Plugin API property names
 *  deliberately — this is the projection's whole job, and naming them anything else would put a
 *  translation layer between the gate and the thing it claims to verify. */
export type FigmaNodePlan = {
  name: string;
  /** `NESTED_INSTANCE` is an instance of a component that must ALREADY EXIST in the file, and it is a
   *  peer of `INSTANCE_SWAP` rather than a flag on it because the two differ in every consequence: a
   *  swap is a slot the *consumer* repoints and carries a component PROPERTY, while a nested instance
   *  is structure the *host* fixes and carries none. Collapsing them would hand the designer a
   *  swappable focus ring. */
  /** `GLYPH` is the one type here whose content is GEOMETRY rather than a box, a binding or a
   *  nomination — see `glyphSvg`. It is a leaf in the PLAN and not in the file: Figma builds it from an
   *  SVG document, which arrives as a FRAME on the glyph's own artboard wrapping the outline. Named for
   *  what it IS rather than for the node type it lands as, which is the convention `INSTANCE_SWAP` and
   *  `NESTED_INSTANCE` already set — neither is a Figma node type either, and both name the build
   *  strategy because that is what an executor branches on. */
  type: 'FRAME' | 'TEXT' | 'INSTANCE_SWAP' | 'NESTED_INSTANCE' | 'GLYPH' | 'CONTENT_SLOT';
  layoutMode?: 'HORIZONTAL' | 'VERTICAL' | 'GRID';
  /** For a `GRID` (#2934, `PartDef.grid`): its columns. Carried only on a grid, whose plan states no alignment or sizing mode:
   *  those belong to a row or a column. The executors hug it down and add its rows by themselves, each set to Hug. */
  gridColumns?: number;
  primaryAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  counterAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE';
  /** A ROW THAT WRAPS (#3225, `LayoutDef.wrap`): carried ONLY on a box whose layout declares it, so every other frame's
   *  plan is byte-identical. Both executors write it after `layoutMode` and read it back. */
  layoutWrap?: 'WRAP';
  primaryAxisSizingMode?: 'AUTO' | 'FIXED';
  counterAxisSizingMode?: 'AUTO' | 'FIXED';
  /** Figma property → Figma variable NAME (slash-pathed). Names not IDs: the plan is
   *  brand-invariant, and the executor resolves names to IDs in the live file. */
  bound: Record<string, string>;
  /** Composite type is a Figma TEXT STYLE, not a variable — a different API (`setTextStyleIdAsync`)
   *  and a different namespace. Carried as its own field rather than squeezed into `bound`, so the
   *  plan can't imply a binding call that would fail at paste time. */
  textStyle?: string;
  /** For a `TEXT` node: where the glyphs sit inside the node's own box (#1009). Present on EVERY text
   *  node and on nothing else — the projector's default is `CENTER` and a part overrides it with
   *  `PartDef.verticalAlign`.
   *
   *  ── WHERE THE RULE LIVES, WHICH IS THE QUESTION #1009 HELD OPEN ────────────────────────────────
   *
   *  Three candidates, and the measurement decides between them rather than taste. **774 TEXT nodes in
   *  the corpus, ZERO with a bound height**, so this property is a no-op on every node that exists
   *  today: a hugging text node's box IS its content and all three values land the glyphs in the same
   *  pixels.
   *
   *    - **Projector default + per-part override — CHOSEN.** The stated risk was "a def that wants top
   *      alignment now has to opt out of something it never opted into", and the measurement is what
   *      makes that risk small: there is no node the default can get wrong, because there is no node it
   *      can move. So it is introduced at the one moment it costs nothing, and every text node that
   *      later gains a height inherits a decided rule instead of Figma's `TOP`. The override ships in
   *      the same change rather than being added when someone needs it — an opt-out that arrives after
   *      the default is an opt-out nobody could have used.
   *    - **A required schema field — rejected.** It would make eleven defs state a value none of them
   *      can exercise. Eleven unfalsifiable declarations is not explicitness; it is eleven claims no
   *      gate can check, which is the shape `lint-context-nodes.ts`'s header calls a snapshot rather
   *      than a rule.
   *    - **Per-def bindings only — rejected by #1009's own observation**, three defs for three wrong,
   *      and by this field's whole reason for existing: a silence is not a decision.
   *
   *  ── WHAT THIS DOES NOT DO ─────────────────────────────────────────────────────────────────────
   *
   *  It does not center a control against its label. That is #1009's half 1, it lives on the PARENT
   *  frame's `counterAxisAlignItems`, and no value here reaches it. The two arrived as one QA
   *  observation and are two properties on two different nodes — see the issue, and see `docs/00` for
   *  why half 1 is not in this change.
   *
   *  ALWAYS PRESENT rather than emitted only when a def overrides, and that is the point of it being a
   *  claim: #865's second-direction gate asks that every visually-significant property a built node
   *  carries trace to a plan entry, and a field absent from the plan whenever it agrees with the
   *  default is a field that gate cannot distinguish from a silence. */
  textAlignVertical?: 'TOP' | 'CENTER' | 'BOTTOM';
  /** Elevation is a Figma EFFECT STYLE (`setEffectStyleIdAsync`), a THIRD namespace — not a
   *  variable and not a text style. It gets its own field for exactly the reason `textStyle` does:
   *  `setBoundVariable('effects', …)` is not an API, so an effect squeezed into `bound` would
   *  type-check, pass every offline gate, and fail only at paste time. Three namespaces, three
   *  fields, three name sets in `planBindingErrors` — the symmetry is the safeguard. */
  effectStyle?: string;
  /** For an `INSTANCE_SWAP` node: the NAME of the component to instantiate. A name, not a key or an
   *  id, for the same reason `bound` holds names — the plan is brand-invariant and the executor
   *  resolves against the live file. Figma has no "empty swappable slot": a slot with no target
   *  materializes as a bare frame, which is what shipped in #482 while the plan claimed
   *  INSTANCE_SWAP. Absent here means "no component nominated", and the payload records a miss
   *  rather than pretending. */
  swapTarget?: string;
  /** Paint bindings — a FOURTH API shape (`figma.variables.setBoundVariableForPaint`), and the
   *  reason they are not in `bound`: a paint is not a property, it is an entry in a `fills` /
   *  `strokes` ARRAY, so `setBoundVariable('fills', v)` is not the call. Same argument as
   *  `textStyle` and `effectStyle` — one field per API shape, so the plan cannot imply a call that
   *  does not exist. */
  paints?: { fills?: string; strokes?: string };
  /** LITERAL PAINT (#2343 PR 5, `ComponentDef.literal`): colors the def carries as VALUES, not variable names — a
   *  provider's own fill, edge, wash and ink, which no brand may theme. A SEVENTH API shape: a plain `SolidPaint`
   *  with no `boundVariables`. `fills` runs bottom to top (the fill, then the state's wash over it); each color is
   *  `#rrggbb`, or `#rrggbbaa` whose alpha becomes the paint's opacity. Present INSTEAD of `paints` on its channel,
   *  never beside it, and only on a part that declares `literal`, so every other plan is byte-identical. */
  literalPaints?: { fills?: readonly string[]; strokes?: string };
  /** A LITERAL FONT (#2343 PR 5): the face, size and line height a provider fixes, written onto the text node in
   *  place of a text style. The executors load `family`/`style`, fall back to `fallback` when the face is not
   *  installed, and report which one landed. Present INSTEAD of `textStyle`, never beside it. */
  literalFont?: LiteralFont & {
    /** The text style whose SIZE the face takes (#5730, `LiteralFont.followsType`): the part's own `type`, resolved. An
     *  executor binds the variable that style's size binds, so a size that changes with the brand or the script moves both. */
    sizeStyle?: string;
  };
  /** A LINEAR GRADIENT fill (#1318) — a box's `fill` at a coordinate its `PartDef.gradient` names. A SIXTH
   *  API shape, and its own field for the reason `paints` is: a gradient is a `GradientPaint` whose STOPS
   *  carry the variable bindings (`ColorStop.boundVariables.color`, via `createVariableAlias`), and
   *  `setBoundVariableForPaint` handles only a `SolidPaint` — so a gradient in `paints.fills` would imply a
   *  call that cannot bind it. Present INSTEAD of `paints.fills` on that node, never beside it.
   *
   *  `gradientTransform` is Figma's own 2×3 matrix, computed from the def's CSS angle by the same
   *  `gradientTransformFor` the brand gradient Paint Styles use; its first row maps a layer point to the
   *  gradient's 0→1 parameter, so `[[0,1,0],…]` puts stop 0 at the top edge. Each stop's `variable` is a
   *  variable NAME, brand-invariant like every other binding here; the executors bind it at paste. Carried
   *  ONLY on a gradient member, so every other plan is byte-identical. */
  gradientFill?: { gradientTransform: GradientTransform; stops: { position: number; variable: string }[] };
  /** The PLACEHOLDER copy for a `TEXT` node, from `figmaProperties.texts[*].default`.
   *
   *  On the node rather than looked up in the payload, because the payload builds nodes and knows
   *  only what the plan tells it. Absent on every other node type — a `characters` write on a FRAME
   *  throws — and absent on a TEXT node the def declares no TEXT property for, which is the case
   *  where an empty label is the correct output rather than an oversight. */
  characters?: string;
  /** The CANONICAL default for the SET-LEVEL text property (#1018), which is `figmaProperties.texts[*].default`
   *  — NOT `characters`. `characters` is this MEMBER's copy (per-coordinate via `byVariant`); the component
   *  set's property has ONE `defaultValue`, and it is the fallback. Kept separate so `planSetProperties`
   *  reads a value that is CONSTANT across the set while each member's node overrides its own `characters`.
   *  Present ONLY where it DIVERGES from this member's `characters` — a `byVariant` member whose copy differs
   *  from the fallback. Omitted everywhere else (every member of a def with no `byVariant`, and `byVariant`'s
   *  own `default`-coordinate member), so those plans stay byte-identical and their `planStamp` does not move;
   *  `planSetProperties` reads `n.textDefault ?? n.characters`, so an omitted value resolves the same default. */
  textDefault?: string;
  /** Which Figma COMPONENT PROPERTY this node is driven by, and through which field:
   *  `characters` for a TEXT property, `mainComponent` for an INSTANCE_SWAP, `visible` for a BOOLEAN.
   *
   *  The value here is the PROP NAME (`children`), not Figma's property id (`children#104:25`). The
   *  id does not exist until `addComponentProperty` runs in the live file and embeds a node id that
   *  differs on every paste, so a plan holding one would not be brand-invariant — the same argument
   *  `bound` holds names rather than `VariableID:*`. The payload maps name → returned id. */
  propertyRef?: { field: 'characters' | 'mainComponent' | 'visible'; prop: string };
  /** NODE-VISIBILITY BOOLEAN (#1331). Two fields, kept apart from `propertyRef` because the boolean
   *  coexists on a node that ALSO carries a swap or text `propertyRef` (a select's leading glyph is a
   *  `visible` toggle AND a `mainComponent` swap), and `propertyRef` is singular by design.
   *
   *  `visibleProp` — the Figma BOOLEAN property NAME whose value drives this node's `visible`. Present only
   *  on a node a `figmaProperties.booleans` entry targets; the property is declared once on the set
   *  (`planSetProperties`) and wired per member through the same ref machinery a swap uses (keyed by
   *  part+field, so both refs on one part survive).
   *
   *  `visible` — the node's BUILT visibility, carried ONLY when `false` so every existing plan stays
   *  byte-identical (both executors read `n.visible ?? true`). It is also the boolean property's own
   *  DEFAULT value: `planSetProperties` reads it off the node "as built", so a hidden-by-default leading
   *  glyph both renders hidden and defaults its switch to off. */
  visibleProp?: string;
  visible?: boolean;
  /** For an `INSTANCE_SWAP` node: the paint for VECTOR descendants INSIDE the instance.
   *
   *  Its own field because the instance's own `fills` would paint a background square behind the
   *  glyph, not the glyph — the ink lives on the vector. This is also the one paint with no def-tier
   *  variable of its own: there is no `color/interactive/{intent}/icon`, so icon ink routes through
   *  `on-fill` / `text.rest` and reaches the vector as a per-instance override. Verified to survive
   *  `createComponentFromNode` and nesting one level deeper into an instance. */
  descendantFills?: string;
  /** For a `NESTED_INSTANCE`: the HOST's ink for the one TEXT inside it (#3038, `PartDef.hostInk.text`), written on that
   *  text as a per-instance override, as `descendantFills` is on the vectors. Carried only by a part that declares it. */
  nestTextInk?: string;
  /** For a `NESTED_INSTANCE`: the HOST's inks for what the member it nests does not draw (#3038, `PartDef.hostInk`): the focus
   *  ring, and the glyphs of a member that shows none at rest (a spinner). FOR CODE ONLY. Figma has no layer to write either
   *  on, so no executor writes it and no reader looks for it. */
  nestCodeInk?: { icon?: string; ring?: string };
  /** For a `NESTED_INSTANCE`: the NAME of the component to instantiate, and the whole reason this node
   *  type exists. A name for the same reason `bound` holds names — the plan is brand-invariant.
   *
   *  Distinct from `swapTarget` even though both resolve a component by name, because the failure modes
   *  are opposite. An unresolvable `swapTarget` degrades to a placeholder frame, which is a slot the
   *  designer can still fill. An unresolvable `nestTarget` must NOT: a frame in the ring's place is an
   *  unstroked, invisible box that reads as a successfully built focus ring, so the payload records the
   *  miss and builds nothing at all. **A missing shared component is the expected failure of this kind**
   *  — it is the first kind that can fail because of what is absent from the FILE rather than the plan. */
  nestTarget?: string;
  /** For a `NESTED_INSTANCE` (#2661, owner decisions Q363.8 as amended and Q386): a FALLBACK-ONLY PREFERENCE, the def
   *  id of a sibling set (`button-neutral`) the instance is made from when the FILE has it, at the same `nestVariant`.
   *  When the file has no set of that name the instance is made from `nestTarget`, without a miss: the part needs
   *  `nestTarget` and only prefers this. A set of that name that cannot yield the member (two sets, or no member at
   *  the coordinate) is a named miss, and the instance falls back the same way.
   *
   *  ITS OWN FIELD, never folded into `nestTarget`: `build-deps.ts` reads `nestTarget` to decide what to build first,
   *  so a preference spelled as a target would make every team build it, which is what Q386 forbids. The read-back
   *  (`anatomy-readback.ts`, `nestTarget`) accepts an instance of either set. */
  nestPrefer?: string;
  /** For a `NESTED_INSTANCE` whose part declares `nestItemPrefers` (#2661, owner decision Q418): the HOST'S PREFERENCE
   *  for default items of the component it nests, one entry per item. `item` is the layer name of the item's instance
   *  inside the nested instance, `prefer` the sibling set's def id, and
   *  `variant` the item's own coordinate, which `prefer` takes too. Each executor resolves `prefer`'s member at that
   *  coordinate once the nested instance exists and swaps the item to it; a file without the set leaves the item
   *  as it is, with no miss. Present ONLY when declared, so every other plan is byte-identical. */
  nestItemPrefer?: readonly NestItemPrefer[];
  /** For a `NESTED_INSTANCE`: WHICH VARIANT of `nestTarget` to nest, when `nestTarget` names a component
   *  SET rather than a plain component (#681). Figma's `InstanceNode.setProperties` shape exactly —
   *  `{ axis: value }` — which is why `PartDef.nesting`'s `variant` is a `Record` and not a string.
   *
   *  PRESENT for BOTH `nest-fixed` and `nest-exposed` (#1330). An instance is always an instance of ONE
   *  member, so even an exposed nest starts at a concrete DEFAULT coordinate; `nestExpose` (below) then
   *  names which of the child's axes the consumer drives FROM that default. The two fields travel together
   *  on an exposed nest and `nestExpose` alone distinguishes it from a fixed one. (Before #1330 this field
   *  was absent for `nest-exposed` because the relation was refused — the exposed shape was unbuilt, #761.)
   *
   *  A RECORD RATHER THAN A MEMBER NAME, even though the executors resolve it to one, because the name
   *  is not the def's to write: a set's members are named by their full coordinate in FIGMA'S chosen
   *  order (`color=default, size=md` or the reverse), so a def spelling a name would be asserting an
   *  order it cannot see. The executors compare axis-by-axis instead, which is order-independent.
   *
   *  THE COORDINATE MUST IDENTIFY EXACTLY ONE MEMBER — every axis of the set named, no partial claims.
   *  A partial coordinate looks reasonable and is the trap: `{color:'default'}` against a color×size set
   *  matches two members, and something then has to choose between them. Every available rule for that
   *  choice is creation order wearing a different hat, which is `#656` — the exact error `nesting` exists
   *  to stop, one layer further in. So an under-specified coordinate is refused with the same fifth miss
   *  as a wrong one, and the message lists the members so the missing axis is visible.
   *
   *  Deliberately NOT in `bound` and not a variable name: a variant coordinate is neither. It is the
   *  same argument `textStyle`, `effectStyle` and `absoluteInset` each got their own field for — one
   *  field per API shape, so the plan cannot imply a call that does not exist. */
  nestVariant?: Record<string, string>;
  /** For a `NESTED_INSTANCE` declared `nest-exposed` (#1330): the CHILD axes whose values the consumer
   *  drives from the parent, surfaced as Figma EXPOSED nested-instance properties. Present ONLY for an
   *  exposed nest, which is what distinguishes it from a `nest-fixed` one (both carry `nestVariant`, the
   *  default coordinate). Absent otherwise, so every existing plan is byte-identical.
   *
   *  A LIST OF AXIS NAMES, not a `{axis:value}` record: exposure is about which properties SURFACE, not
   *  which value they take — the value is the consumer's, and the starting value is `nestVariant`'s. The
   *  executors read this to mark the nested instance exposed (`isExposedInstance`) on the host and to
   *  record which of its properties the parent surfaces; `test-roundtrip.ts` reads the marking back.
   *
   *  WHY A NODE FIELD and not a set-level property (the `tools/nest-exposed-cost/measure.ts` finding): the
   *  exposed property belongs to the NESTED INSTANCE, which lives in every member, so the field has to ride
   *  on the node — it cannot sit in the once-per-set `PROPS` the way a parent's own property does. The cost
   *  of that was measured (≈19–35 B on the indivisible unit, far from any ceiling), which is why naming the
   *  axes is affordable rather than a budget the payload has to fight. */
  nestExpose?: readonly string[];
  /** For a `NESTED_INSTANCE`: PER-INSTANCE OVERRIDES (#2645), from `PartDef.overrides`, in the def's order (texts,
   *  then swaps, then booleans). Present ONLY on a part that declares them, so every other plan is byte-identical.
   *
   *  `property` is the Figma property NAME the nested set declares, WITHOUT its `#id` suffix: the suffix is the
   *  file's, minted by `addComponentProperty`, so the plan cannot know it. Each executor finds the one key on the
   *  instance's `componentProperties` whose name before `#` is this and whose type is `type`, and writes
   *  `setProperties({ [key]: value })`. For `INSTANCE_SWAP` the value is a COMPONENT NAME (`icon/close`), resolved to
   *  the component's node id in the file, which is the value Figma's swap property holds; for `TEXT` it is the text.
   *
   *  Names, not ids, for the reason `bound` holds names: the plan is brand-invariant. */
  nestOverrides?: readonly NestOverride[];
  /** For a `NESTED_INSTANCE` whose part declares `nestTexts` (#2317): the nested instance's own TEXT property
   *  values, by property name (the nested def's `figmaProperties.texts` key, which is the Figma property's name
   *  before its `#id` suffix). Both executors write each one onto the instance with `setProperties` once it exists,
   *  so the Password field's nested Button reads "Show" rather than its set's "Button". An instance override, so
   *  the nested set's own default is untouched. Present only when declared, so every other plan is byte-identical. */
  nestTexts?: Record<string, string>;
  /** For a `NESTED_INSTANCE` whose part declares `nestFill` (#6199): the layers inside it to set to fill across, outermost
   *  first, by name. Written by the PARENT after the append, once the instance itself fills: a layer set to fill inside one
   *  that hugs freezes the outer one's width. Carried only by a part that declares it. */
  nestFill?: string[];
  /** For a `NESTED_INSTANCE`: taken out of the auto-layout flow, sized to its parent's bounds grown by
   *  the `inset` variable's value on every side.
   *
   *  A variable NAME, like every other geometry field — but it is the one name here that will NOT be
   *  bound, and the distinction is the whole content of this field. Figma's `x`/`y` accept no variable
   *  binding, so the payload resolves this name to the variable's **value** and writes a number. It is
   *  deliberately not in `bound`, which would imply a `setBoundVariable('x', …)` that does not exist —
   *  the same argument `textStyle` and `effectStyle` got their own fields for, and the strongest form of
   *  it, since here the setter would take the call and drop the write.
   *
   *  A NAME rather than a resolved number because **the plan must stay brand-invariant**: freezing the
   *  number at plan time would make a plan that only works for the brand that built it, breaking the
   *  property every other field in this type preserves. The freezing still happens — it just happens at
   *  paste, in the file, against that file's own variables. So a brand changing `focus.ring.offset`
   *  re-themes every bound paint and does NOT move an already-pasted ring, which is a real ceiling and
   *  is admitted in `codeOnly`. Carrying the name also keeps this value inside `planBindingErrors`,
   *  instead of it being the one geometry binding in the projection exempt from the emit gate. */
  absoluteInset?: string;
  /** The variable name whose value must be ADDED to `absoluteInset` to leave a visible gap of
   *  `absoluteInset` — the width of the stroke the nested component draws inside its own bounds.
   *
   *  THE FIGMA COMPENSATION, and #801 is why it exists. A materializer sets `strokeAlign: 'INSIDE'`
   *  (correct for a border: the stroke must not grow the auto-layout footprint), so a ring positioned at
   *  `-offset` has its stroke drawn back inward across the gap. At the shipped 2px offset and 2px ring
   *  width the outer edge lands exactly on the host's border and the gap is ZERO — the one position WCAG
   *  1.4.11 says a focus indicator must not take, produced by a projection that applied its offset
   *  correctly. Nothing anywhere modeled the stroke, so the number that mattered was never computed.
   *
   *  A SECOND NAME rather than a summed number or a derived token, each alternative rejected for a stated
   *  reason. A number summed at plan time breaks the brand-invariance the sibling field's own doc exists
   *  to preserve. A derived `focus.ring.inset` token would put a Figma compensation in the
   *  platform-neutral tree, against docs/19 §1: `focus.ring.offset` is 2 because 2 is what CSS wants and
   *  what the gap IS, so a token valued 4 is correct for this projection and a trap for every other
   *  consumer who finds the name. The precedent is docs/05 — canonical value in `$value`, platform
   *  directive in `$extensions` — and lineHeight's px-from-ratio is the same problem already solved that
   *  way. So the arithmetic lives HERE, in the materializer, against the projection it corrects.
   *
   *  Both names freeze to literals at paste exactly as one did: two `resolveForConsumer` reads and an
   *  addition. So this changes nothing about the ceiling in `codeOnly` — an already-pasted ring still does
   *  not move when a brand re-themes, and a rebuild over an existing set writes nothing at all (#821).
   *
   *  OPTIONAL, and its absence means the nested component draws nothing inside its bounds: such a part is
   *  positioned at exactly `-absoluteInset`, which is right. Ring-specific today only because
   *  `focus-ring` is the only part kind carrying a stroke of its own; when #740 gives `PartDef` a stroke
   *  field it supplies this width and neither executor changes. In `readVarsOwn` for the same reason the
   *  sibling is — a name this projection references without binding, and an unresolvable one silently
   *  returns the ring to flush. */
  absoluteStrokeInset?: string;
  /** Taken out of the auto-layout flow and CENTERED, rather than inset from its parent's bounds.
   *
   *  A separate field from `absoluteInset` even though both end in `layoutPositioning='ABSOLUTE'`,
   *  because the geometry is not the same shape and neither is the reason. An inset ring is sized
   *  FROM the parent and grown outward by a bound offset; a centered overlay keeps its own square
   *  size (its `size` binding still applies) and is merely positioned. Folding them together would
   *  mean either the ring loses its offset or the spinner gains a spurious one, and one flag standing
   *  for two geometries is how a payload writes a call that type-checks and does the wrong thing.
   *
   *  A boolean, not a variable name, because there is nothing brand-varying to carry: centered is
   *  centered. That also keeps it out of `planBindingErrors`' scope honestly — it names no variable,
   *  so there is no name to verify, which is the opposite of `absoluteInset`'s situation. */
  absoluteCenter?: boolean;
  /** WHICH sibling's box the centering is measured on — the name of the part being overlaid (#848).
   *
   *  Absent means the PARENT, which is what both executors did unconditionally before #848 and is
   *  correct only when the overlaid part is itself centered in the parent. It was not: at
   *  `leading=false, trailing=true` the label sits left of center because the trailing cell occupies
   *  the right, so a spinner centered on the container landed 12px right of the text it stood in for
   *  (measured at `small`: label spans 16→60, center 38; container center 50).
   *
   *  A NAME rather than a number because the box is not knowable at emit — the label's width is the
   *  designer's text, resolved by Figma's auto-layout at paste. So this field says which node to
   *  measure and the executor does the arithmetic against the LIVE box, the same division of labor
   *  `absoluteInset` uses for a value Figma will not let us bind. */
  absoluteCenterOn?: string;
  /** With `absoluteCenter`: constrain the centered child `SCALE`/`SCALE` instead of `CENTER`/`CENTER`, so it
   *  keeps its FRACTION of the parent when an instance is resized rather than its size (#2345,
   *  `PartDef.scaleWithParent`). Uniform only because the parent is aspect-locked, which the schema
   *  requires. A boolean like `absoluteCenter`, for its reason: nothing brand-varying to carry. Carried ONLY
   *  on such a child, so every other plan is byte-identical. */
  absoluteScale?: boolean;
  /** For a `GLYPH` pinned into its parent's bottom-right corner (`PartDef.corner`, textarea's resize grip):
   *  taken out of the auto-layout flow and placed `inset` in from the corner's two edges, where this is the
   *  inset's variable NAME. Resolved to a number at paste, never bound — `x`/`y` take no variable, the same
   *  reason `absoluteInset` is a name. A THIRD placement beside that one and `absoluteCenter`, because the
   *  geometry is a third shape: the ring is sized from its parent, the spinner is centered, and the grip
   *  keeps its own artboard and anchors to one corner (`MAX`/`MAX` constraints, so it follows the corner when
   *  the instance is resized). Carried ONLY on a pinned glyph, so every other plan is byte-identical. In
   *  `readVarsOwn`, so the emit gate verifies the name like the ring's. */
  cornerInset?: string;
  /** With `cornerInset`: the child sits in the bottom LEFT corner, `x` the inset itself, constrained `MIN`/`MAX`. Only a
   *  right-to-left set's plan carries it (#5510, `rtl-plan.ts`), so every left-to-right plan is byte-identical. */
  cornerEdge?: 'MIN';
  /** For a `FRAME` pinned across its parent's BOTTOM EDGE (`PartDef.foot`, Link's current-page bar, #2872): taken out
   *  of the auto-layout flow, sized to the parent's width at its own bound height, placed flush with the parent's
   *  bottom (`x = 0`, `y = parent height − its height`) and constrained `STRETCH`/`MAX`, so it follows the bottom edge
   *  and the width when the instance resizes. A FOURTH out-of-flow placement beside the ring's inset, the overlay's
   *  center and the corner pin: the ring is sized from its parent on four sides, this on one. A boolean, for
   *  `absoluteCenter`'s reason: nothing brand-varying to carry, since the thickness is the node's own bound height.
   *  Carried ONLY on such a box, so every other plan is byte-identical. */
  footPin?: boolean;
  /** For a `footPin` bar drawn at a SHARE of its parent's width (`PartDef.footShare`, #3345, the brand's current-page
   *  indicator at Partial): the bar is round(share × the parent's width) wide, centered (`x = (parent − bar) / 2`),
   *  and constrained `SCALE`/`MAX`, so a longer label keeps it at the same share and centered. A number, not a
   *  variable: the share is a brand setting the materializer writes, and `x`/`y`/width take no binding anyway.
   *  Carried ONLY on such a bar, so a full-width bar's plan is byte-identical to before. */
  footShare?: number;
  /** For a `FRAME` drawn over the START OF ITS NEXT IN-FLOW SIBLING (`PartDef.atNextStart`, #4706, the focus caret):
   *  lifted out of the auto-layout flow as it is appended, so it takes no cell and the sibling sits where it sits on a
   *  member without it, then placed at that sibling's `x` after the flow pass (on the cross axis centered on it in a
   *  `CENTER` row, at its top otherwise) and constrained `MIN`/`MIN`. A FIFTH
   *  out-of-flow placement: the ring is sized from its parent, the spinner centered, the grip in a corner, the bar
   *  across the foot, and this at a sibling. A boolean: the position is the live sibling's, nothing to carry. Carried
   *  ONLY on such a box, so every other plan is byte-identical. */
  atNextStart?: true;
  /** Rendered at zero opacity — in the flow and in the accessibility tree, but not visible.
   *
   *  The only node property here that exists to preserve GEOMETRY rather than to express a design
   *  value, and the reason it is opacity rather than `visible: false`: a hidden node yields its cell,
   *  so the button collapses to the spinner's width and reflows the form — the exact bug this whole
   *  mechanism prevents. React Aria states the a11y half: "Do not use `visibility: hidden` or
   *  `display: none` as these remove the element from the accessibility tree."
   *
   *  Not a variable and deliberately not bound. A brand does not get to theme this to 0.5 — a
   *  half-visible label under a spinner is not a design choice a brand should be able to make, it is
   *  a legibility failure. So it is a literal in the plan, unlike every paint and dimension here. */
  zeroOpacity?: boolean;
  /** A COMPLETE SVG DOCUMENT for a `GLYPH` node — the glyph's own geometry, on the `ICON_VIEWBOX`
   *  artboard, ready for `figma.createNodeFromSvg`.
   *
   *  A FIFTH API SHAPE, and the argument is the one `textStyle`, `effectStyle`, `paints` and
   *  `absoluteInset` each got their own field for: `createNodeFromSvg(svg)` is neither a property write
   *  nor a variable binding — it is a CONSTRUCTOR that takes a document and returns a subtree, so an SVG
   *  squeezed into `bound` would imply a `setBoundVariable('svg', …)` that is not an API. One field per
   *  API shape, so the plan cannot imply a call that does not exist.
   *
   *  A DOCUMENT RATHER THAN THE `d` ATTRIBUTE, and this reversed an earlier decision on this branch, so
   *  the reason is recorded rather than left to be re-derived. The first version of this field carried
   *  bare path data for `figma.createVector()` plus `node.vectorPaths = [{ windingRule, data }]`. Two
   *  measurements killed it, and the second is the one that mattered:
   *
   *    1. `vectorPaths` accepts a SUBSET of SVG's path grammar — the typings enumerate `M`, `L`, `Q`, `C`
   *       and `Z` and no more. **23 of the set's 40 glyphs use `H`/`V`** (every arrow, both minuses, both
   *       plusses, both warning triangles, and the FPO placeholder). Writing a converter is possible; keeping one right for every
   *       glyph added later is a new correctness surface whose failure mode is a wrong shape that builds.
   *    2. **A `VectorNode`'s box IS its ink**, so the member component would be as big as the drawing
   *       rather than as big as the artboard. Measured across all 39: only 19 are square, `minus` is
   *       14×2, `more-vertical` is 4×18. Every host binds a SQUARE `size.{size}.icon` onto the
   *       slot it swaps a glyph into, so a 14×2 main component stretches non-uniformly into that square
   *       — #864's own class ("builds fine, renders wrong") reintroduced by #864's fix.
   *
   *  `createNodeFromSvg` answers both: Figma's own importer handles the full path grammar, and it returns
   *  a FRAME sized to the `viewBox` with the outline inside. The wrapper is the artboard, which is the
   *  thing that makes the square binding uniform — so the extra level is the feature, not the cost.
   *
   *  **NOT a variable name, and this is the one geometry field here that is a LITERAL on purpose.**
   *  Every sibling carries a name so the plan stays brand-invariant and the value freezes at paste
   *  against the file's own variables. A glyph's outline is not brand-varying in that sense: it is the
   *  set's CONTENT, versioned as a vocabulary with its own deprecation discipline (`icon-set.ts`), not a
   *  themeable value. A brand swapping the icon set replaces `icons/*.svg` and regenerates — it does not
   *  re-theme a path. Carrying a name would also put it in `planBindingErrors`' scope, where it would be
   *  an unresolvable variable in every brand.
   *
   *  ABSENT on every other node type, and the executors branch on `type` rather than on this field's
   *  presence — a plan that names a `GLYPH` and carries no document is a projection failure, not a node
   *  to build empty.
   *
   *  THE PAINT IS NOT HERE, and under this shape it is not on the node either: the ink belongs on the
   *  VECTOR inside the frame, never on the frame, because a frame fill paints a square BEHIND the glyph.
   *  That is exactly what `descendantFills` already means, so a glyph part's ink is projected there — see
   *  the paint dispatch, where the argument for `paints.fills` reversed when the wrapper arrived. */
  glyphSvg?: string;
  /** The artboard `glyphSvg` declares, as `[width, height]` — what the built frame's box must COME BACK as.
   *
   *  A READ-BACK EXPECTATION, which is a different job from the one this field had one commit ago: with
   *  `createVector` the executors had to scale a path themselves and this was the scale factor's
   *  denominator. Figma's importer does the sizing now, so what is left is the question no other check
   *  here asks — did it size the frame to the artboard, or to something else? A glyph frame that comes
   *  back 0×0 or 100×100 is a member whose whole grid is off by a constant, and it builds without
   *  throwing.
   *
   *  Two numbers rather than the `'0 0 24 24'` string `ICON_VIEWBOX` holds, and rather than re-parsing it
   *  out of `glyphSvg`: an executor that read its expectation back out of the document it just submitted
   *  would still be comparing two independent things (the input and the host's output), but it would be
   *  doing the parse twice in two languages. The min-x/min-y terms are dropped deliberately —
   *  `emit-icons.ts` asserts every source is `0 0 W H`, so a non-zero origin cannot reach here without
   *  failing that gate first. */
  glyphViewBox?: [number, number];
  /** For a `box` that carries an aspect-ratio LOCK (#1316): the numeric proportion `W / H` the frame is
   *  locked to, parsed from the member's own `ratio` coordinate (`16:9` → 16/9). Both executors resize
   *  the frame to this proportion and call `lockAspectRatio()`, so Figma DERIVES the second dimension
   *  from the one nominal dimension the plan binds. On a root that also carries `placementWidth` and
   *  `placementHeight` (#4392, Skeleton's circle) nothing is bound, so they lock it at that size instead.
   *  Absent on every other box. */
  aspectRatio?: number;
  /** THE HOSTED INSTANCE'S OWN PROPORTION (#2343 PR 2, `PartDef.aspectLock`): on a slot or nest instance that binds
   *  its height alone, both executors resize the instance to the proportion of the component it instances, lock
   *  it, and then bind the height, so Figma derives the width. The proportion is the main component's, read when
   *  the instance is built, because it belongs to whatever is swapped in. Carried ONLY on such a part. */
  aspectLock?: true;
  /** THE HOSTED CONTENT KEEPS ITS OWN PAINT (#2343 PR 2, `PartDef.fixedPaint`): this node carries no
   *  `descendantFills` and no paint, and the executors push none into it. Stated on the plan, not merely implied by
   *  an absent `descendantFills`, so a gate reads the promise and the outcome as two facts. Carried ONLY on such a
   *  part, so every other plan is byte-identical. */
  fixedPaint?: true;
  /** THE PROVIDER GLYPH'S TINT (owner decision Q846 A, `PartDef.literal: 'mark'`): an opaque `#rrggbb` the executors
   *  paint on every VECTOR inside this nested provider logo, as a plain solid with no variable. Carried IN PLACE of
   *  `fixedPaint`, never beside it, and only where the def's literal entry names a `markTint`: SignInButton's black
   *  provider glyph, painted white on a dark fill. `lint-mark-colors.ts` (d) holds which hosts and which marks. */
  literalTint?: string;
  /** For a `box`: whether the frame crops content that overflows it — Figma's `clipsContent` (#1316).
   *  Carried onto the plan ONLY when `true`, so every existing box's plan is byte-identical (both
   *  executors read `n.clipsContent ?? false`, which is the literal they hardcoded before this field). */
  clipsContent?: boolean;
  /** For a `box`: Figma's `overflowDirection`, the scroll region (#3163). Carried ONLY when the def declares
   *  `scroll`, so every other box's plan is byte-identical; both executors write `n.overflowDirection ?? 'NONE'`
   *  on every frame. `PartDef.scroll` has why it comes only with `clipsContent`. */
  overflowDirection?: 'VERTICAL';
  /** For a `box`: the literal auto-layout `minWidth` floor in px (#1343a, #1345). Carried ONLY when the
   *  def sets it, so every existing box's plan is byte-identical; both executors write it inside the
   *  `layoutMode` branch, where Figma accepts a minimum width. See `PartDef.minWidth` for why a `select`
   *  gets a min-width and not a bound `width`. */
  minWidth?: number;
  /** For a `box`: a literal minimum HEIGHT in px, in place of the bound `minHeight` (#5730, `PartDef.minHeightPx`): the
   *  third party's floor where the brand's own height falls under it. Never beside `bound.minHeight`. */
  minHeight?: number;
  /** For a ROOT `box` whose `fill` has no placement inside its own def (#1757): the literal px width the
   *  component is BUILT at. The root's x mode projects FIXED beside it, and each executor RESIZES the frame
   *  to it inside the \`layoutMode\` branch, before the layout is written — Figma switches a resized axis to
   *  FIXED, so the modes written after it are the ones that stand. A host that stretches the nested instance
   *  overrides the width. Carried ONLY on such a root (`PartDef.placementWidth`), so every other plan is
   *  byte-identical; the paste twin splices its line in only for a payload that carries it. */
  placementWidth?: number;
  /** For a ROOT `box` built at a literal HEIGHT too (#2609, Dialog's `full` placement, `PartDef.builtSize`): the
   *  height twin of `placementWidth`. The root's y mode projects FIXED beside it and each executor resizes the
   *  frame to it in the same write as the width, before the layout is written. Carried ONLY on such a root, so
   *  every other plan is byte-identical; the paste twin splices its line in only for a payload that carries it. */
  placementHeight?: number;
  /** For a `box`: inline padding written as LITERAL px, replacing that side's binding (#1667). The side a
   *  PINNED child (below) sits on: the pinned node is out of flow, so the padding reserves its room — edge
   *  inset + icon + gap, a sum Figma cannot bind to one variable. Keyed by Figma's own property names so the
   *  executors write it as is. Both write it inside the `layoutMode` branch, BEFORE the children are built
   *  (the end pin is measured off the parent's width), and their default passes leave these sides alone.
   *  Carried ONLY on such a box, so every other plan is byte-identical. */
  paddingPx?: { paddingLeft?: number; paddingRight?: number; paddingTop?: number; paddingBottom?: number;
    /** Always negative: the children overlap by this much (#6509, `PartDef.overlap`). Written and kept as the sides are. */
    itemSpacing?: number };
  /** THE BORDER IN LAYOUT (#4599, owner decisions Q1 A and Q2 A on #4674): on an auto-layout frame that carries a
   *  stroke, `true` where the stroke takes layout space as a CSS `border-box` border does. Both executors write
   *  `strokesIncludedInLayout` from it (absent means `false`) with `strokeAlign: 'INSIDE'`, the one alignment the
   *  host honors the flag under (the Mac check of 2026-11-26). Absent at a member whose weight differs from the
   *  part's REST weight (a focused field, a selected tag): there the heavier stroke draws inside, out of layout,
   *  and the rest weight is held as a literal reserve in `paddingPx`, so the content sits where it sits at rest.
   *  Carried ONLY on a bordered auto-layout frame, so every other plan is byte-identical. */
  strokeInLayout?: true;
  /** For a child of an auto-layout row: OUT OF FLOW, pinned to one inline edge (#1667, `PartDef.pin`). The
   *  PARENT applies it after its flow pass, as it does every absolute child: `layoutPositioning: 'ABSOLUTE'`,
   *  `x` at `inset` px from the `edge` (`MIN` left, `MAX` right), vertically centered, and
   *  `constraints: { horizontal: edge, vertical: 'CENTER' }` so the node keeps its edge when the parent grows
   *  or is widened. Carried ONLY on a filled pinned slot (or the overlay that took one), so every other
   *  node's plan is byte-identical. */
  pin?: { edge: 'MIN' | 'MAX'; inset: number };
  /** For a `TEXT` node that WRAPS (#1424): `1` when the label should FILL its row's main axis and wrap to
   *  multiple lines rather than hug its content and overflow. Figma's child-side `layoutGrow` (a 0/1 stretch
   *  flag along the parent's PRIMARY axis). Carried ONLY when `1`, so every other node's plan is byte-identical
   *  — both executors read `n.layoutGrow ?? 0`, the literal the neutralizer wrote before this field. Its
   *  partner is `textAutoResize: 'HEIGHT'` below: filling the main axis fixes the WIDTH, and auto-height is
   *  what lets the fixed-width text reflow. Set from `PartDef.wrap` under a row; under a column the wrap's
   *  fill is `layoutAlign: 'STRETCH'` instead, since the width is that parent's cross axis (#2417). */
  layoutGrow?: number;
  /** For a `TEXT` node: how the text box resizes (#1424). `'HEIGHT'` = fixed width, auto height — the box
   *  wraps. Carried ONLY when it diverges from the executor default `'WIDTH_AND_HEIGHT'` (hug both axes, the
   *  overflow shape), so every other TEXT node's plan is byte-identical — both executors read
   *  `n.textAutoResize ?? 'WIDTH_AND_HEIGHT'`. Paired with `layoutGrow: 1` for a wrapping label: the grow
   *  fixes the width and this lets the height flow. Set from `PartDef.wrap`. */
  textAutoResize?: 'WIDTH_AND_HEIGHT' | 'HEIGHT' | 'TRUNCATE' | 'NONE';
  /** For a `TEXT` node: the side its lines keep, where the box is wider than its words, or wraps. In a left-to-right plan,
   *  `'RIGHT'` on a text that ends at the end edge (`PartDef.textAlign`, #6432) and absent on every other. In a
   *  right-to-left set (#5510, `rtl-plan.ts`), `'LEFT'` on that text and `'RIGHT'` on the rest. Both executors read
   *  `n.textAlignHorizontal ?? 'LEFT'`. */
  textAlignHorizontal?: 'LEFT' | 'RIGHT';
  /** For a `TEXT` node that HUGS AND WRAPS (#1762, `PartDef.wrap: 'hug'`): the literal px its auto-width box
   *  wraps at. The node stays `WIDTH_AND_HEIGHT` with no `layoutGrow`, so it is as wide as its text up to this
   *  width, and a sibling after it sits right after the last word. DERIVED, not stated: the root's
   *  `placementWidth` less one row gap per sibling (`spacePx`). Applied by the PARENT after the append, beside
   *  `layoutAlign` — Figma takes a max width only on an auto-layout frame or its direct child. Carried ONLY on
   *  such a text, so every other plan is byte-identical; the paste twin splices its line in only for a payload
   *  that carries it. */
  maxWidth?: number;
  /** For a `TEXT` node: the LINE COUNT its box reserves — the node's `minHeight` is this many lines of its
   *  own line height (textarea's `rows`). A COUNT, not pixels, so the plan stays brand-invariant: the
   *  executor multiplies it by the line height the host reports for the node once its style is applied
   *  (`PIXELS` as is, `PERCENT` of the font size), and writes the product at paste — the `absoluteInset`
   *  division of labor, for the same reason (Figma's `minHeight` takes a number, not a variable). Applied
   *  by the PARENT after the append, because a minimum size is a property of an auto-layout CHILD. Carried
   *  ONLY on a text part declaring `lines`, so every other plan is byte-identical. Set from `PartDef.lines`,
   *  resolved to the named prop's default. */
  minLines?: number;
  /** For a top-aligned ROW (#3360, `PartDef.firstLine`): the glyph in `glyphCell` centers on the first line of `text` in
   *  `textCell`. NAMES, not pixels, so the plan stays brand-invariant: the executor reads the text's line height off the
   *  node its style was applied to and the glyph's size off the `glyph` variable (`resolveForConsumer`), and writes
   *  `textCell.paddingTop` = max(0, glyph − line) ÷ 2 and `glyphCell.paddingTop` = max(0, line − glyph) ÷ 2 — the
   *  `minLines` division of labor, since Figma's padding binds one variable and never a max or a half of two. After the
   *  flow pass, because the cells and the text must exist. `text` may name a NESTED_INSTANCE, whose one text layer gives
   *  the line, and `textCell` may be the first child of a column child of this row (#2456); both are read off the tree, so
   *  the field says neither. Carried ONLY on such a row, so every other plan is
   *  byte-identical. In `readVarsOwn`, so the emit gate verifies the glyph variable's name. */
  firstLine?: { glyph: string; text: string; glyphCell: string; textCell: string };
  /** Cross-axis child FILL (#1503): `'STRETCH'` when this in-flow child should span its parent's CROSS axis
   *  (a column's width, a row's height) rather than hug its own content — the twin of `layoutGrow`'s main-axis
   *  fill above. Figma's `layoutAlign: 'STRETCH'` is the only non-deprecated per-child cross-axis stretch. A
   *  CHILD-side property applied to the child by its PARENT at build time (both executors' child loops), so it
   *  reaches a nested INSTANCE the child neutralizer returns early on. Carried ONLY when the def part sets
   *  `crossAxisFill`, so every other node's plan is byte-identical — both executors read a plain `n.layoutAlign`
   *  and every unstretched node keeps Figma's `INHERIT`. Set from `PartDef.crossAxisFill`. */
  layoutAlign?: 'STRETCH';
  /** A NESTED INSTANCE's own sizing mode on the axis it fills (#1751): `FIXED`, keyed by the nested root's
   *  own axis name (a column's width is its COUNTER axis). A stretched instance whose root hugs goes on
   *  hugging — the supplier (`layoutAlign`) is half of a fill, and this is the other half. Applied by the
   *  PARENT after the append, beside `layoutAlign`, because the child neutralizer returns early on an
   *  instance. Carried ONLY on a `nest` that fills (`fillsAxis`), so every other plan is byte-identical.
   *  And `layoutSizingHorizontal: 'FILL'` on a grid and on each of its children (#2934): a grid has no primary or counter
   *  axis to name, and Fill is what a cell's card is set to by hand. */
  instanceSizing?: { primaryAxisSizingMode?: 'FIXED'; counterAxisSizingMode?: 'FIXED'; layoutSizingHorizontal?: 'FILL' };
  /** For the icon instance inside an INSET part (#2380, #1346): the fraction of its parent frame's box the
   *  instance occupies, centered — checkbox's `mark` and `dash` at 0.8. Carried ONLY on that child, so every
   *  other plan is byte-identical.
   *
   *  A FRACTION, not a size: the parent frame carries the bound box (`size.{size}.control`), and the PARENT
   *  places this child after its own size is written — sized `glyphInset` of the parent's width and height,
   *  at `(1 - glyphInset) / 2` of each from the top-left, with `SCALE` constraints so a box the brand or a
   *  mode later resizes scales the instance with it. No token is minted for 0.8 × box (the reason #1346 padded
   *  the artboard instead), and the ink lands where the padded artboard drew it: 0.8 × box × the grid.
   *
   *  The parent has no auto-layout, so the position holds. Read back against the parent's box
   *  (`anatomy-readback.ts`). */
  glyphInset?: number;
  /** For a `GLYPH`: the literal square px the glyph frame is built at (#1340). Carried ONLY when the def
   *  sets it, so every existing glyph's plan is byte-identical; the executor resizes the imported frame to
   *  it after the SVG import (the outline's SCALE constraints scale the drawn grid to fill), instead of
   *  binding a token via `size`. See `PartDef.glyphPx` for why a literal and not a bound size. */
  glyphPx?: number;
  /** For a `CONTENT_SLOT` (#2646): the part's `slotSettings`, copied as declared. Written on the set's SLOT property,
   *  not on the node; carried here because the set's properties are derived from the nodes the plans build. */
  slotSettings?: SlotSettingsPlan;
  /** For a `CONTENT_SLOT` (#2646): the part's `preferred`, as DEF IDS (each the name of the set it builds). The
   *  executors resolve each to that set's key when they write the SLOT property, and name any that is not built. */
  slotPreferred?: string[];
  /** For a `CONTENT_SLOT` (#2661): the part's `preferredWhenBuilt`, as DEF IDS. Written with `slotPreferred` when the
   *  file has the set; a def not built is left out without a miss, because the slot does not need it (Q386). */
  slotPreferredWhenBuilt?: string[];
  /** For a `CONTENT_SLOT` a switch shows (#5577): its SLOT property's panel name, `↳ <layer name>`. The layer keeps the
   *  plain name. Absent, the property is named for the layer, as Figma names it. */
  slotProp?: string;
  children: FigmaNodePlan[];
};

/** A native slot's constraints (#2646), the four Figma `SlotSettings` fields a def may declare. */
export type SlotSettingsPlan = { minChildren?: number; maxChildren?: number; allowPreferredValuesOnly?: boolean; displayEmptyByDefault?: boolean };

/**
 * Where in the variant grid a plan sits. A coordinate carrying none of the axes a def's `paintKeys`
 * name means "structure only" — the plan carries no paints at all, which is what every caller before
 * #487 step 3 wanted and still gets. Carry them, and the plan is one fully-skinned variant.
 *
 * `intent` and `appearance` are NAMED rather than left to the index signature because three of this
 * file's own functions read them by name (`planComponentName` writes them in a fixed position in the
 * member name), so they are part of the projection's shape and not merely data. The index signature is
 * what makes a def's OWN axes reachable — `tone`, `color`, `style` — without which a `paintKeys`
 * template naming one could be declared and never filled (#758). `state` is named for the same reason
 * as the first two and is not a `variants` axis at all.
 */
export type VariantCoord = { intent?: string; appearance?: string; state?: string } & Record<string, string | undefined>;

/**
 * What a caller hands `figmaAnatomyPlan`: the boolean slot toggles and the swap target, plus any axis
 * coordinate the def declares.
 *
 * It is NOT `… & VariantCoord`, and the reason is worth the line. That intersection typechecks inside
 * the engine's own `tsconfig` and fails under the plugin's, because `leading: boolean` collides with a
 * `Record<string, string | undefined>` index signature — the engine is buildless and only the plugin's
 * `tsc --noEmit` reached it. So the index signature widens to admit the booleans, and `axisValue()`
 * below narrows on the way out: a coordinate is a string or it is not a coordinate.
 */
export type PlanSlots = { leading?: boolean; trailing?: boolean; swapTarget?: string } & {
  intent?: string;
  appearance?: string;
  state?: string;
} & Record<string, string | boolean | undefined>;

/**
 * One Figma COMPONENT PROPERTY to declare on the assembled set (#487 step 6).
 *
 * Names, not ids, for the reason `FigmaNodePlan.propertyRef` gives. `default` is deliberately typed
 * as the union Figma's `addComponentProperty` accepts *for the corresponding type* — measured, not
 * assumed: an `INSTANCE_SWAP` default is a node **id** string (`'73:37'`), and `key`, `''`, `null`
 * and `undefined` are each rejected with *"Property value is incompatible"*. So a swap's default
 * cannot be computed offline at all, and this carries the target's NAME for the payload to resolve.
 */
export type FigmaPropertyPlan =
  | { name: string; type: 'TEXT'; default: string }
  | { name: string; type: 'BOOLEAN'; default: boolean }
  /** `swapTarget` is a component NAME; the payload resolves it to the node id Figma demands. A
   *  target that does not resolve makes the property unbuildable rather than merely undefaulted,
   *  which is why the payload reports it as a miss instead of substituting something. */
  | { name: string; type: 'INSTANCE_SWAP'; swapTarget: string;
      /** #4164 (owner decision A): the swap's target is a core icon, so the executors write every icon component the file
       *  holds (`icon/<glyph>`) as the property's preferred values, which Figma lists first in the swap picker. */
      preferIcons?: true }
  /** A NATIVE SLOT (#2417): no default (Figma refuses one for SLOT), and declared by the slot node itself, which
   *  `createSlot` makes and the combine merges by name. The executors verify it rather than add it. */
  | { name: string; type: 'SLOT'; slotSettings?: SlotSettingsPlan; preferred?: string[]; preferredWhenBuilt?: string[];
      /** #5577: the slot's part name, where the property's differs. Figma names the property for the layer, so the
       *  executors rename the property from this to `name`, and Figma then names the layer for it (`layerPart`, #5789). */
      layer?: string };

export type AnatomyPlan = {
  component: string;
  /** ABSENT where the def declares no `size` axis (#795) — a caption or a focus ring has one type
   *  scale, so there is no size coordinate to carry and `planComponentName` writes none. Optional
   *  rather than `''`: an empty string is a value that reads as a size everywhere it is interpolated,
   *  which is how `size=` would have come back as a real-looking empty coordinate. */
  size?: string;
  slots: { leading: boolean; trailing: boolean };
  /** WHICH of the two slots are real Figma AXES — `figmaProperties.slotAxes` names, carried onto the
   *  plan for the same reason `gridAxis` is (`planComponentName` and `planSetLayout` receive plans,
   *  never the def).
   *
   *  It exists because the member NAME is a wire format, not a label: `combineAsVariants` derives a
   *  set's properties from its members' names, so a coordinate in the name IS a property in the
   *  designer's panel. `slots` alone cannot answer whether to write one — `leading: false` is both
   *  "this member has no leading visual" (Button, where the two values are two real boxes per #326)
   *  and "this component has no such slot at all" (IconButton, whose icon is required). Emitting it
   *  unconditionally made those identical, and gave IconButton's set two single-valued phantom
   *  properties: a def declaring FOUR axes projecting a set carrying SIX.
   *
   *  Found by the axis-parity gate (`figmaAxisNames` vs the axes a real name emits), which is the
   *  189-vs-756 defect in the mirror direction — there the emitter carried axes the declaration did
   *  not, here the declaration was right and the emitter added two. Same gate, both directions,
   *  because it compares a declaration against a parsed name rather than against another count. */
  slotAxes: string[];
  /** The Figma DISPLAY name for each slot axis that DECOUPLES it (#1309/#1380), keyed by the CODE axis
   *  name in `slotAxes` — so `planComponentName` and `planSetLayout`'s cohort key write the panel label
   *  (`leading icon`) into the member coordinate while the code axis stays `leading`. Carried on the plan
   *  for the same reason `slotAxes` is — the writers receive plans, never the def.
   *
   *  PRESENT ONLY when at least one slot axis sets a `figmaName` that differs from its code name, and then
   *  carrying ONLY those entries — OMITTED entirely otherwise. That omission is load-bearing: `planStamp`
   *  (lint-component-surface, #1252) hashes the whole plan, so a field present-but-empty on every def would
   *  move EVERY digest. A reader defaults an absent entry to the code name. */
  slotFigmaNames?: Record<string, string>;
  /** A variant axis's Figma display name (#2571, `FigmaProperties.variantAxisNames`), keyed by code name, ONLY for
   *  the axes whose display name differs, and the whole field OMITTED when none do, so every other plan (and its
   *  `planStamp`) is byte-identical. Every member-name segment for a renamed axis is written under this name. */
  axisFigmaNames?: Record<string, string>;
  /** Where in the variant grid this plan sits — `{}` for a structure-only plan. Carried so the
   *  payload can name the component after its own coordinate, and so a gate can tell a plan that
   *  legitimately has no paints from one that dropped them. */
  coord: VariantCoord;
  /** The def's `variantAxes`, in DECLARATION order, minus `size` — the order `planComponentName` writes
   *  the coordinate in (#795).
   *
   *  Carried onto the plan for exactly the reason `slotAxes` and `gridAxis` are: `planComponentName`
   *  receives PLANS, never the def, and it used to write `intent` then `appearance` from two hardcoded
   *  lines. That was Button's declaration order transcribed into the writer, so a def whose axis was
   *  named anything else — `field-message`'s `tone` — projected a coordinate the NAME did not carry, and
   *  four members came back named `""`. Byte-identical output for every existing def, because all four
   *  declare `['intent', 'appearance', 'size']` and this preserves declaration order. */
  gridAxisOrder: string[];
  root: FigmaNodePlan;
  /** On a member of an `rtlSets` set: its set's property names in the order the panel lists them, which is the
   *  left-to-right set's (#5510, owner decision 2026-12-22, Q-RC1 A). `planSetProperties` reads layer order, which a
   *  reversed row turns around, so it sorts by this where a plan carries it. A left-to-right plan carries one only where its def
   *  puts several switches first (`figmaProperties.panelFirst`), and it lists those alone: the rest keep their order after them. */
  propertyOrder?: string[];
  /** The Figma name of the switch the panel lists first (#5577, `figmaProperties.panelFirst`), on the plan for `gridAxis`'s
   *  reason. Omitted where the def names none, or several (`propertyOrder`). */
  panelFirst?: string;
  /** Carried onto the plan rather than dropped, so the ceilings travel WITH the artifact that
   *  fails to honor them. A plan whose `codeOnly` is empty is claiming Figma holds everything. */
  codeOnly: string[];
  derived: Record<string, string>;
  /** Which axis the def wants across the set's COLUMNS (#656) — `figmaProperties.gridAxis`, carried
   *  onto the plan for the same reason `codeOnly` is: `planSetLayout` receives PLANS, never the def,
   *  and a layout decision the def made has to travel with the artifact it describes. Absent when the
   *  def declares no preference, which `planSetLayout` resolves by cardinality. */
  gridAxis?: string;
  /** Where While pressing goes on a set with no `pressed` look (#2428, `figmaProperties.pressState`), on the plan for
   *  `gridAxis`'s reason: the reactions are planned from plans, never the def. OMITTED where the def declares none. */
  pressState?: string;
  /** Axes on which this def's box legitimately moves (#1010) — `figmaProperties.footprintVaries`, on the
   *  plan for `gridAxis`'s reason and read by `planSetLayout` when it builds the footprint cohort key.
   *  Always an array, empty for the defs that make no such claim, because the cohort key concatenates it
   *  and an `undefined` there would read as a segment rather than as none. */
  footprintVaries: string[];
  /** The footprint rule's one named exception (#5388, owner decision B, 2026-12-15): a pin held only at some values
   *  of an axis (`PartDef.pin.at`, "Locked to edges" on a button). Where the pin holds, the slot reserves its edge
   *  room; where it does not, the icon sits beside the label and the reserve goes with it, so the box is narrower by
   *  design. `planSetLayout` writes `pinned=true|false` into the cohort key, keyed on whether the MEMBER HOLDS a pinned
   *  icon (#5394 review), never on its appearance alone: a filled button with no icon pins nothing and reserves nothing,
   *  so it stays `pinned=false` and is compared with a text button with no icon. Members are compared with members that
   *  pin the same way: an edged member with an icon against the others with that icon, everything else together.
   *  Nothing else is exempted, and every other comparison stands. `axis` and `slots` (the slot axes whose part carries
   *  the pin) under their Figma names, because the payload's `cellOf` re-derives the key from member names. OMITTED
   *  where no pin carries `at`, so every other def's plan, digest and cohort key are as they were. */
  pinAt?: { axis: string; values: string[]; slots: string[] };
  /** WHEN each projected axis changes (#1611) — every `variantAxes` entry and the state axis, keyed by
   *  the name the member coordinate spells, read through `axisKindOf` so an unclassified axis arrives as
   *  `runtime`. On the plan for `gridAxis`'s reason (`planSetLayout` never receives the def), and on it
   *  for its READERS too: the plan is the artifact an agent or the plugin holds, and "which of these
   *  coordinates does a live instance switch between" is the question `ComponentDef.axisKinds` answers.
   *  The footprint cohort holds every `authoring` axis fixed and compares across the `runtime` ones. */
  axisKinds: Record<string, AxisKind>;
};

/**
 * Root-relative token ref → the emitted Figma variable name, MINUS THE BRAND ROOT. The emitters
 * slash-path the same dotted path, so this is the whole mapping — but it is stated once, here, rather
 * than inlined at each call site where a drift would be invisible.
 *
 * THE ROOT IS NOT PART OF IT, AND THAT IS A DESIGN DECISION #1097 FORCED RATHER THAN AN OMISSION.
 *
 * Since #1097 every emitted variable is named `<root>/<tail>`, so this function no longer returns a name
 * a Figma file carries: it returns the TAIL. The alternative was to thread the brand root through
 * `figmaAnatomyPlan` and `figmaAnatomySet`, and the reason not to is that a PLAN IS BRAND-AGNOSTIC —
 * `figmaAnatomySet(button)` is one answer for every brand, which is why seven gates, the studio's
 * member-count read and the plugin's set enumeration can call it with a def and nothing else. Rooting
 * the plan would make each of them ask "whose brand?" about a question that does not have a brand in it.
 *
 * So the root enters where a plan MEETS A FILE, and there are exactly FOUR such places:
 *
 *   1. `PAYLOAD_PREAMBLE`'s `byName` — the CLI paste path, keyed by tail off the live variables.
 *   2. `apps/plugin/src/write-components.ts`'s `byName` — the plugin executor, the same way.
 *   3. `planBindingErrors`'s `emitted` — the offline gate, whose caller reads `out/figma/<brand>/*.json`
 *      and must key it by tail to match.
 *   4. `lint-absolute-inset.ts`'s `floatVars` — the gap gate, which resolves a def's `inset`/`strokeInset`
 *      refs against the FLOATs in a brand's committed export, and so keys that export by tail too.
 *
 * The fourth is the one this list got wrong, and the way it went wrong is the reason the list exists. It
 * said "exactly three" through the whole of #1097 while `floatVars` was keyed by FULL emitted name against
 * a root-relative plan name — so every lookup missed, the gap arm ran **zero** checks, and the gate printed
 * a pass. Not a loud failure: a silent one, of exactly the shape the last paragraph promises cannot happen.
 * What caught it was the gate's own vacuity report (it now runs 42 gap checks), not the count of failures,
 * and not this comment. An enumeration that is authoritative for the reader and unenforced against the
 * codebase can be wrong for a whole lane without anything noticing — #1049's shape.
 *
 * All four go through `tailOf`'s positional split rather than stripping a named prefix, so none of them
 * spells a root and all four work for a client namespace we have never seen. If a fifth appears, it
 * belongs on this list; a consumer that compares a plan name against a ROOTED name will find nothing and
 * report every binding missing — which is loud only if that consumer counts what it *did* resolve, which
 * is the lesson of the fourth.
 *
 * A page-grid token is one path per breakpoint in code (`grid.md.card-gap`) and one variable with a mode per breakpoint in
 * Figma (`grid/card-gap`, #2934), so a def names the `md` path, which every brand has, and the breakpoint drops here. The
 * pattern is written inside: the agent paste lifts this function alone.
 */
export const figmaVarName = (ref: string): string => ref.replace(/^grid\.(?:xs|sm|md|lg|xl|2xl|3xl)\./, 'grid.').replace(/\./g, '/');


/** Composite type ref → the emitted Figma TEXT STYLE name. Note the asymmetry with
 *  `figmaVarName`: text styles drop the `type.` root (`type.label.md.emphasis` →
 *  `label/md/emphasis`) because they live in their own namespace rather than a variable
 *  collection. Stating it here is what stops the two mappings being assumed identical. */
export const figmaTextStyleName = (ref: string): string => ref.replace(/^type\./, '').replace(/\./g, '/');

/** Shadow ref → the emitted Figma EFFECT STYLE name (#2609): `shadow.xl` → `shadow/xl`, the LIGHT-mode style
 *  `emit-figma-styles.ts` writes for that step. A ref outside `shadow.` has no effect style, so it throws here
 *  rather than naming a style no file holds. */
export const figmaEffectStyleName = (ref: string): string => {
  if (!/^shadow\.[a-z0-9-]+$/.test(ref)) throw new Error(`elevation binds '${ref}', which is not a shadow step — only a 'shadow.<step>' ref has an effect style`);
  return ref.replace(/\./g, '/');
};

/**
 * A `vector` part's glyph name → its path data (#864).
 *
 * THROWS on a name the vocabulary does not hold, and that is the field's whole value over authoring the
 * path inline. #864 was `icon` building four empty artboards: the geometry existed in `ICON_PATHS`, the
 * def imported `ICON_NAMES` for its prop enum, and nothing connected the two — so every gate was
 * legitimately green over a component that rendered nothing. A miss resolved to `undefined` here would
 * rebuild precisely that, one tier further in and harder to see.
 *
 * The message names the def, the part and the nearest few real glyphs, because the realistic causes are a
 * typo and a set swap (`icon-set.ts`'s whole purpose is that a client's branded set replaces ours), and
 * both are answered by seeing what the vocabulary actually holds.
 */
const glyphPath = (defId: string, part: string, glyph: string | undefined, brand?: ComponentDef['brandGlyphs']): string => {
  // Unreachable through `validateComponentDef`, which refuses a vector part with no glyph — this is the
  // backstop for a caller that skipped it, the same relationship every other throw in this file has.
  if (!glyph) throw new Error(`${defId}: anatomy part '${part}' is kind 'vector' and names no glyph`);
  // THE BRAND'S ART FIRST (#3076): a glyph the brand input carries, whether a name of its own or a Prism3 name it
  // redraws (Q5 A), is drawn from `brandGlyphs`, which only `applyIconMap` writes.
  const path = brand?.[glyph]?.path ?? ICON_PATHS[glyph as keyof typeof ICON_PATHS];
  if (!path) {
    // Nearest by shared prefix, which is what a typo and a renamed glyph both produce. Not a full edit
    // distance: this is an error message, and the cheap heuristic answers both realistic causes.
    // A name the role rename removed (#5131) names its successor instead.
    const now = iconSuccessor(glyph);
    const near = now ? [] : ICON_NAMES.filter((n) => n.startsWith(glyph.slice(0, 3))).slice(0, 5);
    throw new Error(
      `${defId}: anatomy part '${part}' names glyph '${glyph}', which is not in the icon vocabulary` +
      `${now ? ` — use '${now}', the name that replaced it.` : ''}` +
      `${near.length ? ` — did you mean ${near.map((n) => `'${n}'`).join(', ')}?` : ''}` +
      ` The vocabulary is ICON_SOURCES in icon-set.ts (${ICON_NAMES.length} glyphs); a glyph is added by dropping the .svg in icons/ and mapping it there.`,
    );
  }
  return path;
};

/**
 * A `vector` part's `glyph` field resolved AT ITS COORDINATE — `'{name}'` → `'check'` (#864).
 *
 * Why this exists is worth stating, because the first working version of this branch did not have it and
 * was wrong in exactly #864's own shape. `PartDef.glyph` is a static per-part string, so a set enumerated
 * over a 40-value `name` axis projected 40 members that every gate accepted — the right count, the right
 * names, one chunk, no throw — **all carrying the same outline**. Measured, not feared: member 0
 * `arrow-down` and member 38 `status-warning-solid` both came back with the `check` path. That is a
 * component that builds and shows the wrong thing with the suite green, which is #864 reproduced one tier
 * in, and the reason the fix is a substitution rather than a per-glyph def.
 *
 * An unfillable placeholder THROWS rather than passing the raw `'{name}'` to `glyphPath`. Both would fail
 * — `'{name}'` is not in the vocabulary — but the messages answer different questions, and the caller who
 * forgot to pass a coordinate is not helped by a list of glyphs it might have meant.
 *
 * Substitution uses `paintKeyPlaceholders`, the same `{...}` reader `fillPaintKey` uses, so the def tier
 * has ONE placeholder grammar rather than a second one that drifts. It deliberately does NOT reuse
 * `fillPaintKey` itself: that returns `undefined` for an unfillable template because a ragged paint grid
 * is legitimate, and a glyph silently going missing is the defect above.
 */
const resolveGlyph = (
  defId: string,
  part: string,
  glyph: string | undefined,
  coord: VariantCoord,
  mapped?: Record<string, string>,
): string | undefined => {
  if (glyph === undefined) return undefined;
  let out = glyph;
  for (const ph of paintKeyPlaceholders(glyph)) {
    const value = coord[ph];
    if (value === undefined)
      throw new Error(
        `${defId}: anatomy part '${part}' names glyph '${glyph}', but no '${ph}' was given at this coordinate — a vector whose glyph is chosen by an axis cannot be projected without that axis, and filling it with anything else would draw one outline for every member`,
      );
    out = out.replace(`{${ph}}`, value);
  }
  // The name is returned as it is, for `glyphPath` to accept or refuse. A brand's icon map that reaches a templated name
  // is carried on the part (`mappedGlyphs`, #2797) and applied to the filled name.
  return mapped && Object.prototype.hasOwnProperty.call(mapped, out) ? mapped[out] : out;
};

/**
 * `ICON_VIEWBOX` parsed to the `[width, height]` the plan carries.
 *
 * Parsed rather than hard-coded to 24 for the reason `glyphViewBox` exists at all: the executors compare
 * the built frame's box against the artboard the document declared, so the artboard is an input to a
 * read-back and a stale constant would make every glyph's box "correct" against the wrong number.
 * `emit-icons.ts` asserts every source viewBox is exactly this string, so there is one artboard per set
 * and this reads it from the set.
 */
const viewBoxDims = (): [number, number] => {
  const [, , w, h] = ICON_VIEWBOX.split(/\s+/).map(Number);
  if (!w || !h) throw new Error(`icon-glyphs: ICON_VIEWBOX '${ICON_VIEWBOX}' is not '<minX> <minY> <width> <height>' with non-zero dimensions`);
  return [w, h];
};

/**
 * One glyph's path assembled into the SVG DOCUMENT `figma.createNodeFromSvg` takes (#864).
 *
 * Built here rather than stored in `icon-glyphs.ts` because the document is a fact about the CONSUMER —
 * Figma's importer — and the vocabulary is a fact about the set. `emit-icons.ts` asserts each source is
 * one `<path>` on `ICON_VIEWBOX` with `fill="currentColor"` and no stroke, group or transform, so the
 * document reassembled from `ICON_PATHS` is byte-equivalent in the ways the importer reads. Regenerating
 * from the parts also means a glyph cannot arrive here carrying markup the gate never saw.
 *
 * `width`/`height` are written as well as `viewBox`, and that is what makes the returned frame the
 * ARTBOARD: an importer given only a viewBox is free to size the result to the ink, which is the 14×2
 * `minus` this whole shape exists to avoid. The two must agree with the viewBox, so both come from it.
 *
 * `fill="currentColor"` is preserved from the source and is not the ink. Figma has no `currentColor`, so
 * the importer resolves it to a literal black — the paint that matters arrives afterwards, on the VECTOR
 * inside, from `descendantFills`. Carrying it anyway keeps this document identical to the source file,
 * which is what makes `emit-icons.ts`'s assertions about the source assertions about this too.
 */
/**
 * THE ARTBOARD a glyph document declares: the set's own square, as the `viewBox` string and the `[w, h]` the
 * built frame must come back as — one derivation for both, so the document and its read-back cannot disagree.
 * It used to be padded by `glyphScale` (#1346) to inset checkbox's marks; since #2380 an icon-set glyph is an
 * instance of its icon component and the inset is placed on that instance (`FigmaNodePlan.glyphInset`), so
 * every glyph still drawn inline is drawn on the unpadded square.
 */
const glyphArtboard = (): { viewBox: string; dims: [number, number] } => ({ viewBox: ICON_VIEWBOX, dims: viewBoxDims() });

const glyphDocument = (path: string, fillRule?: string): string => {
  const ab = glyphArtboard();
  return `<svg width="${ab.dims[0]}" height="${ab.dims[1]}" viewBox="${ab.viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">` +
  // `fill-rule` is written only when the source declared a non-default one (#1012). It sits BEFORE `d`
  // the way the source authored it, and it is the attribute that keeps a lettered disc's counters cut
  // OUT rather than filled solid — Figma's importer honours it, so a glyph that stored `evenodd` renders
  // as drawn. Absent means `nonzero`, the default both SVG and Figma already assume, so the string is
  // byte-identical to before for every glyph that needs no rule.
  `<path ${fillRule ? `fill-rule="${fillRule}" ` : ''}d="${path}" fill="currentColor"/></svg>`;
};

/** `glyphDocument` for a resolved glyph NAME — looks its path and (sparse) winding rule up together, so
 *  the two lookups stay in one place and the caller passes a name rather than re-deriving both (#1012). */
const glyphSvgFor = (defId: string, part: string, glyph: string | undefined, brand?: ComponentDef['brandGlyphs']): string => {
  // A COMPONENT-OWNED glyph (#1670) is looked up first: geometry a component draws that is deliberately not
  // in the icon set (the spinner), composed of several filled layers, each carrying its own layer opacity.
  // Same artboard, same `fill="currentColor"` convention, one `<path>` per layer in drawing order; `id`
  // names the layer the importer builds.
  const layers = glyph ? componentGlyph(glyph) : undefined;
  if (layers) {
    const ab = glyphArtboard();
    return `<svg width="${ab.dims[0]}" height="${ab.dims[1]}" viewBox="${ab.viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">` +
      layers.map((l) => `<path id="${l.id}" ${l.fillRule ? `fill-rule="${l.fillRule}" ` : ''}${l.opacity !== undefined ? `opacity="${l.opacity}" ` : ''}d="${l.d}" fill="currentColor"/>`).join('') +
      '</svg>';
  }
  const own = glyph ? brand?.[glyph] : undefined;
  return glyphDocument(glyphPath(defId, part, glyph, brand), own ? own.fillRule : glyph ? ICON_FILL_RULES[glyph as keyof typeof ICON_PATHS] : undefined);
};

/** The def whose emitted components ARE the provider logos (#2343): `provider-logo`, `emitAsComponents` like `icon`, each
 *  mark its own `provider-logo/<kind>/<name>` component. Its glyph resolves against the MARK vocabulary, never the icon
 *  set, and its document carries the provider's literal fills: the part takes no ink (`descendantFills`). */
export const PROVIDER_LOGO_DEF_ID = 'provider-logo';

/** A provider logo's document and artboard by name (#2343). THROWS on a name the mark vocabulary does not hold, for
 *  `glyphPath`'s reason: a miss resolved to nothing would build an empty artboard. */
const providerLogoGlyph = (defId: string, part: string, mark: string | undefined): { svg: string; dims: [number, number] } => {
  const doc = mark ? PROVIDER_LOGO_DOCUMENTS[mark as keyof typeof PROVIDER_LOGO_DOCUMENTS] : undefined;
  if (!mark || !doc)
    throw new Error(`${defId}: anatomy part '${part}' names mark '${String(mark)}', which is not in the provider-logo vocabulary — the vocabulary is PROVIDER_LOGO_SOURCES in provider-logo-set.ts (${PROVIDER_LOGO_NAMES.length} marks); a mark is added by dropping its .svg in marks/<kind>/, mapping it there and recording its provenance`);
  const box = PROVIDER_LOGO_BOXES[mark as keyof typeof PROVIDER_LOGO_BOXES];
  return { svg: doc, dims: [box[0], box[1]] };
};

/**
 * THE NAME OF ONE STANDALONE COMPONENT (#1012): a def built with `figmaProperties.emitAsComponents` leaves each member as
 * its own top-level component, named `<def id>/<the member's value on its one projected axis>` (`icon/search`,
 * `provider-logo/payment/visa`, `spinner/small`). The executors write the same shape. Since #5123 the component contract
 * records every such name (`standaloneComponentNames`), so a change here that renames them all fails that gate as MAJOR.
 */
export const standaloneComponentName = (defId: string, value: string): string => (value === '' ? defId : `${defId}/${value}`);

/** Is `name` one of the standalone components `defId` builds: `<id>/<value>`, or `<id>` itself for a def with no axis
 *  (#5436)? The one test every reader of a file's standalone components asks, so the two name shapes cannot drift. */
export const isStandaloneComponentOf = (name: string, defId: string): boolean => name === defId || name.startsWith(`${defId}/`);

/** Every standalone component a def builds, in its axis order, or none for a def built as a set. A def built this way
 *  projects at most ONE variant axis (each name has room for one value); with none it builds one component named by
 *  its id (#5436, owner decision Q5436.6 A). More is refused by throwing, not guessed at. */
export const standaloneComponentNames = (def: ComponentDef): string[] => {
  const fp = def.figmaProperties;
  if (!fp?.emitAsComponents) return [];
  const [axis, ...more] = fp.variantAxes;
  if (more.length) throw new Error(`${def.id}: builds standalone components (emitAsComponents) but projects ${fp.variantAxes.length} variant axes; a standalone name carries one value`);
  if (axis === undefined) return [standaloneComponentName(def.id, '')];
  const values: readonly (string | number)[] = (def.variants as Readonly<Record<string, readonly (string | number)[] | undefined>> | undefined)?.[axis] ?? [];
  return values.map((v) => standaloneComponentName(def.id, String(v)));
};

/** The component a provider logo is (#2343): `provider-logo/<kind>/<name>`, the name `emitAsComponents` gives each member. */
export const providerLogoComponentName = (mark: string): string => standaloneComponentName(PROVIDER_LOGO_DEF_ID, mark);

/** The def whose emitted components ARE the icon set: `icon`, which is `emitAsComponents`, so each glyph is
 *  its own top-level component named `icon/<glyph>` (#1012). Every icon-set glyph inside another component is
 *  an instance of one of them (#2380). */
export const ICON_DEF_ID = 'icon';
/** The component a glyph of the icon set is an instance of (#2380). */
export const iconComponentName = (glyph: string): string => standaloneComponentName(ICON_DEF_ID, glyph);
/** The icon a swap shows until a designer picks one (`icon/placeholder`, named `placeholder` until #5123). It
 *  stays a swap's default but is never one of its preferred values (#4164, owner decision 2026-11-20): the list offers
 *  icons to pick. */
export const ICON_PLACEHOLDER = iconComponentName('placeholder');
/** The layer name of the icon instance an INSET part wraps (#2380, `FigmaNodePlan.glyphInset`): checkbox's
 *  `mark` and `dash` are each a frame holding one instance named this. */
export const ICON_INSET_CHILD = 'glyph';

/** One host preference for a default item of a nested component (#2661, Q418) — see `FigmaNodePlan.nestItemPrefer`. */
export type NestItemPrefer = { item: string; prefer: string; variant: Record<string, string> };

/** One per-instance override on a nested instance (#2645) — see `FigmaNodePlan.nestOverrides`. */
export type NestOverride = { property: string; type: 'TEXT' | 'INSTANCE_SWAP'; value: string; /** #2781: the layer inside the nested instance that has the property, where it is not the instance itself. */ part?: string } | { property: string; type: 'BOOLEAN'; value: boolean };

/**
 * A PART'S OVERRIDES, RESOLVED against the nested def (#2645): each `texts` key to the Figma name of the nested def's
 * TEXT property, each `swaps` key to the Figma name of its INSTANCE_SWAP property with the glyph resolved to the icon
 * set's component, each `booleans` key to the Figma name of its switch (#4421). A `texts` key `part/key` is the text of the
 * component that part nests (#2781). THROWS on a key the nested def does not declare and on a glyph the icon set does not draw, so a
 * misspelled override fails the projection rather than building an instance that silently keeps its default.
 */
export const nestOverridesOf = (defId: string, partName: string, p: PartDef, brand?: ComponentDef['brandGlyphs']): NestOverride[] | undefined => {
  if (!p.overrides) return undefined;
  const nested = componentDefs.find((d) => d.id === p.nests);
  const fp = nested?.figmaProperties;
  if (!nested || !fp) throw new Error(`${defId}: anatomy part '${partName}' declares overrides on '${String(p.nests)}', which is no projected def — an override is set through the nested component's own properties (#2645)`);
  const out: NestOverride[] = [];
  for (const [path, value] of Object.entries(p.overrides.texts ?? {})) {
    const cut = path.indexOf('/'), part = cut < 0 ? undefined : path.slice(0, cut), key = path.slice(cut + 1);
    const at = part === undefined ? nested : componentDefs.find((d) => d.id === nested.anatomy?.parts[part]?.nests);
    if (!at) throw new Error(`${defId}: anatomy part '${partName}' overrides text '${path}', and '${nested.id}' has no part '${part}' that nests a component (#2781)`);
    const texts = at.figmaProperties?.texts, t = texts?.[key];
    if (!t) throw new Error(`${defId}: anatomy part '${partName}' overrides text '${path}', which '${at.id}' does not declare — its texts are [${Object.keys(texts ?? {}).join(', ') || 'none'}] (#2645)`);
    out.push({ property: textFigmaName(key, t), type: 'TEXT', value, ...(part === undefined ? {} : { part }) });
  }
  // An update reads what people typed on the placed copies right before it writes here, with nothing awaited between (`heldInside`).
  if (new Set(out.map((o) => ('part' in o ? o.part : undefined)).filter(Boolean)).size > 1 || (p.overrides.booleans && out.some((o) => 'part' in o)))
    throw new Error(`${defId}: anatomy part '${partName}' overrides texts in more than one part of '${nested.id}', or beside a boolean — one part, and no boolean, is what an update can keep people's words across (#2781)`);
  for (const [key, glyph] of Object.entries(p.overrides.swaps ?? {})) {
    const v = fp.swaps?.[key];
    if (!v) throw new Error(`${defId}: anatomy part '${partName}' overrides swap '${key}', which '${nested.id}' does not declare — its swaps are [${Object.keys(fp.swaps ?? {}).join(', ') || 'none'}] (#2645)`);
    if (!(ICON_NAMES as readonly string[]).includes(glyph) && !brand?.[glyph]) throw new Error(`${defId}: anatomy part '${partName}' swaps '${key}' to '${glyph}', which is no glyph the icon set draws${iconSuccessor(glyph) ? `; use '${iconSuccessor(glyph)}', the name that replaced it` : ''} (#2645)`);
    out.push({ property: swapFigmaName(key, v), type: 'INSTANCE_SWAP', value: iconComponentName(glyph) });
  }
  for (const [key, value] of Object.entries(p.overrides.booleans ?? {})) {
    const b = fp.booleans?.[key];
    if (!b) throw new Error(`${defId}: anatomy part '${partName}' overrides boolean '${key}', which '${nested.id}' does not declare — its booleans are [${Object.keys(fp.booleans ?? {}).join(', ') || 'none'}] (#4421)`);
    out.push({ property: booleanFigmaName(key, b), type: 'BOOLEAN', value });
  }
  return out;
};

/**
 * The layer opacity each `<path>` of a glyph document declares, in document order — 1 where it declares none.
 * Both executors write it onto the imported VECTORs in the same order (#1670: the spinner's track at 0.2), so
 * the opacity is claimed from the plan (#865) rather than left as whatever the importer set.
 */
export const glyphLayerOpacities = (svg: string): number[] =>
  (svg.match(/<path\b[^>]*>/g) ?? []).map((el) => { const m = /\sopacity="([0-9.]+)"/.exec(el); return m ? Number(m[1]) : 1; });

/**
 * The COMPONENT NAME an overlay swaps in when it names its own component (`nests`, #1670): the nested def's
 * standalone member whose own `size.<value>` binding is the rung the overlay's size binds. So a medium
 * button, whose icon slot binds `icon.size.sm`, swaps in `spinner/small` — the spinner at the slot's own
 * size — and a brand lever that moves the slot's rung (#1667's `buttonContentSize`) moves the member with it.
 *
 * The nested def must emit standalone components (`emitAsComponents`): a variant-set member is named by its
 * coordinate (`size=small`), which is not unique in a file, and both swap consumers look a target up by name.
 * Every failure THROWS, naming the def and the part — a swap that silently fell back to the icon placeholder
 * is the pending spinner this exists to replace.
 */
const nestedSwapTarget = (defId: string, part: string, nests: string, sizeRef: string | undefined): string => {
  const nested = componentDefs.find((d) => d.id === nests);
  if (!nested) throw new Error(`${defId}: anatomy part '${part}' swaps in '${nests}', which is not a registered component def`);
  if (!nested.figmaProperties?.emitAsComponents)
    throw new Error(`${defId}: anatomy part '${part}' swaps in '${nests}', which builds a variant set — a swap target is looked up by component name, so the nested def must emit standalone components (emitAsComponents)`);
  if (!sizeRef) throw new Error(`${defId}: anatomy part '${part}' swaps in '${nests}' and binds no size — the member is chosen by the rung the slot binds`);
  const member = (nested.variants.size ?? []).find((v) => nested.tokens[`size.${v}`] === sizeRef);
  if (!member)
    throw new Error(`${defId}: anatomy part '${part}' binds '${sizeRef}', and '${nests}' has no size member on that rung (its sizes bind ${(nested.variants.size ?? []).map((v) => nested.tokens[`size.${v}`]).join(', ')})`);
  return `${nests}/${member}`;
};

/**
 * A native slot's `preferred` def ids (#2646), each checked against the registry: the schema validates a def alone and
 * has no registry to look in. A preferred value is one component or one set Figma offers in the slot, found by the
 * set's name, which is the def's id. So each id must be a registered def that builds exactly that on its own: it
 * projects to Figma (`figmaProperties`), is not refused alone (`notStandalone`), builds one set rather than a family of
 * standalone components (`emitAsComponents`, whose members have no one key), and is not a building block (a `_` id,
 * which Figma leaves out of a published library, so a file using the library could not insert it). Nor the def itself.
 * Every failure THROWS, naming the def, the part and the id.
 */
const slotPreferredOf = (defId: string, part: string, ids: readonly string[]): string[] => {
  for (const id of ids) {
    const d = componentDefs.find((x) => x.id === id);
    const why = !d ? 'is not a registered component def'
      : id === defId ? 'is this def itself — a set cannot be offered inside its own slot'
      : id.startsWith('_') ? 'is a building block, which Figma leaves out of a published library'
      : !d.figmaProperties ? 'does not project to Figma (no figmaProperties), so there is no set to offer'
      : d.figmaProperties.notStandalone ? `cannot be built on its own (${d.figmaProperties.notStandalone})`
      : d.figmaProperties.emitAsComponents ? 'builds standalone components rather than one set, so it has no one key to offer'
      : null;
    if (why) throw new Error(`${defId}: anatomy part '${part}' prefers '${id}', which ${why}`);
  }
  return [...ids];
};

/**
 * A nest's FALLBACK-ONLY PREFERENCE (#2661, `PartDef.prefersWhenBuilt`), checked against the registry, which the schema
 * has no access to. The preferred set must take the very coordinate the part's `nestVariant` names, so both
 * executors can resolve one member from either set with one coordinate: the same variant axes with the same values,
 * the same state axis, and every text and swap property the part's `overrides` set. Button.Neutral and Button are
 * one factory's output, so they agree; a sibling that drifted is refused here, naming the difference, rather than
 * resolving a coordinate miss in a file that has it.
 */
const nestPreferOf = (defId: string, part: string, p: PartDef): string => {
  const id = p.prefersWhenBuilt!;
  const want = componentDefs.find((x) => x.id === p.nests);
  const d = componentDefs.find((x) => x.id === id);
  const fail = (why: string): never => { throw new Error(`${defId}: anatomy part '${part}' prefers '${id}' when built, which ${why}`); };
  if (!d) return fail('is not a registered component def');
  if (!want) return fail(`stands in for '${p.nests}', which is not a registered component def`);
  if (!d.figmaProperties || d.figmaProperties.emitAsComponents || d.figmaProperties.notStandalone) return fail('does not build one set on its own');
  const axes = (x: ComponentDef): string => JSON.stringify([
    ...(x.figmaProperties?.variantAxes ?? []).map((a) => [a, (x.variants as Record<string, readonly string[]>)[a] ?? []]),
    ...(x.figmaProperties?.slotAxes ?? []).map((sa) => [sa.figmaName ?? sa.name, ['false', 'true']]),
    ['state', x.figmaProperties?.stateAxis?.values ?? []],
  ]);
  if (axes(d) !== axes(want)) return fail(`does not take the coordinates '${p.nests}' takes (${axes(d)} vs ${axes(want)})`);
  for (const k of Object.keys(p.overrides?.texts ?? {})) if (!d.figmaProperties.texts?.[k]) return fail(`has no text property '${k}' to override`);
  for (const k of Object.keys(p.overrides?.swaps ?? {})) if (!d.figmaProperties.swaps?.[k]) return fail(`has no swap property '${k}' to override`);
  return id;
};

/** A HOST'S INKS, checked against the registry (#3038, `PartDef.hostInk`): what the nested component never draws can't take one,
 *  and `text` lands on the one text it draws. Returns whether the member the host builds draws a glyph: one that doesn't (a
 *  text button at rest, whose spinner shows only while pending) has no layer in Figma for the `icon` ink. */
const hostInkBuilt = (defId: string, part: string, p: PartDef, variant: Record<string, string>): boolean => {
  const nested = componentDefs.find((x) => x.id === p.nests), parts = Object.entries(nested?.anatomy?.parts ?? {});
  const texts = parts.filter(([, q]) => q.kind === 'text').map(([n]) => n);
  if (p.hostInk!.text && texts.length !== 1) throw new Error(`${defId}: anatomy part '${part}' pushes its text ink into '${p.nests}', which draws ${texts.length} texts [${texts.join(', ')}] and must draw one (#3038)`);
  const glyphs = parts.filter(([, q]) => (q.kind === 'vector' || q.kind === 'slot' || q.kind === 'overlay') && !q.fixedPaint);
  if (p.hostInk!.icon && !glyphs.length) throw new Error(`${defId}: anatomy part '${part}' pushes its icon ink into '${p.nests}', which draws no glyph (#3038)`);
  if (p.hostInk!.ring && !parts.some(([, q]) => q.nests === 'focus-ring')) throw new Error(`${defId}: anatomy part '${part}' pushes its ring ink into '${p.nests}', which draws no focus ring (#3038)`);
  return glyphs.some(([n, q]) => {
    const axis = nested!.figmaProperties?.slotAxes?.find((s) => s.part === n);
    if (axis && variant[slotAxisFigmaName(axis)] !== 'true') return false;
    if (q.kind === 'overlay') return q.when === variant.state;
    return Object.entries(q.presentWhen ?? {}).every(([a, vs]) => vs.includes(variant[a] ?? (a === STATE_GATE ? 'rest' : '')));
  });
};

/** The layers `nestFill` sets to fill (#6199), outermost first: every text the nested component lays out, and every box between
 *  its root and one of them. A box with no text in it (the control's cell) keeps hugging. */
const nestFillOf = (defId: string, part: string, p: PartDef): string[] => {
  const a = componentDefs.find((x) => x.id === p.nests)?.anatomy;
  const down = (n: string): string[] => {
    const q = a!.parts[n]!;
    const inside = (q.children ?? []).flatMap(down);
    return q.kind === 'text' ? [n] : q.kind === 'box' && inside.length ? [n, ...inside] : [];
  };
  const names = a ? down(a.root).slice(1) : [];
  if (!names.length) throw new Error(`${defId}: anatomy part '${part}' fills the layers of '${p.nests}', which lays out no text (#6199)`);
  return names;
};

/**
 * A HOST'S ITEM PREFERENCES (#2661, owner decision Q418, `PartDef.nestItemPrefers`), resolved against the nested def. Each
 * key names an anatomy part of the nested def: a `nest-fixed` nest of a component, whose instance the host swaps to the
 * sibling set when the file has it. The sibling is checked by `nestPreferOf` exactly as a part's own `prefersWhenBuilt`
 * is (same axes, same text and swap properties), so a host's preference and a def's own cannot disagree about what a
 * sibling must be. THROWS on a part the nested def lacks, on one that is not such a nest, and on the item's own component.
 */
const nestItemPrefersOf = (defId: string, part: string, p: PartDef): NestItemPrefer[] => {
  const nested = componentDefs.find((x) => x.id === p.nests);
  return Object.entries(p.nestItemPrefers!).map(([item, id]) => {
    const where = `${defId}: anatomy part '${part}' prefers '${id}' for '${p.nests}' item '${item}'`;
    const ip = nested?.anatomy?.parts[item];
    if (!ip) throw new Error(`${where}, which '${p.nests}' has no anatomy part of that name`);
    if (ip.kind !== 'nest' || !ip.nests || ip.nesting?.kind !== 'nest-fixed' || ip.nesting.follow?.length || ip.nesting.variantWhen)
      throw new Error(`${where}, which is not a plain 'nest-fixed' nest of a component (no 'follow', no 'variantWhen') — the item's coordinate is the one the preferred set must take`);
    if (id === ip.nests) throw new Error(`${where}, which is the component the item already is`);
    nestPreferOf(defId, `${part}.${item}`, { ...ip, prefersWhenBuilt: id });
    return { item, prefer: id, variant: { ...ip.nesting.variant } };
  });
};

const ALIGN: Record<string, 'MIN' | 'CENTER' | 'MAX' | 'BASELINE'> = {
  start: 'MIN', center: 'CENTER', end: 'MAX', baseline: 'BASELINE',
};
const JUSTIFY: Record<string, 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN'> = {
  start: 'MIN', center: 'CENTER', end: 'MAX', 'space-between': 'SPACE_BETWEEN',
};
/** A part's word → Figma's (#1009). Deliberately NOT the same vocabulary as `ALIGN` above, which is a
 *  FRAME's cross-axis rule and takes `baseline`; this is a TEXT node's own rule and Figma gives it three
 *  values. Sharing one map would let `align: 'baseline'` be copied onto a text node, where Figma has no
 *  such value and discards the write in silence. */
const VERTICAL_ALIGN: Record<string, 'TOP' | 'CENTER' | 'BOTTOM'> = {
  top: 'TOP', center: 'CENTER', bottom: 'BOTTOM',
};
// ── WHERE A `fill` AXIS ACTUALLY FILLS (#1751) ──────────────────────────────────────────────────
//
// Figma fills a child on an axis only when TWO things hold: the parent supplies the space (`layoutGrow: 1`
// on its main axis, `layoutAlign: 'STRETCH'` on its cross axis) AND the child's own sizing mode on that
// axis is FIXED. A stretched child left at AUTO hugs, which is the #1751 defect: textarea's `messageRow`
// was STRETCHed across a 320px field and measured 131px, because `fill` projected as AUTO. So a filled
// axis projects FIXED here, and the supplier beside it. The primitives rather than Figma's
// `layoutSizing*: 'FILL'` shorthand: the shorthand flips a HUG parent to FIXED.
//
// NOT EVERY `fill` CAN FILL. A part that HOLDS a HUGGING parent's size on the axis (a `minWidth` floor, or
// a box that contains one) cannot also take its size from that parent, which is circular: made FIXED, the
// hugging parent would size from its other children alone and the floor would overflow it. Such a part
// keeps hugging, and the floor keeps sizing its parent (the three fields were this case until #2292).
// A part fills when its parent is BOUNDED on the axis (a fixed size, a
// `minWidth` floor, or a filled axis of its own). The root is never filled: it
// has no parent, and filling a consumer's container is the instance's placement, not the component's.
// There is no third arm for a hugging parent whose floor a sibling holds (#2294): on every plan this
// projects, the parent is already bounded by the time a part is asked, so such an arm decided nothing and
// was removed. A part under a hugging, unbounded parent keeps hugging.
// A root that must still hold a width until it is placed — because text inside it wraps — declares a
// `placementWidth` and is BUILT at it (#1757); a host's stretch then overrides it. Such a root is BOUNDED
// across, so a part under it fills even where it holds a floor (#2292): the three fields build their root at
// 320 and the control, floor and all, fills it, so an instance set to fill its column stretches the input
// box with it. The floor stays a `minWidth` on the control, which Figma keeps under a fill.
type Axis = 'x' | 'y';
const mainAxisOf = (direction: 'row' | 'column'): Axis => (direction === 'row' ? 'x' : 'y');
const parentsOf = (def: ComponentDef): Map<string, string> =>
  new Map(Object.entries(def.anatomy!.parts).flatMap(([n, p]) => (p.children ?? []).map((c) => [c, n] as [string, string])));
/** A filling nest's own FIXED mode, keyed by the axis name the nested ROOT gives the filled axis. */
const nestSizingOf = (p: PartDef, axes: readonly Axis[]): NonNullable<FigmaNodePlan['instanceSizing']> => {
  const root = componentDefs.find((d) => d.id === p.nests)?.anatomy;
  const dir = root?.parts[root.root]?.layout?.direction;
  if (!dir) throw new Error(`nest '${p.nests}' fills, but its root has no layout to size`);
  return Object.fromEntries(axes.map((x) => [x === mainAxisOf(dir) ? 'primaryAxisSizingMode' : 'counterAxisSizingMode', 'FIXED']));
};
/** Does this part fill `axis` — does its projection write FIXED on it, with a supplier on the parent's side? */
export const fillsAxis = (def: ComponentDef, name: string, axis: Axis): boolean => {
  const a = def.anatomy!;
  const parent = parentsOf(def).get(name);
  const p = a.parts[name];
  const pp = parent ? a.parts[parent] : undefined;
  if (!p || name === a.root || !pp?.layout || pp.grid) return false;   // a grid's child fills its column (`gridCell`)
  const onMain = mainAxisOf(pp.layout.direction) === axis;
  const declared = p.kind === 'box'
    ? p.layout?.sizing[axis] === 'fill' || (!onMain && !!p.crossAxisFill) || (onMain && !!p.grow)
    : p.kind === 'nest' && ((!onMain && !!p.crossAxisFill) || (onMain && !!p.grow));
  if (!declared) return false;
  // A ROOT BUILT AT ITS PLACEMENT WIDTH (#1757) is bounded across: it is FIXED at that width until a host's
  // stretch overrides it (#2292) — the validator's `boundsX` reads it the same way.
  // A BOUND FLOOR counts as the literal `minWidth` does (#1758): `minWidthKey` across, and `minHeight` down a ROW, which a
  // child stretches across. Not down a COLUMN: a child grown there froze the column in real Figma (`lint-fill-under-hug.ts`).
  const bounded = pp.layout.sizing[axis] === 'fixed' || (axis === 'x' && (pp.minWidth !== undefined || pp.minWidthKey !== undefined))
    || (axis === 'y' && pp.layout.direction === 'row' && pp.minHeight !== undefined)
    || (axis === 'x' && parent === a.root && pp.placementWidth !== undefined)
    || (axis === 'y' && parent === a.root && pp.placementHeight !== undefined) || fillsAxis(def, parent!, axis);
  return bounded;
};

/**
 * Project one component's anatomy into a materialization plan for a given size and slot fill.
 *
 * Throws rather than returning a partial plan on an unresolvable binding: a plan is an
 * instruction to write into someone's Figma file, and a half-bound node is worse than no node.
 * `validateComponentDef` catches the same class of error earlier and with a better message —
 * this is the backstop for a caller that skipped it.
 *
 * PAINT (#487 step 3) IS OPTIONAL AND RAGGED. Pass `intent` + `appearance` and the plan is one
 * fully-skinned variant; omit them and it is structure only, exactly as before. The grid is
 * deliberately NOT rectangular, and that is a property of the design rather than a gap in the def:
 * `filled` expresses hover as a FILL CHANGE (`primary.filled.fill.hover`) while `outline` and `text`
 * express it as an OVERLAY (`primary.outline.overlay.hover`) — because there is no fill to change.
 * So a missing key means "this appearance does not paint that part in that state", and `paintOf`
 * returns undefined instead of throwing. `varOf` still throws, and the asymmetry is the point: a
 * geometry key is named by the anatomy and its absence is an authoring error, whereas a paint key is
 * looked up speculatively across a grid nothing claims is full.
 */
/** THE CENTERED MEMBER (#2518, `PartDef.center`): at the root's `center.axis=center.value`, the root reads as if it
 *  declared `layout.align: 'center'`, `sizing.x: 'fill'` and `center.placementWidth` (#1757), so its children sit
 *  centered across a bar that spans its placement, a `crossAxisFill` child spans the full width, and the member is
 *  built at that width. Every other coordinate returns the def itself, so its plan is byte-identical. Applied
 *  before anything reads the anatomy, so every path below (sizing modes, the bounded fill, the build-width resize
 *  each executor already performs) sees one consistent root. */
const centeredAt = (def: ComponentDef, slots: PlanSlots): ComponentDef => {
  const a = def.anatomy;
  const root = a?.parts[a.root];
  const c = root?.kind === 'box' ? root.center : undefined;
  if (!a || !root || !c || !root.layout || slots[c.axis] !== c.value) return def;
  return {
    ...def,
    anatomy: {
      ...a,
      parts: {
        ...a.parts,
        [a.root]: { ...root, layout: { ...root.layout, align: 'center', sizing: { ...root.layout.sizing, x: 'fill' } }, placementWidth: c.placementWidth },
      },
    },
  };
};

/** THE MEMBER'S BUILT SIZE (#2609, `PartDef.builtSize`): at the root's `builtSize.axis` value, the root reads as if
 *  it declared `sizing.x: 'fill'` and the `placementWidth` that value names (a number, or one per `size`), and, where
 *  the value names a height too, `sizing.y: 'fill'` with that `placementHeight` and its `grow` part growing down the
 *  column. A coordinate that gives no value for the axis (a structure-only plan) returns the def itself. Applied
 *  before anything reads the anatomy, as `centeredAt` is, so every path below sees one consistent root. */
const builtSizeAt = (def: ComponentDef, size: string | undefined, slots: PlanSlots): ComponentDef => {
  const a = def.anatomy;
  const root = a?.parts[a.root];
  const b = root?.kind === 'box' ? root.builtSize : undefined;
  // `size` is not among the plan's slots: it travels as its own argument (#795), so a `builtSize` over the size axis
  // (Code input's cell, #2428) reads it there.
  const value = b ? (b.axis === 'size' ? size : slots[b.axis]) : undefined;
  if (!a || !root || !b || !root.layout || typeof value !== 'string' || !(value in b.widths)) return def;
  const w = must(b.widths[value], `${def.id}: builtSize width at '${value}'`); // `value in b.widths`, checked above
  // A VALUE THAT HUGS (#6199): the root as authored, and nothing inside it fills, since it is given no width to fill.
  if (w === 'hug') {
    const hugged = Object.entries(a.parts).map(([n, p]) => {
      const { grow: _g, crossAxisFill: _c, nestFill: _n, ...rest } = p as PartDef & { grow?: true; crossAxisFill?: true; nestFill?: true };
      if (rest.wrap === true) delete rest.wrap;
      return [n, rest];
    });
    return { ...def, anatomy: { ...a, parts: Object.fromEntries(hugged) as typeof a.parts } };
  }
  const width = typeof w === 'number' ? w : size !== undefined ? w[size] : undefined;
  const height = b.heights?.[value];
  const parts = { ...a.parts };
  parts[a.root] = {
    ...root,
    layout: { ...root.layout, sizing: { x: width !== undefined ? 'fill' : root.layout.sizing.x, y: height !== undefined ? 'fill' : root.layout.sizing.y } },
    ...(width !== undefined ? { placementWidth: width } : {}),
    ...(height !== undefined ? { placementHeight: height } : {}),
  };
  // `builtSize.grow` names a flow child of the column without typing its kind, so the part is widened to take `grow`
  // (#3698 R5 item 3: type-only, the emitted JS is unchanged).
  if (height !== undefined && b.grow && parts[b.grow]) parts[b.grow] = { ...parts[b.grow], grow: true } as PartDef;
  return { ...def, anatomy: { ...a, parts } };
};

/** THE MEMBER'S DIRECTIONS (#2661, `PartDef.directionWhen`): at the axis value a member holds, each box that declares
 *  a direction per value reads as if its `layout.direction` were that one. Any other coordinate, and a structure-only
 *  plan, returns the def itself, so its plan is byte-identical. Applied before anything reads the anatomy, as
 *  `centeredAt` is, so the sizing modes and the fill rules below read the member's own direction. */
const directionAt = (def: ComponentDef, slots: PlanSlots): ComponentDef => {
  const a = def.anatomy;
  if (!a) return def;
  let parts: typeof a.parts | undefined;
  for (const [n, p] of Object.entries(a.parts)) {
    const dw = p.kind === 'box' ? p.directionWhen : undefined;
    const value = dw ? slots[dw.axis] : undefined;
    if (!dw || !p.layout || typeof value !== 'string' || !(value in dw.values) || dw.values[value] === p.layout.direction) continue;
    parts ??= { ...a.parts };
    parts[n] = { ...p, layout: { ...p.layout, direction: must(dw.values[value], `${def.id}: '${n}' direction at '${value}'`) } }; // `value in dw.values`, checked above
  }
  return parts ? { ...def, anatomy: { ...a, parts } } : def;
};

/** THE MEMBER'S HUG (#3143, `PartDef.sizingWhen`): at a coordinate that holds a listed value on every axis `when`
 *  names, each box that declares it reads as if its `layout.sizing` were `'hug'` on the axes named, and the `width`
 *  (x) or `height` (y) it binds is dropped, because a hugging axis is its content's and a bound size would fix it.
 *  Any other coordinate, and a structure-only plan, returns the def itself, so its plan is byte-identical. Applied
 *  before anything reads the anatomy, as `directionAt` is. */
const sizingAt = (def: ComponentDef, slots: PlanSlots): ComponentDef => {
  const a = def.anatomy;
  if (!a) return def;
  let parts: typeof a.parts | undefined;
  for (const [n, p] of Object.entries(a.parts)) {
    const sw = p.kind === 'box' ? p.sizingWhen : undefined;
    if (!sw || !p.layout || !Object.entries(sw.when).every(([ax, vs]) => typeof slots[ax] === 'string' && vs.includes(slots[ax] as string))) continue;
    const { width, height, ...rest } = p;
    parts ??= { ...a.parts };
    parts[n] = {
      ...rest,
      ...(sw.x ? {} : width !== undefined ? { width } : {}),
      ...(sw.y ? {} : height !== undefined ? { height } : {}),
      layout: { ...p.layout, sizing: { x: sw.x ?? p.layout.sizing.x, y: sw.y ?? p.layout.sizing.y } },
    };
  }
  return parts ? { ...def, anatomy: { ...a, parts } } : def;
};

export const figmaAnatomyPlan = (
  authored: ComponentDef,
  size: string | undefined,
  slots: PlanSlots = {},
): AnatomyPlan => {
  const def = builtSizeAt(centeredAt(sizingAt(directionAt(authored, slots), slots), slots), size, slots);
  const a = def.anatomy;
  if (!a) throw new Error(`${def.id}: no anatomy block to project`);
  // A DEF WITH ONE TYPE SCALE HAS NO SIZE COORDINATE (#795), and `undefined` is how it says so.
  //
  // This used to require a declared size unconditionally, which made a one-scale def — a caption, a
  // focus ring — unprojectable at ANY coordinate by our own construction rather than by anything Figma
  // requires. But "no size" cannot mean "any size is fine": a def that DECLARES sizes and is handed
  // `undefined` would project one member standing for a grid it never enumerated, so the two cases are
  // asked separately and the wrong pairing throws either way.
  //
  // `{size}`-templated binding keys are safe here for a reason that is checked elsewhere rather than
  // assumed: `anatomyErrors` rejects a `{size}` placeholder when `variants.size` is empty
  // (`component-schema.ts:1282`), so a sizeless def cannot carry a template that needs expanding. The
  // guard below is what makes THAT guard load-bearing instead of incidental.
  if (size === undefined) {
    if ((def.variants?.size ?? []).length)
      throw new Error(`${def.id}: no size was given, but the def declares sizes [${(def.variants?.size ?? []).join(', ')}] — a sizeless plan would stand in for a grid this def enumerates, so pass one of them`);
  } else if (!(def.variants?.size ?? []).includes(size)) {
    throw new Error(`${def.id}: '${size}' is not a declared size`);
  }
  const leading = slots.leading ?? false;
  const trailing = slots.trailing ?? false;
  const { state } = slots;
  // NODE-VISIBILITY BOOLEANS (#1331), part name → the Figma property that drives its `visible` and the
  // BUILT visibility (also the property's default). Computed HERE, above `present()`, because a
  // boolean-driven part must stay in the tree at every member — the boolean toggles its `visible` in place
  // rather than a variant/slot axis dropping the node — so `present()` has to know which parts these are.
  const booleanParts = new Map<string, { prop: string; visible: boolean }>();
  for (const [prop, v] of Object.entries(def.figmaProperties?.booleans ?? {}))
    for (const part of booleanPartsOf(v)) booleanParts.set(part, { prop: booleanFigmaName(prop, v), visible: booleanDefault(v) });
  // An axis coordinate read off `slots` is a string or it is absent — `leading`/`trailing` share the
  // index signature but are not coordinates, and a def is free to declare an axis named either.
  const axisValue = (axis: string): string | undefined => {
    const v = slots[axis];
    return typeof v === 'string' ? v : undefined;
  };
  // Validated, not trusted. A typo'd axis value would otherwise resolve no paint keys at all and emit
  // a structurally perfect, entirely unpainted component — a silent failure of exactly the shape #500
  // and #482 were. Every axis the def declares is checked, not just Button's two (#758): the loop is
  // over `def.variants`, so a def gaining an axis gets the check without this line being edited.
  for (const [axis, values] of Object.entries(def.variants ?? {})) {
    const given = axisValue(axis);
    if (given !== undefined && !values.includes(given))
      throw new Error(`${def.id}: '${given}' is not a declared ${axis}`);
  }
  // Through `statesOf` (#821): `state` is a caller-supplied string and this is the check that decides
  // whether it is a declared one, so reading it as a `State` would be assuming the answer.
  if (state && !statesOf(def).includes(state)) throw new Error(`${def.id}: '${state}' is not a declared state`);
  // A COORDINATE THE SET DOES NOT HAVE IS REFUSED, NOT PLANNED (`excludeCoordinates`, 2026-09-28). A
  // walker that enumerates the declared grid by itself would otherwise plan a member Figma never gets, and
  // report on it as though it existed. Refusing here makes every such walker skip the exclusion or fail
  // by name. Only a coordinate that supplies every axis an entry names can match it.
  if (isExcludedCoordinate(def, { ...(size === undefined ? {} : { size }), ...Object.fromEntries(Object.keys(def.variants ?? {}).map((a) => [a, axisValue(a)])), ...(state ? { [def.figmaProperties?.stateAxis?.name ?? 'state']: state } : {}), ...Object.fromEntries((def.figmaProperties?.slotAxes ?? []).map(({ name }) => [name, String(name === 'leading' ? leading : trailing)])) }))
    throw new Error(`${def.id}: this coordinate is excluded by figmaProperties.excludeCoordinates — the set has no such member, so it has no plan`);
  // WHERE THE PLAN SITS IN THE GRID. Only axes the caller actually supplied, so a structure-only plan
  // has an EMPTY coord — a load-bearing invariant with its own assertion, because it is what lets a
  // gate tell "legitimately unpainted" from "dropped the paints". `size` is deliberately NOT folded in
  // even though it is always known: it is already `plan.size`, `planComponentName` writes it from
  // there, and adding it here would make every plan's coord non-empty and retire that distinction.
  const coord: VariantCoord = {
    ...Object.fromEntries(Object.keys(def.variants ?? {}).flatMap((a) => (axisValue(a) !== undefined ? [[a, axisValue(a)]] : []))),
    ...(state ? { state } : {}),
  };
  // The coordinate paint keys are FILLED from, which is the grid coordinate plus `size`. Separate from
  // `coord` for the reason above, and it carries `size` because a `paintKeys` template naming `{size}`
  // would otherwise validate, pass reachability, and silently never fill.
  //
  // A sizeless def contributes no `size` key at all rather than `size: undefined` (#795): `fillPaintKey`
  // reads this map, and a present-but-undefined entry fills `{size}` with the string "undefined" — a key
  // that resolves nothing while looking like a real lookup.
  const paintCoord: VariantCoord = { ...coord, ...(size === undefined ? {} : { size }) };

  // ON THE INVERSE GROUND (#1134), and the reason this is a projector rewrite rather than a parallel
  // key table in the def. A control whose `surface` axis is `inverse` binds every colour role's inverse
  // counterpart — `color.interactive.primary.fill.rest` becomes `color.inverse.interactive.primary.fill
  // .rest` — which is docs/20 §9.9's rule stated once: inverse(X) = `color.inverse.` + the role. The def
  // cannot express that as authored keys: a suffix form (`…fill.inverse`) collides with this grammar's
  // `{state}` segment by arity and `paintKeyErrors` rejects it as "state=inverse, nothing supplies it";
  // a prefix form (`inverse.disabled.fill`) collides with `{intent}.{appearance}.{slot}`. So the inverse
  // half of a stateful component is unauthorable in the key vocabulary, and the transform belongs here,
  // where every colour ref already resolves.
  //
  // KEYED ON THE `surface` AXIS BY NAME, which is the ONE inverse-context axis across the bounded set
  // (#1134): both `button` and `focus-ring` declare `surface`, so both paint their inverse ground through
  // this one rewrite rather than each authoring its own inverse keys. `focus-ring` used to author
  // `border.inverse` → `color.inverse.border.focus` and select it with `{slot}.{color}`; #1134 dropped
  // that key and renamed its axis `color` → `surface`, so its lone `border` → `color.border.focus`
  // binding is rewritten here to `color.inverse.border.focus` at `surface=inverse` — the identical
  // variable, now from the one mechanism.
  //
  // WHY THE TRIGGER IS THE AXIS VALUE AND NOT "AUTHORS NO INVERSE KEY": `lint-paint.ts`'s reachability
  // probe swaps every colour ref for a sentinel `color.probe-N`, so a def's authored refs are gone by
  // the time this runs — a "does the def author `color.inverse.*`" test would read the probed tokens and
  // be wrong under the probe. The axis value survives the probe. And it is safe precisely because no def
  // authors an inverse-only key any more: a def relying on the rewrite binds only default-ground roles
  // (`border`, reached at `surface=default`), so the sentinel is never inverse-only and nothing reads as
  // painting nothing. Any future stateful member of the set follows the same shape — declare `surface`,
  // bind default-ground roles, let this supply the inverse.
  const onInverse = axisValue('surface') === 'inverse';
  const toInverse = (ref: string): string =>
    ref.startsWith('color.') && !ref.startsWith('color.inverse.')
      ? `color.inverse.${ref.slice('color.'.length)}`
      : ref;
  const paintVarName = (ref: string): string => figmaVarName(onInverse ? toInverse(ref) : ref);

  // THE NESTED COORDINATE FOR THIS MEMBER (#1134, #1156). A `nest-fixed` part nests one coordinate on
  // every host member; `follow` names host axes whose value flows into the nested coordinate instead, so
  // a `surface=inverse` Button nests the `surface=inverse` ring rather than the fixed default. `variant`
  // is the fallback where the host member does not carry the axis (a structure-only plan). Resolved here,
  // where the coordinate is known per member, rather than projected as a constant.
  //
  // FROM `paintCoord`, NOT FROM `slots` (#1298). The loop below has always visited every axis in
  // `follow`; what it read was the caller's ARGUMENT MAP, and two of the axes a nested coordinate needs
  // are not in it. `size` is a POSITIONAL parameter of this function and is excluded from the grid-axis
  // spread on purpose (`figmaAnatomySet` filters it out), so `slots.size` never exists; `state` is in
  // `slots` and did reach here, but the schema refused to let a def name it. So `follow: ['size']` was
  // accepted by the validator, dropped by the projector, and — this is why it is the blocker rather than
  // a nuisance — it failed TOWARD a real member: the fixed `variant: { size: 'medium' }` still resolved,
  // so a `size=small` Row would have nested a MEDIUM Control and built green. `paintCoord` is the map
  // that already carries the grid axes, `state` and `size`, and is what paint keys and binding keys fill
  // from (#1248) — so this makes it the one coordinate map for all three, rather than a third rule.
  //
  // `axisValue` is deliberately NOT widened to cover this: `size` is a key of `def.variants`, so folding
  // it in there would put `size` into `coord` and retire the "structure-only plan ⇒ empty coord"
  // invariant that `lint-paint` depends on (see `coord`'s own note).
  // `variantWhen` (#2427) is merged between the fixed `variant` and `follow`: the host member's value of each listed
  // axis picks a partial child coordinate (the Counter's `appearance=ghost` nests `shape=round`; the Password field's
  // `state=disabled` nests Button's disabled member, #2317). The validator keeps a mapped child axis out of `follow`,
  // so the order below never lets one overwrite the other: the two are disjoint, and either order lands the same.
  const nestVariantOf = (nesting: { variant: Record<string, string>; follow?: readonly string[]; variantWhen?: NestVariantWhen; variantWhere?: NestVariantWhere }): Record<string, string> => {
    const out: Record<string, string> = { ...nesting.variant };
    for (const [axis, byValue] of Object.entries(nesting.variantWhen ?? {})) {
      const v = paintCoord[axis];
      if (v !== undefined && byValue[v]) Object.assign(out, byValue[v]);
    }
    // `variantWhere` (#2343 PR 5): the joint mapping, after the single-axis one. The validator keeps its child axes
    // disjoint from `variantWhen`'s and `follow`'s, and every entry on the same host axes, so at most one matches.
    for (const w of nesting.variantWhere ?? []) {
      if (Object.entries(w.when).every(([axis, value]) => paintCoord[axis] === value)) Object.assign(out, w.set);
    }
    for (const axis of nesting.follow ?? []) {
      const v = paintCoord[axis];
      if (v !== undefined) out[axis] = v;
    }
    return out;
  };

  // A PARTIAL COORDINATE IS AN ERROR, and generalizing this was the second half of #758. The old rule
  // was `intent and appearance must be given together`, which is this rule with Button's axes baked
  // in. Supplying some of a template's axes but not all makes every template needing the missing one
  // unfillable, so the plan comes back structurally perfect and unpainted — the #500 shape again, and
  // the caller's own typo'd argument name is enough to cause it. Asked per template, because "all the
  // axes" is not a property of the def: `field-message` keys `{status}.{slot}` and nothing else, so
  // `status` alone is a COMPLETE coordinate there and an incomplete one in Button's grammar.
  for (const template of def.paintKeys ?? []) {
    const axes = paintKeyPlaceholders(template).filter((p) => p !== 'slot' && p !== 'state' && p in (def.variants ?? {}));
    const missing = axes.filter((a) => axisValue(a) === undefined);
    if (axes.length && missing.length && missing.length < axes.length)
      throw new Error(`${def.id}: a partial paint coordinate — '${template}' needs [${axes.join(', ')}] and [${missing.join(', ')}] was not given, so every key in that grammar goes unresolved and the plan projects unpainted`);
  }

  // BINDING KEYS RESOLVE FROM THE COORDINATE, the same way paint keys do (#1248). There were TWO
  // `expandKey` call sites here — `varOf` and the TEXT-STYLE lookup below — and both substituted
  // `{size}` and nothing else, which is what made `size` the only axis a geometry or type binding
  // could vary by. Nothing had decided that. It was the axis the first templated key needed, and
  // every later def inherited the limit as a rule; #872 is where it bit, with Prism 2's form-label
  // crossing size × weight and only the size half expressible.
  //
  // `paintCoord` is the map to fill from, and it is the SAME map `fillPaintKey` reads a few lines
  // down — one coordinate, one substitution rule, for both kinds of key. It carries `size` (see its
  // own note) and every grid axis this member sits at, and a sizeless def contributes no `size` entry
  // at all rather than `size: undefined`, which is what keeps `{size}` from filling with the string
  // "undefined".
  //
  // An unfillable key is a THROW here rather than a skip, and that is the difference from `paintOf`:
  // a paint template that cannot fill means "try the next one" (a ragged grid is expressible), while
  // a geometry or type key that cannot fill means the node projects with no size or no type style —
  // the silent-loss shape this file keeps finding. `anatomyErrors` refuses a placeholder naming no
  // declared axis, so the reachable case is a coordinate that legitimately lacks the axis.
  // A STRUCTURE-ONLY projection (a coordinate that gives none of a key's axes but size) resolves a binding key at the
  // axis's declared prop DEFAULT (#2324). That is not a silent drop: it is the component a consumer gets by leaving
  // the prop unset. It reaches binding keys only — paints and the member's coordinate stay structure-only — and only
  // an axis the coordinate does not give at all, so a real member, which gives every axis, never takes it.
  const propDefault = (axis: string): string | undefined => {
    // A type key naming `{state}` (#2580) resolves a structure-only plan, which has no state, at the def's first
    // declared state: the resting look, which is what an instance shows before anyone points at it.
    if (axis === 'state') return statesOf(def)[0];
    const d = def.props?.find((p) => p.name === axis)?.default;
    return typeof d === 'string' && (def.variants as Record<string, readonly string[]> | undefined)?.[axis]?.includes(d) ? d : undefined;
  };
  const resolveKey = (key: string, what: string): string => {
    let resolved = fillKey(key, paintCoord);
    if (resolved === undefined) {
      const missing = paintKeyPlaceholders(key).filter((p) => !paintCoord[p] && axisValue(p) === undefined);
      const fill = Object.fromEntries(missing.map((p) => [p, propDefault(p)]).filter(([, v]) => v !== undefined));
      if (Object.keys(fill).length === missing.length) resolved = fillKey(key, { ...paintCoord, ...fill });
    }
    if (resolved === undefined)
      throw new Error(`${def.id}: anatomy names ${what} key '${key}', whose placeholders [${paintKeyPlaceholders(key).filter((p) => !paintCoord[p]).join(', ')}] have no value at this coordinate ${JSON.stringify(paintCoord)} — the member would project with that binding silently dropped`);
    const ref = def.tokens[resolved];
    if (!ref) throw new Error(`${def.id}: anatomy names binding key '${resolved}'${resolved === key ? '' : ` (from '${key}')`}, which tokens does not bind`);
    return ref;
  };

  // binding key (possibly axis-templated) → Figma variable name, via def.tokens.
  const varOf = (key: string): string => figmaVarName(resolveKey(key, 'binding'));

  /**
   * Resolve one paint slot for the current coordinate, or undefined if the def does not key it.
   *
   * `disabled` is CROSS-CUTTING (docs/20 §7): the def keys it as `disabled.fill` / `disabled.label`,
   * with no intent or appearance, because one disabled treatment serves every combination. So the
   * lookup switches namespace entirely rather than falling back within the interactive one — a
   * disabled destructive button must not tint toward red.
   *
   * But it is cross-cutting over INTENT, not over APPEARANCE. `disabled.fill` and `disabled.border`
   * are both keyed unconditionally, so applying them blind gives `text` a fill and a border it never
   * had at rest — a disabled ghost button rendering as a gray box. So a `disabled` structural paint
   * is applied only where the appearance HAS that structure, which is asked by resolving the same
   * slot at rest. Ink (`label` / `icon`) is unconditional: every appearance has ink.
   *
   * UNLESS THE DEF NAMES A FILL FOR THE STATE (#7199). A part with no fill at rest may still take one when disabled, as an
   * unchecked Checkbox and a Radio's circle do. The def says so through its own templates, with `disabled` as the state
   * (`unchecked.fill.disabled`), and only there: an appearance that names nothing keeps having no structure to disable. A border has no
   * such way out: `applyExactColor` writes `filled.border.disabled` on a filled button, which draws no disabled edge (#5976).
   *
   * THE KEY SPELLING IS THE DEF'S, NOT THIS FILE'S (#758). This function used to build its keys from
   * a template hardcoded to `{intent}.{appearance}.{slot}` — Button's two axes, written in here as
   * though they were every component's. Five of the seven defs carry neither axis, so they resolved no
   * paint at all and projected structurally complete and silently colorless. Now `def.paintKeys`
   * declares the grammar and this walks it, so `icon`'s `tone.primary` and `focus-ring`'s
   * `border.inverse` resolve by the same code path as Button's `primary.filled.fill.hover`.
   *
   * THE SLOT SEGMENT IS STILL THIS FILE'S (#784), and that half is what #758 gave away by accident.
   * A def spells the ORDER and the AXES; it does not get to invent the slot NAMES, because the slot is
   * the argument this function is CALLED with — see the five `paintOf(…)` sites below (`overlay`,
   * `fill`, `border`, the text branch's `p.paintSlot ?? 'label'`, and `icon`), which are the entire
   * dispatch vocabulary (`PAINT_SLOTS`). A key whose `{slot}` segment is a word not among them is
   * authored, resolvable and reached at no coordinate: `field-label`'s ink was spelled `text` and
   * painted 0 of 3. `paintKeyErrors` now reads `PAINT_SLOTS` and rejects that, so adding a SIXTH
   * `paintOf('…')` call here is what widens the vocabulary — never an edit to the list alone.
   *
   * ONE OF THE FIVE IS NOW PARAMETERIZED BY THE PART (#796) rather than a literal, and that is a real
   * loosening of the sentence above, so it is said out loud: the text branch asks for `p.paintSlot`,
   * so a def can reach any slot in `PAINT_SLOTS` from a text node by naming it. What it CANNOT do is
   * invent a word — the value still has to be in the list, and the list still only grows when a
   * dispatch exists. So the guarantee that survives is the one that matters: every `{slot}` segment
   * anywhere in the corpus is a word this file dispatches. See `PAINT_SLOTS` for the admissibility
   * rule that keeps the list from becoming a per-part registry.
   *
   * ORDER IS THE DEF'S TOO, and it carries the state fallback that used to be hardcoded here.
   * `{intent}.{appearance}.{slot}.{state}` leads `{intent}.{appearance}.{slot}`, so a state that
   * restyles a part wins and one that does not falls through to the rest value (a `pending` button's
   * fill is its rest fill) — which is what keeps this from needing an entry per state per part. An
   * unfillable template is SKIPPED rather than half-substituted, so a rest coordinate simply misses
   * the state-qualified template instead of looking up a key ending in a dot.
   *
   * THE `disabled` BRANCH IS BEHAVIOR, NOT GRAMMAR, which is why it stays here and is NOT expressed
   * as a template. Two things it does that a key spelling cannot say: it switches namespace outright
   * rather than falling back within the interactive one, and it is conditional on structure. A
   * template list says how keys are spelled; this says which family applies, and folding the second
   * into the first would make the restKey guard below unstatable.
   *
   * AND THE INK IS CONDITIONAL ON STRUCTURE THE SAME WAY THE FILL IS (#784) — the half this branch was
   * missing, and the only finding in this pass with a measured contrast consequence. `disabled.fill` was
   * already applied only where the appearance HAS a fill at rest, precisely so a ghost button does not
   * become a gray box. But the INK was applied unconditionally, and ink on a fill is a different
   * contract from ink on the page: the token tier emits BOTH (`disabled.text`, gated against the page
   * floor, and `disabled.on-fill`, gated against `disabled.fill` — Carbon's `text-on-color-disabled`),
   * and this branch only ever asked for one. So a disabled FILLED button painted page ink on a fill:
   * 2.14:1 on ref-standard, 2.55:1 on harbor, against a 3.04-3.08:1 contract that already existed, was
   * already gated per mode, and was bound by the def and reached at no coordinate in the grid.
   *
   * So the ink asks for the ON-FILL form where a disabled fill actually lands, and the plain form
   * otherwise — asked by resolving `fill` at this same coordinate, so the ink and the ground beneath it
   * are one rule rather than two. `outline` and `text` have no fill to sit on, so they keep page ink.
   */
  const STRUCTURAL = new Set(['fill', 'border']);
  // `indicator` is INK, not structure, and the distinction is about the GROUND rather than the node's
  // kind (#910). A radio's dot is a filled box, so it looks structural; but it is the mark, it sits on
  // the control's fill, and at `disabled` that fill is `color.disabled.fill` — so its ink has to be the
  // on-fill form for the same contrast reason #784 gives for a label. Leaving it out resolved
  // `disabled.indicator` instead, a key no def binds, so the dot kept its checked primary ink on a gray
  // disc. Not caught by the structural guard above (the dot's presence is `presentWhen`'s business, not
  // paint's) and not caught by any contrast gate, because the pairing it violates is one nothing had
  // asked about — arm 3 of `lint-paint.ts` named it, which is what that arm is for.
  const INK = new Set(['label', 'icon', 'indicator']);
  const restKey = (slot: string): boolean =>
    (def.paintKeys ?? []).some((t) => {
      const k = fillPaintKey(t, slot, { ...paintCoord, state: undefined });
      return !!k && !!def.tokens[k];
    });
  // The def KEY a slot resolves to at this coordinate, and `paintOf` the variable it names.
  const paintOf = (slot: string): string | undefined => {
    const key = paintKeyOf(slot);
    return key ? paintVarName(must(def.tokens[key], `${def.id}: token '${key}'`)) : undefined; // `paintKeyOf` returns only a bound key
  };
  const paintKeyOf = (slot: string): string | undefined => {
    if (!def.paintKeys?.length) return undefined;
    if (state === 'disabled') {
      if (STRUCTURAL.has(slot) && !restKey(slot)) return slot === 'fill' ? templateKeyOf(slot) : undefined;
      // `disabled.<slot>.on-fill` is a QUALIFIED form of the same slot, not a slot of its own — the
      // node being painted is still the label or the glyph, and only the ground beneath it changed.
      // Keying it that way is what keeps the vocabulary check honest: the slot segment stays a word the
      // projector dispatches, so a def cannot smuggle an unreachable key in behind the qualifier.
      const onFill = INK.has(slot) && !!paintKeyOf('fill');
      const key = (onFill && def.tokens[`disabled.${slot}.on-fill`] && `disabled.${slot}.on-fill`) || `disabled.${slot}`;
      // Same inverse rewrite as the template branch below: a disabled control on an inverse ground binds
      // `color.inverse.disabled.*`, which exists for exactly this pairing (#1134). The cross-cutting
      // branch never sees `{surface}`, so the rewrite happens on the resolved ref, not the key.
      return def.tokens[key] ? key : undefined;
    }
    return templateKeyOf(slot);
  };
  const templateKeyOf = (slot: string): string | undefined => {
    for (const template of def.paintKeys ?? []) {
      // A SLOT-FREE template answers only the part's primary paint slot — see `PRIMARY_PAINT_SLOTS`
      // for the measurement. Without this, `icon`'s `tone.{tone}` answered `border` with the same
      // variable it answered `fill`, and every glyph in the set came back outlined.
      if (!template.includes('{slot}') && !PRIMARY_PAINT_SLOTS.has(slot)) continue;
      const k = fillPaintKey(template, slot, paintCoord);
      if (k && def.tokens[k]) return k;
    }
    return undefined;
  };

  /**
   * The overlay active at this coordinate, and the part it stands in for (#536 item 2).
   *
   * `kind: 'overlay'` was declared, validated, and completely unprojected — this file had zero
   * occurrences of `overlay`, `replaces` or `spinner`, so `state=pending` emitted the same three
   * parts as `rest` and 108 variants rendered as their rest sibling.
   *
   * Keyed off `kind` + `when` rather than the part's NAME, like every other rule in this builder, so
   * a second def's overlay projects with no change here.
   */
  const activeOverlay = Object.entries(a.parts).find(([, p]) => p.kind === 'overlay' && !!p.when && p.when === state);

  /* Would this part be in the tree IGNORING any overlay? Split out of `present()` because the overlay
   * resolution below has to ask it, and `present()` now depends on that resolution — asking the full
   * `present()` here would be a cycle. Deliberately NOT the same predicate: this one answers "does the
   * caller supply this slot", `present()` answers "is it in the final tree", and after #612 those differ
   * for exactly the part an overlay lands on. */
  const slotPresent = (name: string): boolean => {
    if (name === 'leadingVisual') return leading;
    if (name === 'trailingVisual') return trailing;
    return !a.parts[name]?.optional;
  };

  /* Which part the active overlay actually lands on AT THIS COORDINATE — the FIRST present `replaces`
   * candidate, or `overlaysWhenAbsent` when none of them is present (#612, generalized by #848).
   *
   * The distinction the two branches encode is IN-FLOW vs OUT-OF-FLOW, and it is the whole fix. When a
   * visual cell is there, the spinner TAKES it: one node in one position, width identical because the
   * cell was already the icon's size. When there is NO visual cell there is nothing to take, and the
   * pre-#612 code fell through to giving the spinner a cell of its own — which grew a label-only button
   * by 28px at medium (a 32px cell, less the 4px the left padding tightens by once the cell reads as
   * filled) and reflowed the form mid-submit. So in that case only, the spinner goes ABSOLUTE over the
   * label, which stays in flow at zero opacity holding the width open.
   *
   * #848 IS WHERE "a visual cell" REPLACED "the leading visual". `replaces` was one name, so
   * `leading=false, trailing=true` — which HAS a visual cell — took the out-of-flow branch anyway and
   * hid the label. What rendered was spinner + trailingVisual and no text: two icons, no label, in a
   * live paste. Now the candidates are walked in the def's order and the first present one wins, so
   * that coordinate lands in the trailing cell with the label fully visible. The fallback is reached
   * only when there is genuinely no visual cell — the label-only button it was written for.
   *
   * Keyed off presence rather than off any part's name, like every other rule in this builder, so a
   * second def declaring an overlay over its own optional slots gets the same behavior with no change
   * here. `find` rather than `filter`: FIRST present is the rule, and the def's order is the ranking. */
  const replacedByOverlay = activeOverlay
    ? replacesCandidates(activeOverlay[1]).find((r) => slotPresent(r))
    : undefined;
  const overlaidPart = activeOverlay && !replacedByOverlay ? activeOverlay[1].overlaysWhenAbsent : undefined;

  const present = (name: string): boolean => {
    // A NODE-VISIBILITY BOOLEAN part (#1331) is EMITTED at every member — the boolean flips its `visible`
    // in place, so the node has to exist for there to be anything to toggle. This leads `present()` because
    // the part is also `optional` (the mechanism requires it) and may be one of the hardcoded slot names,
    // both of which the lines below would otherwise DROP it on.
    //
    // A VARIANT gate composes with it, and it is evaluated HERE, before those lines, so an optional or
    // slot-named boolean part is never dropped ahead of its own gate. ONE path for both users (the #1743
    // merge of #1765): Tag's check (one part, present only at `type=select × selection=selected`) and
    // tooltip's `arrow` (four parts, one per `placement`). AND across axes,
    // and an axis the caller did not supply reads as ABSENT — the same rule the variant-gated branch below
    // applies. A STATE gate composes the same way where it keeps the resting member (#2606: Number input's steppers,
    // which only read-only leaves out), read as the branch below reads it. `figmaPropertyErrors` refuses every other
    // state gate and a boolean whose parts could both build at one member, so neither reaches this line.
    if (booleanParts.has(name)) {
      for (const [axis, values] of Object.entries(a.parts[name]?.presentWhen ?? {})) {
        const v = axis === STATE_GATE ? (state ?? 'rest') : axisValue(axis);
        if (v === undefined || !values.includes(v)) return false;
      }
      return true;
    }
    // The replaced part yields its cell — one node in one position, not two fighting for it. Figma
    // builds every variant as its own tree, so there is nothing to hide: the `pending` variant simply
    // has a spinner where the leading visual would otherwise be.
    if (replacedByOverlay && name === replacedByOverlay) return false;
    if (name === 'leadingVisual') return leading;
    if (name === 'trailingVisual') return trailing;
    const p = a.parts[name];
    // A part BUILT HIDDEN where its variant gate fails (#3058) is in the tree at every member, as a boolean part is;
    // `gatedHidden` says where it is hidden, and its state gate (if any) still applies below.
    const soft = p?.kind === 'box' && p.hiddenWhenAbsent === true;
    // VARIANT-GATED PRESENCE (#910), the first presence rule keyed on a coordinate that is not a state.
    // AND across axes, and an axis the caller did not supply reads as ABSENT rather than present — the
    // same answer the `absolute` line below gives when `state` is undefined, and the conservative one:
    // a structure-only plan of a checkbox carries neither the check nor the dash, where returning `true`
    // would give it both at once in a tree no member of the set ever builds.
    if (p?.presentWhen)
      for (const [axis, values] of Object.entries(p.presentWhen)) {
        // The reserved `state` key reads the projected STATE (owner decision, 2026-09-26). No variant axis
        // can share the name: `VARIANT_AXES` is closed and excludes it (`test.ts` pins that). Unlike a variant
        // axis, a state HAS a resting value, and an unsupplied state IS rest everywhere else in this builder
        // (the paint grammar resolves the bare `{slot}` key there, and `lint-paint`'s grid census enumerates
        // rest that way), so the gate reads it as `rest` rather than as absent.
        if (soft && axis !== STATE_GATE) continue;
        const v = axis === STATE_GATE ? (state ?? 'rest') : axisValue(axis);
        if (v === undefined || !values.includes(v)) return false;
      }
    // An `absolute` part is state-gated exactly as an overlay is — it appears on its `when` state and
    // nowhere else. Read off `when` rather than from a name, so the ring's presence follows the same
    // rule the spinner's does and a second def gets it for free. This is what closes #536 item 3's
    // measured symptom: `state=focus-visible` emitted a plan byte-identical to `rest` in all 108 rows,
    // because the ring was not a part at all and nothing else distinguishes focus.
    // A list since #2318: the field's ring is present at `focus-visible` and at `focus-visible-filled`.
    if (p?.kind === 'absolute') return state !== undefined && whenStates(p).includes(state);
    return !p?.optional;
  };

  /* #6200: is the first-line pair's glyph cell drawn around another part here, and not the glyph? A cell as
   * tall as the line, which centers what it holds, keeps its pair (#5483, Menu item: 18px icons in a 20px cell). */
  const glyphCellTaken = (f: { glyph: string; glyphCell: string }): boolean => {
    const cell = a.parts[f.glyphCell];
    if (cell?.minHeight === f.glyph && cell.layout?.align === 'center') return false;
    const drawn = (a.parts[f.glyphCell]?.children ?? []).filter(present);
    return drawn.length > 0 && !drawn.some((k) => a.parts[k]?.size === f.glyph);
  };

  /* #3058: is this part BUILT HIDDEN at this coordinate? A `hiddenWhenAbsent` box whose VARIANT gate fails here, read
   * by `presentWhen`'s own rule (AND across axes, an unsupplied axis reads as absent). `present()` keeps it in the tree;
   * this hides it, and the layout reads it as absent (`shown`), as Figma's auto layout does a hidden child. */
  const gatedHidden = (name: string): boolean => {
    const p = a.parts[name];
    if (p?.kind !== 'box' || p.hiddenWhenAbsent !== true) return false;
    return Object.entries(p.presentWhen ?? {}).some(([axis, values]) => {
      if (axis === STATE_GATE) return false;
      const v = axisValue(axis);
      return v === undefined || !values.includes(v);
    });
  };

  /* WHERE A TRAVELING CHILD PUTS ITS PARENT'S DISTRIBUTION (#990). A switch's thumb declares
   * `positionWhen: { selection: { off: 'start', on: 'end' } }`, and this is where that becomes Figma:
   * the value is read at THIS coordinate and replaces the parent's own `layout.justify`.
   *
   * PROJECTED ONTO THE PARENT because Figma offers nowhere else to put it. `layoutAlign`'s
   * `MIN|CENTER|MAX` are deprecated ("all layers in an auto-layout frame must now have the same counter
   * axis alignment") and are the counter axis regardless; `layoutGrow` is a 0/1 stretch flag. The only
   * main-axis distribution in the API is `primaryAxisAlignItems` on the frame — which both executors
   * already write unconditionally alongside `layoutMode`, so this reaches Figma with no new plan field
   * and no executor change. That measurement is why #990 option 1 was not taken: it would have widened
   * the plan type and both executors and still left the thumb unable to move.
   *
   * Called with the PRESENT children only, so a part gated away by `presentWhen` cannot move a parent it
   * is absent from. First match wins across children, which is unambiguous because `anatomyErrors`
   * admits at most one flow child under a positioning parent and at most one axis per part — the
   * ordering here is a consequence of those rules, not a tie-break substituting for them.
   *
   * An axis the caller did not supply reads as NO OVERRIDE rather than as a default position: a
   * structure-only plan gets the def's declared `justify` and the parent is projected exactly as an
   * unpositioned one. The conservative direction, and the same answer `present()` gives — asserting a
   * coordinate on no evidence is what ships. */
  const positionOf = (childNames: readonly string[]): 'start' | 'center' | 'end' | undefined => {
    for (const c of childNames) {
      const byAxis = a.parts[c]?.positionWhen;
      if (!byAxis) continue;
      for (const [axis, byValue] of Object.entries(byAxis)) {
        const v = axisValue(axis);
        if (v !== undefined && byValue[v]) return byValue[v];
      }
    }
    return undefined;
  };

  // THE TEXT PLACEHOLDER FOR THIS MEMBER (#1018). `default` is one string for the whole set, so a def whose
  // axis changes what the text should SAY (a validation message's `status`) rendered the same copy on every
  // member — `field-message`'s error member shipping the `status=default` helper string. `byVariant` names,
  // per axis, the copy a member at that coordinate renders; resolved here against `axisValue`, first matching
  // axis wins (the exact shape `positionOf` uses one field up), and any coordinate it does not name falls
  // back to `default`. A structure-only plan supplies no axis values, so it reads `default` — byte-identical
  // to before for every def that declares no `byVariant`.
  const textDefaultOf = (t: { default: string; byVariant?: Record<string, Record<string, string>> }): string => {
    for (const [axis, byValue] of Object.entries(t.byVariant ?? {})) {
      const v = axisValue(axis);
      if (v !== undefined && byValue[v] !== undefined) return byValue[v];
    }
    return t.default;
  };

  /* Padding asks about the CELL, not the slot. #326 insets a side less when a glyph sits against it,
   * and a spinner is a glyph — asking `leading` alone would inset a pending button as though its
   * leading cell were empty while a spinner sits in it.
   *
   * REVISED by #612, and the correction matters because the old note here was the defect's rationale.
   * It read: "because the spinner takes the leading cell whether or not `leading=true`, `pending` now
   * renders identically across the leading axis — those two coordinates collapse. That is *correct* (a
   * pending button has a visual there either way)." The first clause was true and the parenthetical
   * was the mistake — a pending button does have a visual there either way, but with `leading=false`
   * that visual arrived in a cell that did not exist at rest, so the button GREW. The collapse was
   * real; it was a symptom being read as a confirmation.
   *
   * Now `replacedByOverlay` is only set when the replaced cell is actually present, so with no leading
   * visual this correctly reads EMPTY and the label side keeps `padding-x` — the spinner is centered
   * out of flow and contributes no cell to inset against. The two leading coordinates no longer
   * collapse at `pending`, which is why #612's 54 rows survive as a genuine 54 rather than growing. */
  const leadingFilled = leading || replacedByOverlay === 'leadingVisual';
  const trailingFilled = trailing || replacedByOverlay === 'trailingVisual';

  // PART NAME → the component property that drives it, inverted from the def's prop-keyed maps.
  // Inverted here rather than searched per node because the invariant "one node carries at most one
  // property kind" is already enforced by `figmaPropertyErrors`, so a Map is the shape that matches
  // the rule — a second claim on a part would overwrite rather than accumulate, and the gate that
  // would have caught it runs earlier.
  const fp = def.figmaProperties;
  const drivenBy = new Map<string, FigmaNodePlan['propertyRef']>();
  const placeholder = new Map<string, string>();
  // #1018: the canonical (fallback) default per text part, for the SET-LEVEL property — constant across
  // members, unlike `placeholder` which is this member's own copy.
  const textDefaults = new Map<string, string>();
  // `propertyRef.prop` is the FIGMA PROPERTY NAME (#1309/#1380), not the code prop KEY: it flows to
  // `planSetProperties` → `addComponentProperty(name)` and is read back off `componentPropertyReferences`,
  // so it is the panel identity. The KEY stays the idiomatic code prop (validated in `figmaPropertyErrors`);
  // `textFigmaName`/`swapFigmaName` resolve the decoupled display name, falling back to the KEY.
  for (const [prop, t] of Object.entries(fp?.texts ?? {})) {
    // `also` (Q226 A): further text parts the same property drives, e.g. Tabs' bold reserve, which must spell the
    // label exactly so it holds the label's bold width.
    for (const part of [t.part, ...(t.also ?? [])]) {
      drivenBy.set(part, { field: 'characters', prop: textFigmaName(prop, t) });
      placeholder.set(part, textDefaultOf(t));
      textDefaults.set(part, t.default);
    }
  }
  for (const [prop, v] of Object.entries(fp?.swaps ?? {})) drivenBy.set(swapPart(v), { field: 'mainComponent', prop: swapFigmaName(prop, v) });
  // `booleans` does NOT ride `drivenBy`/`propertyRef` (#1331): a boolean's `visible` field coexists with a
  // swap or text on the same node, and `propertyRef` is singular. The boolean's plan carrier is
  // `visibleProp`/`visible`, computed above in `booleanParts` and emitted on the node below.

  // A per-size floor (#1667) resolves at THIS plan's size; a sizeless plan cannot pick one, so it throws.
  const minWidthAt = (part: string, w: number | Record<string, number>): number => {
    if (typeof w === 'number') return w;
    const px = size === undefined ? undefined : w[size];
    if (px === undefined) throw new Error(`${def.id}: part '${part}' has a per-size minWidth with no entry for size '${size}'`);
    return px;
  };
  // A per-size literal (#1667's pin) resolves at THIS plan's size, the `minWidthAt` rule.
  const perSize = (part: string, what: string, m: Record<string, number>): number => {
    const px = size === undefined ? undefined : m[size];
    if (px === undefined) throw new Error(`${def.id}: part '${part}' has a per-size ${what} with no entry for size '${size}'`);
    return px;
  };
  /** The literal minimum height at this plan's size (#5730), where the brand's own height falls under a third party's. */
  const leastPx = (p: PartDef): number | undefined => (size === undefined ? undefined : p.minHeightPx?.[size]);
  const parentOf = parentsOf(def);
  // IS THIS BOX FLUSH at this coordinate (#2350): its `flush.axis` holds `flush.value`. A coordinate that does not
  // give the axis is the box as authored, the conservative reading `positionOf` takes.
  const isFlush = (p: PartDef | undefined): boolean => !!p?.flush && axisValue(p.flush.axis) === p.flush.value;
  // The pin a node carries (#1667): its own when it is a pinned part (only ever projected when present),
  // or the replaced cell's when it is the overlay that took that cell. In a flush parent (#2350) it sits AT
  // the edge: the inset it was pinned at was that side's padding, and a flush box has none.
  // #5388: a pin held only at some values of an axis (`PartDef.pin.at`) is no pin elsewhere: the slot stays in flow.
  const pinHere = (pin: PartDef['pin']): typeof pin => {
    if (!pin?.at) return pin;
    const v = axisValue(pin.at.axis);
    return v === undefined || pin.at.values.includes(v) ? pin : undefined;
  };
  const pinOf = (name: string): FigmaNodePlan['pin'] => {
    const from = activeOverlay && name === activeOverlay[0] && replacedByOverlay ? replacedByOverlay : name;
    const pin = pinHere(a.parts[from]?.pin);
    if (!pin) return undefined;
    const flushed = isFlush(a.parts[parentOf.get(from) ?? '']);
    return { edge: pin.edge === 'start' ? 'MIN' : 'MAX', inset: flushed ? 0 : perSize(from, 'pin inset', pin.inset) };
  };
  /* THE WIDTH OF A NESTED ROW AT THE BUILD WIDTH (#3225, `PartDef.wrap: 'hug'` below the root), in px, derived down
   * from the root: the root's build width less its inline padding; a column child that stretches across takes its
   * column's width; a row child that grows takes what its row's SHOWN siblings and gaps leave. A sibling shows when it
   * is present at this coordinate and not hidden by default by its boolean, so a banner's dismiss, off by default,
   * takes nothing. Each shown sibling's width must be one this can state in px (a glyph bound to an icon size); any
   * other throws by name, since a guess would put the wrap point somewhere no host lays the row out. `anatomyErrors`
   * (`nestedRowWidthErrors`) has proven the chain's shape; the throws are the backstop. */
  const inlinePadPx = (q: PartDef): number => (q.padding ? 2 * spacePx(resolveKey(q.padding.inlineLabel, 'padding')) : 0);
  const shownFlowWidth = (sib: string): number => {
    const q = a.parts[sib];
    if (q?.kind === 'vector' && q.size) {
      const ref = resolveKey(q.size, 'size');
      const step = /^icon\.size\.([a-z0-9]+)$/.exec(ref)?.[1];
      const px = ICON_SIZES.find((s) => s.name === step)?.px;
      if (px !== undefined) return px;
      throw new Error(`${def.id}: part '${sib}' sits in a row a hugging text derives its width from, and its size '${ref}' is not an icon size the engine holds in px`);
    }
    throw new Error(`${def.id}: part '${sib}' sits in a row a hugging text derives its width from, shown by default, with no width the engine can state in px`);
  };
  const nestedRowWidth = (name: string): number => {
    const q = must(a.parts[name], `${def.id}: part '${name}'`);
    // A box with a max width of its own (#6199): what it holds at its widest, whatever is around it.
    if (q.maxWidth !== undefined) return q.maxWidth - inlinePadPx(q);
    if (name === a.root) {
      if (q.placementWidth === undefined) throw new Error(`${def.id}: a hugging text derives its width from the root '${name}', which has no build width at this coordinate`);
      return q.placementWidth - inlinePadPx(q);
    }
    const up = parentOf.get(name);
    const uq = up ? a.parts[up] : undefined;
    if (!up || !uq?.layout) throw new Error(`${def.id}: part '${name}' has no laid-out parent to derive its width from`);
    if (uq.layout.direction === 'column') return nestedRowWidth(up) - inlinePadPx(q);
    const shown = (uq.children ?? []).filter((c) => c !== name && a.parts[c]?.kind !== 'overlay' && a.parts[c]?.kind !== 'absolute' && present(c) && booleanParts.get(c)?.visible !== false && !gatedHidden(c));
    const gap = shown.length && uq.gap ? spacePx(resolveKey(uq.gap, 'gap')) : 0;
    return nestedRowWidth(up) - shown.reduce((s, c) => s + shownFlowWidth(c), 0) - shown.length * gap - inlinePadPx(q);
  };
  /* HALF OF WHAT A TEXT'S ROW HOLDS at the build width, in px (#6432, `PartDef.wrap: 'half'`): the row's width less the
   * gaps between what is in it at this coordinate, halved. A row that hugs is read at its column's width. */
  const halfRowWidth = (name: string): number => {
    const row = must(parentOf.get(name), `${def.id}: the row of '${name}'`), q = must(a.parts[row], `${def.id}: part '${row}'`);
    const gaps = (q.children ?? []).filter((c) => a.parts[c]?.kind !== 'overlay' && a.parts[c]?.kind !== 'absolute' && present(c)).length - 1;
    const width = q.layout?.sizing.x === 'hug' ? nestedRowWidth(must(parentOf.get(row), `${def.id}: the column of '${row}'`)) - inlinePadPx(q) : nestedRowWidth(row);
    return (width - gaps * (q.gap ? spacePx(resolveKey(q.gap, 'gap')) : 0)) / 2;
  };
  const node = (name: string, p: PartDef): FigmaNodePlan => {
    // WHERE THIS PART FILLS (#1751), and the parent-side supplier each axis takes — see `fillsAxis`.
    const parentName = parentOf.get(name);
    const parentLayout = parentName ? a.parts[parentName]?.layout : undefined;
    const parentMain = parentLayout ? mainAxisOf(parentLayout.direction) : undefined;
    const fillAxes = (['x', 'y'] as const).filter((a) => fillsAxis(def, name, a));
    // The member component a nest of a standalone-component def resolves to (#2343 PR 4), or undefined.
    const standaloneNest = ((): string | undefined => {
      if (p.kind !== 'nest' || !p.nests || (p.nesting?.kind !== 'nest-fixed' && p.nesting?.kind !== 'nest-exposed')) return undefined;
      const nested = componentDefs.find((d) => d.id === p.nests);
      if (!nested?.figmaProperties?.emitAsComponents) return undefined;
      const axis = nested.figmaProperties.variantAxes[0];
      const value = axis === undefined ? undefined : nestVariantOf(p.nesting)[axis];
      if (axis === undefined || value === undefined || !((nested.variants as Record<string, readonly string[] | undefined>)[axis] ?? []).includes(value))
        throw new Error(`${def.id}: anatomy part '${name}' nests '${p.nests}' at ${axis}='${String(value)}', which is not one of its members — a standalone component is nested by its own name, <id>/<value>`);
      return `${p.nests}/${value}`;
    })();
    // A ROOT BUILT AT ITS PLACEMENT WIDTH (#1757) is FIXED across as well — see `placementWidth`.
    const ownMode = (ax: Axis): 'AUTO' | 'FIXED' =>
      (p.layout?.sizing[ax] === 'fixed' || fillAxes.includes(ax) || (ax === 'x' && name === a.root && p.placementWidth !== undefined)
        || (ax === 'y' && name === a.root && p.placementHeight !== undefined) ? 'FIXED' : 'AUTO');
    const bound: Record<string, string> = {};
    const paddingPx: NonNullable<FigmaNodePlan['paddingPx']> = {};
    // THE ASPECT-RATIO LOCK for a box (#1316), as the numeric proportion parsed from THIS member's own
    // `ratio` coordinate. Present only where the def declares `aspectRatio` and the coordinate carries
    // that axis — a structure-only plan supplies no value and stays unlocked, which no member ever
    // builds. `parseRatio` is the same parser the validator refuses a non-ratio value with, so a value
    // that reached here has already been proven a positive `W:H`.
    // Or, on a root built at a set width and height, the proportion of the two where `builtSize.lock` names this member
    // (#4392): Skeleton's circle. The plan carries the size beside it, and the executors lock at that size.
    const held = p.kind === 'box' && name === a.root && p.placementWidth && p.placementHeight ? p.builtSize : undefined;
    const aspectRatio = held?.lock?.includes(String(held.axis === 'size' ? size : slots[held.axis])) ? p.placementWidth! / p.placementHeight!
      : p.kind === 'box' && p.aspectRatio ? parseRatio(paintCoord[p.aspectRatio] ?? '') : undefined;
    // The overlay is spliced into the replaced part's POSITION, not appended — order is visual order
    // (`PartDef.children` says so), and a spinner that rendered after the label would sit on the
    // wrong side of it. `present()` has already removed the part it replaces.
    //
    // In the OUT-OF-FLOW case (#612) the overlay is spliced in AFTER the part it overlays instead of in
    // place of it, because both are in the tree: the label holds the cell at zero opacity and the
    // spinner sits on top of it. Later in `children` means later in Figma's z-order, which is what puts
    // the spinner above the label rather than behind it — an ordering fact that reads as cosmetic and is
    // not: reversed, the spinner is occluded by a node whose whole purpose is to be invisible.
    const childNames = (p.children ?? []).flatMap((c) =>
      replacedByOverlay && c === replacedByOverlay && activeOverlay ? [activeOverlay[0]]
        : present(c) ? (overlaidPart && c === overlaidPart && activeOverlay ? [c, activeOverlay[0]] : [c])
        : []);
    const kids = childNames.map((c) => node(c, must(a.parts[c], `${def.id}: part '${c}'`)));

    // THE TILE EDGE (#2343, Q720 A), at the coordinates its gate names: `PartDef.tileEdge`.
    const tileEdge = p.kind === 'vector' && p.tileEdge && Object.entries(p.tileEdge.when).every(([ax, vs]) => vs.includes(String(axisValue(ax))))
      ? p.tileEdge : undefined;
    // THE EDGE ALONE (#3134): a tile `edgeWhen` does not name keeps its corners and crop, and draws no stroke.
    const tileStroke = !!tileEdge && Object.entries(tileEdge.edgeWhen ?? {}).every(([ax, vs]) => vs.includes(String(axisValue(ax))));
    // A NESTED INSTANCE'S BLOCK PADDING (#3347, `PartDef.nestPaddingBlock`): bound on the instance as an override. Both
    // executors bind `bound` on every node they make, an instance included, so this needs no executor change.
    if (p.kind === 'nest' && p.nestPaddingBlock) { bound.paddingTop = varOf(p.nestPaddingBlock); bound.paddingBottom = varOf(p.nestPaddingBlock); }
    if (p.kind === 'box') {
      if (p.gap) bound[p.grid ? 'gridColumnGap' : 'itemSpacing'] = varOf(p.gap);
      // THE LINE GAP of a wrapping row (#1739, `PartDef.rowGap`). Both executors bind `bound` after `layoutWrap`.
      if (p.rowGap) bound[p.grid ? 'gridRowGap' : 'counterAxisSpacing'] = varOf(p.rowGap);
      // THE OVERLAP (#6509, `PartDef.overlap`): a negative gap, literal, since no variable holds a negative space.
      if (p.overlap) paddingPx.itemSpacing = -spacePx(resolveKey(p.overlap, 'overlap'));
      if (p.height) bound.height = varOf(p.height);
      // A token-bound height FLOOR: the row still hugs, and measures max(floor, tallest child).
      if (p.minHeight && !leastPx(p)) bound.minHeight = varOf(p.minHeight);
      // A token-bound width FLOOR (`minWidthKey`): the row still hugs, and measures max(floor, content).
      if (p.minWidthKey) bound.minWidth = varOf(p.minWidthKey);
      // A SQUARE box binds one key to both axes (IconButton's control). The same two-axes-one-variable
      // shape a slot's artboard uses, and legal for the same reason — the executor unlocks the node's
      // aspect ratio before binding, so the second write does not displace the first. Mutually exclusive
      // with `height` (the validator enforces it), so this is an else-if in effect rather than a second
      // chance to set the same property.
      //
      // A RATIO-LOCKED box binds the SINGLE nominal dimension and lets the lock derive the other (#1316):
      // `size`'s two-axis binding IS the eviction case a lock cannot survive, so with a ratio present only
      // WIDTH is bound and the executor's `lockAspectRatio()` supplies the height. Which axis is nominal
      // is a def choice (`width` is the natural one for a landscape media frame); binding width here keeps
      // `size` usable as the veil-style `nominal-side` idiom while honouring "one dimension, not two".
      if (p.size) { bound.width = varOf(p.size); if (aspectRatio === undefined) bound.height = varOf(p.size); }
      // A NON-SQUARE box states its main axis separately (#990). Two variables rather than one, which is
      // the case the aspect-ratio unlock above was already required for: a proportion-locked frame keeps
      // whichever dimension was written last, and a 2:1 track written height-then-width would come back
      // square. `unlockAspectRatio()` runs before every binding in both executors, so nothing extra is
      // needed here — but the reason it is safe is that call, not the arithmetic.
      if (p.width) bound.width = varOf(p.width);
      // NO BOUND SIZE ON THE AXIS A PART GROWS ALONG (#3143 build check 1). The parent decides that length, so the
      // binding is dead where the host keeps the fill, and where binding a size turns a filling child FIXED it pins
      // the part at the token's px instead (a hairline: the divider's lines would be 1px long). The offline shim does
      // not model that turn, so the projection does not write what it cannot measure. A key bound per orientation
      // (the divider's `{orientation}.line.width`) is the case: one orientation's cross axis is the other's main.
      if (p.grow && parentMain) delete bound[parentMain === 'x' ? 'width' : 'height'];
      if (p.radius) for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) bound[c] = varOf(p.radius);
      // THE TOP AND BOTTOM CORNERS APART (#2609, `PartDef.radiusEdges`): a bottom sheet rounds its top two only.
      // Or the START and END corners apart (#5185): a single Slider's selected bar rounds where it begins the track.
      if (p.radiusEdges && 'top' in p.radiusEdges) {
        for (const c of ['topLeftRadius', 'topRightRadius']) bound[c] = varOf(p.radiusEdges.top);
        for (const c of ['bottomLeftRadius', 'bottomRightRadius']) bound[c] = varOf(p.radiusEdges.bottom);
      } else if (p.radiusEdges) {
        for (const c of ['topLeftRadius', 'bottomLeftRadius']) bound[c] = varOf(p.radiusEdges.start);
        for (const c of ['topRightRadius', 'bottomRightRadius']) bound[c] = varOf(p.radiusEdges.end);
      }
      // THE PART'S OWN STROKE (#1266, #740's field). One property, and the only one Figma offers: a
      // stroke's color is a bound PAINT (`paintSlots`) and its style is a `dashPattern`, so `strokeWeight`
      // is the whole of what a `strokeWidth` key can reach. Both executors' `if (!node.strokeWeight) … = 1`
      // fallback now stands down when this binding wrote — unconditional it would UNBIND what Figma just
      // accepted, which is the same last-write-wins silence the aspect-ratio unlock exists for.
      if (p.strokeWidth) bound.strokeWeight = varOf(p.strokeWidth);
      // THE FOUR SIDES APART (#2695, `PartDef.strokeEdges`): the underline field binds each side's weight on its own
      // per-side key, the keys a scalar `strokeWeight` binding lands on anyway (#1332). Both executors' 1px fallback
      // stands down when any of them wrote, for the reason it stands down for `strokeWeight`.
      if (p.strokeEdges) {
        bound.strokeTopWeight = varOf(p.strokeEdges.top);
        bound.strokeRightWeight = varOf(p.strokeEdges.right);
        bound.strokeBottomWeight = varOf(p.strokeEdges.bottom);
        bound.strokeLeftWeight = varOf(p.strokeEdges.left);
      }
      // TOP-ONLY padding: the space above a part a boolean hides, so the space hides with it (textarea's
      // message and counter cells). The validator refuses it alongside `padding`, so the two never both write.
      if (p.paddingTop) bound.paddingTop = varOf(p.paddingTop);
      if (p.padding) {
        bound.paddingTop = varOf(p.padding.block);
        bound.paddingBottom = varOf(p.padding.blockEnd ?? p.padding.block);
        // The slot-aware rule (#326): a filled visual slot on a side pulls that side's inset in,
        // because the glyph's own bounding box already contributes apparent space. With no slot
        // filled, both sides fall back to the label inset and the button is symmetric again —
        // which is why this is additive rather than a redefinition of padding-x.
        const inlineVisual = p.padding.inlineVisual ?? p.padding.inlineLabel;
        bound.paddingLeft = varOf(leadingFilled ? inlineVisual : p.padding.inlineLabel);
        // A def that names its trailing side's own key (`inlineEnd`, Tag's dismissible row: 0 against the ×
        // slot) takes it there; the validator refuses it beside `inlineVisual`, so the two never compete.
        bound.paddingRight = varOf(p.padding.inlineEnd ?? (trailingFilled ? inlineVisual : p.padding.inlineLabel));
        // A PINNED cell's side (#1667) trades its binding for the literal reserve: the pinned node is out of
        // flow, so the padding holds its room. Keyed off `pin`, and off the CELL being filled (the caller's
        // slot or an overlay that took it), the same question the two lines above ask.
        for (const c of p.children ?? []) {
          const pin = pinHere(a.parts[c]?.pin);
          if (!pin || !slotPresent(c)) continue;
          const side = pin.edge === 'start' ? 'paddingLeft' : 'paddingRight';
          delete bound[side];
          // In a flush box (#2350) the reserve drops the inset the icon is no longer pinned at (`pinOf`).
          paddingPx[side] = perSize(c, 'pin reserve', pin.reserve) - (isFlush(p) ? perSize(c, 'pin inset', pin.inset) : 0);
        }
        // FLUSH (#2350, owner Q145 A): both inline paddings bind the def's zero step instead of the label or
        // visual inset, so the content sits on whichever edge it shares with the content around it. A pinned
        // cell's side already took its reserve above, less the inset, and keeps it: the reserve holds the icon's
        // room, not padding.
        if (isFlush(p))
          for (const side of ['paddingLeft', 'paddingRight'] as const)
            if (paddingPx[side] === undefined) bound[side] = varOf(p.flush!.key);
      }
    } else if (p.kind === 'absolute') {
      // NOTHING in `bound`, deliberately. An absolute part's geometry is its position and its size, and
      // Figma binds neither: `x`/`y` take no variable, and its size is its parent's grown by the inset
      // rather than a value of its own. So the one geometry fact travels in `absoluteInset` — see the
      // field's note for why a name that will never be bound still has to be a name.
      //
      // A `size` binding is not read here even if a def declares one: an absolute part is sized BY its
      // parent, so a square artboard binding would fight the stretch and win on one axis silently.
    } else {
      // Both axes, bound to the SAME variable. That is legal — an unlocked node tracks a square
      // artboard on both axes — but it is legal only because the executor unlocks the node first;
      // see the `unlockAspectRatio()` note in `planToPluginJs`.
      if (p.size) { bound.width = varOf(p.size); bound.height = varOf(p.size); }
      // A NEST'S OWN HEIGHT (#1299). This branch read `size` and nothing else, so a `height` on a `nest`
      // was accepted by the schema and dropped here — the silent-loss shape, and the one direction of it
      // this kind had left. `layout`, `padding`, `gap`, `width` and `strokeWidth` on a non-box are all
      // REFUSED by name, and `absolute` refuses `size` outright with the reason spelled out ("a square-
      // artboard size would be silently dropped"); `height` was the field that fell between the two
      // postures, validating clean and reaching no node.
      //
      // Honoured for `nest` ALONE rather than for the whole branch, because the other kinds here are not
      // the same question: a `vector`'s `height` is already refused by the schema, and what a bound height
      // would mean on a `slot`, an `overlay` or a `text` is a decision nothing in the corpus has needed
      // (measured: no def authors `height` on any non-box part). That the remaining three still drop it
      // silently is filed rather than fixed here — one concern per PR.
      //
      // `height` and `size` are mutually exclusive on every kind (the validator says so), so this is an
      // else-if in effect and cannot fight the two-axis binding above.
      if (p.kind === 'nest' && p.height) bound.height = varOf(p.height);
      // A SLOT UNDER `aspectLock` (#2343 PR 2) binds its height too, and only its height: the lock derives the width.
      if (p.kind === 'slot' && p.aspectLock && p.height) bound.height = varOf(p.height);
      // A FULL-BLEED TILE'S EDGE (#2343, Q720 A), on the glyph's own frame: its corners and its stroke weight, bound.
      if (tileEdge) {
        for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) bound[c] = varOf(tileEdge.radius);
        if (tileStroke) bound.strokeWeight = varOf(tileEdge.strokeWidth);
      }
    }

    // THE TYPE KEY, resolved from the coordinate like every other binding key (#1248). This lookup
    // used to expand `{size}` alone, so a def could scale its type by size and by nothing else —
    // which is exactly the constraint #872 hit and deferred here.
    // THE LITERAL RECORD (#2343 PR 5): the entry this member's coordinate names. A part that reads it and finds none
    // throws: an unpainted provider button is the silent-loss shape.
    let literal: LiteralEntry | undefined;
    if (p.literal) {
      const key = def.literal!.key.replace(/\{([^}]+)\}/g, (_, a: string) => paintCoord[a] ?? `{${a}}`);
      literal = def.literal!.entries[key];
      if (!literal) throw new Error(`${def.id}: anatomy part '${name}' reads literal '${p.literal}' at ${JSON.stringify(paintCoord)}, and the literal record has no entry '${key}'`);
    }
    const ownFont = p.literal === 'label' ? literal?.font : undefined;
    if (ownFont?.followsType && !p.type) throw new Error(`${def.id}: anatomy part '${name}' has a literal font that follows its type, and binds no 'type'`);
    const literalFont = ownFont?.followsType ? { ...ownFont, sizeStyle: figmaTextStyleName(resolveKey(p.type!, 'type')) } : ownFont;
    const literalTint = p.literal === 'mark' ? literal?.markTint : undefined;
    let textStyle: string | undefined;
    // A literal font REPLACES the type binding at this member: the provider fixes the face. A TEXT part only (#3783):
    // a text style goes on a TEXT node, and on a FRAME or an instance there is no `setTextStyleIdAsync` to take it.
    // The schema refuses `type` off a text part (Q-PU2 A); this guard keeps a def that bypassed it from planning one.
    if (p.kind === 'text' && p.type && !literalFont) textStyle = figmaTextStyleName(resolveKey(p.type, 'type'));
    const literalPaints: { fills?: string[]; strokes?: string } = {};
    if (p.literal === 'surface') {
      const wash = literal?.wash?.[paintCoord.state ?? 'rest'];
      const fills = [literal?.fill, wash].filter((c): c is string => !!c);
      // An entry that names no paint at all is a member the def declares UNPAINTED (#3174: WalletButton's `any` style,
      // the provider's area with no fill). A wash or an edge with no fill under it is still the silent-loss shape.
      const unpainted = literal !== undefined && !literal.fill && !literal.edge && !Object.keys(literal.wash ?? {}).length;
      if (!fills.length && !unpainted) throw new Error(`${def.id}: anatomy part '${name}' reads literal 'surface' at ${JSON.stringify(paintCoord)} and its entry has no fill`);
      if (fills.length) literalPaints.fills = fills;
      if (literal?.edge) literalPaints.strokes = literal.edge;
    } else if (p.literal === 'label') {
      if (!literal?.ink || literal.text === undefined) throw new Error(`${def.id}: anatomy part '${name}' reads literal 'label' at ${JSON.stringify(paintCoord)} and its entry lacks an ink or a text`);
      literalPaints.fills = [literal.ink];
    }

    // PAINT BY PART KIND, and for a box by the part's OWN DECLARATION. `label` takes ink because it is
    // text; a slot takes ink on its VECTOR descendants; a box takes the slots it names in `paintSlots`.
    // Nothing here reads `role` — see below, and see the field's own note for why it still exists.
    const paints: { fills?: string; strokes?: string } = {};
    let gradientFill: FigmaNodePlan['gradientFill'];
    let descendantFills: string | undefined;
    let nestTextInk: string | undefined;
    let nestCodeInk: FigmaNodePlan['nestCodeInk'];
    if (p.kind === 'box') {
      // THIS LINE USED TO READ `p.kind === 'box' && p.role === 'target'`, and that was #933: `role`
      // answers "what does the user click", and it was also deciding "what carries colour". The two
      // have the same answer in every def written so far — every anatomy in the corpus is one box and
      // one target, and they are the same part — so nothing ever exercised the difference. A switch is
      // where they come apart: its whole ROW is clickable, which makes the row the target, while the
      // fill belongs to the TRACK. Probed against the real def, both configurations validated with
      // ZERO errors and the row-as-target one painted the track's `on` fill across the entire label
      // row. Structurally valid output that does not do its job — nothing resolves to nothing, nothing
      // throws, and no gate that asks "does it resolve" can see it.
      //
      // `paintSlots` IS A LIST BECAUSE `paintOf` IS PART-BLIND. It takes a slot and never learns which
      // part asked, so the cheaper repair — let any box paint and let the def's keys decide — was
      // measured and is worse than the defect: row, track and thumb all came back bound to the same
      // `color/interactive/primary/fill/selected`. The field's note carries that measurement.
      //
      // `outline` and `text` key no `.fill`, so an unfilled box is the correct projection of both — not
      // a dropped binding. `text` keys no border either; only `outline` does.
      const declared = p.paintSlots ?? [];
      // THE OVERLAY IS THE SAME SLOT AS THE FILL, and this is #487 §8's per-appearance rule rather than
      // a shortcut. `filled` expresses hover by CHANGING its fill; `outline` and `text` have no fill to
      // change, so they express it as a translucent overlay — which in Figma is a fill on the same node.
      // One node, one `fills` array, two token families reaching it depending on appearance. Which wins
      // is now the DEF'S declaration order rather than a `??` here: for `filled` only the fill resolves
      // and for the other two only the overlay does, so a def keying both is stating a contradiction,
      // and it should be reading its own answer to that rather than inheriting ours.
      let fill: string | undefined;
      for (const slot of declared) {
        if (STROKE_PAINT_SLOTS.has(slot)) continue; // an edge or a line reaches `strokes`, never `fills`
        // A FLUSH box paints no wash (#2350, owner Q143 item 2): with no padding it would hug the content, so a
        // flush text button hovers by color only, under "Fill" too.
        if (slot === 'overlay' && isFlush(p)) continue;
        fill = paintOf(slot);
        if (fill) break;
      }
      const strokeSlot = declared.find((s) => STROKE_PAINT_SLOTS.has(s)); // one at most, held by `anatomyErrors`
      const border = strokeSlot ? paintOf(strokeSlot) : undefined;
      // THE GRADIENT FORM OF THE FILL (#1318). At a coordinate whose `gradient.axis` value has an angle, the
      // fill the box would have painted becomes stop 0 and the `fadeTo` role stop 1 — the fill is REPLACED,
      // never joined, so `paints.fills` is left unset there. Every other coordinate falls through to the
      // solid fill below untouched. The far stop resolves through `resolveKey`, which throws on a miss: a
      // gradient with one stop is the silent-loss shape.
      const dir = p.gradient ? axisValue(p.gradient.axis) : undefined;
      const angle = dir !== undefined ? p.gradient!.angles[dir] : undefined;
      if (fill && angle !== undefined) {
        // `+ 0` folds the `-0` a rotation by 180° or 270° leaves in the matrix into `0`, so the plan reads
        // the same whichever way it is compared.
        const t = gradientTransformFor('GRADIENT_LINEAR', angle).map((row) => row.map((v) => v + 0)) as GradientTransform;
        gradientFill = { gradientTransform: t, stops: [{ position: 0, variable: fill }, { position: 1, variable: paintVarName(resolveKey(p.gradient!.fadeTo, 'gradient.fadeTo')) }] };
      } else if (fill) paints.fills = fill;
      if (border) paints.strokes = border;
    } else if (p.kind === 'text') {
      // THE ONE PLACE A PART NAMES ITS OWN SLOT (#796), and the default is what keeps that from being a
      // widening: a text part that declares nothing asks for `label`, exactly as before. What the field
      // buys is a SECOND text node with a different ink role — `field-label`'s de-emphasised
      // "(optional)" suffix — which was unreachable at every coordinate while this line read `'label'`
      // unconditionally, because `paintOf` dispatches by slot and never sees which part asked. Measured:
      // both of `field-label`'s text parts came back `color/text/primary`.
      const ink = paintOf(p.paintSlot ?? 'label');
      if (ink) paints.fills = ink;
    } else if (p.kind === 'vector') {
      // THE GLYPH'S OWN INK, on the node that draws it (#864). `icon` is in `PRIMARY_PAINT_SLOTS`, so a
      // slot-free template answers it — which is what lets `icon`'s `tone.{tone}` reach this branch.
      //
      // `descendantFills` AND NOT `paints.fills`, and this reversed mid-branch when the build strategy
      // moved to `createNodeFromSvg` — the reason is worth carrying because the earlier reading was
      // defensible and wrong. It said: `descendantFills` is for a HOST pushing ink down into an instance
      // it swapped in, whereas here we ARE the vector, so its fill is its fill. What changed is the second
      // clause. Figma builds a glyph from an SVG document and hands back a FRAME wrapping the outline, so
      // the node this part names is the ARTBOARD and the vector is its child. A fill on the artboard is a
      // painted square BEHIND the glyph — the exact failure `descendantFills` was invented to avoid, met
      // from the other side. So the ink goes where the ink has always gone: on the VECTOR, found by
      // descendant search. One field, one meaning, whoever is pushing.
      // A vector may name its slot (#2670, Progress's ring track in `fill`); every other glyph takes `icon`.
      // A PROVIDER LOGO TAKES NO INK (#2343): its document carries the provider's colors, and a fill pushed onto its
      // vectors would be the retint the provider forbids. Not merely unkeyed: skipped, so a token added to the def
      // later still cannot reach the artwork.
      const ink = def.id === PROVIDER_LOGO_DEF_ID ? undefined : paintOf(p.paintSlot ?? 'icon');
      if (ink) descendantFills = ink;
      // THE TILE'S EDGE IS THE FRAME'S STROKE, never the artwork's: on the artboard, where a fill would be a square
      // behind the mark, a stroke drawn inside is the tile's border. It throws unpainted: a bound weight with no
      // stroke is an edge that draws nothing, the silent-loss shape.
      if (tileEdge && tileStroke) {
        const edge = paintOf('border');
        if (!edge) throw new Error(`${def.id}: anatomy part '${name}' draws a tileEdge at ${JSON.stringify(paintCoord)} and the def resolves no 'border' paint there — the edge would bind its weight and draw nothing`);
        paints.strokes = edge;
      }
    } else if (p.kind === 'slot' || p.kind === 'overlay') {
      // There is no `color/interactive/{intent}/icon` variable — icon ink routes through `on-fill` /
      // `text.rest` under the def's `.icon` slot key. It lands on the vector INSIDE the instance,
      // because the instance's own fill would paint a square behind the glyph.
      //
      // An OVERLAY inks the same way, and this was the second half of #536 item 2: projecting the
      // spinner structurally but leaving it out of the paint branch produced a node in the right cell
      // with no colour — a pending button whose spinner is invisible against its own fill. It is a
      // glyph standing in a glyph's cell, so it takes a glyph's ink.
      // A part that keeps its content's own paint (#2343 PR 2, `fixedPaint`) takes none: on a provider logo the host's
      // ink would be the retint the provider forbids.
      if (!p.fixedPaint) descendantFills = paintOf('icon');
    } else if (p.kind === 'nest' && p.hostInk && (!p.hostInkStates || p.hostInkStates.includes(state ?? 'rest'))
      && Object.entries(p.hostInkWhen ?? {}).every(([axis, vs]) => vs.includes(axisValue(axis) ?? ''))) {
      // HOST-TO-NEST PAINT (owner decisions Q-FL1 A and Q-FL1.1 A, #3554; #3038; `PartDef.hostInk`). A nest otherwise keeps
      // its own component's paint; one that declares `hostInk` takes the HOST's inks, each resolved here exactly as a part
      // of the host would resolve it, so the disabled branch asks for the on-fill form where the host's disabled fill lands.
      // Where the host keys nothing for the slot at this coordinate, nothing is pushed and the nested component's own ink
      // stands. The glyphs' ink rides `descendantFills`, painted on every VECTOR inside the node (#2380), and the words'
      // `nestTextInk`. What the built member has no layer for is `nestCodeInk`, which no executor writes.
      const { text, icon, ring } = p.hostInk;
      const drawn = hostInkBuilt(def.id, name, p, p.nesting?.kind === 'nest-fixed' || p.nesting?.kind === 'nest-exposed' ? nestVariantOf(p.nesting) : {});
      if (text) nestTextInk = paintOf(text);
      const iconInk = icon && paintOf(icon), ringInk = ring && paintOf(ring);
      if (drawn) descendantFills = iconInk;
      if ((iconInk && !drawn) || ringInk) nestCodeInk = { ...(iconInk && !drawn ? { icon: iconInk } : {}), ...(ringInk ? { ring: ringInk } : {}) };
    }

    // The placeholder lands only on a TEXT node, and only where the def declares a TEXT property for
    // that part. A `characters` write on a FRAME throws, and a text part with no declared property is
    // a part whose copy nothing is claiming to own.
    // A native slot's text carries its own literal copy (#2417), since no TEXT property can reach a slot sublayer.
    const chars = p.kind === 'text' ? (placeholder.get(name) ?? p.characters ?? (p.literal === 'label' ? literal?.text : undefined)) : undefined;
    // #1018: the canonical set-level default (the fallback `default`, constant across the set), carried
    // on the plan ONLY where it DIVERGES from this member's own `chars` — i.e. only on a `byVariant`
    // member whose per-coordinate copy differs from the fallback. Where the two are equal (every member
    // of a def with no `byVariant`, and `byVariant`'s own `default`-coordinate member) it is omitted, so
    // those plans stay byte-identical and their `planStamp` (lint-component-surface, #1259) does not move
    // — the surface change is scoped to the members that actually changed, which is `field-message`'s
    // error / warning / success. `planSetProperties` reads `n.textDefault ?? n.characters`, so an omitted
    // `textDefault` still resolves the same set-level default.
    const textDef = p.kind === 'text' ? textDefaults.get(name) : undefined;
    // An overlay inherits the CELL's property, not its own. It stands in the replaced part's
    // position, so the swap that pointed at that cell should keep pointing at it — one cell, one
    // INSTANCE_SWAP property, contents varying by state. Without this the spinner builds as an
    // instance nothing nominates: the stub host reported it as a placeholder frame with no VECTOR
    // inside to paint, which is a spinner that is present, unswappable and invisible.
    // Only when the overlay actually TOOK a cell. Out of flow it owns no cell, so it inherits no
    // property — and the RESOLVED candidate is the right lookup even then rather than `overlaidPart`,
    // because inheriting the OVERLAID part's property would hand the spinner the label's `characters`
    // property and try to write text into an INSTANCE_SWAP. `drivenBy` returns undefined when no cell
    // was taken, which is the correct answer: nothing is nominating a swap the designer can repoint,
    // since there is no visual slot at this coordinate to repoint.
    //
    // `replacedByOverlay` rather than `p.replaces` since #848 — the field is now a LIST, and the cell
    // the overlay took is whichever candidate resolved, not the first one declared. Reading `p.replaces`
    // here would hand the spinner the LEADING cell's swap property at a coordinate where it actually
    // took the TRAILING one, so a designer repointing the trailing visual would find the spinner
    // following it and vice versa — with both properties existing, so nothing would look broken.
    const cellName = p.kind === 'overlay' && replacedByOverlay ? replacedByOverlay : name;
    // AN OVERLAY THAT NAMES ITS OWN COMPONENT (#1670) — the pending spinner, once `spinner` existed to be
    // named — swaps in THAT component and inherits no property. The cell's swap property belongs to the
    // icon a designer picks; linking the spinner to it would give one INSTANCE_SWAP property two defaults
    // across the set (the icon at rest, the spinner at pending), which `planSetProperties` refuses — and a
    // designer repointing the leading icon should not repoint the spinner.
    const ownTarget = p.kind === 'overlay' && p.nests ? nestedSwapTarget(def.id, name, p.nests, p.size ? resolveKey(p.size, 'binding') : undefined) : undefined;
    const propertyRef = ownTarget ? undefined : drivenBy.get(cellName);
    // A SLOT THAT NAMES ITS OWN DEFAULT (#2319, Q273.3): the swap starts at `icon/<glyph>` instead of the file's
    // nominated target. Unlike an overlay's own target it keeps its property, which then defaults to this icon.
    // `glyphPath` throws first for a name outside the icon vocabulary.
    let slotDefault: string | undefined;
    // A SLOT THAT KEEPS ITS CONTENT'S OWN PAINT (`fixedPaint`, #2343 PR 4) hosts a provider logo, never an icon, so its
    // default is a name in the MARK vocabulary and the swap starts at `provider-logo/<name>`. `providerLogoGlyph` throws for a
    // name the set does not hold, and an icon name on such a slot is refused the same way: a glyph there would be an
    // icon the slot then refuses to ink.
    if (p.kind === 'slot' && p.swapDefault !== undefined) {
      if (p.fixedPaint) {
        providerLogoGlyph(def.id, name, p.swapDefault);
        slotDefault = providerLogoComponentName(p.swapDefault);
      } else {
        glyphPath(def.id, name, p.swapDefault, def.brandGlyphs);
        slotDefault = iconComponentName(p.swapDefault);
      }
    }

    // AN ICON-SET GLYPH IS AN INSTANCE OF ITS ICON COMPONENT (#2380, owner decision Q137 A). A `vector` part
    // whose glyph is in the icon set (`ICON_SOURCES`) is built as an instance of `icon/<name>`, the component
    // the `icon` def emits for it, not as an inline import of the same outline. The inline import does not
    // follow the icon set: a brand that swaps an icon, or a set that redraws one, left every component's copy
    // behind, and the copies' geometry could drift inside their frames (#2379). The instance keeps the part's
    // size binding (or `glyphPx`) and takes its ink as `descendantFills`, the way a host inks the icon it swaps
    // into a slot. No swap PROPERTY is projected (`propertyRef` stays the part's own, which a vector never
    // has): the designer can still swap the instance by hand.
    //
    // Two kinds of vector stay inline: a COMPONENT-OWNED glyph (`COMPONENT_GLYPHS`, the spinner, #1670), which
    // is deliberately not in the icon set, and the `icon` def's own glyph, which IS the component instanced
    // here. `glyphPath` runs first so a name outside the vocabulary still throws with its own message.
    const glyphName = p.kind === 'vector' ? resolveGlyph(def.id, name, p.glyph, paintCoord, p.mappedGlyphs) : undefined;
    const iconTarget = glyphName !== undefined && !componentGlyph(glyphName) && def.id !== ICON_DEF_ID && def.id !== PROVIDER_LOGO_DEF_ID
      ? (glyphPath(def.id, name, glyphName, def.brandGlyphs), iconComponentName(glyphName))
      : undefined;
    // The provider-logo def's own glyph is drawn inline from the MARK vocabulary, on the mark's own artboard (#2343).
    const markGlyph = p.kind === 'vector' && def.id === PROVIDER_LOGO_DEF_ID ? providerLogoGlyph(def.id, name, glyphName) : undefined;
    // THE INSET (#1346), on an instance. `glyphScale` sits the icon at that fraction of the part's box. The
    // part becomes a FRAME carrying the box binding, and the instance inside it is placed and sized at
    // `glyphInset` of the frame by the executor, with SCALE constraints so a re-themed box scales it along.
    // See `FigmaNodePlan.glyphInset`.
    const scale = p.kind === 'vector' && p.glyphScale !== undefined && p.glyphScale !== 1 ? p.glyphScale : undefined;
    if (tileEdge && iconTarget)
      throw new Error(`${def.id}: anatomy part '${name}' declares a tileEdge, but its glyph '${glyphName}' is an icon-set glyph, built as an instance of the icon component — the edge belongs on a frame this def draws, so only a glyph drawn inline can carry it`);
    if (scale !== undefined && !iconTarget)
      throw new Error(`${def.id}: anatomy part '${name}' declares glyphScale, but its glyph '${glyphName}' is not an icon-set glyph — the inset is applied to an instance of the icon component, so only an icon-set glyph can carry it`);
    const glyphInset = iconTarget ? scale : undefined;

    // THE BORDER IN LAYOUT (#4599, owner decisions Q1 A and Q2 A on #4674). A part that binds a stroke weight or
    // paints a stroke is BORDERED. On an auto-layout frame its weight takes layout space at REST, as CSS lays out a
    // `border-box` border: `strokeInLayout`. Where the def paints no stroke the member binds the transparent
    // edge (`TRANSPARENT_EDGE`), so the weight is in layout at every member and the footprint holds across the axis. At a
    // member whose side weights differ from the rest weights (a focused field's 2px edge, a selected tag's thick
    // one) the heavier stroke draws inside, out of layout, and each side's rest weight is added to that side's
    // padding as a literal reserve (`paddingPx`, the #1667 precedent), so the content sits where it sits at rest.
    // REST is the member's own coordinate with the interaction state at its first value and `selection` at its
    // first: the two axes one instance moves along at runtime. Any other axis (Banner's `edge`) is a different
    // border, laid out as drawn, as CSS's `border-left: 0` would be.
    // A bordered part WITHOUT auto layout cannot take the flag (the host throws), so it is listed by name in
    // `STROKE_OUTSIDE_LAYOUT`; one that is not listed throws here rather than being skipped.
    // A part whose edge the def draws as an inset outline, never a CSS border, is in `EDGE_ADDS_NO_SIZE` (#5637): its
    // stroke stays out of layout at every member, so no member needs a transparent one to hold the footprint.
    const weightBound = STROKE_WEIGHT_SIDES.some((k) => bound[k]) || !!bound.strokeWeight;
    const bordered = weightBound || !!paints.strokes || !!literalPaints.strokes;
    let strokeInLayout = false;
    // The Underline tag's line adds no size either (#5906): code draws it as an inset shadow. Only `applyTagStyle`
    // gives that frame side weights, so the pill, which binds one weight, keeps its layout.
    const underlineTag = def.levers?.tagStyle?.frame === name && p.kind === 'box' && !!p.strokeEdges;
    // Stated as 0 and not left out: a Tag built before #5906 holds 1px of padding here on its heavier-line members, and
    // an update in place clears a member frame's padding only where the plan writes it.
    if (underlineTag) paddingPx.paddingBottom = 0;
    if (bordered && !p.layout) {
      if (!STROKE_OUTSIDE_LAYOUT[`${def.id}/${name}`])
        throw new Error(`${def.id}: anatomy part '${name}' carries a stroke and has no auto layout, so its border cannot take layout space (#4599: the host refuses strokesIncludedInLayout off auto layout) — give it a layout, or list it in STROKE_OUTSIDE_LAYOUT with the reason`);
    } else if (bordered && !underlineTag && !EDGE_ADDS_NO_SIZE[`${def.id}/${name}`]) {
      const keys = p.kind !== 'box' ? undefined
        : p.strokeEdges ? [p.strokeEdges.top, p.strokeEdges.right, p.strokeEdges.bottom, p.strokeEdges.left]
        : p.strokeWidth ? [p.strokeWidth, p.strokeWidth, p.strokeWidth, p.strokeWidth] : undefined;
      if (!keys) throw new Error(`${def.id}: anatomy part '${name}' paints a stroke on an auto-layout frame and binds no weight — #4599 lays the border out at its weight, so the part names one (strokeWidth or strokeEdges)`);
      const stateAxis = def.figmaProperties?.stateAxis;
      const selection = variantsOf(def).selection?.[0];
      const restCoord: Record<string, string | undefined> = { ...paintCoord, ...(stateAxis?.values[0] ? { [stateAxis.name]: stateAxis.values[0] } : {}), ...(selection ? { selection } : {}) };
      const restRef = (key: string): string => {
        const k = fillKey(key, restCoord);
        return k !== undefined && def.tokens[k] ? def.tokens[k]! : resolveKey(key, 'strokeWidth');
      };
      // The refs first: a member at its rest weights needs no px (and a synthetic def's own token names have none).
      const atRefs = keys.map((k) => resolveKey(k, 'strokeWidth'));
      const restRefs = keys.map(restRef);
      const rest = atRefs.every((r, i) => r === restRefs[i]) ? undefined : restRefs.map(strokeWeightPx);
      if (!rest || atRefs.map(strokeWeightPx).every((w, i) => w === rest[i])) strokeInLayout = true;
      else
        STROKE_PADDING_SIDES.forEach((side, i) => {
          const base = rest![i]!;
          if (!base) return;
          const was = paddingPx[side] ?? (bound[side] ? spacePx(bound[side]!.replace(/\//g, '.')) : 0);
          paddingPx[side] = was + base;
          delete bound[side];
        });
      if (!paints.strokes && !literalPaints.strokes) paints.strokes = TRANSPARENT_EDGE;
    }

    const out: FigmaNodePlan = {
      name,
      // `nest` (#1226 PR-A) projects the SAME `NESTED_INSTANCE` as `absolute` — the difference is the flow,
      // not the node type: a `nest` carries no `absoluteInset`, so it stays a normal flow child (a cell),
      // where an `absolute` is positioned out of the flow below. The plugin builds both by `createInstance`.
      type: p.kind === 'text' ? 'TEXT' : p.kind === 'box' ? (p.contentSlot ? 'CONTENT_SLOT' : 'FRAME') : (p.kind === 'absolute' || p.kind === 'nest') ? 'NESTED_INSTANCE'
        : p.kind === 'vector' ? (iconTarget ? (glyphInset !== undefined ? 'FRAME' : 'NESTED_INSTANCE') : 'GLYPH') : 'INSTANCE_SWAP',
      // The icon component, on the instance itself when it is the part's own node (#2380). An inset instance
      // carries it one level down, on the child the wrapper is given below.
      ...(iconTarget && glyphInset === undefined ? { nestTarget: iconTarget } : {}),
      // A NATIVE SLOT'S CONSTRAINTS (#2646), each preferred id checked against the registry here, where it is known.
      ...(p.contentSlot && p.slotSettings ? { slotSettings: { ...p.slotSettings } } : {}),
      ...(p.contentSlot && p.preferred ? { slotPreferred: slotPreferredOf(def.id, name, p.preferred) } : {}),
      ...(p.contentSlot && p.preferredWhenBuilt ? { slotPreferredWhenBuilt: slotPreferredOf(def.id, name, p.preferredWhenBuilt) } : {}),
      // A slot a switch shows is that switch's child in the panel, so its property takes the `↳ ` (#5577).
      ...(p.contentSlot && booleanParts.has(name) ? { slotProp: `↳ ${name}` } : {}),
      // THE GEOMETRY, resolved from the vocabulary at projection (#864). A name that no longer resolves
      // THROWS rather than projecting an empty outline, which is the whole reason the def carries a name
      // instead of path data: #864 was four artboards that built without throwing and contained nothing,
      // and a silent miss here would rebuild exactly that. `glyphViewBox` travels beside it as the box the
      // executors expect the built frame to COME BACK as, so a host that sizes the import to the ink
      // instead of the artboard is reported rather than shipped.
      // `resolveGlyph` first, so `glyph: '{name}'` reaches the vocabulary as the member's own name — a
      // static string per part would ship one outline 40 times, measured (see `resolveGlyph`).
      // `paintCoord` rather than `coord` for the same reason paint keys use it: it is the grid coordinate
      // WITH `size` folded in, so `glyph: '{size}'` — an optically-sized glyph set, which no def has today
      // but which the field's grammar allows — resolves instead of throwing on an axis that is in fact known.
      // Only on a glyph still drawn inline: an icon-set glyph is an instance and carries no document (#2380).
      ...(p.kind === 'vector' && !iconTarget
        ? markGlyph
          ? { glyphSvg: markGlyph.svg, glyphViewBox: markGlyph.dims }
          : {
              glyphSvg: glyphSvgFor(def.id, name, glyphName, def.brandGlyphs),
              glyphViewBox: glyphArtboard().dims,
            }
        : {}),
      // THE ASPECT-RATIO LOCK (#1316), carried as the numeric proportion so each executor can resize the
      // frame to it and `lockAspectRatio()`. Only present where a `ratio` coordinate resolved, so no
      // existing plan carries it.
      ...(aspectRatio !== undefined ? { aspectRatio } : {}),
      // A hosted instance's own proportion and paint (#2343 PR 2), carried only where the part declares them.
      ...((p.kind === 'slot' || p.kind === 'nest') && p.aspectLock ? { aspectLock: true as const } : {}),
      ...((p.kind === 'slot' || p.kind === 'overlay' || p.kind === 'nest') && p.fixedPaint && !literalTint ? { fixedPaint: true as const } : {}),
      ...(literalTint ? { literalTint } : {}),
      // The crop flag (#1316), carried ONLY when true so every existing box's plan is byte-identical —
      // both executors read `n.clipsContent ?? false`, which is the literal `false` they hardcoded before.
      ...((p.kind === 'box' && p.clipsContent) || tileEdge ? { clipsContent: true as const } : {}),
      // The scroll region (#3163), carried ONLY when declared — see `PartDef.scroll`.
      ...(p.kind === 'box' && p.scroll === 'vertical' ? { overflowDirection: 'VERTICAL' as const } : {}),
      // THE ROOT'S BUILD WIDTH (#1757), carried ONLY on a root that declares it — see `placementWidth`.
      ...(p.kind === 'box' && name === a.root && p.placementWidth !== undefined ? { placementWidth: p.placementWidth } : {}),
      // ITS HEIGHT TWIN (#2609), carried ONLY on a root built at a height too — see `PartDef.builtSize`.
      ...(p.kind === 'box' && name === a.root && p.placementHeight !== undefined ? { placementHeight: p.placementHeight } : {}),
      // THE ELEVATION (#2609), an effect style named for the shadow token the part binds — see `PartDef.elevation`.
      ...(p.kind === 'box' && p.elevation ? { effectStyle: figmaEffectStyleName(resolveKey(p.elevation, 'elevation')) } : {}),
      // The auto-layout width floor (#1343a, #1345), carried ONLY when the def sets it so every other
      // box's plan is byte-identical — a literal px the def states, not a bound token (`PartDef.minWidth`).
      // A FLUSH box (#2350) has none: it hugs its content, so a floor wider than the label never leaves slack
      // between the label and the edge it aligns to. Its height, and so its hit target, is unchanged.
      ...(p.kind === 'box' && p.minWidth !== undefined && !isFlush(p) ? { minWidth: minWidthAt(name, p.minWidth) } : {}),
      ...(leastPx(p) !== undefined ? { minHeight: leastPx(p) } : {}),
      // THE RESERVED SIDES (#1667), computed with the padding above — see `paddingPx`.
      ...(Object.keys(paddingPx).length ? { paddingPx } : {}),
      // THE BORDER IN LAYOUT (#4599), computed above — see the field.
      ...(strokeInLayout ? { strokeInLayout: true as const } : {}),
      // THE PIN (#1667), on a filled pinned slot, or on the overlay that took a pinned cell — the spinner
      // stands in for the icon, so it sits where the icon sat, out of flow.
      ...(pinOf(name) ? { pin: pinOf(name) } : {}),
      // THE WRAPPING LABEL (#1424), carried ONLY on a `text` part that opts in, so every other TEXT node's
      // plan is byte-identical. `layoutGrow: 1` fills the row's main axis (fixing the width) and
      // `textAutoResize: 'HEIGHT'` lets the fixed-width box reflow — the two facts that turn a hugging,
      // overflowing label into a wrapping one. `anatomyErrors` requires the parent to bound its main-axis
      // width (a floor, a fixed or filled width, or a root's `placementWidth`), or the text keeps the width
      // of its default string and wraps there (#1757). Under a COLUMN the width is the CROSS axis, so the fill
      // is `layoutAlign: 'STRETCH'` instead (#2417, accordion's panel placeholder): a `layoutGrow` there grows
      // the height and leaves the text one line wide at its default string, measured running 580px out of a
      // 320px panel.
      ...(p.kind === 'text' && p.wrap === true
        ? parentLayout?.direction === 'column'
          ? { layoutAlign: 'STRETCH' as const, textAutoResize: 'HEIGHT' as const }
          : { layoutGrow: 1, textAutoResize: 'HEIGHT' as const }
        : {}),
      // THE HUGGING WRAP (#1762, `wrap: 'hug'`): no grow and no `HEIGHT` — the text hugs — and a max width it
      // wraps at, so a sibling after it follows the last word. The root's build width less one row gap per
      // declared sibling, the gap resolved at this coordinate and turned into px on the fixed space scale.
      // The siblings' own widths are NOT subtracted (a glyph advance is the brand font's, which the engine
      // does not hold). `anatomyErrors` has proven the parent is a padless root row with a ladder gap; the
      // throws are the backstop for a caller that skipped validation.
      ...(p.kind === 'text' && p.wrap === 'hug'
        ? (() => {
            const root = must(a.parts[a.root], `${def.id}: root part '${a.root}'`);
            // A NESTED WRAPPING ROW (#3225): the text may take the row's whole width, and what follows it wraps.
            // Or the box that hugs it, up to that box's own max width (#6199).
            if (parentName !== undefined && (parentName !== a.root || root.maxWidth !== undefined)) return { maxWidth: nestedRowWidth(parentName) };
            if (parentName !== a.root || root.placementWidth === undefined)
              throw new Error(`${def.id}: part '${name}' hugs and wraps, but its parent is not a root with a placementWidth to derive the max width from`);
            const siblings = (root.children ?? []).length - 1;
            const gap = siblings > 0 && root.gap ? spacePx(resolveKey(root.gap, 'gap')) : 0;
            return { maxWidth: root.placementWidth - siblings * gap };
          })()
        : {}),
      // THE WRAP AT HALF THE ROW (#6432, `wrap: 'half'`): it hugs as the wrap above does, up to half of what the row holds.
      ...(p.kind === 'text' && p.wrap === 'half' ? { maxWidth: halfRowWidth(name) } : {}),
      // ITS LINES END AT THE END EDGE (#6432, `textAlign`): carried only where a part says so.
      ...(p.kind === 'text' && p.textAlign === 'end' ? { textAlignHorizontal: 'RIGHT' as const } : {}),
      // A GROWING BOX (`grow`), `wrap`'s main-axis fill without the reflow: carried ONLY when set, so every
      // other box's plan is byte-identical. `anatomyErrors` asserts the parent bounds its main axis.
      ...((p.kind === 'box' || p.kind === 'nest') && p.grow ? { layoutGrow: 1 } : {}),
      // THE FIRST-LINE PAIR (#3360): carried ONLY on a row declaring it, the glyph key resolved to its variable NAME.
      // Not where another part has the glyph's cell (#6200): List item's bullet and number, one line tall, need no pad.
      ...(p.kind === 'box' && p.firstLine && !glyphCellTaken(p.firstLine)
        ? { firstLine: { glyph: varOf(p.firstLine.glyph), text: p.firstLine.text, glyphCell: p.firstLine.glyphCell, textCell: p.firstLine.textCell } }
        : {}),
      // THE RESERVED LINES (textarea's `rows`), carried ONLY on a `text` part declaring `lines`, as the
      // named prop's DEFAULT — so the Figma box and the code prop read one number. A count, never pixels:
      // the executor multiplies it by the node's own line height at paste. `anatomyErrors` has already
      // proven the prop exists with a positive-integer default; the throw is the backstop for a caller
      // that skipped validation, because a dropped count would project a one-line box in silence.
      ...(p.kind === 'text' && p.lines !== undefined
        ? (() => {
            const count = def.props.find((q) => q.name === p.lines)?.default;
            if (typeof count !== 'number' || !Number.isInteger(count) || count < 1)
              throw new Error(`${def.id}: part '${name}' reserves lines from prop '${p.lines}', whose default ${JSON.stringify(count)} is not a positive integer`);
            return { minLines: count };
          })()
        : {}),
      // CROSS-AXIS CHILD FILL (#1503), carried ONLY on a `box`/`nest` that opts in, so every other node's
      // plan is byte-identical. `layoutAlign: 'STRETCH'` is Figma's per-child cross-axis stretch — the twin
      // of `wrap`'s main-axis `layoutGrow` above. `anatomyErrors` restricts the kinds and refuses the root.
      ...(p.crossAxisFill ? { layoutAlign: 'STRETCH' as const } : {}),
      // A FILLED AXIS'S SUPPLIER (#1751) — see `fillsAxis`. The parent's main axis fills by `layoutGrow`,
      // its cross axis by `layoutAlign`; the part's own FIXED mode is written with its layout below (or
      // as `instanceSizing`, for a nest). Absent on every part that does not fill, so their plans are
      // unchanged; on a part that already declared `grow`/`crossAxisFill` it restates the same value.
      ...(fillAxes.some((a) => a === parentMain) ? { layoutGrow: 1 } : {}),
      ...(fillAxes.some((a) => a !== parentMain) ? { layoutAlign: 'STRETCH' as const } : {}),
      ...(p.kind === 'nest' && fillAxes.length ? { instanceSizing: nestSizingOf(p, fillAxes) } : {}),
      // A GRID AND ITS CELLS (#2934) fill across, in the words Figma's panel uses.
      ...(p.grid || (parentName && a.parts[parentName]?.grid) ? { instanceSizing: { layoutSizingHorizontal: 'FILL' as const } } : {}),
      // The literal glyph size (#1340), carried ONLY when a vector sets it so every other glyph's plan is
      // byte-identical — a def-local literal the executor resizes the imported frame to (`PartDef.glyphPx`),
      // not a bound token. It replaces the `size` binding for a marker that must read at a proportion of a
      // large frame, past every icon rung and CONTRACT-free (no token minted).
      ...(p.kind === 'vector' && p.glyphPx !== undefined ? { glyphPx: p.glyphPx } : {}),
      // A nest of a STANDALONE-COMPONENT def (#2343 PR 4: WalletButton's logo, a `provider-logo/logo/<name>`): that def
      // builds no set, so there is no coordinate to resolve inside one. The target is the member's own component,
      // `<id>/<value>` of its one axis, named exactly as `nestedSwapTarget` names a swap's; no `nestVariant` is written.
      ...((p.kind === 'absolute' || p.kind === 'nest') && p.nests ? { nestTarget: standaloneNest ? standaloneNest : p.nests } : {}),
      ...(p.kind === 'nest' && p.nests && p.prefersWhenBuilt ? { nestPrefer: nestPreferOf(def.id, name, p) } : {}),
      ...(p.kind === 'nest' && p.nests && p.nestItemPrefers ? { nestItemPrefer: nestItemPrefersOf(def.id, name, p) } : {}),
      // The def's chosen coordinate — the member the instance starts at. Projected for BOTH `nest-fixed`
      // (the def's final choice) and `nest-exposed` (the DEFAULT, from which the consumer drives the
      // exposed axes — #1330). `swap` has no variants at all and writes no coordinate here. An exposed
      // nest ADDS `nestExpose` below; a fixed one does not, which is the field that tells them apart.
      ...((p.kind === 'absolute' || p.kind === 'nest') && !standaloneNest && (p.nesting?.kind === 'nest-fixed' || p.nesting?.kind === 'nest-exposed') ? { nestVariant: nestVariantOf(p.nesting) } : {}),
      // The exposed child axes (#1330), ONLY for `nest-exposed`, so every fixed-nest plan is byte-identical.
      // These surface as Figma exposed nested-instance properties; the executors mark the instance exposed.
      ...((p.kind === 'absolute' || p.kind === 'nest') && p.nesting?.kind === 'nest-exposed' ? { nestExpose: p.nesting.expose } : {}),
      // The per-instance overrides (#2645), ONLY on a part that declares them, so every other plan is byte-identical.
      ...((p.kind === 'absolute' || p.kind === 'nest') && p.overrides ? { nestOverrides: nestOverridesOf(def.id, name, p, def.brandGlyphs) } : {}),
      ...(p.kind === 'nest' && p.nestTexts ? { nestTexts: p.nestTexts } : {}),
      ...(p.kind === 'nest' && p.nestFill ? { nestFill: nestFillOf(def.id, name, p) } : {}),
      ...(p.kind === 'absolute' && p.inset ? { absoluteInset: varOf(p.inset) } : {}),
      // The stroke to compensate for (#801), projected only alongside an inset — on its own it has
      // nothing to correct, and the schema rejects that shape before the projection sees it.
      ...(p.kind === 'absolute' && p.inset && p.strokeInset ? { absoluteStrokeInset: varOf(p.strokeInset) } : {}),
      // THE CORNER PIN (textarea's resize grip): a glyph lifted out of the flow into its parent's corner.
      // Only on a pinned vector, so every other plan is byte-identical; the schema requires the inset.
      // A pinned BOX (#4110, Avatar's presence ring) takes the same field: the executors' corner pass reads any node.
      ...((p.kind === 'vector' || p.kind === 'box') && p.corner && p.inset ? { cornerInset: varOf(p.inset) } : {}),
      // THE FOOT PIN (#2872, Link's current-page bar): a box lifted out of the flow across its parent's bottom edge.
      // Only on such a box, so every other plan is byte-identical.
      ...(p.kind === 'box' && p.foot ? { footPin: true } : {}),
      // A PARTIAL foot bar (#3345): its share of the parent's width. Only on such a bar.
      ...(p.kind === 'box' && p.foot && p.footShare !== undefined ? { footShare: p.footShare } : {}),
      // AT THE START OF THE NEXT SIBLING (#4706, the focus caret): out of the flow, over its sibling. Only on such a box.
      ...(p.kind === 'box' && p.atNextStart ? { atNextStart: true as const } : {}),
      // A GLYPH THAT SCALES WITH ITS ASPECT-LOCKED PARENT (#2345, `PartDef.scaleWithParent`): lifted and
      // centered by the overlay's own path, then constrained SCALE/SCALE. Only on such a vector, so every
      // other plan is byte-identical.
      ...(p.kind === 'vector' && p.scaleWithParent ? { absoluteCenter: true, absoluteScale: true } : {}),
      // A GLYPH DRAWN OVER ITS PARENT'S IN-FLOW CHILD (#2670, `PartDef.stackCentered`): lifted and centered by the same
      // path, its constraints CENTER/CENTER. Only on such a glyph (a vector, or a nested icon button, #5047), so every other plan is byte-identical.
      ...((p.kind === 'vector' || p.kind === 'nest') && p.stackCentered ? { absoluteCenter: true } : {}),
      // The out-of-flow half of the #612 fix, on the two nodes it concerns: the overlay is centered
      // absolutely, and the part it covers holds its cell at zero opacity. Both are keyed off
      // `overlaidPart`, so when the overlay lands on a real cell (`replaces` present) neither appears
      // and the projection is byte-identical to before — which is what keeps this change to the 108
      // rows that were actually wrong.
      ...(overlaidPart && name === activeOverlay?.[0] ? { absoluteCenter: true, absoluteCenterOn: overlaidPart } : {}),
      ...((overlaidPart && name === overlaidPart) || p.strut ? { zeroOpacity: true } : {}),
      ...(chars !== undefined ? { characters: chars } : {}),
      ...(textDef !== undefined && textDef !== chars ? { textDefault: textDef } : {}),
      ...(propertyRef ? { propertyRef } : {}),
      // NODE-VISIBILITY BOOLEAN (#1331). `visibleProp` names the property; `visible: false` is carried ONLY
      // for a hidden-by-default part so every existing plan stays byte-identical (executors read
      // `n.visible ?? true`). A boolean part is present at every member (see `present()`), so this rides
      // the tree, not a variant coordinate.
      ...(booleanParts.has(name) ? { visibleProp: booleanParts.get(name)!.prop } : {}),
      ...(booleanParts.get(name)?.visible === false || gatedHidden(name) ? { visible: false as const } : {}),
      ...(textStyle ? { textStyle } : {}),
      ...(literalFont ? { literalFont } : {}),
      // ON EVERY TEXT NODE, not only the overriding ones — see the field's own note. The default lives
      // here and nowhere else, so this line IS the rule #1009 asked to be located.
      ...(p.kind === 'text' ? { textAlignVertical: VERTICAL_ALIGN[p.verticalAlign ?? 'center'] } : {}),
      ...(ownTarget ? { swapTarget: ownTarget } : slotDefault ? { swapTarget: slotDefault } : (p.kind === 'slot' || p.kind === 'overlay') && slots.swapTarget ? { swapTarget: slots.swapTarget } : {}),
      ...(Object.keys(paints).length ? { paints } : {}),
      ...(Object.keys(literalPaints).length ? { literalPaints } : {}),
      ...(gradientFill ? { gradientFill } : {}),
      // An inset instance's ink travels with it, onto the child (below): the wrapper frame draws nothing.
      ...(descendantFills && glyphInset === undefined ? { descendantFills } : {}),
      ...(nestTextInk ? { nestTextInk } : {}),
      ...(nestCodeInk ? { nestCodeInk } : {}),
      ...(p.grid ? { layoutMode: 'GRID' as const, gridColumns: p.grid.columns } : p.layout
        ? {
            layoutMode: p.layout.direction === 'row' ? ('HORIZONTAL' as const) : ('VERTICAL' as const),
            // A traveling child's declared position OVERRIDES the parent's own justify at this
            // coordinate (#990) — see `positionOf`. Absent one, the def's justify is projected unchanged,
            // so every existing plan is byte-identical.
            primaryAxisAlignItems: JUSTIFY[positionOf(childNames) ?? p.layout.justify],
            counterAxisAlignItems: ALIGN[p.layout.align],
            // BY DIRECTION (#1751): a row's primary axis is its width and a column's is its height, so the
            // modes are read off the axis each one names — not `x` then `y`, which swapped every column's.
            primaryAxisSizingMode: ownMode(mainAxisOf(p.layout.direction)),
            counterAxisSizingMode: ownMode(mainAxisOf(p.layout.direction) === 'x' ? 'y' : 'x'),
            ...(p.layout.wrap ? { layoutWrap: 'WRAP' as const } : {}),
          }
        : {}),
      bound,
      children: kids,
    };
    // THE INSET WRAPPER (#2380, #1346): the part's FRAME keeps its name, its box binding and its booleans; the
    // instance is its one child, named `ICON_INSET_CHILD`, carrying the icon, the ink and the fraction.
    if (iconTarget && glyphInset !== undefined)
      out.children = [{
        name: ICON_INSET_CHILD,
        type: 'NESTED_INSTANCE',
        nestTarget: iconTarget,
        glyphInset,
        ...(descendantFills ? { descendantFills } : {}),
        bound: {},
        children: [],
      }];
    return out;
  };

  return {
    component: def.id,
    // Omitted rather than set to `undefined`, so `JSON.stringify` (the payload's wire format) carries
    // no `size` key at all for a sizeless def rather than a key the paste path has to interpret.
    ...(size === undefined ? {} : { size }),
    slots: { leading, trailing },
    // Read off the DEF, which is the only thing that knows the difference between a slot that is
    // absent on this member and a slot the component does not have. See `AnatomyPlan.slotAxes`.
    slotAxes: (def.figmaProperties?.slotAxes ?? []).map((s) => s.name),
    // The decoupled Figma display names (#1309/#1380) — ONLY the slot axes whose `figmaName` differs from
    // their code name, and the whole field OMITTED when none do, so a def without display names keeps a
    // byte-identical plan and its `planStamp` does not move (the field's own note explains why).
    ...(() => {
      const decoupled = Object.fromEntries(
        (def.figmaProperties?.slotAxes ?? []).filter((s) => slotAxisFigmaName(s) !== s.name).map((s) => [s.name, slotAxisFigmaName(s)]),
      );
      return Object.keys(decoupled).length ? { slotFigmaNames: decoupled } : {};
    })(),
    ...(() => {
      const fp = def.figmaProperties;
      const renamed = Object.fromEntries((fp?.variantAxes ?? []).filter((a) => variantAxisFigmaName(fp, a) !== a).map((a) => [a, variantAxisFigmaName(fp, a)]));
      return Object.keys(renamed).length ? { axisFigmaNames: renamed } : {};
    })(),
    coord,
    // Declaration order, `size` removed — it has its own fixed position in the name. See the field's note.
    gridAxisOrder: (def.figmaProperties?.variantAxes ?? []).filter((a) => a !== 'size'),
    root: node(a.root, must(a.parts[a.root], `${def.id}: root part '${a.root}'`)),
    // The plan carries the prose only (#3441): the class and disposition are the def's and the export's, and
    // keeping the plan's shape keeps every plan digest and the executor's inputs where they were.
    codeOnly: codeOnlyText(a.codeOnly),
    derived: { ...(a.derived ?? {}) },
    ...(def.figmaProperties?.gridAxis ? { gridAxis: def.figmaProperties.gridAxis } : {}),
    // One switch rides on `panelFirst`; several ride on `propertyOrder`, which puts what it lists first and leaves the rest as it was.
    ...(() => {
      const first = (def.figmaProperties?.panelFirst ?? []).map((k) => booleanFigmaName(k, def.figmaProperties!.booleans![k]!));
      return first.length > 1 ? { propertyOrder: first } : first.length ? { panelFirst: first[0] } : {};
    })(),
    ...(def.figmaProperties?.pressState ? { pressState: def.figmaProperties.pressState } : {}),
    footprintVaries: [...(def.figmaProperties?.footprintVaries ?? [])],
    ...(() => {
      const at = Object.values(a.parts).find((p) => p.pin?.at)?.pin?.at;
      const slots = (def.figmaProperties?.slotAxes ?? []).filter((s) => a.parts[s.part]?.pin?.at).map((s) => slotAxisFigmaName(s));
      return at ? { pinAt: { axis: variantAxisFigmaName(def.figmaProperties, at.axis), values: [...at.values], slots } } : {};
    })(),
    axisKinds: Object.fromEntries(
      [...(def.figmaProperties?.variantAxes ?? []), ...(def.figmaProperties?.stateAxis ? [def.figmaProperties.stateAxis.name] : [])]
        .map((a) => [a, axisKindOf(def, a)]),
    ),
  };
};

/** The two SLOT axes `figmaAnatomyPlan` can be handed. Still a closed list, and unlike the variant axes
 *  it is closed for a reason that is not going to move: these two are `PlanSlots` BOOLEANS wired to
 *  named parts, so a third would need a plan field and a projector branch rather than a value.
 *
 *  THERE IS NO `PROJECTABLE_VARIANT_AXES` ANY MORE (#795). It listed `intent`, `appearance` and `size`
 *  — Button's vocabulary — and `figmaAnatomySet` threw on anything else, which is what made `tone`
 *  (`field-message`) and `color` (`focus-ring`) unprojectable independently of the size wall. The throw
 *  was RIGHT about its rule: enumerating around an unknown axis emits a set silently missing it (#487
 *  §5's 189-vs-756). It was wrong about the vocabulary being the projector's to fix, because
 *  `figmaAnatomyPlan` has accepted arbitrary axis names since #758 — `VariantCoord`'s index signature is
 *  exactly that — so the enumeration was the only thing that still hardcoded three names. Now it
 *  enumerates whatever `variantAxes` declares, and the safety the throw provided is kept by the
 *  empty-set check at the end of `figmaAnatomySet`: the failure it guarded against was a set that
 *  quietly omits an axis, and a set with no members is the same defect with the count at zero. */
const PROJECTABLE_SLOT_AXES = ['leading', 'trailing'];

/** The rung a button's corner binds under `controlShape: pill`. `radius.capsule` is a 999px sentinel —
 *  a single radius Figma clamps to min(w,h)/2 = height ÷ 2 at every size, which is the "pill-radius
 *  derivation" the def documents rather than a per-component literal. It is DISTINCT from `radius.round`
 *  (128px, the rung switch/radio bind intrinsically) on purpose (#1163): 128 stops being a full pill above
 *  a 256px control height, so the lever needs a rung whose ceiling no real control reaches, and raising it
 *  here must not touch the rung the intrinsic pills bind. Both are CORNER_RADIUS-scoped radii — a radius
 *  bound to a radius corner, not a height variable bound across Figma's scope boundary. */
export const PILL_RADIUS_RUNG = 'radius.capsule';

/** The rung a Control shape corner binds under `controlShape: boxed` (#1371) — a fixed 0px / sharp corner.
 *  `radius.none` is ALWAYS emitted (it is the ramp's floor, `RADIUS_LADDER`'s `factor: 0`), so `boxed`
 *  carries no rung dependency: unlike `hairline` it is valid for every brand with nothing to provision. */
export const BOXED_RADIUS_RUNG = 'radius.none';

/** The rung a Control shape corner binds under `controlShape: hairline` (#1371) — the fixed 1px sentinel
 *  (#1362). Every brand emits `radius.hairline` since #2053 (`radiusScale` pushes it unconditionally), so
 *  this rewrite always resolves, as `boxed`'s `radius.none` always has. */
export const HAIRLINE_RADIUS_RUNG = 'radius.hairline';

/** The rung each shape repoints a def's `levers.controlShape` refs to. `rounded` is `null`
 *  — the IDENTITY, no rewrite — which is what makes the default plan byte-identical (acceptance #1). */
export const CONTROL_SHAPE_RUNG: Record<ControlShape, string | null> = {
  rounded: null,
  pill: PILL_RADIUS_RUNG,
  boxed: BOXED_RADIUS_RUNG,
  hairline: HAIRLINE_RADIUS_RUNG,
};


/**
 * Materialize a def for a brand's `controlShape` lever (#1163), BEFORE projection — this is why the choice
 * does not thread through `figmaAnatomyPlan`/`figmaAnatomySet`.
 *
 * The plan is BRAND-AGNOSTIC on purpose (`figmaVarName`'s header): seven gates, the studio's member count
 * and the plugin's set enumeration call `figmaAnatomySet(def)` with a def and nothing else, and a plan that
 * asked "whose brand?" would break all of them. `controlShape` IS a brand choice, so rather than give the
 * projector a brand input, the caller that knows the brand rewrites the DEF first and hands the projector a
 * def as before. The projector stays a pure function of its def; the brand-specificity lives here.
 *
 * What it does: for a non-`rounded` shape, every `tokens` entry whose ref the def names in
 * `levers.controlShape.capsules` — the buttons' `radius.md` — is repointed to that shape's rung (`CONTROL_SHAPE_RUNG`): `pill` → `radius.capsule`
 * (height ÷ 2), `boxed` → `radius.none` (sharp), `hairline` → `radius.hairline` (1px). `varOf` still resolves
 * each binding through `def.tokens` exactly as before — only the ref it finds there has moved — so no binding
 * is bypassed and no per-component token is introduced. Under `rounded` (default) and for any def that names
 * no `levers.controlShape`, this is the IDENTITY: it returns the same object, which is what makes `rounded` reproduce every
 * plan byte-identically (acceptance #1, the no-op-default independence check).
 *
 * EACH SHAPE NAMES A RELATIONSHIP, NOT A RAW RADIUS (#1371). The four values are one selector reaching four
 * rungs by ref: `rounded` tracks the softness ramp, `pill` is the unconditional height ÷ 2, `boxed` is the
 * always-present sharp floor, and `hairline` is the always-present 1px sentinel (#2053). Both rungs exist
 * for every brand, so neither rewrite can dangle (see `HAIRLINE_RADIUS_RUNG`).
 *
 * WHY IT KEYS ON THE ROUNDED RUNG (`radius.md`) RATHER THAN THE LITERAL KEY `radius` (#1353). Before the
 * icon-button `shape` axis, both pill-able defs bound their corner radius through a token key spelled
 * `radius`, so the lever could rewrite that key by name. #1353 splits icon-button's corner into a per-shape
 * pair — `radius.square` → `radius.md`, `radius.circular` → `radius.round` — so there is no bare `radius`
 * key on it any more, and a key-name rewrite would silently no-op the lever for icon-button. Keying on the
 * REF instead follows the geometry rather than the spelling: the `square` shape (`radius.md`) is the rounded
 * rung a pill rounds off, so it is repointed; the `circular` shape (`radius.round`) is an INTRINSIC round
 * rung the lever leaves alone — the exact rule it already applies to switch/radio's own `radius.round`. So
 * under a pill brand a square icon-button becomes a capsule (a circle, on a width = height control) and a
 * circular one stays circular, and `button` (which still binds `radius.md` under the key `radius`) is
 * repointed exactly as before — its default plan is byte-identical.
 *
 * NARROW BY CONSTRUCTION: it rewrites ONLY the refs a def names in `levers.controlShape`: `capsules` under every
 * shape but Rounded, and, under `boxed` and `hairline` alone, the field and checkbox corners in `squares` (#2361).
 * ALL OF ITS REACH LIVES THERE (owner Q-CS5 B, #3765). Until then Pill's reach came from a `pill-radius` key in
 * `anatomy.derived`; that prose stays on the button defs because the plan carries `derived` and `planStamp` hashes it
 * (dropping it would read every built button member as stale), but it no longer selects anything.
 * `switch`/`radio` name no `levers.controlShape`, so they pass through untouched, and their `radius.round` is the
 * intrinsic pill/circle no def lists.
 */
export const ROUNDED_RADIUS_RUNG = 'radius.md';

/**
 * `boxed` AND `hairline` REACH FIELDS AND THE CHECKBOX TOO (#2361, owner 2026-10-08: "1px corners everywhere",
 * for consistency first; Q139 added `boxed`, the same way). `rounded` and `pill` still reach only the buttons'
 * `capsules`: a pill field or a pill checkbox would be wrong, and `rounded` is the identity.
 */
export const FIELD_CORNER_SHAPES: readonly ControlShape[] = ['boxed', 'hairline'];

/*
 * A def lists, in `levers.controlShape.squares`, the corner refs it repoints to the shape's rung (`radius.none` or
 * `radius.hairline`). Selected per def, not by ref alone (#3698 R5 moved the table from here into each def), and that
 * is the point: `radius.sm` is also Badge's `status.radius`, which a field
 * setting must not reach. The checkbox's refs are its per-rung clamped corner (#1015, `controlRadius`): 0px and
 * 1px are both below that clamp on every edge of 8px or more (`snap2(edge ÷ 8)` ≥ 2 there, and the smallest
 * control rung is 12px), so the clamp still holds and the `control.size.*.radius` tokens are emitted unchanged.
 * `radio-control` and `switch-control` are not listed: their `radius.round` is intrinsic, as under every other
 * shape. Rows and groups nest the control, so they carry no corner of their own to repoint.
 */

export const applyControlShape = (def: ComponentDef, shape: ControlShape): ComponentDef => {
  const target = CONTROL_SHAPE_RUNG[shape];
  if (target === null) return def;
  const refs = [
    ...(def.levers?.controlShape?.capsules ?? []),
    ...(FIELD_CORNER_SHAPES.includes(shape) ? def.levers?.controlShape?.squares ?? [] : []),
  ];
  if (!refs.length) return def;
  const tokens = Object.fromEntries(Object.entries(def.tokens).map(([k, ref]) => [k, refs.includes(ref) ? target : ref]));
  return { ...def, tokens };
};

// ── FIELD STYLE (#2695) ─────────────────────────────────────────────────────────────────────────
//
// The brand's field edge (owner Q332 A; the sixteen calls of Q333, each option A): `outline` draws the box,
// `underline` one line under the value. Materialized into the def BEFORE projection, for `applyControlShape`'s
// reason: the projector stays a pure function of its def, so every field keeps its member count and coordinates
// (Q14 A), and a brand switch reaches an existing file through Update (Q16 A). No token is added (Q15 A): every
// binding below is a rung or role the engine already emits for every brand.

/*
 * The field family: each field def names the part that draws its frame (the bordered control) in
 * `levers.fieldStyle.frame` (#3698 R5; until then a table keyed by def id here). Held complete by `test.ts`: every def
 * that binds the field chrome (`color.field.fill`) carries it, so a new field def cannot miss the lever by leaving it out.
 */

/**
 * THE SEARCH FIELD STYLE (#2888, owner decision Q514 taking Q?1 A). The brand's search field may take an edge of its
 * own: `follow` (the default) draws whatever Field style draws; `outline` or `underline` sets search apart from the
 * other fields. This resolves WHICH style a def is drawn in; `applyFieldStyle` still draws it, unchanged. Every def but
 * the ones whose `levers.fieldStyle.setting` is `searchFieldStyle` takes Field style, so a brand that leaves the lever unset, or sets `follow`, builds every def
 * exactly as before. The defaults live here, once, for every caller (the plugin's `materializeForBrand`, the
 * lever sweep).
 */
export const fieldStyleFor = (def: Pick<ComponentDef, 'levers'>, input: { fieldStyle?: FieldStyle; searchFieldStyle?: SearchFieldStyle } | null | undefined): FieldStyle => {
  const field = input?.fieldStyle ?? 'outline';
  const search = input?.searchFieldStyle ?? 'follow';
  return def.levers?.fieldStyle?.setting === 'searchFieldStyle' && search !== 'follow' ? search : field;
};

/**
 * Materialize a def for the brand's `fieldStyle` lever (#2695). The IDENTITY under `outline` and for any def not in
 * `levers.fieldStyle`: it returns the same object, so every outline plan is byte-identical to before.
 *
 * Under `underline`, on the frame part and the keys it names:
 *   · THE LINE (Q2, Q3, Q7): the four sides bind apart (`strokeEdges`). Top, end and start take `border-width.none`;
 *     the bottom takes `border-width.hairline`, and `border-width.thick` at every focus-visible state. Drawn inside
 *     the node, so the thicker line moves no box. The color is the def's own border paint, unchanged: rest, hover,
 *     focus, the status swaps and read-only all keep their roles (Q9).
 *   · THE RING (Q3, #3328 Q-F1 A): the outline edge draws no ring, since its border is the 2px focus edge (#3399), so
 *     the underline ADDS one: the shared focus ring, last in the frame, outside the field at `focus.ring.offset` (2px)
 *     with its own stroke compensated outward, at both focus states. The underline has no side border to thicken.
 *   · THE EDGES (Q5, Q6, Q10): the inline padding binds `space.0`, so the label, value, message and line share one
 *     start edge and a trailing glyph (Select's chevron) sits flush with the line's end; the corner binds
 *     `radius.none`, whatever Control shape chose, so this runs after `applyControlShape`.
 *   · HOVER (Q4): changes the line's color only. No field binds a wash under either style since #2926, so there
 *     is no wash key left to drop.
 *   · DISABLED (Q8): the disabled plate goes. With no `disabled.fill`, the projector's disabled ink asks for the
 *     plain-ground form (`disabled.<slot>`), so each `disabled.<slot>.on-fill` is replaced by it: `disabled.text`
 *     for the value, `disabled.icon` for a glyph.
 *   · A CHILD PINNED INTO THE FRAME'S CORNER (Textarea's grip, Q11), or any other absolute child but the ring, takes
 *     `border-width.thick` as its inset, so it sits above the line even at the 2px focus line.
 */
const UNDERLINE_RING_PART = 'focusRing';
/** The underline field's focus ring (#2695 Q3, #3328 Q-F1 A), the part every field drew before #3399, whose outline
 *  edge now draws none. Absolute, so it takes no cell; outside the field by the control offset plus its own stroke. */
const UNDERLINE_RING: PartDef = {
  kind: 'absolute',
  when: ['focus-visible', 'focus-visible-filled'],
  nests: 'focus-ring',
  inset: 'ring-offset',
  strokeInset: 'ring-width',
  nesting: { kind: 'nest-fixed', variant: { surface: 'default' } },
  note: 'The shared focus ring on an underline field, 2px outside it: the underline has no side border to become the focus edge.',
};

export const applyFieldStyle = (def: ComponentDef, style: FieldStyle): ComponentDef => {
  if (style === 'outline') return def;
  const frameName = def.levers?.fieldStyle?.frame;
  const a = def.anatomy;
  const frame = frameName ? a?.parts[frameName] : undefined;
  if (!a || !frameName || !frame || frame.kind !== 'box') return def;
  const tokens: Record<string, string> = {};
  for (const [k, ref] of Object.entries(def.tokens)) {
    if (k === 'disabled.fill') continue;
    const onFill = /^disabled\.([a-z-]+)\.on-fill$/.exec(k);
    if (onFill) { tokens[`disabled.${onFill[1]}`] = onFill[1] === 'icon' ? 'color.disabled.icon' : 'color.disabled.text'; continue; }
    tokens[k] = ref;
  }
  // A per-size corner (`size.{size}.radius`, the Code cell's) squares every size's key, not a literal template key.
  if (frame.radius?.includes('{')) {
    const key = new RegExp(`^${frame.radius.replace(/\./g, '\\.').replace(/\{[a-z-]+\}/g, '[^.]+')}$`);
    for (const k of Object.keys(tokens)) if (key.test(k)) tokens[k] = 'radius.none';
  } else if (frame.radius) tokens[frame.radius] = 'radius.none';
  tokens['underline.pad-x'] = 'space.0';
  tokens['underline.side'] = 'border-width.none';
  for (const st of statesOf(def)) tokens[`underline.line.${st}`] = st.startsWith('focus-visible') ? 'border-width.thick' : 'border-width.hairline';
  const parts: Record<string, PartDef> = { ...a.parts };
  for (const c of frame.children ?? []) {
    const child = a.parts[c];
    if (!child?.inset) continue;
    if (child.kind === 'absolute' || child.corner) tokens[child.inset] = 'border-width.thick';
  }
  // THE RING, ADDED (#3399; Q3 and #3328 Q-F1 A above). A def naming its own `focusRing` would be overwritten here.
  if (a.parts[UNDERLINE_RING_PART]) throw new Error(`applyFieldStyle: ${def.id} already has a '${UNDERLINE_RING_PART}' part, which the underline adds`);
  parts[UNDERLINE_RING_PART] = UNDERLINE_RING;
  tokens['ring-offset'] = 'focus.ring.offset';
  tokens['ring-width'] = 'focus.ring.width';
  const { strokeWidth: _outline, ...rest } = frame;
  parts[frameName] = {
    ...rest,
    children: [...(frame.children ?? []), UNDERLINE_RING_PART],
    strokeEdges: { top: 'underline.side', right: 'underline.side', bottom: 'underline.line.{state}', left: 'underline.side' },
    ...(frame.padding ? { padding: {
      ...frame.padding,
      inlineLabel: 'underline.pad-x',
      ...(frame.padding.inlineVisual ? { inlineVisual: 'underline.pad-x' } : {}),
      ...(frame.padding.inlineEnd ? { inlineEnd: 'underline.pad-x' } : {}),
    } } : {}),
  };
  return { ...def, tokens, anatomy: { ...a, parts } };
};

// ── TAG STYLE (#2887) ───────────────────────────────────────────────────────────────────────────
//
// The brand's tag shape (owner Q513 and Q540): `pill` draws the rounded outline, `underline` one line under the tag.
// Its own lever (Q513.1 A), materialized before projection for `applyFieldStyle`'s reason: every tag keeps its 45
// members, axes, properties and layer names, so a brand switch reaches an existing file through Update and instances
// stay linked. No token is added: every binding is a rung or role the engine already emits.

/* The tag family: each def names the four parts the underline reaches in `levers.tagStyle` (#3698 R5): the bordered
 * `frame`, the inset content `row`, the `labelRow` that holds the label and the check, and the remove `slot`. Tag is the
 * only member (the wireframe's finding: Segmented control and Tab do not take this lever). */

/** The def key holding the underline's block-end inset per size (Q9 A: `space.050 / 075 / 100`; Q10 A: the same at
 *  every density, so it is not in `densitySpacing`). Authored on the def, so the pill and the underline share it. */
export const TAG_UNDERLINE_INSET = 'size.{size}.underline.inset';

/**
 * Materialize a def for the brand's `tagStyle` lever (#2887). The IDENTITY under `pill` and for any def not in
 * `levers.tagStyle`: it returns the same object, so every pill plan is byte-identical to before.
 *
 * Under `underline`:
 *   · THE LINE (Q513.2, Q513.3, Q513.4): the four sides bind apart (`strokeEdges`). Top, end and start take
 *     `border-width.none`. The bottom takes `border-width.hairline` (1px) on an unselected tag at rest, focus-visible,
 *     disabled and read-only, and `border-width.thick` (2px) on an unselected tag's hover and pressed and on every
 *     selected state (Q590 A). Focus adds only the ring: the line keeps its weight.
 *   · THE LINE'S COLOR (#2945, owner Q589 and Q589.1 A): `interactive.primary.border.{rest,hover,pressed}` on BOTH
 *     selections, the selected keys copied onto the unselected ones, so selection is the 1px → 2px step and the check
 *     (Q589.2 A). Since #3346 the selected line is the selection mark, `interactive.primary.indicator.*`, and the copy
 *     onto the unselected keys swaps it back to `border.*`: the same value by default, an edge rather than a mark. It replaces Q513.7's `interactive.neutral.border` under Underline only; the pill keeps neutral.
 *   · NO FILL IN ANY STATE (Q513.2, Q513.3): every `overlay` key goes, the neutral hover and pressed wash and the
 *     selected tint alike.
 *   · THE CORNER: `radius.none`, whatever the pill's round rung.
 *   · THE GAP TO THE LINE (owner ask on Q513; #2945, owner Q585 A): the frame HUGS its content on both axes, with no
 *     height floor, so it is the label row plus the inset: 20 / 26 / 32px at small / medium / large. The 24px target
 *     moves to code, as Link's does. The frame aligns its children to the END (the bottom), the content row takes a
 *     block-end inset (`TAG_UNDERLINE_INSET`), and the label row a `minHeight` at the glyph size, so the label sits
 *     centered in an icon-tall row and does not move when the check appears.
 *   · THE LINE SPANS THE CONTENT (#2945, owner Q592 A, Q592.1 A, Q592.2 A): no side padding on the content row, no
 *     width floor (the 1.5 × ratio goes), and the × slot only as wide as its glyph, hugging its height on the same
 *     inset; it drops `innerTarget`, since its target is code's. The line then runs from the first glyph to the last:
 *     icon + label + ×. The dismissible label row drops its 4px leading inset, and the icon → label and label → ×
 *     distances are both the dismissible visible gap (6 / 8 / 8px, density-following): the content row's layer gap
 *     takes it whole (`visibleGaps` with a 0 inset), and the frame's gap holds it before the slot. This reverses Q513.5
 *     (the pill's side padding) and Q585.1 A / Q585.2 A (the rung-wide slot and the width floor) under Underline only.
 */
export const applyTagStyle = (def: ComponentDef, style: TagStyle): ComponentDef => {
  if (style === 'pill') return def;
  const names = def.levers?.tagStyle;
  const a = def.anatomy;
  const frame = names ? a?.parts[names.frame] : undefined;
  if (!a || !names || !frame || frame.kind !== 'box') return def;
  const tokens: Record<string, string> = {};
  for (const [k, ref] of Object.entries(def.tokens)) if (!k.split('.').includes('overlay')) tokens[k] = ref;
  if (frame.radius) tokens[frame.radius] = 'radius.none';
  tokens['underline.side'] = 'border-width.none';
  tokens['underline.pad-0'] = 'space.0';
  for (const sel of def.variants?.selection ?? [])
    for (const st of statesOf(def))
      tokens[`underline.${sel}.line.${st}`] = sel === 'selected' || st === 'hover' || st === 'pressed' ? 'border-width.thick' : 'border-width.hairline';
  // Q589, Q589.1 A: the unselected line is the selected line's primary family, stepping with it. The selected line is
  // the selection mark (`interactive.primary.indicator.*`, #3346); an unselected line is an edge, not a mark, so it
  // takes the same family's `border.*`, the role Q589 named. Both resolve to the label's color by default.
  for (const [k, ref] of Object.entries(def.tokens)) if (k.startsWith('selected.border') && k !== 'selected.border-width') tokens[`un${k}`] = ref.replace(/^(color\.interactive\.[^.]+\.)indicator\./, '$1border.');
  // Q592.2 A: no 4px leading inset on the dismissible label row, so its layer gap is the whole visible distance. At
  // comfortable it is written here; `applySpacingDensity` recomputes it from `visibleGaps` (visible − 0) elsewhere.
  for (const v of def.variants?.size ?? []) {
    const visible = def.tokens[`size.${v}.dismissible.visible-gap`];
    if (!visible || def.tokens[`size.${v}.dismissible.label-inset`] === undefined) continue;
    tokens[`size.${v}.dismissible.label-inset`] = 'space.0';
    tokens[`size.${v}.dismissible.gap`] = visible;
  }
  const parts: Record<string, PartDef> = { ...a.parts };
  const { strokeWidth: _pill, height: _rung, minWidthRatio: _floor, ...rest } = frame;
  const slot = a.parts[names.slot];
  parts[names.frame] = {
    ...rest,
    ...(rest.layout ? { layout: { ...rest.layout, align: 'end', sizing: { ...rest.layout.sizing, y: 'hug' } } } : {}),
    // The label → × distance (Q592.2 A): the frame's only other flow child is the slot, so a select tag is unmoved.
    ...(slot ? { gap: 'size.{size}.dismissible.visible-gap' } : {}),
    strokeEdges: { top: 'underline.side', right: 'underline.side', bottom: 'underline.{selection}.line.{state}', left: 'underline.side' },
  };
  const row = a.parts[names.row];
  if (row?.padding) parts[names.row] = { ...row, padding: { ...row.padding, inlineLabel: 'underline.pad-0', inlineEnd: 'underline.pad-0', blockEnd: TAG_UNDERLINE_INSET } };
  const labelRow = a.parts[names.labelRow];
  if (labelRow?.kind === 'box') {
    const glyph = Object.values(a.parts).find((p) => p.kind === 'vector' && labelRow.children?.some((c) => a.parts[c] === p))?.size;
    if (glyph) parts[names.labelRow] = { ...labelRow, minHeight: glyph };
  }
  if (slot?.layout) {
    // The slot's height hugs, so its Figma box is no longer a measurable target (`innerTarget` needs both sides bound):
    // under the underline the target is code's, Link's way (Q585 A), and `codeOnly` states it. Its width is its glyph's.
    const glyph = slot.children?.map((c) => a.parts[c]).find((p) => p?.kind === 'vector')?.size;
    const { size: _side, innerTarget: _target, ...slotRest } = slot;
    parts[names.slot] = {
      ...slotRest,
      ...(glyph ? { width: glyph } : {}),
      layout: { ...slot.layout, align: 'end', sizing: { ...slot.layout.sizing, y: 'hug' } },
      padding: { block: 'underline.pad-0', blockEnd: TAG_UNDERLINE_INSET, inlineLabel: 'underline.pad-0' },
    };
  }
  return { ...def, tokens, anatomy: { ...a, parts } };
};

// ── DIALOG TITLE SIZE (#2958) ───────────────────────────────────────────────────────────────────
//
// One brand-wide title size for every dialog (owner Q588, Q588b A), mapped onto the label ladder: Large, Medium or Small
// is `type.label.{lg|md|sm}`, the role the def authored (Emphasis) kept. A VALUE setting (#2959's rule): it moves one
// text-style binding, so every member, axis, property and layer name holds, and a brand switch reaches an existing file
// through Update. No token is added: every label rung and its Emphasis role is emitted for every brand. A one-off dialog
// is still a designer's hand override in Figma (Q588b A); Q588c keeps every other dialog choice a component property.

/* The defs the setting reaches each name the key that holds their title's text style, in `levers.dialogTitleSize`
 * (#3698 R5). Dialog only: whether Accordion, which binds the same `type.label.lg.emphasis` title, follows this or gets
 * its own setting is the owner's (#2958 Q2). */
/** The label rung each setting binds. */
export const DIALOG_TITLE_RUNG: Readonly<Record<DialogTitleSize, string>> = { large: 'lg', medium: 'md', small: 'sm' };

/**
 * Materialize a def for the brand's `dialogTitleSize` lever (#2958). The IDENTITY under `large` and for any def not in
 * `levers.dialogTitleSize`: it returns the same object, so every Large plan is byte-identical to before. Under `medium`
 * or `small` the title key binds that label rung, its role kept (`type.label.lg.emphasis` → `type.label.sm.emphasis`).
 * THROWS when the key does not hold a `type.label.<rung>.<role>` ref: rebinding anything else is the silent-loss shape.
 */
export const applyDialogTitleSize = (def: ComponentDef, size: DialogTitleSize): ComponentDef => {
  if (size === 'large') return def;
  const key = def.levers?.dialogTitleSize?.titleType;
  if (!key) return def;
  const segs = def.tokens[key]?.split('.') ?? [];
  if (segs.length !== 4 || segs[0] !== 'type' || segs[1] !== 'label')
    throw new Error(`${def.id}: "Dialog title size" rebinds ${key} to type.label.<rung>.<role>, and the def binds ${def.tokens[key] ?? 'nothing'} there`);
  return { ...def, tokens: { ...def.tokens, [key]: `type.label.${DIALOG_TITLE_RUNG[size]}.${segs[3]}` } };
};

// ── BANNER STYLE (#2924) ────────────────────────────────────────────────────────────────────────
//
// One brand-wide surface for every banner (owner Q693 A, Q707 A): Tinted, today's banner, fills it with the tone's tint;
// Outlined fills it with the page color and keeps the 1px tone edge; Bold (#3038) fills it with the solid tone. A VALUE
// setting (#2959's rule): it moves color bindings and no structure, so Banner keeps its members and every axis, property and layer name, and a brand switch reaches an
// existing file through Update. No token is added: `color.background.primary` and every role Bold binds are
// emitted for every brand. At Outlined the edge, the glyph and the inks bind what they bound.

/* The defs the setting reaches each name their per-tone fill keys in `levers.bannerStyle.fills`, and the inks their nested
 * parts take at Bold in `boldInks` (#3698 R5). Banner only (Q4 A on #2924): Toast sits on the inverse surface with no tint,
 * and FieldMessage has no surface. */
/** What each tone's fill binds at Tinted: the tone's tint, and for the neutral tone (#3225) the first surface step (#5185). */
const bannerTintOf = (tone: string): string => (tone === 'neutral' ? 'color.foreground.primary' : `color.foreground.${tone}-subtle`);

/**
 * Materialize a def for the brand's `bannerStyle` lever (#2924). The IDENTITY under `tinted` and for any def not in
 * `levers.bannerStyle`: it returns the same object, so every Tinted plan is byte-identical to before. Under `outlined`
 * each `<tone>.fill` key binds the page color, `color.background.primary`.
 *
 * `bold` (#3038, owner decisions of 2026-12-30) fills each status tone with its solid color, `color.foreground.<tone>`. All that
 * sits on it is one color: the words in `color.text.on-<tone>`, the glyphs in `color.icon.on-<tone>`, both contracted to that
 * fill. The edge is transparent, not removed: it adds no color, and in forced colors, where the fill goes, it still shows. The
 * nested parts take their inks from `boldInks`, on those tones alone. The NEUTRAL tone keeps its Tinted look (Q2 B).
 *
 * THROWS when a key does not hold its tone's tint, `color.foreground.<tone>-subtle` (the neutral tone's
 * `color.foreground.primary`, #3225, #5185): rebinding anything else is the
 * silent-loss shape.
 */
export const applyBannerStyle = (def: ComponentDef, style: BannerStyle): ComponentDef => {
  if (style === 'tinted') return def;
  const lever = def.levers?.bannerStyle;
  if (!lever) return def;
  const tokens = { ...def.tokens }, solid: string[] = [];
  for (const key of lever.fills) {
    const [tone = ''] = key.split('.');
    if (def.tokens[key] !== bannerTintOf(tone))
      throw new Error(`${def.id}: "Banner style" rebinds ${key} from ${bannerTintOf(tone)}, and the def binds ${def.tokens[key] ?? 'nothing'} there`);
    if (style === 'outlined') tokens[key] = 'color.background.primary';
    else if (tone !== 'neutral') {
      solid.push(tone);
      Object.assign(tokens, { [key]: `color.foreground.${tone}`, [`${tone}.border`]: 'color.border.transparent', [`${tone}.label`]: `color.text.on-${tone}`, [`${tone}.body`]: `color.text.on-${tone}`, [`${tone}.icon`]: `color.icon.on-${tone}` });
    }
  }
  if (style === 'outlined') return { ...def, tokens };
  const parts = { ...def.anatomy!.parts };
  // A part that already pushes an ink pushes it on every tone; one that starts to at Bold does so on the solid tones only.
  for (const [name, inks] of Object.entries(lever.boldInks)) {
    const was = parts[name];
    if (was?.kind !== 'nest') throw new Error(`${def.id}: "Banner style" colors the nested part '${name}', and the def has ${was ? `a '${was.kind}' part` : 'no part'} there`);
    parts[name] = { ...was, hostInk: { ...was.hostInk, ...inks }, ...(was.hostInk ? {} : { hostInkWhen: { tone: solid } }) };
  }
  return { ...def, tokens, anatomy: { ...def.anatomy!, parts } };
};

/* The part the brand's `currentIndicator` lever reaches is named in `levers.currentIndicator.bar` (#3345, #3698 R5):
 * Link's current-page bar, which every current link draws, a Page navigation item's included (it nests Link). A name
 * that is not a foot bar throws below, and the validator refuses it first. */

/**
 * Materialize a def for the brand's `currentIndicator` lever (#3345, owner decision 2026-11-03). The IDENTITY under
 * `full` and for any def without `levers.currentIndicator`: it returns the same object, so every Full plan is
 * byte-identical to before. Under `partial` Link's foot bar takes `footShare` = `CURRENT_INDICATOR_PARTIAL_SHARE`
 * (0.5), which both executors draw as round(0.5 × the title's width), centered under it. The thickness (the bar's
 * bound height, `border-width.thick`) is untouched: 2px either way. Partial is the engine default (Q10 B, every
 * materializer's `?? 'partial'`), so a brand that sets nothing draws the half-width bar.
 * THROWS when the part is not a foot bar: writing a share onto anything else is the silent-loss shape.
 */
export const applyCurrentIndicator = (def: ComponentDef, style: CurrentIndicator): ComponentDef => {
  if (style === 'full') return def;
  const name = def.levers?.currentIndicator?.bar;
  const a = def.anatomy;
  if (!name || !a) return def;
  const part = a.parts[name];
  if (!part || part.kind !== 'box' || part.foot !== true)
    throw new Error(`${def.id}: "Current page indicator" draws ${name} at a share of the title's width, and the def has no foot bar named ${name}`);
  return { ...def, anatomy: { ...a, parts: { ...a.parts, [name]: { ...part, footShare: CURRENT_INDICATOR_PARTIAL_SHARE } } } };
};

// ── BUTTON LAYOUT (#1667) ───────────────────────────────────────────────────────────────────────
//
// Three brand choices for the text-bearing button family, owner-decided 2026-09-25 (issue #1667). All
// three are materialized into the def BEFORE projection, for `applyControlShape`'s reason: the projector
// stays a pure function of its def and the brand-specificity lives here.

/** The `derived` key a def carries to opt IN to the button levers. Its VALUE is prose ("height ×
 *  buttonMinWidthMultiplier, …") that builds nothing, held to the built floor by `test.ts` (#641); its PRESENCE is the selector, the `pill-radius` shape. `button`,
 *  `button-destructive` and `button-neutral` carry it (one factory); `icon-button` does not — it is square,
 *  its glyph is 1:1 with the control and it has no label — so it is outside the set by construction. */
export const MIN_WIDTH_DERIVATION = 'min-width';

/** True when `def` is in the button family the #1667 levers reach — it declares the `min-width` derivation. */
export const isButtonFamily = (def: ComponentDef): boolean => !!def.anatomy?.derived?.[MIN_WIDTH_DERIVATION];

/** The button settings, as `materializeForBrand` reads them off a brand: #1667's three, #1752's label weight, #2324's
 *  text hover and #576's outline border weight. */
export type ButtonLayout = { icons: ButtonIcons; content: ButtonContentSize; minWidthMultiplier: number; labelWeight: ButtonLabelWeight; textHover: ButtonTextHover; borderWeight: ButtonBorderWeight };
export const DEFAULT_BUTTON_LAYOUT: ButtonLayout = { icons: 'attached', content: 'match', minWidthMultiplier: DEFAULT_MIN_WIDTH_MULTIPLIER, labelWeight: 'emphasis', textHover: 'text', borderWeight: 'hairline' };
/** "Outline button border" (#576): the key every button-family def binds its edge's thickness to, and the rung it binds
 *  at `hairline`, the default. The setting rebinds that one key to `border-width.<weight>`; no token is added. */
export const BORDER_WEIGHT_KEY = 'border-width';
const BORDER_WEIGHT_DEFAULT_REF = 'border-width.hairline';
/** Step 6 of `applyButtonLayout` (#576), shared by the button family and the defs that opt in (`levers.buttonBorderWeight`,
 *  Q6). `hairline` is the identity. THROWS when the def's edge is not bound to the default rung: a def that moved its
 *  border onto another key or rung would otherwise keep it while this reported the weight applied. */
const withBorderWeight = (def: ComponentDef, tokens: Record<string, string>, weight: ButtonBorderWeight): Record<string, string> => {
  if (weight === 'hairline') return tokens;
  // A selection-led def (the toggle pair, #4353 decision 3 A) binds its edge per selection value; the setting moves the
  // one at the hairline (unselected) and leaves a value already at another rung (selected's thick edge) alone.
  const keys = borderWeightKeys(def).filter((k) => tokens[k] !== undefined);
  const moved = keys.filter((k) => tokens[k] === BORDER_WEIGHT_DEFAULT_REF);
  if (!moved.length)
    throw new Error(`${def.id}: "Outline button border" rebinds ${BORDER_WEIGHT_KEY} from ${BORDER_WEIGHT_DEFAULT_REF} to border-width.${weight}, and the def binds ${keys.map((k) => `${k}: ${tokens[k]}`).join(', ') || 'nothing'} there`);
  return { ...tokens, ...Object.fromEntries(moved.map((k) => [k, `border-width.${weight}`])) };
};
/** The prefixes a def's appearance-led keys carry: none on a button, one per selection value on a selection-led def (the
 *  toggle pair, `{selection}.{appearance}.{slot}`, #4112). */
const appearanceKeyPrefixes = (def: ComponentDef): string[] => ['', ...(def.variants?.selection ?? []).map((s) => `${s}.`)];
/** The keys "Outline button border" may rebind: `border-width`, or one per selection value (`selected.border-width`). */
const borderWeightKeys = (def: ComponentDef): string[] => appearanceKeyPrefixes(def).map((p) => `${p}${BORDER_WEIGHT_KEY}`);

/** "One step smaller" (#1667): the ONE size whose content moves, and the size it borrows from. Medium only,
 *  and deliberately: Ref Legacy's 44px button (our `size.md.height`) carries a 12px label and a 16px icon,
 *  which is small's content at medium's height. Small is excluded because one step below it would be a 10px
 *  label; large keeps its own. `keys` are the two content bindings — the label's type and the icon artboard
 *  (the spinner reads the icon key too, so it shrinks with the icon it stands in for). */
export const CONTENT_OFFSET = { size: 'medium', from: 'small', keys: ['type', 'icon'] } as const;

/** "Control label weight" (#1752; widened to tags by #2945, owner Q591 A): the per-size key whose ref names the label's
 *  text style. A button has one per appearance since #2324 (`size.<size>.<appearance>.type`), a tag one per size
 *  (`size.<size>.type`). Its ref is `type.label.<rung>.<role>`, the text appearance's with a `-link` tail (its
 *  underlined twin), and under `labelWeight: 'default'` the role becomes `default`, the tail kept. */
export const LABEL_TYPE_KEY = 'type';
/** The def's per-size label type keys: per appearance on a button (#2324), the one per-size key on a tag (#2945). */
const labelTypeKeys = (def: ComponentDef, size: string): string[] =>
  isButtonFamily(def) ? (def.variants?.appearance ?? []).map((ap) => `size.${size}.${ap}.${LABEL_TYPE_KEY}`) : [`size.${size}.${LABEL_TYPE_KEY}`];
/** Every size's label type key rebound to the `default` role of its label rung (#1752, #2945). THROWS on a key that
 *  does not hold a `type.label.<rung>.<role>` ref, the silent-loss shape. */
const withDefaultLabels = (def: ComponentDef, from: Record<string, string>): Record<string, string> => {
  const tokens = { ...from };
  for (const v of def.variants?.size ?? []) for (const key of labelTypeKeys(def, v)) {
    const segs = tokens[key]?.split('.') ?? [];
    if (segs.length !== 4 || segs[0] !== 'type' || segs[1] !== 'label')
      throw new Error(`${def.id}: "Control label weight" rebinds ${key} to type.label.<rung>.${BUTTON_LABEL_DEFAULT_ROLE}, and the def binds ${tokens[key] ?? 'nothing'} there`);
    // The role `brandTheme` unions into the label category for this setting, so the style is emitted; the text
    // appearance's underline tail (#2324) is kept, and `brandTheme` mints that twin too (labels always link).
    segs[3] = `${BUTTON_LABEL_DEFAULT_ROLE}${must(segs[3], `${def.id}: ${key}'s role`).endsWith('-link') ? '-link' : ''}`; // four segments, checked above
    tokens[key] = segs.join('.');
  }
  return tokens;
};
/** "Text button hover: Fill" (#2324): the text appearance's hover and pressed wash, copied from the outline
 *  appearance's keys, which already carry the brand's outline method (`applyOutlineInteraction` runs first). */
export const TEXT_FILL_STATES = ['hover', 'pressed'] as const;

/**
 * Materialize a button-family def for a brand's button settings (#1667, #1752). Identity for any def outside
 * the family, except a tag under "Control label weight: Default" (step 4). For a button:
 *
 *   1. MINIMUM WIDTH, in BOTH icon placements. The root's floor becomes a per-size map, each entry
 *      `buttonMinWidth(height, multiplier)` — the size's height in px (via `px`, which the caller resolves
 *      off the brand) times the multiplier, rounded UP to the 8px grid. It is a literal at the projection
 *      (docs/28 §4: "resolved to a literal at emit"), because the def is brand-agnostic and Figma's frame
 *      holds a number; the live `height × multiplier` relationship is code's.
 *   2. "Locked to edges" (`icons: 'edges'`, owner's construction, 2026-09-25). The root still HUGS, above
 *      its floor, so a long label grows the button and a designer can still fix a wider width on an
 *      instance. Each icon slot is PINNED (`PartDef.pin`): out of flow, `inset` = the size's visual padding
 *      from its edge, constraints `MIN` (the slot before the label) or `MAX` (after it). The side it sits
 *      on reserves `inset + icon + gap` as literal padding, so the label never runs under it. The label is
 *      untouched — HUG text in a `justify: center` row — so it centers in the space BESIDE the icons at
 *      every width: with only a trailing icon it sits left of the button's center (Ref Legacy's layout).
 *      `attached` leaves the icons in flow, exactly as authored. ONLY WHERE THE BUTTON DRAWS AN EDGE (#5388, owner
 *      decision A): an appearance with no fill and no border at rest (the text appearance) keeps its icons next to the
 *      label, through the pin's `at` (`PartDef.pin`).
 *   3. "One step smaller" (`content: 'smaller'`). Medium's label type and icon bind small's
 *      (`CONTENT_OFFSET`). Height, padding, gap and the other two sizes are untouched, and no token moves —
 *      this is a button-only rebinding, never a change to the shared type or icon ladders. With "Locked to
 *      edges" the reserve reads the icon AFTER this rebinding, so it holds the smaller icon.
 *   4. "Control label weight" (`labelWeight: 'default'`, #1752). Every size's label type binds the
 *      `default` role of its label rung (`type.label.md.emphasis` → `type.label.md.default`), after step 3,
 *      so a medium button at "One step smaller" binds `type.label.sm.default`. The one setting that also reaches
 *      the tag family (#2945, owner Q591 A): a tag's `size.<size>.type` moves the same way, in both tag styles, and
 *      the other four settings leave it alone. `badge` binds the same label styles and is outside the set. `brandTheme` makes the brand ship
 *      the role (`BUTTON_LABEL_DEFAULT_ROLE`). `emphasis`, the default, is today's binding. Each appearance's key
 *      moves (#2324), and the text appearance keeps its underline: `emphasis-link` becomes `default-link`.
 *   5. "Text button hover" (`textHover: 'fill'`, #2324). The text appearance takes the outline appearance's hover
 *      and pressed wash. `text`, the default, keys none: the label and icon change color, and nothing fills.
 *   6. "Outline button border" (`borderWeight: 'thick'`, #576). The container's `border-width` key binds
 *      `border-width.thick` instead of `border-width.hairline`, in every button set at once: one brand-wide weight
 *      (owner decision 2026-11-18, A). The key sits on the shared container, so filled and text members carry it too
 *      and paint no stroke, exactly as they carry the hairline today. The border's COLOR is untouched: it stays the
 *      set's own `outline.border.*`. `hairline`, the default, is the identity. The one other setting that reaches
 *      past the family: a def opting in with `levers.buttonBorderWeight` (IconButton and FlushIconButton, owner decision
 *      2026-11-19 Q6) moves the same key the same way, so a Thick brand's outline icon buttons match its text buttons.
 *
 * THROWS when a size's number does not resolve: a button with no floor, or a pinned icon with no reserve,
 * at one size is the silent-loss shape, and the caller always has the brand's numbers in hand.
 */
export const applyButtonLayout = (def: ComponentDef, layout: ButtonLayout, px: (ref: string) => number | undefined): ComponentDef => {
  // "Control label weight" reaches a def outside the family that opts in with `levers.buttonLabelWeight` (Tag: #2945,
  // Q591 A; its own entry since #3786); the other button settings do not. Badge and every other def that binds a label
  // style keep their own.
  // "Outline button border" likewise reaches a def that opts in with `levers.buttonBorderWeight` (#576 Q6).
  if (!isButtonFamily(def)) {
    let tokens = def.tokens;
    if (layout.labelWeight === 'default' && def.levers?.buttonLabelWeight) tokens = withDefaultLabels(def, tokens);
    if (def.levers?.buttonBorderWeight) tokens = withBorderWeight(def, tokens, layout.borderWeight);
    return tokens === def.tokens ? def : { ...def, tokens };
  }
  const a = def.anatomy!;
  const root = must(a.parts[a.root], `${def.id}: root part '${a.root}'`);
  if (!root.layout || !root.minHeight)
    throw new Error(`${def.id}: the button levers need an auto-layout root that binds a minHeight, and '${a.root}' does not`);

  let tokens = def.tokens;
  if (layout.content === 'smaller') {
    tokens = { ...def.tokens };
    // The label type is one key per appearance (#2324), so "type" moves each appearance's key onto its own.
    const pairs = CONTENT_OFFSET.keys.flatMap((k) => (k === LABEL_TYPE_KEY
      ? (def.variants?.appearance ?? []).map((ap) => `${ap}.${k}`) : [k]));
    for (const k of pairs) {
      const from = def.tokens[`size.${CONTENT_OFFSET.from}.${k}`];
      if (!from || !def.tokens[`size.${CONTENT_OFFSET.size}.${k}`])
        throw new Error(`${def.id}: "One step smaller" moves size.${CONTENT_OFFSET.size}.${k} onto size.${CONTENT_OFFSET.from}.${k}, and the def binds no such pair`);
      tokens[`size.${CONTENT_OFFSET.size}.${k}`] = from;
    }
  }

  const sizes = def.variants?.size ?? [];
  // 4. "Control label weight" (#1752). AFTER the medium offset, so the two compose: a medium button at "One
  //    step smaller" already holds small's label ref here, and its role tail moves with the others.
  if (layout.labelWeight === 'default') tokens = withDefaultLabels(def, tokens);
  // 5. "Text button hover" (#2324). The def's text appearance keys no wash (the default, "Text & icon only"); under
  //    "Fill" it takes the outline appearance's hover and pressed wash, never a rest one: a text button is never
  //    filled at rest. A brand whose outline method keys no wash (`outlineInteraction: 'none'`) has none to give.
  //    A selection-led def (ToggleButton, #4353) keys its paint per selection value, so each value's text appearance takes
  //    its own outline wash: unselected takes Button.Neutral's, and selected, whose tint holds at every state, has none.
  if (layout.textHover === 'fill') {
    tokens = { ...tokens };
    for (const p of appearanceKeyPrefixes(def)) for (const st of TEXT_FILL_STATES) {
      const wash = tokens[`${p}outline.overlay.${st}`];
      if (wash) tokens[`${p}text.overlay.${st}`] = wash;
    }
  }
  // 6. "Outline button border" (#576).
  tokens = withBorderWeight(def, tokens, layout.borderWeight);
  // A def key (`size.{size}.gap`) at one size → px, through the (possibly rebound) token map.
  const at = (key: string, v: string, what: string): number => {
    const ref = tokens[key.replace('{size}', v)];
    const n = ref === undefined ? undefined : px(ref);
    if (n === undefined) throw new Error(`${def.id}: size '${v}' ${what} ${ref ?? '(unbound)'} does not resolve`);
    return n;
  };
  const minWidth = Object.fromEntries(sizes.map((v) => [v, buttonMinWidth(at(root.minHeight!, v, 'height'), layout.minWidthMultiplier)]));

  const parts: Record<string, PartDef> = { ...a.parts, [a.root]: { ...root, minWidth } };
  if (layout.icons === 'edges') {
    // #5388 (owner decision A, 2026-12-14): only where the button DRAWS AN EDGE, a fill or a border at rest. An appearance
    // draws one when every member of it does: each selection value (ToggleButton's) keys the container's `fill` or
    // `border` for it. Read off the def's own keys, so a text appearance (and any other with no container paint) keeps
    // its icons next to the label, and a toggle's text appearance, bordered only when selected, does not move its icon
    // as it toggles (owner, 2026-12-14). Every appearance drawing one leaves the pin as it was, with no `at`.
    const appearances = def.variants?.appearance ?? [];
    const prefixes = def.variants?.selection?.length ? def.variants.selection.map((v) => `${v}.`) : [''];
    const drawsEdge = (ap: string): boolean => prefixes.every((p) => tokens[`${p}${ap}.fill`] !== undefined || tokens[`${p}${ap}.border`] !== undefined);
    const edged = appearances.filter(drawsEdge);
    const edgeAt = edged.length < appearances.length ? { axis: 'appearance', values: edged } : undefined;
    const kids = root.children ?? [];
    const label = kids.findIndex((c) => a.parts[c]?.kind === 'text');
    if (label < 0) throw new Error(`${def.id}: "Locked to edges" centers the label between the icons, and '${a.root}' has no text child`);
    const inlineVisual = root.padding?.inlineVisual ?? root.padding?.inlineLabel;
    if (!inlineVisual || !root.gap) throw new Error(`${def.id}: "Locked to edges" pins the icons at the visual padding and reserves the gap, and '${a.root}' binds no inline padding or gap`);
    kids.forEach((c, i) => {
      const p = a.parts[c];
      if (p?.kind !== 'slot' || i === label) return;
      if (!p.size) throw new Error(`${def.id}: "Locked to edges" reserves the icon's width, and slot '${c}' binds no size`);
      const inset = Object.fromEntries(sizes.map((v) => [v, at(inlineVisual, v, 'visual padding')]));
      const reserve = Object.fromEntries(sizes.map((v) => [v, at(inlineVisual, v, 'visual padding') + at(p.size!, v, 'icon') + at(root.gap!, v, 'gap')]));
      if (edgeAt && !edgeAt.values.length) return;
      parts[c] = { ...p, pin: { edge: i < label ? 'start' : 'end', inset, reserve, ...(edgeAt ? { at: edgeAt } : {}) } };
    });
  }
  return { ...def, tokens, anatomy: { ...a, parts } };
};

// ── SPACING DENSITY (the spacing model, 2026-09-29) ─────────────────────────────────────────────────
//
// "Size is for size, space is for space": a def states its own padding and gaps as `space.*` steps at
// COMFORTABLE density, and names them in `densitySpacing`. Density moves them BY RULE, one step along the
// space ladder (`densitySpace`), materialized before projection for `applyControlShape`'s reason — the
// projector stays a pure function of its def. It replaces the density window padding used to ride on as
// `size.<rung>.padding-*`; heights keep that window.

/** `PartDef.leastHeight` against the heights a brand has at `density` (#5730). Returns the same object where nothing is under. */
const applyLeastHeight = (def: ComponentDef, density: Density): ComponentDef => {
  const heights = new Map<string, number>(componentSizes(density).map((z) => [`size.${z.name}.height`, z.height] as const));
  let parts = def.anatomy?.parts;
  for (const [name, p] of Object.entries(def.anatomy?.parts ?? {})) {
    if (!p.leastHeight) continue;
    const under = Object.entries(p.leastHeight).filter(([size, least]) => {
      const ref = def.tokens[p.minHeight!.replace('{size}', size)];
      return least > must(heights.get(String(ref)), `${def.id}: '${name}' has a least height at ${size} over '${ref}', which is no control height`);
    });
    if (under.length) parts = { ...parts, [name]: { ...p, minHeightPx: Object.fromEntries(under) } as PartDef };
  }
  return parts === def.anatomy?.parts ? def : { ...def, anatomy: { ...def.anatomy!, parts: parts! } };
};

/**
 * Materialize a def's spacing for a brand's density. Identity at `comfortable` and for a def that names no
 * `densitySpacing` (it returns the same object, so every comfortable plan is byte-identical). At `compact`
 * every named key's step moves ONE STEP DOWN the space ladder, at `spacious` ONE STEP UP, clamped at the
 * ladder's ends, and a GAP never below `GAP_FLOOR_PX` (`densitySpacingStep`). Keys off the list are
 * untouched, which is how a 0px inset stays 0 at every density. Then each `visibleGaps` layer gap is
 * rewritten from its moved visible gap less its fixed inset (`visibleGapStep`), so the floor lands on what
 * the eye sees and never on the layer gap.
 *
 * Per-mode density (`modeLevers.<mode>.density`) does NOT reach this: a Figma component binds one `space/*`
 * variable per side, and the space collection is density-free, so a mode that runs a different density
 * moves its heights (`size.*.height` carries the per-mode value) and keeps the brand's baseline spacing.
 *
 * It also settles `leastHeight` (#5730), at every density: where a size's height token is lower than the least it names, the
 * least is written as the built number (`minHeightPx`).
 */
export const applySpacingDensity = (def: ComponentDef, density: Density): ComponentDef => {
  def = applyLeastHeight(def, density);
  if (density === 'comfortable' || !def.densitySpacing?.length) return def;
  const tokens = { ...def.tokens };
  for (const k of densitySpacingKeys(def)) {
    const ref = tokens[k];
    if (ref === undefined) throw new Error(`${def.id}: densitySpacing names '${k}', which is not a slot in tokens`);
    tokens[k] = densitySpacingStep(k, ref, density);
  }
  // A layer gap under a fixed inset (`visibleGaps`, the dismissible Tag): what is left of the visible gap,
  // now that it has taken its step and its floor, once the inset is taken off. Never floored itself.
  for (const g of visibleGapKeys(def)) tokens[g.gap] = visibleGapStep(must(tokens[g.visible], `${def.id}: token '${g.visible}'`), must(tokens[g.inset], `${def.id}: token '${g.inset}'`));
  return { ...def, tokens };
};

/**
 * Materialize every `minWidthRatio` floor into the per-size literal `minWidth` (Tag, owner 2026-09-29: 1.5 ×
 * the height, rounded to the nearest 8px). Figma binds a variable, not an expression, so the floor reaches
 * Figma the way Button's does (#1667): a literal per size, written from the brand's resolved heights (`px`),
 * which a brand change reaches on a rebuild. Identity for a def with no ratio floor. THROWS when a size's
 * height does not resolve, Button's reason: a missing floor at one size is the silent-loss shape.
 */
export const applyMinWidthRatio = (def: ComponentDef, px: (ref: string) => number | undefined): ComponentDef => {
  const a = def.anatomy;
  if (!a || !Object.values(a.parts).some((p) => p.minWidthRatio !== undefined)) return def;
  const sizes = densitySizeValues(def);
  const parts: Record<string, PartDef> = {};
  for (const [name, p] of Object.entries(a.parts)) {
    if (p.minWidthRatio === undefined) { parts[name] = p; continue; }
    const minWidth = Object.fromEntries(sizes.map((v) => {
      const ref = def.tokens[(p.height ?? p.minHeight)!.replace('{size}', v)];
      const h = ref === undefined ? undefined : px(ref);
      if (h === undefined) throw new Error(`${def.id}: part '${name}' at size '${v}' floors at ${p.minWidthRatio} × its height, and the height ${ref ?? '(unbound)'} does not resolve`);
      return [v, ratioMinWidth(h, p.minWidthRatio!)];
    }));
    const { minWidthRatio: _r, ...rest } = p;
    parts[name] = { ...rest, minWidth };
  }
  return { ...def, anatomy: { ...a, parts } };
};

// ── WEIGHT INTENT (#1602) ───────────────────────────────────────────────────────────────────────
//
// A component that varies by weight declares an INTENT — `regular`, `bold` — and the BRAND decides
// what that intent resolves to, exactly as `controlShape` above lets the brand decide a corner. Two
// surfaces split here (research in #1599/#1601): the numeric `font.weight-role.*` primitives are a
// guaranteed 5-role core, but the TEXT STYLES a category ships are brand-configurable via
// `typography.weights`. Ref Legacy ships `body: [default, emphasis]` — its heaviest body cut is Medium/500, a
// deliberate choice — so a def that hard-bound `type.body.*.strong` named a style Ref Legacy never emits and
// resolved to nothing at paste time (#1601, the 252 discards). Resolving by intent instead of by role
// name is what stops Prism3 fabricating a weight a brand does not want.

/** The weight roles a brand emits per category — `Partial` because a brand binds only some groups.
 *  Produced by `weightAvailability` (theme.ts) from the emitted composites; `TYPE_WEIGHTS_DEFAULT` is
 *  the vanilla-brand stand-in a themeless caller (every gate/test that projects a def alone) gets. */
export type WeightAvailability = Partial<Record<TypeGroup, readonly WeightRoleName[]>>;

/** The availability a caller with no brand in hand resolves against — the pre-override defaults. A def
 *  authored to bind its DEFAULT-brand role (`field-label` binds `strong` for `bold`, `default` for
 *  `regular`) is the identity under this, which is what keeps `figmaAnatomySet(def)` — called by seven
 *  gates and the studio with a def and no theme — byte-identical to before #1602. Label carries `default` beside its
 *  own `emphasis`, because `withLabelDefault` gives every brand both (owner Q225 A, Q226 A); Title binds both (#2456). */
export const DEFAULT_WEIGHT_AVAILABILITY: WeightAvailability = { ...TYPE_WEIGHTS_DEFAULT, ...withLabelDefault(undefined)?.weights };

// `resolveWeightIntent` lives in `weight-intent.ts` (#5205) so the preview resolver can bind headings by intent without
// importing this module (the MCP payload's bundler lifts `anatomy-figma` to `figmaVarName` alone).
export { resolveWeightIntent } from './weight-intent';
import { resolveWeightIntent } from './weight-intent';

/** THE FIXED WEIGHT INTENT (#2428, `ComponentDef.typeWeight`): every `type.<group>.*` ref's role tail (or only the
 *  refs under `keys`, #3475) repointed to the brand's resolution of the def's one intent. Identity for a def without it, and for a brand whose resolution is the
 *  authored role. */
const applyTypeWeight = (def: ComponentDef, avail: WeightAvailability): ComponentDef => {
  const tw = def.typeWeight;
  if (!tw) return def;
  const groupAvail = avail[tw.group];
  if (!groupAvail || !groupAvail.length)
    throw new Error(`${def.id}: typeWeight.group '${tw.group}' has no emitted weight roles for this brand — a weight intent cannot resolve against a category the brand does not ship`);
  const role = resolveWeightIntent(tw.intent, groupAvail);
  const tokens: Record<string, string> = {};
  const only = tw.keys ? new Set(tw.keys) : null;
  for (const [k, ref] of Object.entries(def.tokens)) {
    const segs = ref.split('.');
    if (segs[0] === 'type' && segs[1] === tw.group && (!only || only.has(k))) { segs[segs.length - 1] = role; tokens[k] = segs.join('.'); } else tokens[k] = ref;
  }
  return { ...def, tokens };
};

/**
 * Materialize a def for a brand's weight availability (#1602), BEFORE projection — the same mechanism
 * `applyControlShape` uses for a corner, and for the same reason: the projector stays a pure function of
 * its def, and the brand-specificity lives here. Identity for a def with no `weightIntent` and for the
 * default availability, so `figmaAnatomySet(def)` with a def and no theme is unchanged.
 *
 * TWO THINGS HAPPEN, and the second is why this is more than a token rewrite:
 *
 *   1. RESOLUTION. Each type ref whose token KEY carries a weight-intent value (`size.md.bold.text` →
 *      `type.body.md.strong`) has its weight-role tail repointed to the brand's resolution of that
 *      intent. The KEY names the intent (`bold`), so no reverse-mapping from the authored role is
 *      needed — the authored role is just the default-brand resolution, and this moves it.
 *   2. AXIS COLLAPSE. When every intent on the weight axis resolves to the SAME role for this brand — a
 *      category shipping ONE body weight — the weight axis is DROPPED: removed from `variants` and from
 *      `figmaProperties.variantAxes`, and the `{weight}` placeholder stripped from the type binding keys
 *      and the parts that reference it. A variant axis with one distinct value is not an axis, so the
 *      projected set loses the `weight` property and its members halve. This is what makes the projected
 *      component surface BRAND-CONDITIONAL (issue #1602 §"single-weight edge"), which is why
 *      `lint-component-surface` now records a per-brand arm.
 *
 * The type token keys are identified by their REF starting `type.` and carrying an intent segment —
 * paint keys (`{emphasis}.{slot}`) and geometry keys are untouched. `group` is read from the ref
 * (`type.<group>.…`) and checked against `weightIntent.group` (one category, or a list, #2456), so a
 * def that binds a category it does not list fails loudly rather than resolving against the wrong availability.
 */
export const applyWeightIntent = (authored: ComponentDef, avail: WeightAvailability): ComponentDef => {
  const def = applyTypeWeight(authored, avail);
  const wi = def.weightIntent;
  if (!wi) return def;
  const axisValues = def.variants?.[wi.axis] ?? [];
  if (!axisValues.length)
    throw new Error(`${def.id}: weightIntent.axis '${wi.axis}' names no values in \`variants\` — the intents to resolve are the axis values`);
  // Each category resolves against its own weights (#2456: Title's axis spans label and body).
  // `intents` (#2580) names the intent for an axis that keeps its own value names (Link: emphasis → bold).
  const rolesOf = new Map<string, Map<string, WeightRoleName>>(weightGroupsOf(wi.group).map((group) => {
    const groupAvail = avail[group];
    if (!groupAvail || !groupAvail.length)
      throw new Error(`${def.id}: weightIntent.group '${group}' has no emitted weight roles for this brand — a weight intent cannot resolve against a category the brand does not ship`);
    return [group, new Map(axisValues.map((v) => [v, resolveWeightIntent(wi.intents ? must(wi.intents[v], `${def.id}: weightIntent.intents.${v}`) : v, groupAvail)] as const))];
  }));

  // A type token entry keyed under this axis: its ref is a `type.<group>.<variant>.<role>` and the key
  // carries one of the axis values. The repoint replaces the ref's role tail with the brand's role.
  const repoint = (key: string, ref: string): string => {
    if (!ref.startsWith('type.')) return ref;
    const intent = key.split('.').find((s) => axisValues.includes(s));
    if (intent === undefined) return ref;
    const segs = ref.split('.');
    const roleFor = rolesOf.get(must(segs[1], `${def.id}: ${ref}'s category`));
    if (!roleFor)
      throw new Error(`${def.id}: weight-intent type ref '${ref}' is in category '${segs[1]}' but weightIntent.group is '${[...rolesOf.keys()].join(', ')}'`);
    // The underlined twin keeps its `-link` suffix (#2580): `strong-link` → `emphasis-link`, not `emphasis`.
    const link = must(segs[segs.length - 1], `${def.id}: ${ref}'s tail`).endsWith('-link') ? '-link' : '';
    segs[segs.length - 1] = roleFor.get(intent)! + link;
    return segs.join('.');
  };

  const resolved: Record<string, string> = {};
  for (const [k, ref] of Object.entries(def.tokens)) resolved[k] = repoint(k, ref);

  // The axis drops only when it says nothing in ANY category it spans; one that still differs keeps it for all.
  const collapse = [...rolesOf.values()].every((roles) => new Set(roles.values()).size <= 1);
  if (!collapse) return { ...def, tokens: resolved };

  // COLLAPSE — drop the weight axis. The `{weight}` placeholder leaves the type binding keys and the
  // parts, the axis leaves `variants` and `variantAxes`, and the now-duplicate type token entries merge.
  const stripSeg = (path: string, seg: string): string => path.split('.').filter((s) => s !== seg).join('.');
  const tokens: Record<string, string> = {};
  for (const [k, ref] of Object.entries(resolved)) {
    if (ref.startsWith('type.') && k.split('.').some((s) => axisValues.includes(s))) {
      tokens[axisValues.reduce((kk, v) => stripSeg(kk, v), k)] = ref; // regular & bold now equal → dedupe
    } else {
      tokens[k] = ref;
    }
  }
  const variants = { ...(def.variants ?? {}) };
  delete variants[wi.axis];
  const parts = Object.fromEntries(
    Object.entries(def.anatomy?.parts ?? {}).map(([name, p]) =>
      [name, p.type ? { ...p, type: stripSeg(p.type, `{${wi.axis}}`) } : p]),
  );
  const anatomy = def.anatomy ? { ...def.anatomy, parts } : def.anatomy;
  const figmaProperties = def.figmaProperties
    ? { ...def.figmaProperties, variantAxes: (def.figmaProperties.variantAxes ?? []).filter((a) => a !== wi.axis) }
    : def.figmaProperties;
  return { ...def, tokens, variants, anatomy, figmaProperties } as ComponentDef;
};

// ── OUTLINE INTERACTION (#1608) ─────────────────────────────────────────────────────────────────
//
// `outlineInteraction` decides WHICH family carries an outline/text control's hover fill, and the
// engine EMITS only that family (`modes.ts`, the `overlay-neutral` / `solid-tint` branches): the
// translucent `interactive.<c>.overlay.*` wash, the tinted `interactive.<c>.subtle-fill.*` wash, or
// neither. Button and Icon button bind the wash by name (the fields bound it too until #2926 removed
// every field wash: a field hovers by its border alone, whatever this lever says), which is right
// for the default and names a variable that does not exist for the other two methods — the owner's
// Ref Legacy file, at `solid-tint` or `none`, built `button` with 96 misses on `container.fills`.

/** The page-ground wash ref a def binds: `color.interactive.<color>.overlay.<state>`. Deliberately
 *  anchored — `color.inverse.interactive.*` is never AUTHORED (the projector's surface rewrite
 *  supplies it), so a def that authored one would pass through untouched rather than half-rewritten. */
const OUTLINE_OVERLAY_REF = /^color\.interactive\.([^.]+)\.overlay\.([^.]+)$/;
/** A page-ground SUBTLE FILL a def binds by name: Tag's selected tint, `color.interactive.primary.subtle-fill.selected`
 *  (owner, 2026-09-29). Emitted under `overlay-neutral` (that one leaf) and `solid-tint` (the family), and under
 *  `none` not at all — so under `none` the entry is DROPPED, the same way a wash is. */
const OUTLINE_SUBTLE_REF = /^color\.interactive\.([^.]+)\.subtle-fill\.([^.]+)$/;

/**
 * Materialize a def for a brand's `outlineInteraction` lever (#1608), BEFORE projection — the third
 * sibling of `applyControlShape` and `applyWeightIntent`, for the same reason: the projector stays a
 * pure function of its def, and the brand-specificity lives here.
 *
 * Keyed on the REF, not the key (the `applyControlShape` rule, #1353): every `tokens` entry whose ref
 * is a page-ground interactive wash is rewritten, whatever the def called its slot. The target is
 * `outlineFillRole` — the mapping the style guide and dashboard already consume (#575) — so this does
 * not carry a third copy of the method → family table:
 *
 *   · `overlay-neutral` → IDENTITY. Returns the same object, so every default plan is byte-identical.
 *   · `solid-tint`      → the ref is repointed to the tinted-wash variable (below), except a neutral one, which keeps the
 *                         neutral wash at every setting but `none` (#5483, owner 2 A). The
 *                         slot precedence (`paintSlots: ['overlay', 'fill', …]`) is unchanged, so the
 *                         tinted wash lands exactly where the neutral wash did.
 *   · `opaque-fill`     → on a def with `levers.outlineInteraction.opaqueFill` only, the wash ref is repointed to the opaque fill,
 *                         `interactive.<color>.hover-fill.<state>` (#3071); every other def is IDENTITY, so a
 *                         tag, segment or page keeps the wash, which the method still emits.
 *   · `none`            → the ENTRY IS DROPPED. `paintOf('overlay')` then resolves nothing and the box
 *                         falls through to its `fill` slot — none for outline/text (no hover wash, the
 *                         intended "no hover expression"). Dropping rather
 *                         than binding transparent is what makes this a non-event on the host: no
 *                         variable is asked for, so there is nothing to miss. A bound SUBTLE FILL (Tag's
 *                         selected tint, 2026-09-29) is dropped the same way: `none` emits none of them.
 *
 * `solid-tint` binds `color.interactive.<color>.subtle-fill.<state>` — the TINTED WASH VARIABLE, whose value in
 * each mode is the category's fill variable aliased at the opacity step the engine chose (#1614, `settleSolidTint`),
 * the opacity itself aliasing `opacity.<n>` (#1646). The projector's surface rewrite turns the ref into its
 * `color.inverse.…` twin on a `surface=inverse` member, which carries the band's own step. The paint is OPAQUE:
 * until the tint moved into the variable it was the fill variable at a PAINT opacity, and the host resets a
 * bound paint's opacity whenever Apply Theme rewrites the variable it is bound to, so one re-apply turned every
 * tinted hover into the solid fill (288 paints on the owner's Ref Legacy file, 2026-09-25).
 */
/*
 * The defs whose outline/text hover takes the OPAQUE fill under `opaque-fill` (#3071, owner Q3071.3 A, Q3071.4 A) say so
 * with `levers.outlineInteraction.opaqueFill` (#3698 R5): Button (outline, and text under `buttonTextHover: fill`, which
 * copies the outline's slots after this runs), Icon button (outline, ghost) and Flush icon button. Every other def keeps
 * the neutral wash it binds: a fill on an unselected tag, segment or page reads as selected, the state those controls
 * exist to show. Named per def, since which controls follow is the owner's decision, not a property of the ref.
 */

export const applyOutlineInteraction = (def: ComponentDef, method: Theme['outlineInteraction']): ComponentDef => {
  if (method === 'overlay-neutral') return def;
  if (method === 'opaque-fill' && !def.levers?.outlineInteraction?.opaqueFill) return def;
  const touched = (ref: string) => OUTLINE_OVERLAY_REF.test(ref) || (method === 'none' && OUTLINE_SUBTLE_REF.test(ref));
  if (!Object.values(def.tokens).some(touched)) return def;
  const tokens: Record<string, string> = {};
  for (const [k, ref] of Object.entries(def.tokens)) {
    if (method === 'none' && OUTLINE_SUBTLE_REF.test(ref)) continue;
    const m = OUTLINE_OVERLAY_REF.exec(ref);
    if (!m) { tokens[k] = ref; continue; }
    const role = outlineFillRole(method, must(m[1], `${ref}'s palette`), must(m[2], `${ref}'s state`)); // both groups are mandatory
    if (role) tokens[k] = `color.${role}`;
  }
  return { ...def, tokens };
};

/**
 * A def resolved against `exactBrandColor` (#5976, owner Q-P4.1 A, .5 A): `sets` are the button sets whose light fill keeps the
 * brand color as entered (`exactColorSets`). A filled button on one draws the fill's edge. The keys name each state and none is
 * bare, so the disabled treatment, which restyles only what a control has at rest, finds no edge to draw. A selected control
 * on one keeps the fill, hover, press and mark it has without the setting, which the button's roles no longer hold. Identity
 * for an empty list, which is every brand with the setting off.
 */
export const applyExactColor = (def: ComponentDef, sets: readonly string[]): ComponentDef => {
  const set = sets.find((s) => Object.values(def.tokens).some((ref) => ref === `color.interactive.${s}.fill.rest` || ref === `color.interactive.${s}.fill.selected`));
  if (!set) return def;
  const at = `color.interactive.${set}`;
  if (Object.values(def.tokens).includes(`${at}.fill.selected`)) {
    const own: Record<string, string> = { [`${at}.fill.hover`]: `${at}.selected-fill.hover`, [`${at}.fill.pressed`]: `${at}.selected-fill.pressed`, [`${at}.on-fill`]: `${at}.on-selected-fill` };
    return { ...def, tokens: Object.fromEntries(Object.entries(def.tokens).map(([k, ref]) => [k, own[ref] ?? ref])) };
  }
  if (def.tokens['filled.fill'] !== `${at}.fill.rest`) return def;
  return { ...def, tokens: { ...def.tokens, ...Object.fromEntries(def.states.map((s) => [`filled.border.${s}`, `${at}.fill-edge`])) } };
};

/**
 * Every variant the def's Figma projection DECLARES, as plans — the whole set, ready for either executor.
 *
 * WHY THIS EXISTS AT ALL. `figmaAnatomyPlan` builds ONE plan and both executors take `AnatomyPlan[]`, so
 * "which plans" was, until now, six nested loops written out at each call site. The test suite has three
 * copies of them and the plugin's trigger (#483) would have been a fourth — in `main.ts`, which calls
 * `figma.showUI` at module scope and is therefore unreachable from any test. So the enumeration lives
 * here, where it is pure and gated, and the trigger is the thin thing it should be.
 *
 * THE DECLARATION IS THE VOCABULARY (#795). `variantAxes` names the axes this def projects, and this
 * function enumerates exactly those — by name, off the def. It used to enumerate `intent` and
 * `appearance` from two hardcoded loops and refuse everything else, which was Button's vocabulary
 * standing in for the projector's: `field-message`'s `tone` and `focus-ring`'s `color` were refused not
 * because a plan could not carry them (it has been able to since #758) but because the enumeration had
 * no loop for them.
 *
 * WHAT THE OLD REFUSAL WAS RIGHT ABOUT, kept: iterating around an axis emits a set that is internally
 * consistent, combines cleanly, and is silently missing a whole axis (#487 §5's 189-vs-756). That
 * property is now held by the empty-set throw at the bottom plus `figmaAxisNames`' parity gate, rather
 * than by a closed list — a list that also refused the honest cases.
 *
 * SLOT FILL IS ALWAYS ENUMERATED and SIZE NO LONGER IS. Both follow from the name being a wire format:
 * `planComponentName` writes `leading=`/`trailing=` for a def that declares them, and writes `size=`
 * only where `size` is declared (#795). Pinning one value for an undeclared axis gives every member an
 * identical coordinate on it, which is harmless — but pinning `size` while the def declares three would
 * give N members one name, and `planSetLayout` refuses a duplicate coordinate. So the enumeration covers
 * what the name carries, and since #795 the name carries what the DECLARATION lists. Those are now the
 * same sentence, which is the whole of this change.
 *
 * `swapTarget` is an option and not a def field for the reason #513 recorded live: which component fills
 * a slot is a fact about the FILE, not about the component. The same def builds in a file whose
 * placeholder icon is called anything, so the caller that knows the file nominates it.
 */
/** The per-side weight keys a `strokeWidth` or `strokeEdges` binding lands on (#1332, #2695), in CSS order, and the
 *  padding each one's reserve is added to (#4599). */
const STROKE_WEIGHT_SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'] as const;
const STROKE_PADDING_SIDES = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const;

/** THE BORDERED PARTS WITHOUT AUTO LAYOUT (#4599), by name, each with why its stroke stays out of layout. The host
 *  allows `strokesIncludedInLayout` only on an auto-layout frame and throws on any other (the Mac check of
 *  2026-11-26, and #1266's crash), and none of these has a footprint for a border to grow: each is drawn at a size
 *  its parent or its artwork fixes. The projector throws on a bordered part without auto layout that is not here,
 *  and `test.ts` checks every entry is still such a part, read off the def and its projected members
 *  (`#4599 STROKE_OUTSIDE_LAYOUT`), so the list can neither hide a new one nor go stale. */
export const STROKE_OUTSIDE_LAYOUT: Readonly<Record<string, string>> = {
  'provider-logo/glyph': "the tile's edge, on the mark's artboard: a frame sized to the artwork, with no auto layout",
  'focus-ring/ring': 'the standalone ring: an absolute frame its host sizes around the target, with no auto layout',
  'divider/rule': 'a line drawn as a stroke on a frame its row stretches, with no auto layout',
  "divider/leadingRule": "the rule before a labeled divider's text, drawn as divider/rule is",
  "divider/trailingRule": "the rule after a labeled divider's text, drawn as divider/rule is",
  'tab-item/indicator': "the tab's bar, a line drawn as a bottom stroke on a box pinned across the tab's foot, with no auto layout",
  'tabs/baseline': "the list's line, drawn as tab-item/indicator is, pinned across the list's foot",
};

/** THE TRANSPARENT EDGE (#5637, owner option B and the name, 2026-12-22): the stroke a bordered part's member paints where
 *  its def paints none (a filled button against its outline sibling), so the border's weight stays in layout at every
 *  member (#4599). CSS's `border-color: transparent`, as a token: `color.border.transparent`, alpha 0 in every mode. One
 *  name on the page and on an inverse band alike (`inverse-coverage.ts`), so the `surface=inverse` rewrite never sees it. */
export const TRANSPARENT_EDGE = 'color/border/transparent';

/** THE AUTO-LAYOUT PARTS WHOSE EDGE ADDS NO SIZE (#5637), by name, each with why. Their def draws the edge in code as an
 *  inset outline, which takes no layout space, so #4599's `border-box` rule does not describe them: the stroke draws
 *  INSIDE and out of layout, and a member with no edge draws no stroke at all. `test.ts` checks every entry is a
 *  bordered auto-layout part (`#5637 EDGE_ADDS_NO_SIZE`), and `test-roundtrip.ts` measures the built Badge. */
export const EDGE_ADDS_NO_SIZE: Readonly<Record<string, string>> = {
  'badge/surface': "an inset outline in code, never a border: a dot is 8px, and a subtle label is its bold twin's size",
};

export const figmaAnatomySet = (def: ComponentDef, opts: { swapTarget?: string } = {}): AnatomyPlan[] =>
  checkAnatomySet(def, [...figmaAnatomyMembers(def, opts)]);

/**
 * `figmaAnatomySet`'s members ONE AT A TIME, in the same order, for a caller that has to hand its thread back between
 * them (#3301: the Figma plugin projects a 576-member set at open, and one unbroken projection held Figma's main thread
 * for a quarter of a second in Node). The members are what `figmaAnatomySet` returns, by construction: it is this
 * generator, drained, then `checkAnatomySet`. A caller that drains it itself owes the same check on what it collected.
 */
export function* figmaAnatomyMembers(def: ComponentDef, opts: { swapTarget?: string } = {}): Generator<AnatomyPlan> {
  const fp = def.figmaProperties;
  if (!fp) throw new Error(`${def.id}: no figmaProperties block — nothing declares which axes become a Figma set`);
  const declared = fp.variantAxes ?? [];
  // No variant-axis vocabulary check any more (#795) — see `PROJECTABLE_SLOT_AXES` for why the list is
  // gone rather than widened. `validateComponentDef` still requires every name here to be a real
  // `variants` axis, so an axis this loop cannot fill is caught by the schema rather than admitted.
  const slotAxes = (fp.slotAxes ?? []).map((s) => s.name);
  const unprojectableSlots = slotAxes.filter((s) => !PROJECTABLE_SLOT_AXES.includes(s));
  if (unprojectableSlots.length)
    throw new Error(`${def.id}: figmaAnatomySet cannot project slot axes [${unprojectableSlots.join(', ')}] — figmaAnatomyPlan takes ${PROJECTABLE_SLOT_AXES.join('/')} and nothing else`);

  // `[undefined]` rather than `[]` for an axis the def does not declare: one pass through the loop with
  // no coordinate on it, which is what `figmaAnatomyPlan` reads as "structure only on that axis".
  const one = <T>(xs: T[] | undefined, on: boolean): (T | undefined)[] => (on && xs?.length ? xs : [undefined]);
  const states = one(fp.stateAxis?.values, !!fp.stateAxis);
  // SIZE IS NOW GATED ON THE DECLARATION (#795), where it used to be enumerated unconditionally because
  // the NAME always carried it. `[undefined]` is the sizeless pass — one plan on that axis, no `size=`
  // in the name — and it is the same `one()` every other axis uses rather than a special case.
  const sizes = one(def.variants?.size, declared.includes('size'));
  // EVERY OTHER DECLARED AXIS, BY NAME OFF THE DEF (#795). This used to be two hardcoded loops over
  // `intent` and `appearance`, which is why `tone` and `color` were refused: the vocabulary was the
  // projector's, so a def could declare an axis the enumeration had no loop for. Now the def's own
  // `variantAxes` drives it and `figmaAnatomyPlan` puts each value on the coord under its own name —
  // which it has done since #758, via the `VariantCoord` index signature. `size` is excluded because it
  // is a positional argument rather than a coord entry, and the two slot axes because their values are
  // booleans from `anatomy.parts` rather than strings from `variants`.
  const gridAxes = declared.filter((a) => a !== 'size');
  const gridValues = gridAxes.map((a) => one(variantsOf(def)[a], true));
  // `false` FIRST (#2752, owner decision Q2 A): the empty slot is the code default, so the member Figma inserts has none.
  const bools = (name: string): boolean[] => (slotAxes.includes(name) ? [false, true] : [false]);

  // The cartesian product of the declared axes, in DECLARATION order — `variantAxes` is the order Figma
  // shows the properties in, and `planSetLayout` derives its grid from the resulting names, so the two
  // have to walk the same way round. Written as a fold rather than nested `for`s because the number of
  // axes is now the def's to choose; the previous six-deep nest is what fixed the vocabulary in place.
  const coords = gridValues.reduce<(string | undefined)[][]>(
    (acc, values) => acc.flatMap((prefix) => values.map((v) => [...prefix, v])),
    [[]],
  );

  // A SPARSE GRID skips the coordinates `excludeCoordinates` removes (2026-09-28). The full product above is
  // still what is enumerated; the exclusion is applied member by member, so the order of what survives is
  // the order it had in the full grid. `figmaVariantCount` counts the same removal by arithmetic, which is
  // what keeps #1355's count check a comparison rather than this filter checked against itself.
  // The state is part of the coordinate (#2665): an entry may remove a state from some members only.
  // So are the slot axes (#5701), as `'true'` and `'false'`.
  const excludedAt = (combo: (string | undefined)[], size: string | undefined, state: string | undefined, slots: Record<string, boolean>): boolean =>
    isExcludedCoordinate(def, { ...(size === undefined ? {} : { size }), ...Object.fromEntries(gridAxes.map((a, i) => [a, combo[i]])), ...(state ? { [fp.stateAxis?.name ?? 'state']: state } : {}), ...Object.fromEntries(slotAxes.map((a) => [a, String(slots[a])])) });
  for (const combo of coords)
    for (const size of sizes)
      for (const state of states)
          // Trailing OUTER, leading inner (#2752): with `false` first, this order reaches a leading-only member before
          // a trailing-only one, so `planSetProperties`, which lists properties first-seen, keeps the panel's
          // `↳ swap leading icon` above `↳ swap trailing icon` (#1380).
          for (const trailing of bools('trailing'))
            for (const leading of bools('leading'))
              if (!excludedAt(combo, size, state, { leading, trailing })) yield figmaAnatomyPlan(def, size, {
                leading,
                trailing,
                ...(opts.swapTarget ? { swapTarget: opts.swapTarget } : {}),
                ...Object.fromEntries(gridAxes.flatMap((a, i) => (combo[i] === undefined ? [] : [[a, combo[i]]]))),
                ...(state ? { state } : {}),
              });
}

/** The check `figmaAnatomySet` makes on the members it projected (below), for a caller that drained
 *  `figmaAnatomyMembers` itself. Returns `plans`, or throws. */
export const checkAnatomySet = (def: ComponentDef, plans: AnatomyPlan[]): AnatomyPlan[] => {
  const declared = def.figmaProperties?.variantAxes ?? [];
  // A DEF THAT DECLARES AXES AND PROJECTS NO COORDINATE IS A FAILURE, NOT AN EMPTY ANSWER (#795, #802's
  // class: every layer accepted and nothing read the count).
  //
  // This is the gate the size relaxation made necessary, and the FIRST VERSION OF IT WAS UNREACHABLE —
  // worth recording, because the shape is the one docs/34 is about and it survived a full green suite.
  // It read `if (plans.length === 0) throw`, on a measurement taken before this function was rewritten:
  // `figmaAnatomySet(fieldMessage, { variantAxes: [] })` did return OK → 0 plans under the old nested
  // loops. Under the fold it cannot: `one()` maps an absent or empty axis to `[undefined]`, so the
  // product of nothing is one empty coordinate and the set comes back with **1 plan named `""`**. Zero
  // was never the reachable failure. And the two tests I wrote for it both PASSED — on Button's *size*
  // guard throwing first, an unrelated throw satisfying a gate that asked only "did it throw".
  //
  // So the rule is stated as what actually goes wrong: a set whose members carry NO COORDINATE. One
  // unnamed member is the 189-vs-756 failure through the front door — declaration and emitter disagreeing
  // while both look internally consistent — and it is worse than zero, because zero is at least visibly
  // nothing while one blank member pastes a component that looks built.
  //
  // Asked of the RESULT (the names the projector produced) rather than of the declaration: a check that
  // re-read `variantAxes` would assert the input against itself. `planComponentName` is the oracle here
  // because it is the wire format — an axis on the coord that never reaches the name is invisible to
  // `nestVariantMatch` and `planSetLayout` alike, so the name is the thing whose emptiness matters.
  const unnamed = plans.filter((p) => planComponentName(p) === '');
  // THE ONE ADMITTED UNNAMED MEMBER (#5436, owner decision Q5436.6 A): a def that declares NO axis and builds one
  // standalone component, named by its id, projects exactly one member with an empty coordinate. Any other unnamed
  // member is still the failure above.
  const lone = declared.length === 0 && !!def.figmaProperties?.emitAsComponents && plans.length === 1;
  if (unnamed.length && !lone)
    throw new Error(`${def.id}: figmaAnatomySet projected ${unnamed.length} member(s) with NO variant coordinate at all — the def declares variantAxes [${declared.join(', ')}], so an unnamed member means an axis has no values in \`variants\` (or the list is empty). A member with no coordinate is not a projection; declare the values, or admit the axis in anatomy.codeOnly`);
  return plans;
};

/** Every part name in a plan, depth-first. */
export const planPartNames = (n: FigmaNodePlan): string[] => [n.name, ...n.children.flatMap(planPartNames)];

/** Every Figma variable name a plan binds — including PAINT bindings, which are a different API
 *  (`setBoundVariableForPaint`) but resolve against the same variable namespace. Folded in here
 *  rather than given a separate walker precisely because the namespace is shared: text and effect
 *  styles got their own walkers because they check against their own name sets, and a paint does
 *  not. Getting this wrong the other way would silently exempt every paint from the emit gate. */
export const planBoundVars = (n: FigmaNodePlan): string[] =>
  [...Object.values(n.bound), ...paintVarsOwn(n), ...readVarsOwn(n), ...n.children.flatMap(planBoundVars)];

/** This node's own paint variables (not its children's). */
const paintVarsOwn = (n: FigmaNodePlan): string[] =>
  [n.paints?.fills, n.paints?.strokes, n.descendantFills, n.nestTextInk, ...(n.gradientFill?.stops ?? []).map((s) => s.variable)].filter((x): x is string => !!x);

/** Every variable name a plan REFERENCES without binding — the two geometry names Figma's `x`/`y`
 *  cannot bind but which the payload still resolves by name to read values from.
 *
 *  Folded into `planBoundVars` rather than given a separate check, because the question the emit gate
 *  asks is "does this name exist in the emitted variables" and the answer does not depend on which
 *  setter consumes it. Keeping it out would have made the one geometry value on the new part kind the
 *  only one in the projection nothing verified — and an unresolvable inset silently positions a focus
 *  ring flush against the border it exists to be distinguishable from.
 *
 *  `absoluteStrokeInset` is here for exactly that reason (#801): it is the second half of the same sum,
 *  so an unresolvable stroke width returns the ring to flush just as surely as an unresolvable offset —
 *  and both executors fall back to the offset alone when it misses, which is a legible ring rather than a
 *  broken one, and therefore the kind of failure only a gate notices. */
const readVarsOwn = (n: FigmaNodePlan): string[] =>
  [n.absoluteInset, n.absoluteStrokeInset, n.cornerInset, n.firstLine?.glyph].filter((x): x is string => !!x);

/** Every paint variable a plan binds, depth-first. Exported for the gate that asserts a skinned plan
 *  actually carries paints — the check that a coordinate resolved to something. */
export const planPaintVars = (n: FigmaNodePlan): string[] =>
  [...paintVarsOwn(n), ...n.children.flatMap(planPaintVars)];

/** Every NATIVE SLOT node in a plan (#2417), depth-first. */
const slotNodes = (n: FigmaNodePlan): FigmaNodePlan[] =>
  [...(n.type === 'CONTENT_SLOT' ? [n] : []), ...n.children.flatMap(slotNodes)];

/** Every node in a plan carrying a `propertyRef`, depth-first. */
const refNodes = (n: FigmaNodePlan): FigmaNodePlan[] =>
  [...(n.propertyRef ? [n] : []), ...n.children.flatMap(refNodes)];

/** Every node driven by a NODE-VISIBILITY BOOLEAN (#1331), depth-first. Its own walker rather than folding
 *  into `refNodes` because the boolean rides `visibleProp` (not `propertyRef`) so it can coexist on a node
 *  that already carries a swap or text ref. */
const visibleRefNodes = (n: FigmaNodePlan): FigmaNodePlan[] =>
  [...(n.visibleProp ? [n] : []), ...n.children.flatMap(visibleRefNodes)];

/** THE PANEL'S PARENT SWITCHES (#5476, owner Q5476.1–.4 A): a component property's PARENT is the nearest BOOLEAN whose
 *  node is the property's own node or holds it, read off the node tree a plan builds. A text or a swap on a switch's
 *  own node is that switch's child; a boolean looks only ABOVE its node, since two switches on one node are peers.
 *  Slots have none (Figma places a slot's property itself). The first plan to place a property names its parent. */
const propertyParents = (plans: readonly AnatomyPlan[]): Map<string, string> => {
  const parents = new Map<string, string>();
  const put = (name: string, p: string | undefined): void => { if (p !== undefined && p !== name && !parents.has(name)) parents.set(name, p); };
  const walk = (n: FigmaNodePlan, above: readonly string[]): void => {
    const nearest = above[above.length - 1];
    if (n.propertyRef) put(n.propertyRef.prop, n.propertyRef.field === 'characters' || n.propertyRef.field === 'mainComponent' ? (n.visibleProp ?? nearest) : nearest);
    if (n.visibleProp) put(n.visibleProp, nearest);
    const next = n.visibleProp ? [...above, n.visibleProp] : above;
    for (const c of n.children) walk(c, next);
  };
  for (const plan of plans) walk(plan.root, []);
  return parents;
};

/**
 * The COMPONENT PROPERTIES to declare on a set — derived from the nodes the plans actually BUILD,
 * not from the def's declaration.
 *
 * That direction is the whole point, and it is a live finding rather than a preference. Button's def
 * declares `swaps` for BOTH visuals, but #510's grid is uniformly `leading=true, trailing=false`, so
 * no member has a trailing node. Declaring from the def would add a `trailingVisual` property that
 * no node in the set references — which Figma accepts, shows in the properties panel, and does
 * nothing at all when a designer changes it. Deriving from the built nodes cannot produce one.
 *
 * The reverse orphan — a node referencing a property nothing declared — is the one direction Figma
 * checks for us: `componentPropertyReferences` THROWS on an unknown name. So this returns the
 * closure of what the plans reference, and the payload's read-back covers what Figma then did with it.
 *
 * Refuses a CONTRADICTION rather than picking a winner: two plans in one set whose same-named
 * property disagrees on type or placeholder is a def-tier or caller-tier error, and a set carrying
 * whichever the iteration order happened to reach last would be silently wrong in a file.
 */
export const planSetProperties = (plans: AnatomyPlan[]): FigmaPropertyPlan[] => {
  const byName = new Map<string, FigmaPropertyPlan>();
  // PRESENCE-BOOLEAN → SWAP PAIRING (#1519). A slot glyph node carries BOTH its visibility boolean
  // (`visibleProp`, e.g. `leading icon`) and its content swap (`propertyRef.mainComponent`, e.g.
  // `↳ swap leading icon`) on ONE node — select/text-field's leading/trailing glyphs. Recording the
  // pairing here lets the ordering below sit each swap DIRECTLY under the boolean that gates it. A def
  // whose presence toggle is a VARIANT switch rather than a boolean (button's edge-hugging leading/
  // trailing) has no `visibleProp` on the swap's node, so it records no pairing and its swaps stay in
  // by-part order as an unpaired trailer — unchanged from before.
  const swapForBool = new Map<string, string>();
  for (const plan of plans) {
    for (const n of refNodes(plan.root)) {
      const ref = n.propertyRef!;
      let prop: FigmaPropertyPlan;
      if (ref.field === 'characters') {
        // The SET-LEVEL property carries ONE `defaultValue` — the canonical fallback (`textDefault`, i.e.
        // `figmaProperties.texts[*].default`), NOT this member's own `characters`. #1018 made those two
        // diverge: a member's copy is per-coordinate (`byVariant`), while the set property's default is the
        // fallback and is constant across the set. Reading `characters` here — the member's copy — is what
        // made the set property "declared two different ways" the moment two members showed different text.
        // `textDefault` is the same on every member, so the contradiction check below sees agreement, and
        // each member still overrides its own `characters` on its node. Falls back to `characters` for a
        // def with no `byVariant`, where the two are equal anyway (byte-identical).
        prop = { name: ref.prop, type: 'TEXT', default: n.textDefault ?? n.characters ?? '' };
      } else if (ref.field === 'mainComponent') {
        // No target nominated means no id for Figma to default to, and `''` is rejected outright — so
        // the property is not emitted and the payload says so, rather than a swap property that
        // exists and defaults to nothing.
        if (!n.swapTarget) continue;
        prop = { name: ref.prop, type: 'INSTANCE_SWAP', swapTarget: n.swapTarget, ...(n.swapTarget.startsWith(iconComponentName('')) ? { preferIcons: true as const } : {}) };
        // This swap's node also carries a presence boolean → pair them so the swap sits directly
        // under that boolean in the panel (#1519). Keyed by boolean name (the swap follows it).
        if (n.visibleProp) swapForBool.set(n.visibleProp, ref.prop);
      } else {
        // A propertyRef-carried boolean (legacy shape); node-visibility booleans come through the
        // `visibleProp` walk below since #1331. `true` is read off the fact the node exists, not assumed.
        prop = { name: ref.prop, type: 'BOOLEAN', default: true };
      }
      const prev = byName.get(prop.name);
      if (prev && JSON.stringify(prev) !== JSON.stringify(prop))
        throw new Error(`planSetProperties: '${prop.name}' is declared two different ways across the set — ${JSON.stringify(prev)} vs ${JSON.stringify(prop)}`);
      byName.set(prop.name, prop);
    }
    // NODE-VISIBILITY BOOLEANS (#1331). A separate walk because these ride `visibleProp`, not `propertyRef`
    // (so the boolean can share a node with a swap). The property's DEFAULT is the node's BUILT visibility
    // — `n.visible ?? true`, read "as built" — so a hidden-by-default leading glyph defaults its switch off.
    for (const n of visibleRefNodes(plan.root)) {
      const prop: FigmaPropertyPlan = { name: n.visibleProp!, type: 'BOOLEAN', default: n.visible ?? true };
      const prev = byName.get(prop.name);
      if (prev && JSON.stringify(prev) !== JSON.stringify(prop))
        throw new Error(`planSetProperties: '${prop.name}' is declared two different ways across the set — ${JSON.stringify(prev)} vs ${JSON.stringify(prop)}`);
      byName.set(prop.name, prop);
    }
    // NATIVE SLOTS (#2417): one SLOT property per slot node NAME, which is what Figma's combine merges by (`layer` keeps
    // that name where `slotProp` gives the property another, #5577). The
    // node declares it (`createSlot`), so this records what the set will hold for the read-back, not a write.
    // Its constraints (#2646) ride the property, and two members declaring the slot two ways is refused as above.
    for (const n of slotNodes(plan.root)) {
      const prop: FigmaPropertyPlan = { name: n.slotProp ?? n.name, type: 'SLOT', ...(n.slotProp ? { layer: n.name } : {}), ...(n.slotSettings ? { slotSettings: n.slotSettings } : {}), ...(n.slotPreferred ? { preferred: n.slotPreferred } : {}), ...(n.slotPreferredWhenBuilt ? { preferredWhenBuilt: n.slotPreferredWhenBuilt } : {}) };
      const prev = byName.get(prop.name);
      if (prev && JSON.stringify(prev) !== JSON.stringify(prop))
        throw new Error(`planSetProperties: '${prop.name}' is declared two different ways across the set — ${JSON.stringify(prev)} vs ${JSON.stringify(prop)}`);
      byName.set(prop.name, prop);
    }
  }
  // ORDERED text → each PRESENCE boolean immediately followed by the swap it gates → any unpaired swap
  // (#1380, #1331, #1519), which is the property CREATION order the executor applies and therefore the
  // order Figma shows the component (non-variant) properties in. The icon-property canon puts `value`/
  // `label` at the TOP (a TEXT), then PAIRS each slot's presence boolean (`leading icon`) with the swap
  // it gates (`↳ swap leading icon`) DIRECTLY beneath it, so the panel reads boolean→swap, boolean→swap
  // (#1519, owner-directed) — not all booleans grouped, then all swaps grouped. The `↳` reads as nested
  // beneath its toggle only when the toggle sits immediately above it, which the pairing guarantees.
  // A standalone boolean with no swap on its node (`message` / `showMessage`, which hides a composed part
  // rather than swapping a glyph) keeps its place in the boolean run. A swap with no boolean on its node
  // (button's variant-gated leading/trailing, icon-button's required icon) has no pairing, so it trails
  // in by-part order — unchanged from before. `byName` insertion is depth-first per member, so `filter`
  // preserves each kind's by-part order below.
  const all = [...byName.values()];
  const emitted = new Set<string>();
  const ordered: FigmaPropertyPlan[] = [];
  for (const p of all) if (p.type === 'TEXT') { ordered.push(p); emitted.add(p.name); }
  for (const p of all) {
    if (p.type !== 'BOOLEAN') continue;
    ordered.push(p);
    emitted.add(p.name);
    const swapName = swapForBool.get(p.name);
    const swap = swapName === undefined ? undefined : all.find((s) => s.name === swapName);
    if (swap) { ordered.push(swap); emitted.add(swap.name); }
  }
  for (const p of all) if (p.type === 'INSTANCE_SWAP' && !emitted.has(p.name)) ordered.push(p);
  // THE GROUPS (#5476, owner Q5476.1–.4 A). The by-kind order above is the order each group keeps inside itself. The
  // panel then reads: each independent TEXT (no parent switch and none of its own), then each parent switch with its
  // children directly beneath it, depth-first, then every other independent property. A child is named `↳ …` in its
  // def (one arrow at any depth), which `lint-property-order.ts` holds against the def's own part tree.
  const parents = propertyParents(plans);
  const parentOf = (p: FigmaPropertyPlan): string | undefined => { const q = parents.get(p.name); return q !== undefined && byName.has(q) ? q : undefined; };
  const kids = (name: string): FigmaPropertyPlan[] => ordered.filter((p) => parentOf(p) === name);
  const roots = ordered.filter((p) => parentOf(p) === undefined);
  const grouped: FigmaPropertyPlan[] = [];
  const emit = (p: FigmaPropertyPlan): void => { grouped.push(p); for (const k of kids(p.name)) emit(k); };
  const leadsAlone = (p: FigmaPropertyPlan): boolean => p.type === 'TEXT' && kids(p.name).length === 0;
  for (const r of roots) if (leadsAlone(r)) emit(r);
  for (const r of roots) if (kids(r.name).length > 0) emit(r);
  // A switch that shows a native SLOT is the last of them (#5577), so the slot, which Figma lists last, sits under it.
  const slotSwitches = new Set(plans.flatMap((p) => slotNodes(p.root)).map((n) => n.visibleProp));
  const rest = roots.filter((r) => !leadsAlone(r) && kids(r.name).length === 0);
  for (const r of rest) if (!slotSwitches.has(r.name)) emit(r);
  for (const r of rest) if (slotSwitches.has(r.name)) emit(r);
  // Slots last: Figma places a slot's property where its node creates it, so the order here is the read-back's.
  for (const p of all) if (p.type === 'SLOT') grouped.push(p);
  // The one switch a def puts at the top (#5577, `figmaProperties.panelFirst`).
  const lead = grouped.findIndex((p) => p.name === plans[0]?.panelFirst);
  if (lead > 0) grouped.unshift(...grouped.splice(lead, 1));
  // A right-to-left set lists its properties as the left-to-right set does (#5510, `AnatomyPlan.propertyOrder`).
  const order = plans[0]?.propertyOrder;
  if (!order) return grouped;
  const at = (p: FigmaPropertyPlan): number => { const i = order.indexOf(p.name); return i < 0 ? order.length : i; };
  return grouped.sort((a, b) => at(a) - at(b));
};

/** Every Figma text style a plan applies, or reads a size from (#5730). */
export const planTextStyles = (n: FigmaNodePlan): string[] =>
  [...(n.textStyle ? [n.textStyle] : []), ...(n.literalFont?.sizeStyle ? [n.literalFont.sizeStyle] : []), ...n.children.flatMap(planTextStyles)];

/** Every Figma effect style a plan applies. Its own walker, matching `planTextStyles` — see
 *  `FigmaNodePlan.effectStyle` for why the three namespaces stay apart. */
export const planEffectStyles = (n: FigmaNodePlan): string[] =>
  [...(n.effectStyle ? [n.effectStyle] : []), ...n.children.flatMap(planEffectStyles)];

/**
 * Cross-check a plan against what the engine actually EMITS. This is the gate that makes the
 * projection more than an assertion about itself: `emitted` is read out of
 * `out/figma/<brand>/*.json`, so a binding that resolves in the token tree but never reaches a
 * Figma collection is caught here rather than in a live file at paste time.
 *
 * Variables, text styles and effect styles are checked against SEPARATE sets on purpose — they are
 * three separate namespaces in Figma, and a single merged set would let one pass by matching
 * another of the same name (or, more likely, mask the fact that one of them was never emitted at
 * all). Note that the shadow styles emit under BOTH `shadow/*` and `shadow-dark/*`, so a merged
 * set would also make a light-mode-only name look satisfiable.
 */
export const planBindingErrors = (
  plan: AnatomyPlan,
  emitted: Set<string>,
  textStyles?: Set<string>,
  effectStyles?: Set<string>,
): string[] => [
  ...[...new Set(planBoundVars(plan.root))].filter((v) => !emitted.has(v)).map((v) => `bound variable '${v}' is not in the emitted Figma variables`),
  ...(textStyles ? [...new Set(planTextStyles(plan.root))].filter((s) => !textStyles.has(s)).map((s) => `text style '${s}' is not in the emitted Figma text styles`) : []),
  ...(effectStyles ? [...new Set(planEffectStyles(plan.root))].filter((s) => !effectStyles.has(s)).map((s) => `effect style '${s}' is not in the emitted Figma effect styles`) : []),
];

/**
 * The variant COORDINATE — `key=value, key=value`, and nothing else.
 *
 * `combineAsVariants` derives a set's axes from its members' names, so this is a wire format rather
 * than a label: `state=hover` in the name becomes a `state` property with `hover` among its values.
 *
 * **NO `button/` PREFIX, and this is load-bearing.** Figma does not strip a slash prefix before
 * parsing the axes — it makes the prefix part of the FIRST AXIS KEY. A set built from
 * `button/intent=primary, …` comes back with a property literally named **`button/intent`**, which no
 * amount of correct token binding fixes and which a designer sees in the properties panel. Measured
 * live, not read: the same two components renamed without the prefix derive a clean `intent`. So the
 * component's identity lives on the SET (`set.name = plan.component`), and its members carry only
 * their coordinate. The single-component path uses the same name for one reason — a lone component
 * pasted today may be combined tomorrow, and a name that only works before combining is a trap.
 *
 * Slot fill stays a BOOLEAN-ish axis (`leading=true`) because #326's asymmetric padding makes slot
 * presence a real variant rather than a toggle — #487 §4, and the reason a boolean property cannot
 * carry it.
 *
 * BUT ONLY FOR A COMPONENT THAT HAS THAT SLOT AS AN AXIS (#712). This used to write both coordinates
 * unconditionally, on the reasoning that a constant coordinate is harmless — every member carries the
 * same value, so it costs a name segment and no grid dimension. That reasoning holds for the LAYOUT
 * and fails for the NAME, because the name is what `combineAsVariants` reads: a coordinate in it
 * becomes a property in the designer's panel whether it varies or not. IconButton's icon is required,
 * so it declares no slot axes at all — and its set came back with two single-valued phantom
 * properties, a def declaring FOUR axes projecting a set carrying SIX. Caught by the axis-parity gate,
 * which is #487 §5's 189-vs-756 shape running in the other direction.
 */
export const planComponentName = (plan: AnatomyPlan): string =>
  [
    // EVERY DECLARED AXIS, IN THE DEF'S OWN ORDER (#795). These two lines used to be `intent` then
    // `appearance` by name — Button's declaration order transcribed into the writer — which is why a def
    // whose axis is called `tone` or `color` projected a coordinate the name did not carry: the plan held
    // `{tone:'error'}` and the name came back `""`, four members sharing it, `planSetLayout` refusing the
    // duplicate. Byte-identical for the four defs that already project (all declare intent/appearance/size).
    // A renamed axis (#2571) is written under its Figma display name: the member name is what Figma derives the panel from.
    ...plan.gridAxisOrder.flatMap((a) => (plan.coord[a] ? [`${plan.axisFigmaNames?.[a] ?? a}=${plan.coord[a]}`] : [])),
    // CONDITIONAL SINCE #795, and this half is what the issue's "both halves" meant. It used to be
    // unconditional, which is the writer's side of the same wall: even had the plan admitted a sizeless
    // def, every member would still have been named `size=undefined`. The def's `variantAxes` decides —
    // no `size` listed, no `size=` written. See `nestVariantMatch` for why this is not cosmetic: a
    // coordinate must account for EVERY axis in the member's name, so a stray `size=` is the difference
    // between Button's `{color:'default'}` resolving against a projected ring and matching nothing.
    ...(plan.size === undefined ? [] : [`size=${plan.size}`]),
    ...(plan.coord.state ? [`state=${plan.coord.state}`] : []),
    // THE SLOT AXIS'S FIGMA NAME (#1309/#1380). The member-name segment key IS the variant property
    // name Figma derives, so a decoupled `figmaName` (`leading icon`) is written HERE while the code axis
    // stays `leading`. `slotFigmaNames` defaults each to its code name, so a def with no display name is
    // byte-identical. Everything downstream that parses this name (`planSetLayout`'s axes, the payload's
    // `cellOf`) therefore sees the panel name — which is what keeps the switch, the cohort key and the
    // parity gate on one string.
    ...(plan.slotAxes.includes('leading') ? [`${plan.slotFigmaNames?.leading ?? 'leading'}=${plan.slots.leading}`] : []),
    ...(plan.slotAxes.includes('trailing') ? [`${plan.slotFigmaNames?.trailing ?? 'trailing'}=${plan.slots.trailing}`] : []),
  ].join(', ');

/**
 * VARIANT-SET INTEGRITY (#1355) — every projected member accounts for exactly the declared axes, at a
 * declared value, and the member COUNT equals the product of the declared axis cardinalities, less any
 * `excludeCoordinates`. Two independent statements (and a third for the exclusion) against the SAME
 * emitter, and neither derives its expectation FROM that emitter:
 *
 *   COUNT  `figmaVariantCount(def)` MULTIPLIES the declared cardinalities; the subject ENUMERATES them
 *          (`figmaAnatomySet` → `planComponentName`). A projector that emitted an extra, dropped or
 *          duplicated member — #1355's 433rd `trailing icon=ΩΩ` — diverges from the product, which a
 *          straight multiply cannot reproduce. This is #536 item 5's fix in the general: an expectation
 *          from the declaration, an actual from the emitter's real output, never one derived from the other.
 *   VALUE  every axis value in a member name is drawn from that axis's DECLARED value set (variant axes
 *          from `variants`, the state axis from its `values`, a slot axis from `{true,false}`). This is
 *          the arm the count alone cannot cover: a garbage value that REPLACES a legitimate one keeps the
 *          count at 432 while `trailing icon=ΩΩ` sits in the set, and only a domain check sees it. `ΩΩ` is
 *          Figma's placeholder for an empty/collided variant value, so it is the literal shape #1355 named.
 *   EXCLUDED  no member sits at a coordinate `excludeCoordinates` removes (2026-09-28). The count arm
 *          already covers a filter that stopped applying, because `figmaVariantCount` subtracts the
 *          exclusion by inclusion–exclusion rather than by calling the projector's predicate; this arm
 *          names WHICH member is wrong, and holds where an extra member and a dropped one cancel out.
 *
 * `lint-component-surface.ts` pins each member count against a COMMITTED baseline, so a *persistent*
 * out-of-product count is simply recorded and never flagged — the baseline has no independent notion of
 * what the count SHOULD be. That is the gap this closes (docs/34: the two sides must be independent, and a
 * snapshot of the subject is not an independent oracle).
 *
 * SPLIT so the detector is testable on a KNOWN-BAD input without mutating the projector (docs/34 — a
 * detector a green corpus never exercises adversarially proves nothing): `variantNameErrors` checks a
 * GIVEN list of member names, and `variantSetErrors` feeds it the real projection. The self-check in
 * `test.ts` hands `variantNameErrors` the exact #1355 bogus member and asserts BOTH arms fire by name.
 */
export const variantNameErrors = (def: ComponentDef, memberNames: string[]): string[] => {
  const fp = def.figmaProperties;
  if (!fp) return [];
  const errs: string[] = [];

  // COUNT — independent product vs the given member set.
  const expected = figmaVariantCount(def);
  if (memberNames.length !== expected)
    errs.push(`${def.id}: ${memberNames.length} member(s), but the declared axes multiply to ${expected} — an out-of-product member set (an extra, dropped or duplicated coordinate)`);

  // VALUE — the declared domain per axis KEY, transcribed from the declaration (not from a member).
  const domain: Record<string, Set<string>> = {};
  for (const a of fp.variantAxes ?? []) domain[variantAxisFigmaName(fp, a)] = new Set((variantsOf(def)[a] ?? []).map(String));
  if (fp.stateAxis) domain[fp.stateAxis.name] = new Set(fp.stateAxis.values);
  for (const s of fp.slotAxes ?? []) domain[slotAxisFigmaName(s)] = new Set(['true', 'false']);
  const declared = new Set(figmaAxisNames(def));

  const seen = new Set<string>();
  for (const name of memberNames) {
    if (seen.has(name)) errs.push(`${def.id}: duplicate member coordinate '${name}'`);
    seen.add(name);
    // A pair with no `=` has no value: it reads as `undefined`, outside every domain, as it always has.
    const coord: Record<string, string | undefined> = {};
    // A def with no declared axes at all (#5436, Scrim) projects one member with an empty coordinate: no pair to
    // read. An empty name on a def that declares axes still splits to one pair with no key, and fails below.
    for (const kv of name === '' && declared.size === 0 ? [] : name.split(', ')) {
      const [k = '', v] = kv.split('=');
      coord[k] = v;
      const dom = domain[k];
      if (!declared.has(k)) errs.push(`${def.id}: member '${name}' carries undeclared axis '${k}'`);
      else if (!dom) errs.push(`${def.id}: axis '${k}' in member '${name}' is declared but has no declared value domain — the domain and the declared names are keyed differently`);
      else if (v === undefined || !dom.has(v)) errs.push(`${def.id}: axis '${k}=${v}' in member '${name}' is outside its declared values {${[...dom].join(', ')}}`);
    }
    // EXCLUDED — a member at a coordinate `excludeCoordinates` removes (2026-09-28). Matched here from the
    // member NAME against the entries, with its own one-line matcher rather than `isExcludedCoordinate`,
    // so a projector whose filter stopped applying is caught even where the count happens to agree.
    // The name carries the Figma property names, and an entry the code ones, so each axis is read by its Figma name.
    if ((fp.excludeCoordinates ?? []).some((entry) => Object.entries(entry).every(([a, vs]) => { const slot = (fp.slotAxes ?? []).find((x) => x.name === a); const c = coord[slot ? slotAxisFigmaName(slot) : variantAxisFigmaName(fp, a)]; return c !== undefined && vs.includes(c); })))
      errs.push(`${def.id}: member '${name}' sits at a coordinate figmaProperties.excludeCoordinates removes`);
  }
  return errs;
};

/** The #1355 integrity check over a def's REAL default projection — empty iff the set is exactly the
 *  product of its declared axes with only declared values. Projecting defs only; others project no set. */
export const variantSetErrors = (def: ComponentDef): string[] =>
  def.figmaProperties ? variantNameErrors(def, figmaAnatomySet(def).map(planComponentName)) : [];

/**
 * FNV-1a, 32 bits, twice — forward and over the reversed string (#827). Hand-written because the engine
 * is dependency-free and this runs inside the Figma sandbox, where `node:crypto` does not exist and the
 * `plugin-no-node-builtins` gate would refuse the import anyway.
 *
 * TWO PASSES rather than one, and the reason is the failure mode: a stamp collision reports a stale
 * member as correct, which is precisely the defect #827 exists to fix. One 32-bit pass would give ~2^-32
 * per real change — small, and the wrong direction to economize in for eight bytes. Reversed rather than
 * a second offset basis, because two FNV runs over the same byte order share most of their avalanche and
 * would not independently notice a transposition.
 */
const fnv1a32 = (s: string, reverse: boolean): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(reverse ? s.length - 1 - i : i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

const hex8 = (n: number): string => n.toString(16).padStart(8, '0');

/**
 * WHAT ONE MEMBER'S PLAN HASHES TO (#827) — 16 hex characters that move when anything the executor
 * would write moves, and stay put otherwise.
 *
 * WHY THIS IS THE RIGHT SUBJECT. `write-components.ts` decides whether a member already exists **by
 * name** and skips it, so a name match is treated as proof the member is correct. It cannot be: a
 * member built by an older engine has the same name and different geometry. The stamp gives the skip
 * branch something to compare that is not the name.
 *
 * OVER THE WHOLE PLAN, deliberately, rather than over the properties the executor is known to write.
 * A hand-picked field list is a second statement of what the executor writes, and the two would drift
 * the first time a property is added — the drift being silent and in the unsafe direction, since the
 * new property would be written and never stamped. Hashing everything is OVER-sensitive: a plan field
 * no executor reads still moves the stamp, and the cost is a member reported stale that would have
 * rendered identically. That is the safe direction, and it is the whole argument for the choice.
 *
 * WHAT IT DOES NOT COVER, stated because the boundary is invisible from the call site. `figmaAnatomySet`
 * takes a `ComponentDef` and no theme, so this is a pure function of the DEFINITION: it does not move
 * when the brand's values move. It does not need to — brand values reach a member through variable
 * bindings, and a binding re-themes because the binding is what was written. What it also cannot see is
 * a change that lives only in the executor: 7 of the 22 commits touching this component pipeline since
 * 2026-07-01 changed `write-components.ts` alone and moved no plan bytes. `write-components.ts`'s own
 * `memberStamp` pairs this hash with `ENGINE_VERSION` and, since #2265, the executor's hand-bumped
 * revision (#1098), which is what sees those changes (see that function's header for the full account).
 */
export const planStamp = (plan: AnatomyPlan): string => {
  const json = JSON.stringify(plan);
  return `${hex8(fnv1a32(json, false))}${hex8(fnv1a32(json, true))}`;
};

/**
 * WHAT A MISSING NEST TARGET ACTUALLY IS, in the message the designer reads (#681).
 *
 * The live 648-variant build reported 108 identical misses — every `state=focus-visible` member — saying
 * `focus-ring` was "not in this file; publish the shared component first". It WAS in the file, as a
 * component SET. `findAllWithCriteria({types:['COMPONENT']})` matches `ComponentNode` and never
 * `ComponentSetNode`, so the set's own name never entered the lookup while its CHILDREN were there under
 * their variant coordinates. Three distinct file states and a genuinely absent node all produced one
 * string, and the one piece of advice it gave was wrong for three of the four.
 *
 * WHAT CHANGED WHEN THE SET BECAME RESOLVABLE (#681's policy, 2026-08-12). A `COMPONENT_SET` is no
 * longer a dead end: a part declaring `nesting: nest-fixed` names a coordinate, and the executors nest
 * the member carrying it. So the `COMPONENT_SET` row below is no longer "this writer cannot read a set"
 * — it is now reached ONLY when the def named no coordinate for it, and its advice says so. The row that
 * used to be the 108-miss case is now a diagnosis of the DEF rather than of the file, which is why its
 * wording moved even though its `found` key did not.
 *
 * DIAGNOSIS ONLY REMAINS THE BOUNDARY for everything the def did not choose. What the executors resolve
 * is the coordinate a def states; what they still refuse to do is pick one for it. A message that
 * guessed would be worse than one that explains, because a wrong ring that builds looks like success.
 *
 * SHARED BY BOTH EXECUTORS, and it has to be a function rather than a constant because the paste path is
 * an emitted STRING that cannot import: the plugin calls this directly, and `PAYLOAD_BUILD` interpolates
 * its output for each case at emit time. That is the only way the two call sites cannot drift in wording
 * — which they would, being 500 lines and one language boundary apart.
 */
/** The paste path bakes `nestMissAdvice` at EMIT time, before any node's `nestTarget` is known, so it
 *  cannot pass the name at a call site the way `write-components.ts` does. The ABSENT advice carries this
 *  sentinel where the name goes, and the payload replaces it with the runtime `nestTarget` — so ONE wording
 *  reaches both executors and the name is self-contained in the advice itself (not borrowed from the miss
 *  prefix, which a concatenated render puts next to a NEIGHBOUR's target — the #1262 review finding). */
export const NEST_TARGET_SLOT = '__NEST_TARGET__';

/** #1796 — TWO OR MORE PLAIN COMPONENTS under a nominated name: the AMBIGUOUS row of both `nestMissAdvice` and
 *  `swapMissAdvice`, one sentence for both. A name-keyed lookup kept whichever the search returned last, so the build
 *  nested or swapped in one of them and reported success; refused instead, as #1781 refuses two SETS under one name,
 *  because nothing but document order could choose. It names no target: the miss prefix carries it (`.nestTarget ->
 *  <name>`, `.swapTarget -> <name>`), as the nest path's COMPONENT_SET row does, and that keeps the paste payload's copy
 *  one constant with no runtime substitution — it ships in every chunk's shell, where #1798 holds the bytes. */
export const AMBIGUOUS_COMPONENT = 'found more than one COMPONENT of that name; neither is used. Rename or remove one, then rebuild';

/** A Figma variable mode, by the names a person sees: a right-to-left set's `script` / `arabic` (#5510). Both executors
 *  measure in it and leave the finished set in it. */
export type ScriptModeRef = { collection: string; mode: string };
/** The one miss for a file without that mode, worded once for both executors. DRAFT. */
export const scriptModeMiss = (at: ScriptModeRef): string =>
  `${at.collection}.${at.mode} -> NOT IN THIS FILE (measured and shown in the file's own type; apply the theme with this script on, then rebuild)`;

export const nestMissAdvice = (found: 'COMPONENT_SET' | 'INSTANCE' | 'OTHER' | 'ABSENT' | 'AMBIGUOUS', target?: string): string => {
  switch (found) {
    case 'AMBIGUOUS':
      // #1796 — two or more plain components under the exact name the def nests: see `AMBIGUOUS_COMPONENT`.
      return AMBIGUOUS_COMPONENT;
    case 'COMPONENT_SET':
      // WAS the 108-miss case; now the case where the file holds a set and the DEF did not say which
      // member to nest — i.e. a part declaring `nest-exposed`, whose coordinate is the consumer's to
      // drive and which needs an exposed nested property this write does not yet create (#681 defers
      // exposure pending the property-count measurement). A `nest-fixed` part never reaches this row,
      // because its coordinate is resolved against the set; if the coordinate matches nothing it gets
      // `nestVariantMissAdvice` instead, which is a different sentence about a different mistake.
      return 'found a COMPONENT_SET of that name and the def names no variant for it; nothing built — an exposed nest needs a nested property this write does not create yet, so declare nest-fixed with a coordinate, or publish one variant as its own component';
    case 'INSTANCE':
      // Called out separately because duplicating a variant out of a set is the obvious workaround for
      // the case above, and it lands here — where the old message said "not in this file" of a node the
      // designer had just made.
      return 'found an INSTANCE of that name, not a component; nothing built — nest the main component instead of a copy of it';
    case 'OTHER':
      return 'found a node of that name that is not a component; nothing built — rename it, or publish the component under this name';
    case 'ABSENT':
      // #1226 PR-A: this is the failure a designer hits building composed components one at a time — the
      // consumer is built before its nested target exists (`main.ts` builds one def per run). The advice
      // NAMES the target it wants built (`target`, or `NEST_TARGET_SLOT` when the paste path bakes this
      // before the runtime name is known), turning the bare "not in this file" into a build-order action.
      // The name is composed INTO the advice rather than left to the miss prefix (`… .nestTarget -> <name>`):
      // misses render concatenated (`main.ts` `join('; ')`), where "just above" pointed at a NEIGHBOUR's
      // target — the #1262 review finding. Was "publish the shared component first" — the focus-ring framing.
      return `not in this file — build ${target ?? NEST_TARGET_SLOT} FIRST (it is nested here, and the plugin builds one component per run), then rebuild this one`;
  }
};

/**
 * THE FIFTH MISS (#681): the named set is in the file and resolvable, the def named a coordinate, and
 * no member carries it.
 *
 * A DISTINCT FILE STATE from the four `nestMissAdvice` covers, and the reason it needs its own sentence
 * is that it is the only one of the five that is a defect in the DEF rather than in the file. The other
 * four all say "what you have is not what this needs"; this one says "what this def asks for does not
 * exist here", and the remedy is the opposite direction — edit the def, or add the variant.
 *
 * It is also the one that arrives silently. The four above are reached by a lookup returning nothing,
 * which is loud. This is reached by a lookup returning a SET FULL OF VALID MEMBERS, none of them the
 * requested one — and the tempting behavior at that point is to nest the set's first child, which is
 * `#656` exactly (`nesting`'s own reason for existing) and would look like success. So: nothing built,
 * and the message lists what IS there.
 *
 * NAMES THE COORDINATE AND THE MEMBERS, both, because either alone is unactionable. The coordinate
 * alone ("no member matches color=inverse") does not say what to write instead; the member list alone
 * does not say what was asked for, and a designer reading a list of four valid ring variants has no way
 * to tell which axis the def got wrong. A rename in the file and a typo in the def produce the same
 * lookup failure and different fixes.
 *
 * It covers TWO mistakes in one sentence — a coordinate that matches nothing, and one that matches more
 * than one member because it under-specifies the set's axes. Deliberately not split: both are "the def's
 * coordinate does not identify a member of this set", both are fixed by editing the same line, and the
 * member list is what distinguishes them on sight (a `{color:'default'}` against `color=default, size=md`
 * and `color=default, size=lg` shows its own missing axis).
 *
 * `wanted` is rendered in FIGMA'S OWN `axis=value` spelling rather than as JSON, so it can be compared
 * character-for-character against the member names printed beside it. That is the whole point of
 * printing them together: the difference is meant to be visible without translation.
 *
 * Shared by both executors for the same reason `nestMissAdvice` is — the paste path interpolates it at
 * emit time and cannot import. Unlike that one it takes RUNTIME arguments, so the payload cannot bake
 * the string: it interpolates this function's SOURCE and calls it in the file. Which is why this is
 * written as a self-contained expression with no closure over anything in this module (see
 * `nestVariantMissAdviceSrc`).
 *
 * NO TEMPLATE LITERAL IN THE BODY, and that is a constraint of shipping the source rather than a style
 * choice. `stripPayloadComments` deletes any line whose first non-space characters are `//`, which is
 * safe only while no payload contains a multi-line template literal — a `//` line inside one would be
 * data. `test.ts` asserts that precondition by refusing a backtick ANYWHERE in the emitted payload, so
 * the one-line interpolation this first used to spell an `axis=value` pair tripped it — a helper with no
 * multi-line literal in it, failing a check about multi-line literals. Written with `+` concatenation
 * instead, rather than teaching the gate to tell the two apart: a whole-payload backtick ban is blunt,
 * cheap and impossible to satisfy by accident, and the lexer that would distinguish a safe backtick from
 * an unsafe one is the exact thing that gate says to write BEFORE anything relies on the distinction.
 * A helper shipped as source inherits its host's constraints — that is the price of one definition.
 */
export const nestVariantMissAdvice = (wanted: Record<string, string>, members: readonly string[]): string =>
  'found a COMPONENT_SET of that name, and no member matching '
  + Object.entries(wanted).map(([k, v]) => k + '=' + v).join(', ')
  + '; nothing built — the def asks for a variant this set does not have. Members: '
  + (members.length ? members.join(' | ') : '(none)')
  + '. Fix the coordinate in the def, or add the variant to the set — nothing is nested by guess, because a valid wrong ring looks like a success';

/**
 * `nestVariantMissAdvice` AS SOURCE, for the paste payload to call in the file.
 *
 * The four fixed sentences are interpolated as pre-computed STRINGS (`JSON.stringify(nestMissAdvice(…))`)
 * because they take no arguments. This one does, so there is nothing to pre-compute — the coordinate and
 * the member list are only known in the live file. Shipping the source and calling it there is what keeps
 * ONE definition of the wording across two executors, which is the property #710 established and the
 * whole reason `nestMissAdvice` is a function.
 *
 * `Function.prototype.toString` rather than a hand-copied string literal, deliberately: a copy is a
 * second definition, and the two would drift exactly as the original two call sites did. The cost is
 * that this function must be a pure expression closing over NOTHING in this module — no imports, no
 * module constants, no helpers — because the payload has none of them. Asserted by the gate rather than
 * remembered: a body that references anything out of scope throws at paste time and nowhere earlier.
 */
export const nestVariantMissAdviceSrc = (): string => nestVariantMissAdvice.toString();

/**
 * WHICH MEMBER OF A SET A `nest-fixed` COORDINATE IDENTIFIES, or `null` (#681).
 *
 * Compares AXIS BY AXIS against each member's parsed name, never by string equality against a
 * reassembled name: Figma writes the axes in its own order, so `color=default, size=md` and
 * `size=md, color=default` are the same member and only one of them equals a def-built string. That
 * comparison would fail on a set whose axis order is not the order the def happens to list, and it
 * would fail INVISIBLY — as the fifth miss, which is a message about a def that is actually correct.
 *
 * RETURNS null WHEN MORE THAN ONE MEMBER MATCHES, not the first of them. A partial coordinate against a
 * multi-axis set is the shape that arrives by accident (`{color:'default'}` on color×size), and every
 * rule for choosing among the matches reduces to creation order — `#656`, one layer in from where
 * `nesting` was added to stop it. So an ambiguous coordinate is refused exactly like a wrong one, and
 * the caller's message lists the members, which is what makes the missing axis visible.
 *
 * A member name Figma cannot parse as coordinates (no `=`) contributes an empty coordinate set and so
 * matches nothing — the honest answer for a member somebody renamed by hand.
 *
 * SHARED BY BOTH EXECUTORS as SOURCE (`nestVariantMatchSrc`), same mechanism and same constraint as
 * `nestVariantMissAdvice`: a pure expression closing over nothing in this module, because the payload
 * has none of this module.
 */
// #1182: `hits[0]!`: read only when `hits.length === 1`. Type-only, so the source this ships as is unchanged, and no helper is called: it closes over nothing.
export const nestVariantMatch = (wanted: Record<string, string>, members: readonly string[]): string | null => {
  const hits = members.filter((m) => {
    const coord: Record<string, string> = {};
    for (const kv of m.split(', ')) { const i = kv.indexOf('='); if (i > 0) coord[kv.slice(0, i)] = kv.slice(i + 1); }
    const keys = Object.keys(coord);
    // EVERY axis of the member accounted for, not merely every axis the def named. `keys.length` is the
    // ambiguity guard stated positively: a coordinate naming fewer axes than the member has cannot
    // identify it, so the two lengths must agree before the values are compared at all.
    return keys.length === Object.keys(wanted).length && keys.every((k) => coord[k] === wanted[k]);
  });
  return hits.length === 1 ? hits[0]! : null;
};

/** `nestVariantMatch` as source, for the paste payload. See `nestVariantMissAdviceSrc` for why a
 *  hand-copied literal is not an option here. */
export const nestVariantMatchSrc = (): string => nestVariantMatch.toString();

/**
 * WHICH COMPONENT A `nest-fixed` / `nest-exposed` PART INSTANTIATES, when its target is a SET (#1781).
 *
 * THE MEMBER COMES OUT OF THE NAMED SET'S OWN CHILDREN, and nowhere else. Both executors used to take the
 * member NAME `nestVariantMatch` returned (`size=small`, `selection=unchecked, size=small, state=rest`) and
 * look it up again in the document-wide COMPONENT map. A set's members are named by coordinate alone, so
 * that map holds every set's `size=small` under one key and keeps whichever the search returned last. The
 * set was found correctly and then thrown away: `checkbox-group` nested `switch-row/size=small`, `radio-group`
 * nested `__old__radio-group/size=large`, and `checkbox-row` nested `radio-control`, which carries exactly
 * the member names `checkbox-control` does. Every one of those built and reported success, because a member
 * of the wrong set is still a valid component with the right name.
 *
 * THE SET IS FOUND BY EXACT NAME, never by containment or prefix. A set renamed aside (`__old__checkbox-row`)
 * is a different set, and a rename is exactly how a stale copy is kept alive during a rebuild. TWO sets under
 * the exact name are AMBIGUOUS and are refused: there is no property that says which one the def means, and
 * every rule for choosing (first found, last found) is document order, the #656 shape one level up.
 *
 * RETURNS `null` when no set carries the name (the caller's four-way `nestMissAdvice` diagnosis takes over),
 * `{ member }` on a resolution, and `{ miss }` otherwise — the miss WITHOUT the part name, which each caller
 * prefixes. One function decides AND words the outcome for both executors, so they cannot drift in either.
 *
 * SHIPPED AS SOURCE to the paste payload (`resolveNestMemberSrc`), so it closes over nothing in this module:
 * `match` and `unmatched` are `nestVariantMatch` and `nestVariantMissAdvice`, passed in, because a free
 * reference to a module binding reads a name the bundler is free to rename. Same constraints as
 * `nestVariantMissAdvice`: no template literal, no `?.`, no `??`. And written for bytes, because every byte
 * of it ships in every paste chunk's shell (see `SET_CHUNK_BYTES`).
 */
// #1182: `named[0]!`: read only past the `!named.length` return. Type-only, so the source this ships as is unchanged, and no helper is called: it closes over nothing.
export const resolveNestMember = <C extends { name?: string; type?: string; createInstance?: unknown }>(
  sets: readonly { name?: string; children?: readonly C[] }[],
  target: string,
  wanted: Record<string, string>,
  match: (wanted: Record<string, string>, members: readonly string[]) => string | null,
  unmatched: (wanted: Record<string, string>, members: readonly string[]) => string,
): { member: C; miss?: undefined } | { miss: string } | null => {
  const named = sets.filter((s) => s.name === target);
  if (!named.length) return null;
  if (named.length > 1) return { miss: '.nestTarget -> ' + target + ' (found ' + named.length + ' COMPONENT_SETs named ' + target + '; nothing built — a nest resolves only inside the one set its def names. Rename or remove the stale copy, then rebuild)' };
  const kids = named[0]!.children || [];
  const members = kids.map((c) => c.name || '');
  const hit = match(wanted, members);
  const member = hit ? kids.filter((c) => c.name === hit)[0] : undefined;
  if (member && member.type === 'COMPONENT' && member.createInstance) return { member };
  return { miss: '.nestVariant -> ' + target + ' (' + (hit ? 'matched member ' + hit + ' of ' + target + ' is not a component; nothing built' : unmatched(wanted, members)) + ')' };
};

/** Does this copy take its proportion from the component it is a copy of (#6882)? A nested instance whose size the plan leaves
 *  to it on one side at least. The executors release every other node's lock, because a locked node keeps only the last of two
 *  dimension bindings; doing it here too left Card row's Images 540 tall at every width. Not a ring or a layer that fills both
 *  ways, whose parent sets both sides, nor `aspectLock`, which writes a lock of its own. */
export const keepsMainsLock = (n: FigmaNodePlan): boolean =>
  n.type === 'NESTED_INSTANCE' && !n.aspectLock && !n.absoluteInset && !n.bound.width && !n.bound.height && !(n.layoutGrow && n.layoutAlign);
/** Is it a copy of a component whose own box is locked in some variant? Read from the registry, so a paste carries the rule only
 *  where it can matter: every byte of the build ships in every chunk (#1809), and Banner's is held to a size (#2884). */
export const nestsALock = (n: FigmaNodePlan): boolean => {
  const a = keepsMainsLock(n) ? componentDefs.find((x) => x.id === n.nestTarget)?.anatomy : undefined, root = a?.parts[a.root];
  return !!root?.aspectRatio || !!(root?.builtSize as { lock?: unknown } | undefined)?.lock;
};
/** `keepsMainsLock` as source, for the paste payload. */
export const keepsMainsLockSrc = (): string => keepsMainsLock.toString();

/** `resolveNestMember` as source, for the paste payload. See `nestVariantMissAdviceSrc` for why. */
export const resolveNestMemberSrc = (): string => resolveNestMember.toString();

/**
 * WRITE A NESTED INSTANCE'S OVERRIDES, AND READ EACH ONE BACK (#2645). Both executors call this on the instance
 * they just created or, on Update, kept in place, so the two cannot drift in what they write or how they say it.
 *
 * THE KEY IS THE FILE'S. Figma suffixes a TEXT, INSTANCE_SWAP or BOOLEAN property with `#` and an id `addComponentProperty`
 * minted (`number#12:3`), and `setProperties` takes only that full key. So each override finds, on the instance's own
 * `componentProperties`, the ONE key whose name before `#` is the plan's `property` and whose type is the plan's
 * `type`. None, or more than one, is a miss and nothing is written: guessing between two same-named properties is
 * creation order deciding (#656).
 *
 * A SWAP'S VALUE IS A NODE ID. The plan names the component (`icon/close`); `idOf` resolves it in the file, and an
 * unresolvable name is a miss. A value the instance already holds is not written again, so a second run, or an
 * Update over an instance that already shows it, writes nothing.
 *
 * ONE `setProperties` PER OVERRIDE and each read back, for the two reasons this file reads everything back: a refusal
 * costs one override rather than the member, and a write the host accepts is not proof it kept it.
 *
 * Returns the misses WITHOUT the part name, which each caller prefixes. SHIPPED AS SOURCE to the paste payload
 * (`applyNestOverridesSrc`): it closes over nothing, and uses no template literal, no `?.`, no `??`.
 */
// #1182: `props[k]!`: `k` is one of `Object.keys(props)`; `keys[0]!`: read only when `keys.length === 1`. Type-only, so the source this ships as is unchanged, and no helper is called: it closes over nothing.
export const applyNestOverrides = (
  inst: { componentProperties?: unknown; setProperties?: (props: Record<string, string | boolean>) => void },
  overrides: readonly NestOverride[],
  idOf: (component: string) => string | null,
  /** #3828: the words for a swap value two or more plain components hold, so neither is picked by document order (the
   *  #1796 policy). Null for a name held once or not at all; absent, no name reads ambiguous. */
  ambiguous?: (component: string) => string | null,
): string[] => {
  const out: string[] = [];
  for (const o of overrides) {
    // Read inline, never through a named helper: the bundler wraps a named inner function in a `__name` call, which
    // does not exist where this source is shipped.
    let props: Record<string, { type?: string; value?: unknown }> = {};
    try { props = (inst.componentProperties || {}) as Record<string, { type?: string; value?: unknown }>; } catch (e) { props = {}; }
    const keys = Object.keys(props).filter((k) => k.split('#')[0] === o.property && props[k]!.type === o.type);
    const head = '.nestOverrides -> ' + o.property + ' ';
    if (keys.length !== 1) {
      out.push(head + '(' + (keys.length ? keys.length + ' ' + o.type + ' properties' : 'no ' + o.type + ' property') + ' of that name on the nested instance; it keeps its default)');
      continue;
    }
    let want: string | boolean = o.value;
    if (o.type === 'INSTANCE_SWAP') {
      const amb = ambiguous ? ambiguous(o.value) : null;
      if (amb) { out.push(head + '(' + o.value + ': ' + amb + '; the nested instance keeps its default)'); continue; }
      const id = idOf(o.value);
      if (!id) { out.push(head + '(' + o.value + ' is not a component in this file; the nested instance keeps its default)'); continue; }
      want = id;
    }
    if (props[keys[0]!]!.value === want) continue;
    const w: Record<string, string | boolean> = {};
    w[keys[0]!] = want;
    try { (inst.setProperties as (props: Record<string, string | boolean>) => void)(w); } catch (e) {
      out.push(head + 'REFUSED (' + (e && (e as Error).message ? (e as Error).message : String(e)) + ')');
      continue;
    }
    let got: { value?: unknown } | undefined;
    try { got = ((inst.componentProperties || {}) as Record<string, { value?: unknown }>)[keys[0]!]; } catch (e) { got = undefined; }
    if (!got || got.value !== want) out.push(head + 'DISCARDED (set ' + JSON.stringify(want) + ', reads ' + JSON.stringify(got ? got.value : null) + ')');
  }
  return out;
};

/** `applyNestOverrides` as source, for the paste payload. See `nestVariantMissAdviceSrc` for why. */
export const applyNestOverridesSrc = (): string => applyNestOverrides.toString();

/**
 * THE OVERRIDES ONE LEVEL FURTHER DOWN (#2781), each on the one instance named its `part` inside, by `write`, which is
 * `applyNestOverrides`. None of that name, or more than one, is a miss and nothing is written. The caller gives
 * `applyNestOverrides` the rest. Its own function, so only a payload that has one ships it, and shipped as source by the same rules.
 */
export const applyInnerOverrides = (
  inst: { findAll?: (f: (x: { type?: unknown; name?: unknown }) => boolean) => unknown[] },
  overrides: readonly NestOverride[],
  write: typeof applyNestOverrides,
): string[] => {
  const out: string[] = [];
  for (const o of overrides as readonly { property: string; type: 'TEXT'; value: string; part?: string }[]) {
    if (!o.part) continue;
    const all = inst.findAll ? inst.findAll((x) => x.type === 'INSTANCE' && x.name === o.part) : [];
    if (all.length !== 1) { out.push('.nestOverrides -> ' + o.part + '/' + o.property + ' (' + all.length + ' instances named ' + o.part + ' inside, not one; it keeps its default)'); continue; }
    for (const m of write(all[0] as Parameters<typeof applyNestOverrides>[0], [o], () => null)) out.push(m.replace('-> ', '-> ' + o.part + '/'));
  }
  return out;
};

/** `applyInnerOverrides` as source, for the paste payload. */
export const applyInnerOverridesSrc = (): string => applyInnerOverrides.toString();

/**
 * WRITE A HOST'S ITEM PREFERENCES onto the nested instance it just made (#2661, owner decision Q418). Both executors call
 * this, so the plugin and the paste payload cannot drift in what they swap or how they say it.
 *
 * `resolve(prefer, variant)` is each executor's own `resolveNestMember` over its component sets: `null` when the file has
 * no set of that name (the item keeps its owner, SILENTLY: the preference is never a requirement), `{ member }` to swap
 * to, or `{ miss }` for a set that exists and cannot yield the member (two sets, or no member at the coordinate), which is
 * named once and leaves the item as it is.
 *
 * The item is found by its layer NAME among the instance's descendants and must be exactly one INSTANCE: none, or more
 * than one, is a miss and nothing is swapped (guessing between two is creation order deciding, #656). `swapComponent`
 * keeps the item's own overrides where the new main has the same properties, which `nestPreferOf` guarantees for the
 * text and swap properties a def sets.
 *
 * Returns the misses WITHOUT the part name, which each caller prefixes. SHIPPED AS SOURCE to the paste payload
 * (`applyNestItemPrefersSrc`): it closes over nothing, and uses no template literal, no `?.`, no `??`.
 */
// #1182: `it[0]!`: read only when `it.length === 1`. Type-only, so the source this ships as is unchanged, and no helper is called: it closes over nothing.
export const applyNestItemPrefers = (
  inst: { findAll: (pred: (n: { name?: string; type?: string }) => boolean) => { swapComponent: (c: unknown) => void }[] },
  prefs: readonly NestItemPrefer[],
  resolve: (prefer: string, variant: Record<string, string>) => { member?: unknown; miss?: string } | null,
): string[] => {
  const out: string[] = [];
  for (const o of prefs) {
    const r = resolve(o.prefer, o.variant);
    if (!r) continue;
    const h = '.nestItemPrefer -> ' + o.item + ' prefers ' + o.prefer + ' (';
    if (r.miss !== undefined) { out.push(h + 'in this file, but it did not resolve: ' + r.miss.slice(1) + '; it keeps its default)'); continue; }
    const it = inst.findAll((x) => x.name === o.item && x.type === 'INSTANCE');
    if (it.length !== 1) { out.push(h + it.length + ' instances of that name in the nested instance; it keeps its default)'); continue; }
    try { it[0]!.swapComponent(r.member); } catch (e) { out.push(h + 'REFUSED: ' + (e as Error).message + ')'); }
  }
  return out;
};

/** `applyNestItemPrefers` as source, for the paste payload. See `nestVariantMissAdviceSrc` for why. */
export const applyNestItemPrefersSrc = (): string => applyNestItemPrefers.toString();

/**
 * WHAT A MISSING SWAP TARGET ACTUALLY IS, in the message the designer reads (#1212 residue, #1280 PR-C,
 * #1288).
 *
 * The swap path had the defect `nestMissAdvice` was written to fix, one node type over, and it had it for
 * longer. Both swap consumers reported a bare NAME and no diagnosis: `leadingVisual.swapTarget ->
 * placeholder` from the node loop, and `property leadingVisual -> swap target placeholder (not
 * found; property not created)` from the property loop. Neither said what the file held under that name,
 * neither said what to do, and the second one's parenthesis — "not found" — is the same claim
 * `nestMissAdvice` retired for the nest path, wrong for three of the four file states it covers.
 *
 * THE SYMPTOM THAT MADE THIS WORTH FIXING was unreadable to the owner for exactly that reason: a button
 * built with no icon and reported a miss that named a component and nothing else, so "the icon slot is
 * empty" and "the icon slot is not swappable" were indistinguishable in the report. They are two different
 * failures on two different lines, and they now say which they are.
 *
 * FOUR CASES, the same four as the nest path, because the file states are a property of Figma rather than
 * of what a plan wanted from them: nothing of that name, a COMPONENT_SET, an INSTANCE, or a node of some
 * other type. The lookup that fails is `findAllWithCriteria({types:['COMPONENT']})`, which matches
 * `ComponentNode` and never `ComponentSetNode`, so a second name-based search on the failure path only is
 * what lets the message name what is there — the #681 mechanism, reused.
 *
 * THE COMPONENT_SET ROW IS THE ONE A DESIGNER ACTUALLY HITS once icons are wired, and it is why this
 * exists rather than being a tidier version of the same non-advice. A swap target must be ONE component:
 * an `INSTANCE_SWAP` default is a single node id (Figma refuses the component key, `''` and `null` alike).
 * A designer's own icon library is very often a set — so the honest reading of "not found" in that state is
 * not "publish it": the designer HAS published it, and the file holds exactly what they built. What is
 * missing is a nomination of one member, and no message said so.
 *
 * EACH SENTENCE NAMES ITS OWN TARGET, and that is a correctness constraint rather than a wording
 * preference. Misses render concatenated — `main.ts` joins them with `'; '` — so advice that locates its
 * subject by POSITION ("the component named just above") binds to whichever miss happens to precede it,
 * which is a NEIGHBOUR's target whenever a plan nominates more than one. That is the #1262 review finding
 * on the nest path, verbatim, and it is reachable here in a way it is not there: a def can carry a leading
 * and a trailing slot with different targets, so the two misses sit adjacent with different subjects.
 * `target` is composed INTO the string for that reason, and the harness asserts the binding by comparing
 * each miss's advice against its own prefix rather than against a fixed name.
 *
 * SHARED BY BOTH EXECUTORS, which is what #1288 closed and the reason this lives here rather than in
 * `write-components.ts` where PR-C first wrote it. `nestMissAdvice` sits in this file precisely so the
 * plugin and the emitted payload cannot drift in wording, and the paste path has both of these swap sites
 * too (`PAYLOAD_BUILD`'s `INSTANCE_SWAP` branch and `PAYLOAD_DECLARE_PROPS`'s property loop). PR-C
 * enriched the plugin's messages only, so for one release a designer reading a paste report and a designer
 * reading a plugin report were told different things about the same file state.
 *
 * THE EMIT-TIME PREMISE #1288 WAS FILED ON IS FALSE, and saying so is the whole design note. The issue —
 * and 0.49.0's changelog entry — held that the paste path "composes its advice at EMIT time and has no
 * `root.findAll` to read the file state from", which would have capped it at one generic sentence. What is
 * fixed at emit time is only WHICH FOUR STRINGS the payload carries; the payload itself RUNS IN THE FILE,
 * so it calls `figma.root.findAll` exactly as the plugin does and picks among the four at paste time. The
 * nest path has demonstrated that for two releases, one branch above the swap site. So the paste path gets
 * the full four-way diagnosis, not a degraded one.
 */
export type SwapFound = 'ABSENT' | 'COMPONENT_SET' | 'INSTANCE' | 'OTHER' | 'AMBIGUOUS';

/** The swap counterpart to `NEST_TARGET_SLOT` (#1288): the paste path bakes these four sentences before
 *  any node's `swapTarget` is known, so the name is carried as a sentinel and the payload replaces it with
 *  the runtime target. Needed in ALL FOUR rows where the nest sentinel is needed in one — every swap
 *  sentence names its subject, because a swap miss is the case where two of them can sit adjacent with
 *  different targets (a leading and a trailing slot), which is the #1262 finding. */
export const SWAP_TARGET_SLOT = '__SWAP_TARGET__';

export const swapMissAdvice = (found: SwapFound, target?: string): string => {
  const name = target ?? SWAP_TARGET_SLOT;
  switch (found) {
    case 'ABSENT':
      // The build-order case, and the same cue `nestMissAdvice`'s ABSENT row carries (#1226 PR-A): the
      // plugin builds one def per run, so a designer working through a composed component reaches the
      // consumer before its slot filler exists. "Fills a slot" rather than "is nested here" because the
      // consequence differs — a slot degrades to a frame the designer can fill, a nest drops silently.
      return `not in this file — build ${name} FIRST (it fills a slot here, and the plugin builds one component per run), then rebuild this one`;
    case 'COMPONENT_SET':
      // NOT a dead end in the sense the nest path's set row is: there, the def can name a coordinate and
      // this writer resolves it. A swap target has no coordinate to name — the plan nominates a NAME and
      // the property needs one node id — so the action is on the file or on the nomination, not on a
      // `nesting` field. Both remedies are given because they cost differently: publishing one variant is
      // a designer action available today, nominating a member is not yet expressible in a plan.
      return `found a COMPONENT_SET named ${name}, and a swap target has to be ONE component — an INSTANCE_SWAP default is a single node id, and a set is many members. Publish one member of ${name} as its own component under that name, or nominate a member instead of the set`;
    case 'INSTANCE':
      // Reached by the obvious manual workaround for the row above — duplicating a variant out of a set
      // leaves an INSTANCE — which is why the nest path calls it out separately too.
      return `found an INSTANCE named ${name}, not a component — swap in the main component instead of a copy of it, or publish ${name} under this name`;
    case 'OTHER':
      return `found a node named ${name} that is not a component — rename it, or publish the component this slot needs under the name ${name}`;
    case 'AMBIGUOUS':
      // #1796 — two or more plain components under the target's exact name, so neither is swapped in. The nest row's
      // words: see `AMBIGUOUS_COMPONENT`.
      return AMBIGUOUS_COMPONENT;
  }
};

/** WHAT THE MISS COSTS, one clause per consumer, because the two consequences are opposite and the
 *  diagnosis above is identical. The node loop degrades to a placeholder frame — a box a designer can
 *  still fill by hand, which is why `build` returns it rather than null the way an unresolved nest does.
 *  The property loop cannot degrade at all: Figma demands a node id, so there is nothing to create the
 *  property WITH, and the slot ends up not swappable. Held apart from `swapMissAdvice` rather than
 *  multiplied into eight sentences: each call site has exactly one of these, forever. Shared with the
 *  paste path for the same reason the advice is — the two consumers exist on both sides (#1288). */
export const SWAP_PLACEHOLDER = 'built as a placeholder frame, which is a box you can still fill by hand';
export const SWAP_NO_PROPERTY = 'the property is NOT created, so this slot is not swappable at all — Figma demands a node id for an INSTANCE_SWAP default and refuses the component key, an empty string and null alike';

/**
 * The offline half of a set paste: validate the plans, compute the grid, derive the properties.
 *
 * Extracted so the single-shot and CHUNKED payloads compute the SAME layout from the SAME rules.
 * That is the point rather than tidiness: the grid is computed from the plans a caller passes, so a
 * chunk given a slice would place its members as though the slice were the whole set — `col` indices
 * restart at 0 and chunk 2 lands on top of chunk 1. Chunked pasting therefore hands the FULL plan
 * list to this and slices the *cells*, which keeps every member's coordinate absolute.
 *
 * EXPORTED for the plugin's `applyComponentPlan` (#487 step 5), which is the third caller and the
 * first outside this file. Shared rather than reimplemented because the alternative is a second copy
 * of the three set-level guards and the varying-axis grid rule, and the comments above record what
 * happens to a second copy of anything in this lane.
 *
 * BUT NOT SHAREABLE BY A PARITY GATE, and that is the load-bearing half. `test.ts` compares the two
 * executors' OBSERVABLE RESULTS — the axes Figma derived, the properties, the member coordinates —
 * precisely because both paths call THIS. A gate that instead compared two calls to `planSetLayout`
 * would be comparing one expression to itself and could not fail (docs/34). What the gate is
 * actually checking is everything downstream of here: node building, combine ordering, position
 * writing, read-backs. Do not "simplify" it into a shared-helper comparison.
 */
/**
 * THE CANVAS FURNITURE (#2406 Q171, #2188 Q172/Q173; on every def since #2502, owner decision Q212 A) — the defs whose
 * component pages carry the canvas furniture: `_Label` instances around the set, an `_inverse-backdrop` behind its
 * inverse rows, and the inverse rows grouped into one block. ONE SWITCH, PER DEF: `planSetLayout` reads it for the
 * grouping, so both executors (the plugin's and the paste payload's) lay a set out the same way, and the plugin reads
 * it for the labels and the backdrop.
 *
 * EVERY DEF THAT BUILDS A SET, LISTED BY ID rather than "every def", so a set laid out by an earlier plugin can still be
 * planned the old way under another name (`test-canvas-furniture.ts` does). The two `emitAsComponents` defs (`icon`,
 * `spinner`) build single components, so there is no grid to label. `test-canvas-furniture.ts` `rollout/switch` holds
 * this list to `componentDefs`, so a new def that is not added here fails by name.
 */
export const CANVAS_FURNITURE: ReadonlySet<string> = new Set([
  'focus-ring', 'button', 'button-destructive', 'button-neutral', 'icon-button', 'icon-button-destructive', 'icon-button-neutral',
  'field-label', 'field-message', 'text-field', 'textarea', 'checkbox-control', 'checkbox-row', 'checkbox-group', 'radio-control',
  'radio-row', 'radio-group', 'choice-tile', 'choice-tile-group', 'switch-control', 'switch-row', 'select', 'veil', 'image', 'badge', 'avatar', 'tag', 'tag-group', 'tab-item', 'tabs',
  'divider', '_accordion-indicator', 'accordion', 'flush-icon-button', 'flush-icon-button-destructive', 'flush-icon-button-neutral', 'list-item',
  'list', 'segmented-control-segment', 'segmented-control', 'link',
  'button-group', 'dialog', 'password-field', 'counter', 'pagination-item', 'pagination', 'progress', 'search-field', 'number-input', 'banner', 'toast', '_breadcrumb-separator', 'breadcrumb-item', 'breadcrumbs', '_slider-thumb', 'slider',
  // #2428: Code input and its cell, each a set with headers like every field's.
  'code-input-cell', 'code-input',
  // #2343 PR 4: the Card number field, a set with headers like every field's.
  'card-number-field',
  // #2343 PR 4: WalletButton, a set with headers like Button's.
  'wallet-button',
  // #2343 PR 5: SignInButton, the same.
  'sign-in-button',
  // #3345: Page navigation's item; #4981: NavItem, a set with state columns. PageNav left with #4981: one member, no grid.
  'nav-item',
  // #4112: ToggleButton and ToggleIconButton, sets with headers like Button's and IconButton's.
  'toggle-button', 'toggle-icon-button',
  // #3055: Steps and its step, Breadcrumbs' shape.
  'step-item', 'steps',
  // #4109: Skeleton, a set with headers like every other.
  'skeleton',
  // #2456: Title, the same.
  'title',
  // #4007: Menu.Item, a set of 15 with state columns. Menu and Menu.Group build one member each, so they have no grid.
  'menu-item',
  // #4009: Tooltip, a set of four placements with headers.
  'tooltip',
]);

export const planSetLayout = (plans: AnatomyPlan[], fn: string) => {
  const plan0 = plans[0];
  if (!plan0) throw new Error(`${fn}: no plans`);
  // `vals` and `names` are `plans` mapped one to one, so a plan's index reads its own entry in each.
  const valsAt = (i: number) => must(vals[i], `${fn}: plan ${i}'s coordinate`);
  // ONE COMPONENT PER SET, and the two guards below cannot cover it. Both reason about
  // `planComponentName`, which is built from `coord`/`size`/`slots` and deliberately carries NO
  // component — a member name is a variant coordinate and nothing else, because Figma folds a slash
  // prefix into the first axis key. So a plan from a different component has an identical axis shape
  // and a distinct coordinate: it passes the axis check, passes the duplicate check, and lands in the
  // set as a member. `set.name` comes from `plan0.component`, so it is named after whichever plan
  // was first and the rest disappear into it — a `chip` variant filed under `button`, reported nowhere.
  // The property declarations then derive from the assembled nodes, so they describe the union of two
  // components' anatomies as though it were one API.
  const stray = plans.find((p) => p.component !== plan0.component);
  if (stray) throw new Error(`${fn}: every plan must come from the same component — got '${plan0.component}' and '${stray.component}'; the set would be named after the first and silently absorb the rest`);
  const axesOf = (p: AnatomyPlan): string =>
    planComponentName(p).split(', ').map((kv) => kv.split('=')[0]).join(',');
  const axes = axesOf(plan0);
  const odd = plans.find((p) => axesOf(p) !== axes);
  if (odd) throw new Error(`${fn}: every plan must declare the same variant axes — got '${axes}' and '${axesOf(odd)}' (${planComponentName(odd)})`);
  const names = plans.map(planComponentName);
  if (new Set(names).size !== names.length) throw new Error(`${fn}: two plans share a component name — the set would have duplicate variants`);

  // GRID PLACEMENT. Only the axes that actually vary get a dimension — a `size` axis with one value is
  // not a row of one, it is not a row. One varying axis becomes the columns and the rest combine into
  // rows.
  //
  // WHICH AXIS IS NOW CHOSEN, NOT INHERITED (#656). It used to be `varying[varying.length - 1]` — the
  // last axis in `figmaAxisNames` order, i.e. declaration order — so the column axis was whatever
  // happened to be declared last. When the rule was written that was `state`, giving `state` across
  // and `appearance` down, the shape the color layer was verified against. Appending `slotAxes` after
  // `stateAxis` (#536 item 5) moved it to `trailing`, a boolean: the full Button set laid out 324 rows
  // × 2 columns, measured live at 320 × 23304px. Nobody chose that, and no gate could notice — see the
  // note on the gate below.
  //
  // `gridColumnAxis` (in `component-schema.ts`) resolves it: the def's declared `gridAxis` when it
  // varies here, else the highest-cardinality varying axis. Button declares `state` → 108 × 6.
  //
  // THE RULE LIVES IN `component-schema.ts`, NOT HERE, AND THAT IS LOAD-BEARING. This function is the
  // subject of #656's gate; a gate whose expectation came from calling this function would agree with
  // it by construction (docs/34). The sub-shape #656 adds to that family is worth naming, because it
  // is not the usual one: `test.ts`'s member-placement parity gate does not derive its expectation
  // from the subject — it compares two executors, and BOTH call `planSetLayout`. The expectation is
  // independent; the two SIDES of the comparison share the subject. So it stays green under any
  // layout change, and is a real gate for everything downstream (node building, combine ordering,
  // position writing, read-backs) while being blind to the layout itself.
  const keys = axes.split(',');
  const valuesOf = (p: AnatomyPlan) => Object.fromEntries(planComponentName(p).split(', ').map((kv) => kv.split('=') as [string, string]));
  const vals = plans.map(valuesOf);
  const varying = keys.filter((k) => new Set(vals.map((v) => v[k])).size > 1);
  // Every plan in a set carries the same `gridAxis` (they come from one def via `figmaAnatomySet`), so
  // the first is the set's. Read off the PLAN rather than a def this function never receives.
  const colKey = gridColumnAxis(
    plan0.gridAxis && (plan0.axisFigmaNames?.[plan0.gridAxis] ?? plan0.gridAxis),
    varying.map((k) => ({ name: k, values: new Set(vals.map((v) => v[k])).size })),
  );
  // INVERSE AS ONE BLOCK (#2188, owner decision Q173 A), for every def with canvas furniture (`CANVAS_FURNITURE`). `surface`
  // moves to the front of the row keys and the rows are regrouped by its value, so every `surface=inverse` row sits
  // in one contiguous band under one backdrop instead of one band per appearance. LAYOUT ONLY: a member's name,
  // coordinate and key are untouched, and so is the plan order the members are built and combined in, which is the
  // order a variant property's values read in the properties panel (#2386). The regroup is a STABLE partition: inside
  // each surface block the rows keep the order they had, so the rest of the grid reads as before.
  const surfaceFirst = CANVAS_FURNITURE.has(plan0.component) && varying.includes('surface') && colKey !== 'surface';
  const rowKeys = varying.filter((k) => k !== colKey && !(surfaceFirst && k === 'surface'));
  if (surfaceFirst) rowKeys.unshift('surface');
  const order = (list: string[]) => { const seen: string[] = []; for (const x of list) if (!seen.includes(x)) seen.push(x); return seen; };
  // Every plan declares the same axes (checked above), so each coordinate carries every key.
  const cols = colKey ? order(vals.map((v) => must(v[colKey], `${fn}: a '${colKey}' value`))) : [''];
  const rowOf = (v: Record<string, string>): string => rowKeys.map((k) => v[k]).join(' ');
  const rows = surfaceFirst
    ? order(vals.map((v) => must(v.surface, `${fn}: a 'surface' value`))).flatMap((s) => order(vals.filter((v) => v.surface === s).map(rowOf)))
    : order(vals.map(rowOf));
  const cells = plans.map((p, i) => ({
    name: must(names[i], `${fn}: plan ${i}'s name`),
    root: p.root,
    row: rows.indexOf(rowKeys.map((k) => valsAt(i)[k]).join(' ')),
    col: colKey ? cols.indexOf(must(valsAt(i)[colKey], `${fn}: plan ${i}'s '${colKey}'`)) : 0,
    // The FOOTPRINT COHORT — the variants that must measure the same. `size` and slot fill legitimately
    // change a button's box; `state` and `appearance` must not, so those share a group and the payload
    // compares measured sizes within it.
    //
    // ABSENT MEANS OMIT, on every segment, and the PAYLOAD's `cellOf` must reach the byte-identical
    // string — it rebuilds this key by parsing the member NAME, so a segment the name does not carry is
    // one it cannot recover. The two derivations are deliberately separate (the chunked payload has none
    // of this module), so they are kept in step only by both encoding the same rule.
    //
    // `size` is #795's case: a def with no size axis writes no `size=` into the name, so the segment goes.
    //
    // THE SLOT SEGMENTS HAD THE SAME BUG ALREADY, and #795's test is what surfaced it. This wrote
    // `leading=${p.slots.leading}` unconditionally, which for a def with no slot axes is `leading=false`
    // — while `planComponentName` writes `leading=` only where the axis is DECLARED. Measured across the
    // corpus: Button (2 slot axes) agreed at 648/648, and `icon`, `field-label` and `icon-button` diverged
    // at every member, engine `leading=false` against payload `leading=undefined`. It never bit because
    // the disagreement is UNIFORM within a set — every member lands in one cohort under each rule, so the
    // footprint comparison still compares the right things. That is the whole hazard: a mismatch that
    // costs nothing until the day one side changes, and the sizeless case is that day. Gated in `test.ts`
    // against the payload's own extracted `cellOf`, run rather than grepped.
    //
    // AND THE DECLARED EXEMPTIONS LAST (#1010), which is the same rule reaching a case the two hardcoded
    // ones were never asked about: `presentWhen` gives a variant a third way to change what nodes a member
    // has, and a gated part in the FLOW moves the box exactly as a filled slot does. Appended rather than
    // sorted in, because the payload's `cellOf` must reach the byte-identical string and "last" is the one
    // ordering both sides can state without shipping a comparator. Read from the PLAN for the same reason
    // `slotAxes` is: this function never receives the def. See `FigmaProperties.footprintVaries` for why
    // the list is declared instead of derived from `presentWhen`.
    //
    // THEN EVERY AUTHORING AXIS (#1611), through the same list (`heldAxes`): an axis a designer picks once
    // is never one instance's before and after, so its members are held apart rather than compared. What
    // stays compared is what a live instance switches between — the state axis and every runtime axis.
    group: [
      ...(p.size === undefined ? [] : [`size=${p.size}`]),
      // THE SLOT AXIS'S FIGMA NAME (#1309/#1380), matching `planComponentName` and the payload's `cellOf`
      // parse — the member name carries the panel label, so the cohort key must too or the two derivations
      // that #1010's gate compares would disagree. Defaults to the code name for a def with no display name.
      ...(p.slotAxes.includes('leading') ? [`${p.slotFigmaNames?.leading ?? 'leading'}=${p.slots.leading}`] : []),
      ...(p.slotAxes.includes('trailing') ? [`${p.slotFigmaNames?.trailing ?? 'trailing'}=${p.slots.trailing}`] : []),
      // Under each axis's Figma name (#2571), since `vals` is parsed from the member name.
      ...heldAxes(p).map((k) => p.axisFigmaNames?.[k] ?? k).flatMap((k) => (valsAt(i)[k] === undefined ? [] : [`${k}=${valsAt(i)[k]}`])),
      // THE NAMED EXCEPTION (#5388, `AnatomyPlan.pinAt`), last, so the payload's `cellOf` can append it in the same place.
      // Read off the member's own nodes (does it hold a pin?); the payload reads it off the name, and #5388's arm compares.
      ...(p.pinAt ? [`pinned=${holdsPin(p.root)}`] : []),
    ].join(', '),
  }));

  // The properties to declare, derived from the nodes the plans BUILD (see `planSetProperties`), and
  // the part→property wiring the payload applies per member. `REFS` is deduped by part because every
  // member carries the same anatomy — the payload loops members, so a per-plan list would wire each
  // node twenty-one times over.
  const props = planSetProperties(plans);
  // Keyed by PART + FIELD, not by part alone (#1331): one node can carry both a swap (`mainComponent`) and
  // a node-visibility boolean (`visible`) — select's leading glyph — so a part-only key would collapse the
  // two to whichever was walked last. `field` is the Figma property field, so distinct-field refs on one
  // part coexist while a genuine same-field duplicate still collapses. For every single-property part this
  // is a unique-ified part key and the wire is byte-identical.
  const refKey = (part: string, field: string): string => `${part}|${field}`;
  const refs = new Map<string, { part: string; field: string; prop: string }>();
  for (const plan of plans)
    for (const n of refNodes(plan.root))
      if (props.some((p) => p.name === n.propertyRef!.prop)) refs.set(refKey(n.name, n.propertyRef!.field), { part: n.name, ...n.propertyRef! });
  // NODE-VISIBILITY BOOLEANS (#1331) contribute a `visible` ref on top of any swap/text ref the same part
  // carries, so the executor wires both fields. Uniform across the set (unlike a spinner's per-member swap),
  // so they need no `refOverrides` entry below.
  for (const plan of plans)
    for (const n of visibleRefNodes(plan.root))
      if (props.some((p) => p.name === n.visibleProp)) refs.set(refKey(n.name, 'visible'), { part: n.name, field: 'visible', prop: n.visibleProp! });

  // THE PER-MEMBER OVERRIDES the deduped `refs` above collapses (#1203, the paste-path half of #1202).
  // `refs` keys by PART on the premise the comment states — "every member carries the same anatomy" —
  // which stopped being true at #848: the pending SPINNER is an overlay that takes whichever visual cell
  // its member has, so `figmaAnatomySet` resolves its `propertyRef.prop` per member (`leadingVisual` or
  // `trailingVisual`), and keying on `spinner` keeps only the plan walked LAST. So the payload wire loop
  // needs the per-member prop, exactly as `applyComponentPlan` does since #1202 (`refByMember`).
  //
  // A DIFF, not the full per-member table the header rejects on size: only the members whose per-member
  // ref DIFFERS from the deduped entry are shipped, so this is empty for every set without an overlay (all
  // of them but Button) and ~4KB on Button — well inside the last chunk's headroom, where it rides like
  // `REFS_ALL`. The members that AGREE with the deduped entry are exactly the ones the deduped path already
  // wires correctly, so omitting them costs nothing.
  const refOverrides: { member: string; part: string; field: string; prop: string }[] = [];
  for (const plan of plans)
    for (const n of refNodes(plan.root)) {
      const ded = refs.get(refKey(n.name, n.propertyRef!.field));
      if (ded && (ded.prop !== n.propertyRef!.prop || ded.field !== n.propertyRef!.field))
        refOverrides.push({ member: planComponentName(plan), part: n.name, ...n.propertyRef! });
    }

  // `rowKeys`/`colKey` and the two ORDERED value lists ride along for the chunked path. It re-derives
  // each member's cell from the member NAME instead of being handed a name→cell map, because the map is
  // the one thing that does not fit: 756 entries of name+group is ~121KB shipped into a 45KB payload.
  // The name is already the coordinate (that is why `planComponentName` exists), so the ordering is the
  // only thing a chunk genuinely cannot derive — and that is four short arrays.
  // `footprintVaries` — the HELD list, declared exemptions then authoring axes (#1611, `heldAxes`) — rides
  // out for the CHUNKED path only — the single-shot payload reads the `group`
  // this function already computed off each cell, while a chunk re-derives it from the member name and so
  // needs the def's list. Off `plan0` for `gridAxis`'s reason: every plan in a set comes from one def.
  //
  // `slotKeys` rides out for the same reason (#1309/#1380): the cohort `group` above now writes each slot
  // axis's Figma DISPLAY name (`leading icon`), so the chunk's `cellOf` — which parses the member name —
  // must `seg()` those same display keys, not the old hardcoded `leading`/`trailing`. In the fixed
  // leading-then-trailing order the `group` uses, resolved through `slotFigmaNames`. Empty for a def with
  // no slot axes, so its payload is byte-identical.
  const slotKeys = ['leading', 'trailing'].filter((k) => plan0.slotAxes.includes(k)).map((k) => plan0.slotFigmaNames?.[k] ?? k);
  return { cells, props, refs: [...refs.values()], refOverrides, axes, rows: rows.length, cols: cols.length, component: plan0.component, rowKeys, colKey: colKey ?? '', rowLabels: rows, colVals: cols, footprintVaries: heldAxes(plan0).map((k) => plan0.axisFigmaNames?.[k] ?? k), slotKeys, ...(plan0.pinAt ? { pinAt: plan0.pinAt } : {}) };
};

/**
 * The axes the footprint cohort HOLDS beyond `size` and slot fill (#1010, #1611) — the def's declared
 * `footprintVaries` (a box that legitimately moves along a runtime axis), then every AUTHORING variant
 * axis not already named, in `variantAxes` order. `size` is excluded because the key writes it first
 * on its own; the state axis is never here because it is runtime by definition.
 *
 * ONE LIST FOR BOTH COHORT DERIVATIONS, and that is why it is a function rather than two inline
 * filters: `planSetLayout`'s `group` appends it, and the chunked payload's `cellOf` receives the same
 * list as `FOOTPRINT_VARIES` and `seg()`s it in the same order. The two keys must be byte-identical
 * (see `group`'s note), so the ordering is decided once, here.
 *
 * An authoring axis is held because two members that differ only in a choice made once are never one
 * instance's before and after — field-label's `weight` (#1611). A runtime axis stays out of this list,
 * so its members are compared: a toggle that goes bold when selected must reserve the bold width.
 */
/** Does this node, or any below it, carry a `pin` (#5388)? The footprint exception's key, read off the plan. */
const holdsPin = (n: FigmaNodePlan): boolean => !!n.pin || (n.children ?? []).some(holdsPin);

export const heldAxes = (p: AnatomyPlan): string[] => [
  ...p.footprintVaries,
  ...p.gridAxisOrder.filter((a) => p.axisKinds[a] === 'authoring' && !p.footprintVaries.includes(a)),
];

/** `must`, for `anatomy-paste.ts`, the paste shell split out of this file (#5000), which reads plans with the same check.
 *  A separate export so the declaration the plugin's executor runs stays as it was. */
export { must };
