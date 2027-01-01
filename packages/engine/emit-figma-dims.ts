/**
 * Prism3 engine — emit-figma DIMS + LAYOUT core (pure, node-free).
 *
 * The geometric/dimensional FLOAT axes of the Figma materialisation adapter, split out of
 * `emit-figma.ts` (the I/O-shell CLI) so they can bundle into contexts with NO filesystem — the
 * Figma plugin main thread (#146, extending #108's colour write) and the browser. Mirrors the
 * `emit-figma-color.ts` extraction: `emit-figma.ts` re-exports everything here, so every existing
 * `from './emit-figma'` importer + the `npx tsx packages/engine/emit-figma.ts` CLI are unchanged.
 *
 * This module holds:
 *   • `buildFigmaDims(theme)` — the nine FLOAT primitive/semantic collections
 *     (the `core` primitive collection, holding `core/dimension/*` since #1097, plus
 *     `space`/`radius`/`size`/`icon`/`control`/`border-width`/`focus`/`opacity`),
 *   • `buildFigmaLayout(theme)` — the `layout` collection with one mode per breakpoint,
 *   • their local helpers (`pxFromValue`/`aliasFigName`), scope maps, and `LAYOUT_MODES`.
 *
 * PURE — no `node:*`, no `figma.*`, no I/O. Depends only on the pure `theme`/`tree` core + the
 * shared helpers/types in the (also pure) `emit-figma-color`. Every value is a resolved number;
 * cross-axis links are emitted as VARIABLE_ALIAS-by-name (space→dimension, size→dimension/space,
 * radius→dimension, layout grid→space), resolved by the executor's global name map.
 */
import { brandInternalModes } from './emit-figma-brand';
import { withCodeSyntax } from './code-syntax';
import { Theme, defaultTypeMode } from './theme';
import { buildTree, at, deref, rowLabelInset, ROW_LABEL_RUNG } from './tree';
import {
  figmaDimensionDescription, figmaSpaceDescription, figmaRadiusDescription, figmaSizeDescription, figmaIconSizeDescription,
  figmaControlDescription, figmaLabelLineBoxDescription, figmaBodyLineBoxDescription, figmaCaptionLineBoxDescription, figmaBorderWidthDescription, figmaFocusDescription, figmaOpacityDescription, figmaBlurDescription,
  figmaTextSpacingPrimitiveDescription, figmaTextSpacingRoleDescription,
  figmaDurationPrimitiveDescription, figmaDurationDescription, figmaStaggerDescription,
  figmaCurveDescription, figmaEasingRoleDescription, figmaSpringDescription, figmaSpringDurationDescription, figmaDelayDescription, figmaPresetDescription, figmaMotionDistanceDescription,
  figmaBreakpointDescription, figmaContainerDescription, figmaGridVarDescription, figmaInModes,
} from './figma-description';
import { figName, nsName, coreName, CORE_COLLECTION, PRIMITIVE_SCOPES } from './emit-figma-color';
import type { FigmaVar, FigmaCollectionFile, FigmaEasing } from './emit-figma-color';

/** Numeric px from a `12px` or `"{alias}"` value. For alias targets we resolve via
 *  the DTCG tree — the resolved leaf's $value is `12px`. */
const pxFromValue = (tree: any, v: unknown): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const m = /^\{(.+)\}$/.exec(v);
    if (m) {
      const target = at(tree, m[1]);
      return pxFromValue(tree, target?.$value);
    }
    return parseFloat(v.replace('px', '')) || 0;
  }
  return 0;
};
/** DTCG alias `{refds.core.dimension.8}` → Figma name `refds/core/dimension/8`. Uses `figName`, so the
 *  brand namespace AND the primitive tier come along on their own (#1097, #1102) — the alias string
 *  already carries both, which is why every `alias:` site below needs no help while the `name:` sites,
 *  assembled from bare keys, each have to say which tier they are in. */
const aliasFigName = (aliasStr: string): string => {
  const m = /^\{(.+)\}$/.exec(String(aliasStr));
  return m ? figName(m[1]) : '';
};

/** Order dimension keys by numeric MAGNITUDE so leading-zero sub-steps (`025`,`050`,`075`) sort
 *  with their value (`0, 025, 050, 075, 100, …`) instead of trailing every integer-like key (#1594).
 *  JS object-key iteration emits integer-like keys (`"0"`,`"100"`,…`"1200"`) FIRST in ascending-numeric
 *  order, then leading-zero string keys (`"025"`,`"050"`,`"075"`) in insertion order — so `space`'s
 *  sub-steps landed after `1200` in the emitted (hence Figma-created) order. Purely reorders: maps over a
 *  COPY, never mutates the input, never touches a key's value/scope/alias. Non-numeric keys (named rungs
 *  like `radius.none`, t-shirt keys like `size.md` or `radius.2xl` / `radius.3xl`) are not numbers and compare EQUAL, so a stable
 *  sort leaves every named collection in its insertion order — byte-identical output for those. */
const byNumericKey = (keys: string[]): string[] =>
  [...keys].sort((a, b) => {
    // WHOLE-KEY numeric, not `parseFloat` (#1852): `parseFloat('2xl')` is 2 and `parseFloat('3xl')` is 3, so
    // the first t-shirt keys with a leading digit sorted AHEAD of `none` as if they were numbers. A key is a
    // magnitude only when all of it is one; every numeric key these collections carry (`0`, `025`, `1200`)
    // still is.
    const num = (k: string): number => (/^\d+(\.\d+)?$/.test(k) ? Number(k) : NaN);
    const na = num(a);
    const nb = num(b);
    const aNum = Number.isFinite(na);
    const bNum = Number.isFinite(nb);
    if (aNum && bNum) return na - nb;
    if (aNum) return -1;
    if (bNum) return 1;
    return 0;
  });

export type FigmaDimsCollections = {
  dimension: FigmaCollectionFile;
  space: FigmaCollectionFile;
  /** Per-mode collection files (like the colour axis). Default: `[{$mode:'Default',…}]`
   *  — a single-entry array so a non-wireframe brand's `radius.json` stays byte-identical.
   *  When a brand opts into wireframe (docs/11 Pillar 1b), the array carries a second
   *  entry `{$mode:'wireframe',…}` where every non-zero radius aliases `dimension/0`
   *  — the FIRST non-colour/shadow axis to be mode-varying, and the load-bearing
   *  precedent for any future mode-varying geometry. Non-wireframe brands untouched. */
  radius: FigmaCollectionFile[];
  /** Per-mode since #5279, on the `radius` convention: `Default`, then one entry per mode that sets its own density. */
  size: FigmaCollectionFile[];
  /** Icon artboard ladder (#324). Its own collection rather than a `size/` sub-branch: an icon size
   *  is chosen independently of the control it sits in (a compact button can carry a large glyph),
   *  and Figma scopes differ — WIDTH_HEIGHT only, no padding sibling. */
  icon: FigmaCollectionFile;
  /** Control-box ladder (#900) — a checkbox square, a radio circle, a switch track. Its own
   *  collection because collections here mirror the DTCG top-level family 1:1, and this is a
   *  `control.*` family rather than a `size/` sub-branch. Note the reasoning is NOT `icon`'s: a
   *  control box is chosen WITH the control it belongs to, which is exactly why it is density-
   *  derived where the glyph ladder is fixed. Both fields are WIDTH_HEIGHT — a `width` here is a
   *  switch track's, not a padding sibling. Per-mode with `size`, for the same modes (#5279), and for each mode of
   *  `radius` (#6768). */
  control: FigmaCollectionFile[];
  borderWidth: FigmaCollectionFile;
  focus: FigmaCollectionFile;
  opacity: FigmaCollectionFile;
  /** `blur/glass` (#2869) — the glass background-blur radius the `glass` Effect Style binds. EFFECT_FLOAT. */
  blur: FigmaCollectionFile;
  /** `text-spacing` (#2423, Q175 A): the line-height and letter-spacing multipliers, named by their DTCG paths
   *  (`<root>/core/font/line-height/105`, `…/letter-spacing-role/tight`). Bound to nothing, so no scopes. */
  textSpacing: FigmaCollectionFile;
};

// ---------------------------------------------------------------------------
// DIMS (docs/10 §7 items 1-2). Nine FLOAT collections; every semantic aliases
// into a `dimension/…` (or `space/…`) primitive so the geometric scale is shared.
//   dimension    → fine-grid primitives (REF TIER, hidden from publishing).
//   space        → spacing rhythm, aliased. Scope: GAP.
//   radius       → t-shirt ramp (none/sm/md/lg/xl/2xl/3xl + the round/capsule pills). Scope: CORNER_RADIUS.
//   size         → component tier — one FLOAT per (t-shirt, prop) pair. `<t>/height` and
//                  `md/min-height` alias dimension (WIDTH_HEIGHT scope). Dimensions only:
//                  padding and gaps bind `space/*` directly (the spacing model, 2026-09-29).
//                  Names use `/` between t-shirt and prop (`md/height`), matching the
//                  colour/font convention.
//   icon         → artboard ladder (#324), its own collection (not a `size/` sub-branch)
//                  since an icon size is chosen independently of its control. Scope: WIDTH_HEIGHT.
//   control      → control-box ladder (#900) — `<rung>/height` (a checkbox square, a radio circle,
//                  a switch track's height) and `<rung>/width` (a switch track's width). Both alias
//                  dimension. Scope: WIDTH_HEIGHT for both — `width` is a track, not a padding.
//   border-width → hairline/thick/heavy/x-heavy + none, aliased. Scope: STROKE_FLOAT.
//   focus        → ring.width / ring.offset / ring.offset-field (STROKE_FLOAT). The
//                  fourth `focus.ring.style` DTCG token (a `strokeStyle: 'solid'`
//                  literal) is intentionally SKIPPED — Figma has no strokeStyle
//                  variable primitive; the literal stays code-side.
//   opacity      → dimensionless 0–1 (0/5/10/…/100 as percent keys). Scope: OPACITY.
//   blur         → `glass` (#2869), the background-blur radius the `glass` Effect Style binds. Scope: EFFECT_FLOAT.
//   text-spacing → the line-height and letter-spacing multipliers (#2423, owner Q175 A), named by their DTCG
//                  paths. No scopes: see `TEXT_SPACING_SCOPES`.
// ---------------------------------------------------------------------------

// Scopes by Figma convention. `dimension` primitives carry none (#2602 — `PRIMITIVE_SCOPES`, so no local
// picker offers them); each semantic collection narrows to its intended surface, so the picker in Figma
// only shows relevant vars.
const SPACE_SCOPES = ['GAP'];
const RADIUS_SCOPES = ['CORNER_RADIUS'];
const BORDER_WIDTH_SCOPES = ['STROKE_FLOAT'];
const FOCUS_SCOPES = ['STROKE_FLOAT'];
const OPACITY_SCOPES = ['OPACITY'];
const BLUR_SCOPES = ['EFFECT_FLOAT'];
/** `text-spacing` (#2423) carries NO scopes, on purpose, though Figma's VariableScope has LINE_HEIGHT and
 *  LETTER_SPACING. A FLOAT bound to a text node's `lineHeight` or `letterSpacing` is read as PIXELS, and these
 *  values are multipliers of the font size (1.05, -0.04): offered in those pickers, a bind would render 1.05px
 *  line height. The text styles keep their baked PERCENT (`lint-lineheight-bake.ts`, which also holds these
 *  variables to an empty scope list). Empty scopes keep them out of every local picker (#2602); the style guide
 *  and the export read them through the API, which scopes do not limit. */
const TEXT_SPACING_SCOPES: string[] = [];
const SIZE_HEIGHT_SCOPES = ['WIDTH_HEIGHT'];
const SIZE_PADDING_SCOPES = ['GAP'];

export const buildFigmaDims = (theme: Theme): FigmaDimsCollections => {
  const { tree } = buildTree(theme);
  const root = Object.keys(tree)[0];
  /** Every name here is assembled from keys rather than walked out of the tree, so the brand namespace
   *  goes on explicitly (#1097). The ALIAS targets need no help — `aliasFigName` reads a dotted path
   *  that already carries the root.
   *
   *  TWO helpers, because this builder spans both tiers: `dimension/*` is a PRIMITIVE and carries the
   *  `core` segment (#1102), while `space`/`radius`/`size`/`icon`/`control`/`border-width`/`focus`/
   *  `opacity` are semantics that alias into it and stay at the top level. Every `name:` below picks
   *  one, so the tier is visible at the call site rather than inferred from the group's key. */
  const ns = (name: string): string => nsName(root, name);
  const coreDim = (name: string): string => coreName(root, name);
  const brand = tree[root];

  // dimension primitives — REF TIER. Value is the numeric px; no alias.
  // Hidden from publishing AND unscoped (#2602), so designers reach for the
  // `space`/`radius`/`size`/`border-width`/`focus` semantics (all of which
  // alias into this scale) in a consuming file and in this one alike.
  const dimVars: FigmaVar[] = byNumericKey(Object.keys(brand.core.dimension)).map((key) => ({
    name: coreDim(`dimension/${key}`),
    resolvedType: 'FLOAT' as const,
    scopes: PRIMITIVE_SCOPES,
    description: figmaDimensionDescription(pxFromValue(tree, brand.core.dimension[key].$value)),
    value: pxFromValue(tree, brand.core.dimension[key].$value),
    alias: null,
    hiddenFromPublishing: true,
  }));

  // space — aliases into dimension. Value = resolved px (belt-and-suspenders).
  // M-09: guard the alias like every sibling axis (radius/size/border/focus). Space
  // is the one axis that emitted `alias` UNCONDITIONALLY — so a leaf carrying a raw px
  // value (not a `{…}` alias) would ship `alias.name: ''` (aliasFigName returns '' off
  // a non-brace value): a dangling, empty-named binding Figma silently drops the link
  // for. Emit an alias only when the value IS a brace reference; otherwise null.
  const spaceVars: FigmaVar[] = byNumericKey(Object.keys(brand.space)).map((key) => {
    const leaf = brand.space[key];
    const isAlias = typeof leaf.$value === 'string' && /^\{.+\}$/.test(leaf.$value);
    return {
      name: ns(`space/${key}`),
      resolvedType: 'FLOAT' as const,
      scopes: SPACE_SCOPES,
      description: figmaSpaceDescription(pxFromValue(tree, leaf.$value), Number(leaf.$extensions?.prism3?.mult ?? 0)),
      value: pxFromValue(tree, leaf.$value),
      alias: isAlias ? { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(leaf.$value) } : null,
    };
  });

  // Radius is the FIRST non-colour/shadow axis to be MODE-VARYING (docs/11 Pillar 1b).
  // When the brand opts into `wireframe`, non-zero radius leaves carry a
  // `$extensions.prism3.modes.wireframe → {root.core.dimension.0}` override in the DTCG tree
  // (tree.ts:340–346) — the same per-mode override shape colour/shadow use. Materialise
  // that here as a wireframe MODE on the `radius` variable collection: in the wireframe
  // mode file every non-zero radius var aliases `dimension/0`; radius.none stays 0 with
  // no redundant override (matches tree.ts behaviour). Non-wireframe brands emit a
  // single Default-mode file (byte-identical to the pre-1b world).
  // Two families of radius modes coexist on the SAME per-mode file convention: the wireframe mode
  // (not lever-driven — zeroes every radius) and, per Phase D, one mode per `modeLevers.radius`
  // entry (a customizable mode that RE-DERIVES its radius ramp). Both read the DTCG leaf's
  // `$extensions.prism3.modes.<mode>` override the tree emitted; `Default` uses the canonical value.
  const wireframe = theme.modes.includes('wireframe');
  const radiusModes = Object.keys(theme.dims.radiusByMode ?? {});
  const radiusVarsFor = (mode: string): FigmaVar[] =>
    byNumericKey(Object.keys(brand.radius)).map((key) => {
      const leaf = brand.radius[key];
      // Mode leaves are DTCG-only until the brand opts in; a rung that carries no override for this
      // mode (e.g. `radius.none`, already 0, or a rung whose per-mode px equals light) falls through
      // to the canonical leaf — byte-identical to Default for that rung.
      const override = mode === 'Default' ? undefined : leaf.$extensions?.prism3?.modes?.[mode];
      const source: any = override ?? leaf;
      const isAlias = typeof source.$value === 'string' && /^\{.+\}$/.test(source.$value);
      return {
        name: ns(`radius/${key}`),
        resolvedType: 'FLOAT' as const,
        scopes: RADIUS_SCOPES,
        description: figmaRadiusDescription(key, pxFromValue(tree, leaf.$value)),
        value: pxFromValue(tree, source.$value),
        alias: isAlias ? { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(source.$value) } : null,
      };
    });
  const radiusFiles: FigmaCollectionFile[] = [
    { $collection: 'radius', $mode: 'Default', variables: radiusVarsFor('Default') },
    ...(wireframe ? [{ $collection: 'radius', $mode: 'wireframe', variables: radiusVarsFor('wireframe') }] : []),
    ...radiusModes.map((mode) => ({ $collection: 'radius', $mode: mode, variables: radiusVarsFor(mode) })),
  ].map((f) => withCodeSyntax(tree, f)); // #4667

  // size — nested { <tShirt>: { height } }, plus `md.min-height`. Emit one FLOAT per leaf, aliasing
  // dimension. No padding: a component binds its spacing from `space/*` (the spacing model).
  //
  // MODES (#5279, owner decision A): a mode that sets its own density has its own heights, so it is a mode of `size` and
  // of `control`. Each leaf's per-mode value is the DTCG override `tree.ts` wrote; a leaf with none holds the Default's.
  // A mode with no density of its own adds nothing to `size`, whatever else it sets, so its brand's file doesn't move.
  // `control` also takes each mode of `radius` (#6768), since a radius moves the control corner. Every one, and not only where the corner
  // differs today: Theme never writes a mode its plan leaves out, so one that came and went would keep an old corner.
  const densityModes = Object.keys(theme.dims.sizesByMode ?? {});
  const inMode = (leaf: any, mode: string): any => (mode === 'Default' ? leaf : leaf.$extensions?.prism3?.modes?.[mode] ?? leaf);
  // One description covers every mode, so a mode's own px is named in it. An added brand's internal modes are named nowhere.
  const controlModes = [...new Set([...densityModes, ...(wireframe ? ['wireframe'] : []), ...radiusModes])];
  const byMode = (basePx: number, pxIn: (mode: string) => number, modes: readonly string[] = densityModes): Array<[string, number]> =>
    modes.filter((m) => !brandInternalModes(theme).has(m)).map((m): [string, number] => [m, pxIn(m)]).filter(([, px]) => px !== basePx);
  const sizeVarsFor = (mode: string): FigmaVar[] =>
    byNumericKey(Object.keys(brand.size)).flatMap((t) => ['height', 'min-height'].flatMap((prop): FigmaVar[] => {
      // `min-height` (#1437) is the interactive target-size floor, present on `md` only, so a rung without it is skipped.
      // It is a HEIGHT (aliases the dimension grid), like `height`.
      const leaf = brand.size[t][prop];
      if (!leaf) return [];
      const v = inMode(leaf, mode).$value;
      const base = pxFromValue(tree, leaf.$value);
      return [{
        name: ns(`size/${t}/${prop}`),
        resolvedType: 'FLOAT',
        scopes: SIZE_HEIGHT_SCOPES,
        description: figmaInModes(figmaSizeDescription(prop, base), byMode(base, (m) => pxFromValue(tree, inMode(leaf, m).$value))),
        value: pxFromValue(tree, v),
        alias: typeof v === 'string' && /^\{.+\}$/.test(v) ? { type: 'VARIABLE_ALIAS', name: aliasFigName(v) } : null,
      }];
    }));

  // icon — one FLOAT per step, aliasing the dimension grid (the DTCG tier already does; this mirrors
  // it so a Figma component has a variable to bind its visual slot against, which is the whole reason
  // #324 blocked the Button materialization spike).
  const iconVars: FigmaVar[] = byNumericKey(Object.keys(brand.icon?.size ?? {})).map((key) => {
    const leaf = brand.icon.size[key];
    const isAlias = typeof leaf.$value === 'string' && /^\{.+\}$/.test(leaf.$value);
    return {
      name: ns(`icon/size/${key}`),
      resolvedType: 'FLOAT' as const,
      scopes: SIZE_HEIGHT_SCOPES,
      description: figmaIconSizeDescription(pxFromValue(tree, leaf.$value), key),
      value: pxFromValue(tree, leaf.$value),
      alias: isAlias ? { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(leaf.$value) } : null,
    };
  });

  // control — one FLOAT per (rung, field) pair, aliasing the dimension grid exactly as the DTCG tier
  // does, so a Figma checkbox/radio/switch has a variable to bind its box against (#900). Names use
  // `/` between rung and field (`control/size/md/height`), matching every sibling collection.
  const controlVarsFor = (mode: string): FigmaVar[] => {
    const controlVars: FigmaVar[] = [];
    for (const rung of byNumericKey(Object.keys(brand.control?.size ?? {}))) {
      // Named rather than read off the leaf keys, deliberately: what Figma carries is an authored
      // decision, so a field added to the DTCG tier does not reach a client's file until someone puts it
      // here. `dot` arrived with radio's anatomy (#910); `line-box` with #1201 — the selection-control
      // alignment box binds it as a variable, so it must be a variable in the client's file, not DTCG-only.
      // `inset` with #997, for the identical reason: switch's track binds it as PADDING, and a padding
      // bound to a variable the client's file does not carry resolves to nothing. The authored list is
      // what caught that — `tools/exporter-comparison/gate.ts` reported the three new paths as
      // prism3-only on the first run, which is this list's stated purpose working as designed.
      // `radius` with #1015, and it is the field this list exists for: checkbox's box binds its CORNER to
      // it, so a client file without the variable renders the corner unbound — the DTCG tier carrying the
      // value would not help, because nothing in Figma reads DTCG.
      // `track` + `thumb` with #1425 — the switch's own track height and traveling thumb. `switch-control`
      // binds both as variables (the track's `height`, the thumb's `size`), so a client file lacking them
      // would render the switch unbound; both are WIDTH_HEIGHT dimensions like `height`/`dot`. This list
      // caught them exactly as it caught `inset`: the exporter gate reported the six new paths as prism3-only
      // on the first run, which is this authored list's stated purpose working as designed.
      // The rung's own px per field — the Figma line states the arithmetic from these, not from the DTCG prose.
      const rungPx: Record<string, number> = Object.fromEntries(Object.entries(brand.control.size[rung])
        .filter(([k]) => !k.startsWith('$')).map(([k, l]: [string, any]) => [k, pxFromValue(tree, l.$value)]));
      // The radio dot setting's share (#3086), read off the DTCG leaf, where `tree.ts` records it off the default only.
      const dotShare = brand.control.size[rung].dot?.$extensions?.prism3?.share;
      if (typeof dotShare === 'number') rungPx.dotShare = dotShare;
      // `label-inset` with #3153 — an option row's text column binds it as its top PADDING (the first line pushed down
      // to stay centered on a control taller than the line), so it is GAP-scoped like `inset`.
      const rowLine = brand.type?.body?.[ROW_LABEL_RUNG[rung] ?? '']?.['line-box'];
      const insetIn = (m: string): number => rowLabelInset(pxFromValue(tree, inMode(brand.control.size[rung].height, m).$value), pxFromValue(tree, rowLine.$value));
      for (const field of ['height', 'width', 'dot', 'line-box', 'inset', 'radius', 'track', 'thumb', 'label-inset']) {
        const leaf = brand.control.size[rung][field];
        if (!leaf) continue;
        // `label-inset` has no override to read, being a literal (#296), so a mode's own is computed from that mode's control.
        const pxIn = (m: string): number => (field === 'label-inset' ? insetIn(m) : pxFromValue(tree, inMode(leaf, m).$value));
        const v = inMode(leaf, mode).$value;
        const isAlias = typeof v === 'string' && /^\{.+\}$/.test(v);
        controlVars.push({
          name: ns(`control/size/${rung}/${field}`),
          resolvedType: 'FLOAT',
          // GAP for `inset`, CORNER_RADIUS for `radius`, WIDTH_HEIGHT for the rest — the same split line
          // 211 makes for `size.*`, and it is not cosmetic: Figma offers a FLOAT variable only in the
          // fields its scopes name, so an inset scoped WIDTH_HEIGHT would be invisible in the padding
          // control that is its only consumer, and a corner scoped the same way invisible in the radius one.
          scopes: field === 'inset' || field === 'label-inset' ? SIZE_PADDING_SCOPES : field === 'radius' ? RADIUS_SCOPES : SIZE_HEIGHT_SCOPES,
          // A corner some mode moves does follow the radius there, so its line doesn't say it doesn't (#6768).
          description: ((line, inModes) => figmaInModes(inModes.length ? line.replace(' (does not follow the radius scale)', '') : line, inModes))(
            figmaControlDescription(field, rungPx, rung), byMode(pxIn('Default'), pxIn, controlModes)),
          value: pxIn(mode),
          alias: isAlias ? { type: 'VARIABLE_ALIAS', name: aliasFigName(v) } : null,
        });
      }
    }

    // `type/label/{rung}/line-box` with #2586 — a title row's glyph box binds it as a variable, exactly as
    // `control/size/{rung}/line-box` above. It lives in this collection (Q282 A), not in the
    // viewport-moded `type-sets`: it is one baked px per rung, and a Figma variable cannot multiply the
    // composite's size by its line height.
    for (const rung of byNumericKey(Object.keys(brand.type?.label ?? {}))) {
      const leaf = brand.type.label[rung]?.['line-box'];
      if (!leaf) continue;
      const px = pxFromValue(tree, leaf.$value);
      controlVars.push({
        name: ns(`type/label/${rung}/line-box`),
        resolvedType: 'FLOAT',
        scopes: SIZE_HEIGHT_SCOPES,
        description: figmaLabelLineBoxDescription(rung, px),
        value: px,
        alias: null,
      });
    }

    // `type/body/{rung}/line-box` with #3153 — an option row's control cell binds it as its minimum height (the label's
    // own line box, Q852), beside the label twin above and for the same reason.
    for (const rung of byNumericKey(Object.keys(brand.type?.body ?? {}))) {
      const leaf = brand.type.body[rung]?.['line-box'];
      if (!leaf) continue;
      const px = pxFromValue(tree, leaf.$value);
      controlVars.push({
        name: ns(`type/body/${rung}/line-box`),
        resolvedType: 'FLOAT',
        scopes: SIZE_HEIGHT_SCOPES,
        description: figmaBodyLineBoxDescription(rung, px),
        value: px,
        alias: null,
      });
    }

    // `type/caption/{rung}/line-box` with #3475 — the small inline Badge's dot cell binds it as its height (one line of
    // its `caption.md` label, owner Q93 B), beside the label and body twins above and for the same reason.
    for (const rung of byNumericKey(Object.keys(brand.type?.caption ?? {}))) {
      const leaf = brand.type.caption[rung]?.['line-box'];
      if (!leaf) continue;
      const px = pxFromValue(tree, leaf.$value);
      controlVars.push({
        name: ns(`type/caption/${rung}/line-box`),
        resolvedType: 'FLOAT',
        scopes: SIZE_HEIGHT_SCOPES,
        description: figmaCaptionLineBoxDescription(rung, px),
        value: px,
        alias: null,
      });
    }
    return controlVars;
  };

  const borderVars: FigmaVar[] = Object.keys(brand['border-width']).map((key) => {
    const leaf = brand['border-width'][key];
    const isAlias = typeof leaf.$value === 'string' && /^\{.+\}$/.test(leaf.$value);
    return {
      name: ns(`border-width/${key}`),
      resolvedType: 'FLOAT' as const,
      scopes: BORDER_WIDTH_SCOPES,
      description: figmaBorderWidthDescription(pxFromValue(tree, leaf.$value)),
      value: pxFromValue(tree, leaf.$value),
      alias: isAlias ? { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(leaf.$value) } : null,
    };
  });

  // focus — nested `ring.width` / `ring.offset` / `ring.offset-field` all
  // FLOAT; skip `ring.style` (strokeStyle — no Figma primitive).
  const focusVars: FigmaVar[] = [];
  const ring = brand.focus?.ring ?? {};
  for (const key of Object.keys(ring)) {
    const leaf = ring[key];
    if (leaf.$type !== 'dimension') continue; // skip strokeStyle
    const isAlias = typeof leaf.$value === 'string' && /^\{.+\}$/.test(leaf.$value);
    focusVars.push({
      name: ns(`focus/ring/${key}`),
      resolvedType: 'FLOAT',
      scopes: FOCUS_SCOPES,
      description: figmaFocusDescription(key, pxFromValue(tree, leaf.$value)),
      value: pxFromValue(tree, leaf.$value),
      alias: isAlias ? { type: 'VARIABLE_ALIAS', name: aliasFigName(leaf.$value) } : null,
    });
  }

  // Opacity — REF TIER PRIMITIVES. Figma's OPACITY-scoped FLOAT is interpreted
  // as PERCENT (0–100), not fraction. The DTCG tree stores the CSS-correct
  // fraction (`0.9`), so the adapter multiplies by 100 for the Figma target.
  // Verified live: passing 0.9 renders as 0.9% (nearly invisible), not 90%.
  // This is a Figma-target rendering decision, so it lives here — the DTCG
  // stays 0–1 for CSS. opacity is DIRECTLY CONSUMABLE (#79): unlike the ref-tier
  // primitives (palette/dimension/font), there is no semantic layer to reach for
  // instead, so it is NOT hidden from publishing — it stays visible in the library
  // picker with its OPACITY scope, matching the sidecar (`consume: Consumable`),
  // eval (excluded from PRIMITIVE_GROUPS), and the prism3-build-ui skill.
  const opacityVars: FigmaVar[] = byNumericKey(Object.keys(brand.opacity)).map((key) => ({
    name: ns(`opacity/${key}`),
    resolvedType: 'FLOAT' as const,
    scopes: OPACITY_SCOPES,
    description: figmaOpacityDescription(Math.round((brand.opacity[key].$value as number) * 100)),
    value: Math.round((brand.opacity[key].$value as number) * 100),
    alias: null,
  }));

  // Blur (#2869) — a literal px radius, published: an Effect Style binds it, and so may a designer's own blur.
  const blurVars: FigmaVar[] = Object.keys(brand.blur).map((key) => ({
    name: ns(`blur/${key}`),
    resolvedType: 'FLOAT' as const,
    scopes: BLUR_SCOPES,
    description: figmaBlurDescription(key, pxFromValue(tree, brand.blur[key].$value)),
    value: pxFromValue(tree, brand.blur[key].$value),
    alias: null,
  }));

  // Text spacing (#2423, owner Q175 A + the collection name of 2026-11-12) — the line-height and letter-spacing
  // ladders and their roles, in one collection named `text-spacing`. Each variable keeps its DTCG path as its
  // name (the motion precedent, #2394), so the export lands on the same paths with no rename. The steps are
  // primitives (hidden from publishing, like `core/font/*`); the roles alias them and are published. Values are
  // the DTCG's own multipliers: letter spacing has been a number since #2434. One `Default` mode: no brand's
  // mode levers move either ladder.
  const font = brand.core.font;
  const numOf = (v: unknown): number => {
    const m = /^\{(.+)\}$/.exec(String(v));
    return m ? numOf(at(tree, m[1])?.$value) : Number(v);
  };
  const byValue = (group: Record<string, any>): string[] => Object.keys(group).sort((a, b) => numOf(group[a].$value) - numOf(group[b].$value));
  const textSpacingVars: FigmaVar[] = [];
  for (const [family, kind] of [['line-height', 'line height'], ['letter-spacing', 'letter spacing']] as const) {
    const steps = font[family] as Record<string, any>;
    const roles = font[`${family}-role`] as Record<string, any>;
    for (const key of byValue(steps)) {
      const n = numOf(steps[key].$value);
      textSpacingVars.push({
        name: coreDim(`font/${family}/${key}`),
        resolvedType: 'FLOAT' as const,
        scopes: TEXT_SPACING_SCOPES,
        description: figmaTextSpacingPrimitiveDescription(kind, n),
        value: n,
        alias: null,
        hiddenFromPublishing: true,
      });
    }
    for (const role of Object.keys(roles)) {
      const leaf = roles[role];
      const n = numOf(leaf.$value);
      textSpacingVars.push({
        name: coreDim(`font/${family}-role/${role}`),
        resolvedType: 'FLOAT' as const,
        scopes: TEXT_SPACING_SCOPES,
        description: figmaTextSpacingRoleDescription(kind, role, n),
        value: n,
        alias: /^\{.+\}$/.test(String(leaf.$value)) ? { type: 'VARIABLE_ALIAS', name: aliasFigName(leaf.$value) } : null,
      });
    }
  }

  // #4667: each variable's shipped CSS name, where it has one.
  const c = (name: string, variables: FigmaVar[], mode = 'Default'): FigmaCollectionFile => withCodeSyntax(tree, { $collection: name, $mode: mode, variables });
  const perMode = (name: string, varsFor: (mode: string) => FigmaVar[], modes: readonly string[]): FigmaCollectionFile[] =>
    ['Default', ...modes].map((m) => c(name, varsFor(m), m));
  return {
    dimension: c(CORE_COLLECTION, dimVars),
    space: c('space', spaceVars),
    radius: radiusFiles,
    size: perMode('size', sizeVarsFor, densityModes),
    icon: c('icon', iconVars),
    control: perMode('control', controlVarsFor, controlModes),
    borderWidth: c('border-width', borderVars),
    focus: c('focus', focusVars),
    opacity: c('opacity', opacityVars),
    blur: c('blur', blurVars),
    textSpacing: c('text-spacing', textSpacingVars),
  };
};

// ---------------------------------------------------------------------------
// MOTION (#2394, #2412, docs/10 §5) — ONE `motion` collection in Figma's own motion types (owner Q291).
//   motion/duration-ms/<n>         → TIMING primitives, in SECONDS (hidden from publishing, like `core`).
//   motion/duration/<role>         → TIMING aliases into duration-ms, as the DTCG aliases them.
//   motion/duration-reduced/<role> → the reduce-motion companion, same shape.
//   motion/stagger                 → TIMING alias into duration-ms.
//   motion/delay/<step>            → TIMING aliases into duration-ms (G6 B), the same at every tempo.
//   motion/easing/<curve>          → EASING `CUSTOM_CUBIC_BEZIER` primitives (hidden from publishing), a brand's
//                                    own curves among them (Q-MP3 D).
//   motion/easing-role/<role>      → EASING aliases into easing, re-pointed per mode where a mode lever moves one.
//   motion/spring/<name>           → EASING `CUSTOM_SPRING`, `bounce` only (the Q-MS10 check: damping, stiffness,
//                                    mass and duration are refused). Hidden from publishing: a primitive, now
//                                    that a preset is the published handle on it.
//   motion/spring-duration/<name>  → TIMING primitives (hidden): a spring's settle time, the length Figma's
//                                    bounce-only spring takes from the duration it is paired with.
//   motion/distance/<name>         → FLOAT aliases of the space step the DTCG names (`space/100`), NO scope (#4589):
//                                    no Figma scope names a motion or a position, so `[]`, as `grid/columns` has.
//                                    The alias crosses collections, so both motion writers resolve a target they
//                                    did not write in the whole file. An animation style's slide distance binds it.
//   motion/preset/<name>/<slot>    → PUBLISHED TIMING and EASING aliases of roles or primitives (Q-MS1 A): the
//                                    names an animation style binds (phase 3), so re-pointing a preset is one
//                                    alias move. A spring preset's easing aliases motion/spring/<name>, and its
//                                    duration motion/spring-duration/<name>.
//   motion/preset/<name>/exit/<slot> → the same, for an arriving preset's exit half (#2857, Q-PT3 A).
//   motion/preset/<name>/transition → NOT EMITTED: Figma has no composite variable, and the nearest thing, an
//                                    animation style, must also name WHAT animates, which a DTCG transition does
//                                    not say (Q291 4). A preset's composite is its slots, and every slot is
//                                    here. `MOTION_FIGMA_COVERAGE` states it per family.
// Names keep the DTCG path (`motion` is a top-level DTCG family, so the collection mirrors it 1:1 and the export
// lands on the same paths with no renaming). That includes `duration-ms`, whose values are now seconds: the
// name is the DTCG path, the value is in the unit Figma's TIMING holds (spike #2403: every field a TIMING
// variable binds to is in seconds), and the description still says the milliseconds.
//
// NO SCOPE WRITE on a TIMING or EASING row, and it is not a choice: Figma refuses `scopes` on TIMING and EASING ("Cannot set scopes on this
// variable type", spike #2403), so they stay `ALL_SCOPES`, and the emission says so rather than state a `[]`
// the file can never hold. The executors skip the write for every `UNSCOPED_TYPES` row.
//
// A spring's `bounce` is 1 − its damping RATIO, which is what the DTCG `spring.damping` holds; the spike
// confirmed the identity against `figma.motion.physicalSpringToNormalized` (snappy 0.10, gentle 0.20, bouncy
// 0.40). Stiffness has no place in an EASING value (Q291 3): in Figma a spring's length is its paired duration.
//
// MODES follow the radius precedent: a brand whose mode levers run a different tempo, or re-point an easing
// role, carries a `$extensions.prism3.modes.<mode>` re-point on the semantic leaf (tree.ts), and each such mode
// becomes a mode here, the semantic aliasing the mode's primitive. Neither ⇒ one `Default` mode.
// ---------------------------------------------------------------------------

/** What Figma holds on a TIMING or EASING variable, since it refuses any other (`UNSCOPED_TYPES`). */
const MOTION_SCOPES: string[] = ['ALL_SCOPES'];
/** A motion distance's scopes (#4589): none. No Figma scope names a motion or a position, and #2602 refuses `ALL_SCOPES`
 *  on a FLOAT, which would offer a slide distance in every number picker. An animation style binds it by name. */
const MOTION_DISTANCE_SCOPES: string[] = [];

/** Every DTCG motion family and its Figma form, or the reason it has none (#2412 "done when"). Read by the
 *  suite against the DTCG tree, so a family added to `motion` without a line here fails by name. */
export const MOTION_FIGMA_COVERAGE: Record<string, { figma: 'TIMING' | 'EASING' | 'TIMING+EASING' | 'FLOAT'; note?: string } | { none: string }> = {
  'duration-ms': { figma: 'TIMING' },
  duration: { figma: 'TIMING' },
  'duration-reduced': { figma: 'TIMING' },
  delay: { figma: 'TIMING' },
  stagger: { figma: 'TIMING' },
  easing: { figma: 'EASING' },
  'easing-role': { figma: 'EASING' },
  spring: { figma: 'EASING' },
  // #3510: what CSS plays over a spring. Figma's spring takes its length from the duration it is paired with, so the
  // settle time is a TIMING primitive a spring preset's duration aliases.
  'spring-duration': { figma: 'TIMING' },
  'spring-easing': { none: 'a CSS stand-in for the spring: Figma runs the spring natively, as motion/spring/<name>' },
  distance: { figma: 'FLOAT', note: 'an alias of its space step, with no scope; an animation style\'s slide distance binds it (#4589)' },
  preset: { figma: 'TIMING+EASING', note: 'each slot is a variable; the transition composite has none, because Figma has no composite variable' },
};

/** Milliseconds from a DTCG duration `$value` — a `"200ms"` literal or a `{…}` alias to one. */
const msFromValue = (tree: any, v: unknown): number => {
  if (typeof v === 'string') {
    const m = /^\{(.+)\}$/.exec(v);
    if (m) return msFromValue(tree, at(tree, m[1])?.$value);
    const ms = /^(-?\d+(?:\.\d+)?)ms$/.exec(v);
    if (ms) return Number(ms[1]);
  }
  throw new Error(`emit-figma motion: not a millisecond duration: ${JSON.stringify(v)}`);
};
/** A TIMING variable's value: SECONDS, milliseconds ÷ 1000, rounded so 260ms is 0.26, not float noise. Settled by the
 *  2026-11-26 checks on #2857: a frame whose animation style binds a TIMING variable set to 0.24 plays in about a quarter
 *  of a second, and a literal entry duration is in seconds too. Every TIMING variable is written here, so none can be in
 *  ms; `test.ts` holds every brand's against its DTCG milliseconds. */
const secondsOf = (ms: number): number => Math.round(ms * 1000) / 1e6;
/** The curve key a role or curve `$value` names — `{<root>.motion.easing.<curve>}` → `<curve>`. */
const curveOf = (v: unknown): string => {
  const m = typeof v === 'string' ? /\.motion\.easing\.([^.}]+)\}$/.exec(v) : null;
  if (!m) throw new Error(`emit-figma motion: not an easing alias: ${JSON.stringify(v)}`);
  return m[1];
};
/** A DTCG `cubicBezier` `[x1, y1, x2, y2]` as Figma's `CUSTOM_CUBIC_BEZIER`. */
const bezierEasing = (b: number[]): FigmaEasing => ({
  type: 'CUSTOM_CUBIC_BEZIER', easingFunctionCubicBezier: { x1: b[0], y1: b[1], x2: b[2], y2: b[3] },
});
/** Figma's normalized `bounce` from a DTCG spring's damping ratio: 1 − ζ. A ratio outside (0, 1] has no bounce
 *  Figma would take for the same spring, so it throws rather than clamp. */
export const springBounce = (damping: number): number => {
  if (!(damping > 0 && damping <= 1)) throw new Error(`emit-figma motion: a spring damping ratio must be in (0, 1], got ${damping}`);
  return Math.round((1 - damping) * 1e5) / 1e5;
};

export const buildFigmaMotion = (theme: Theme): FigmaCollectionFile[] => {
  const { tree } = buildTree(theme);
  const root = Object.keys(tree)[0];
  const ns = (name: string): string => nsName(root, name);
  const motion = tree[root].motion;
  // A mode is any mode a tempo lever or an easing-role lever moves, in the order the theme declares them.
  const modes = ['Default', ...new Set([...Object.keys(theme.motion.motionByMode ?? {}), ...Object.keys(theme.motion.easingRolesByMode ?? {})])];
  // An added brand's internal modes are named in no description (#4472): the brand layer moves their values into `brand`.
  const described = (m: string): boolean => !brandInternalModes(theme).has(m);
  const isAlias = (v: unknown): v is string => typeof v === 'string' && /^\{.+\}$/.test(v);
  const pick = (leaf: any, mode: string): any => (mode === 'Default' ? leaf : leaf.$extensions?.prism3?.modes?.[mode] ?? leaf);

  // The semantic durations, in DTCG order: every `duration` role, every `duration-reduced` role, then stagger.
  const semantics: Array<{ name: string; leaf: any; describe: (ms: number, byMode: Array<[string, number]>) => string }> = [
    ...Object.keys(motion.duration).map((role) => ({
      name: `motion/duration/${role}`, leaf: motion.duration[role],
      describe: (ms: number, byMode: Array<[string, number]>) => figmaDurationDescription(role, ms, byMode, false),
    })),
    ...Object.keys(motion['duration-reduced']).map((role) => ({
      name: `motion/duration-reduced/${role}`, leaf: motion['duration-reduced'][role],
      describe: (ms: number, byMode: Array<[string, number]>) => figmaDurationDescription(role, ms, byMode, true),
    })),
    ...Object.keys(motion.delay ?? {}).map((step) => ({
      name: `motion/delay/${step}`, leaf: motion.delay[step],
      describe: (ms: number) => figmaDelayDescription(step, ms),
    })),
    { name: 'motion/stagger', leaf: motion.stagger, describe: figmaStaggerDescription },
  ];

  const varsFor = (mode: string): FigmaVar[] => {
    const prims: FigmaVar[] = byNumericKey(Object.keys(motion['duration-ms'])).map((key) => ({
      name: ns(`motion/duration-ms/${key}`),
      resolvedType: 'TIMING' as const,
      scopes: MOTION_SCOPES,
      description: figmaDurationPrimitiveDescription(msFromValue(tree, motion['duration-ms'][key].$value)),
      value: secondsOf(msFromValue(tree, motion['duration-ms'][key].$value)),
      alias: null,
      hiddenFromPublishing: true,
    }));
    const sems: FigmaVar[] = semantics.map(({ name, leaf, describe }) => {
      const overrides: Record<string, any> = leaf.$extensions?.prism3?.modes ?? {};
      const source = pick(leaf, mode);
      const byMode: Array<[string, number]> = modes.slice(1).filter((m) => overrides[m] && described(m)).map((m) => [m, msFromValue(tree, overrides[m].$value)]);
      return {
        name: ns(name),
        resolvedType: 'TIMING' as const,
        scopes: MOTION_SCOPES,
        description: describe(msFromValue(tree, leaf.$value), byMode),
        value: secondsOf(msFromValue(tree, source.$value)),
        alias: isAlias(source.$value) ? { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(source.$value) } : null,
      };
    });
    const curves: FigmaVar[] = Object.keys(motion.easing).map((curve) => ({
      name: ns(`motion/easing/${curve}`),
      resolvedType: 'EASING' as const,
      scopes: MOTION_SCOPES,
      description: figmaCurveDescription(motion.easing[curve].$value),
      value: bezierEasing(motion.easing[curve].$value),
      alias: null,
      hiddenFromPublishing: true,
    }));
    const roles: FigmaVar[] = Object.keys(motion['easing-role']).map((role) => {
      const leaf = motion['easing-role'][role];
      const overrides: Record<string, any> = leaf.$extensions?.prism3?.modes ?? {};
      const source = pick(leaf, mode);
      const byMode: Array<[string, string]> = modes.slice(1).filter((m) => overrides[m] && described(m)).map((m) => [m, curveOf(overrides[m].$value)]);
      return {
        name: ns(`motion/easing-role/${role}`),
        resolvedType: 'EASING' as const,
        scopes: MOTION_SCOPES,
        description: figmaEasingRoleDescription(role, curveOf(leaf.$value), byMode),
        value: bezierEasing(motion.easing[curveOf(source.$value)].$value),
        alias: { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(source.$value) },
      };
    });
    const springValue = (name: string): FigmaEasing => ({ type: 'CUSTOM_SPRING' as const, easingFunctionSpring: { bounce: springBounce(motion.spring[name].$value.damping) } });
    const springs: FigmaVar[] = Object.keys(motion.spring).map((name) => ({
      name: ns(`motion/spring/${name}`),
      resolvedType: 'EASING' as const,
      scopes: MOTION_SCOPES,
      description: figmaSpringDescription(name, springBounce(motion.spring[name].$value.damping)),
      value: springValue(name),
      alias: null,
      hiddenFromPublishing: true,
    }));
    const settles: FigmaVar[] = Object.keys(motion['spring-duration']).map((name) => ({
      name: ns(`motion/spring-duration/${name}`),
      resolvedType: 'TIMING' as const,
      scopes: MOTION_SCOPES,
      description: figmaSpringDurationDescription(name, msFromValue(tree, motion['spring-duration'][name].$value)),
      value: secondsOf(msFromValue(tree, motion['spring-duration'][name].$value)),
      alias: null,
      hiddenFromPublishing: true,
    }));
    // A preset slot's Figma alias: its DTCG target's own variable, except a spring's CSS curve, whose Figma form is
    // the spring itself (`motion/spring/<name>`). Its value is the target's, resolved in this mode.
    const SPRING_EASING = /\.motion\.spring-easing\.([^.}]+)\}$/;
    const easingTarget = (v: string): { alias: string; value: FigmaEasing } => {
      const sp = SPRING_EASING.exec(v);
      if (sp) return { alias: ns(`motion/spring/${sp[1]}`), value: springValue(sp[1]) };
      const target = at(tree, v.slice(1, -1));
      const resolved = pick(target, mode);
      const curve = /\.motion\.easing-role\./.test(v) ? curveOf(resolved.$value) : curveOf(v);
      return { alias: aliasFigName(v), value: bezierEasing(motion.easing[curve].$value) };
    };
    // An arriving preset's exit half (#2857, Q-PT3 A) is published the same way, under `motion/preset/<name>/exit/`.
    const halves = Object.keys(motion.preset ?? {}).flatMap((name) => [
      { path: name, label: name, group: motion.preset[name] },
      ...(motion.preset[name].exit ? [{ path: `${name}/exit`, label: `${name} exit`, group: motion.preset[name].exit }] : []),
    ]);
    const presets: FigmaVar[] = halves.flatMap(({ path, label, group }) => (['duration', 'easing', 'delay', 'duration-reduced'] as const).map((slot) => {
      const leaf = group[slot];
      const base = { name: ns(`motion/preset/${path}/${slot}`), scopes: MOTION_SCOPES, description: figmaPresetDescription(label, slot, leaf.$extensions.prism3.aliasOf) };
      if (slot === 'easing') {
        const t = easingTarget(leaf.$value);
        return { ...base, resolvedType: 'EASING' as const, value: t.value, alias: { type: 'VARIABLE_ALIAS' as const, name: t.alias } };
      }
      const target = at(tree, String(leaf.$value).slice(1, -1));
      return { ...base, resolvedType: 'TIMING' as const, value: secondsOf(msFromValue(tree, pick(target, mode).$value)), alias: { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(leaf.$value) } };
    }));
    // A distance (#4589) aliases the space step its DTCG leaf names, a variable in another collection.
    const SPACE_STEP = new RegExp(`^\\{${root}\\.space\\.([^.}]+)\\}$`);
    const distances: FigmaVar[] = Object.keys(motion.distance ?? {}).map((name) => {
      const leaf = motion.distance[name];
      const step = SPACE_STEP.exec(String(leaf.$value))?.[1];
      const m = step === undefined ? null : /^(\d+(?:\.\d+)?)px$/.exec(String(deref(tree, at(tree, `${root}.space.${step}`))?.$value));
      const px = m ? Number(m[1]) : undefined;
      if (step === undefined || px === undefined) throw new Error(`emit-figma motion: distance '${name}' must alias a space step, got ${JSON.stringify(leaf.$value)}`);
      return {
        name: ns(`motion/distance/${name}`),
        resolvedType: 'FLOAT' as const,
        scopes: MOTION_DISTANCE_SCOPES,
        description: figmaMotionDistanceDescription(name, px, step),
        value: px,
        alias: { type: 'VARIABLE_ALIAS' as const, name: aliasFigName(leaf.$value) },
      };
    });
    return [...prims, ...sems, ...curves, ...roles, ...springs, ...settles, ...distances, ...presets];
  };
  return modes.map((mode) => withCodeSyntax(tree, { $collection: 'motion', $mode: mode, variables: varsFor(mode) })); // #4667
};

// ---------------------------------------------------------------------------
// LAYOUT (docs/10 §7 item 4). ONE `layout` variable collection with breakpoint
// modes (`sm`/`md`/`lg`/`xl`/`2xl` by default — the brand's actual grid keys).
// Each mode carries the SAME variable names with different values/aliases per
// mode — the mode column IS the breakpoint, exactly the way colour modes carry
// the same semantic names with different palette-aliased values per light/dark.
// Composes independently with the colour light/dark collection: a component can
// bind background to a `color` var (respects theme mode) AND padding to a
// `layout` var (respects viewport mode), and Figma resolves each per its own
// collection.
//   breakpoint/{name}   — FLOAT, the min-width threshold (mode-invariant).
//   grid/columns        — FLOAT, per-mode count. No scope (no count scope exists).
//   grid/gutter,margin  — FLOAT, PER-MODE alias into `space/*`. Scope: GAP.
//   grid/card-gap       — FLOAT, an alias of `grid/gutter`, or of the brand's own `space/*` step (#2934). Scope: GAP.
//   container/max,narrow,min — FLOAT, viewport-invariant. Scope: WIDTH_HEIGHT.
// No `container/fluid`: the token layer dropped it (#2434 — `100%` is no DTCG `dimension` unit).
// ---------------------------------------------------------------------------

export const LAYOUT_MODES = ['sm', 'md', 'lg', 'xl', '2xl'] as const;

// grid/columns is a count, not a dimension — none of the FLOAT scopes fit
// (WIDTH_HEIGHT/GAP/CORNER_RADIUS/STROKE_FLOAT/OPACITY/FONT_*), and `VariableScope`
// has no layout-grid member (plugin-typings 1.131.0). It carries NO scope (#2602):
// ALL_SCOPES offered a column count in every FLOAT picker — as a width, a gap, a
// radius, an opacity. Nothing in Prism3 binds it (the grid styles bake the count as a
// literal, `emit-figma-styles.ts`), and scopes limit only the pickers, so it stays
// bindable to a grid's `count` through `setBoundVariableForLayoutGrid`.
const LAYOUT_COLUMNS_SCOPES: string[] = [];
const LAYOUT_GAP_SCOPES = ['GAP']; // gutter + margin — same as the space collection they alias
const LAYOUT_CONTAINER_SCOPES = ['WIDTH_HEIGHT'];
const LAYOUT_BREAKPOINT_SCOPES = ['WIDTH_HEIGHT']; // min-width threshold

export const buildFigmaLayout = (theme: Theme): FigmaCollectionFile[] => {
  const { tree } = buildTree(theme);
  const root = Object.keys(tree)[0];
  const ns = (name: string): string => nsName(root, name);
  const brand = tree[root];
  const bpNode = brand.breakpoint;
  const gridNode = brand.grid;
  const containerNode = brand.container;

  // CR-08 (#74): emit one layout mode per breakpoint the brand ACTUALLY ships (the grid node's
  // keys, already in ascending order) — NOT a hardcoded 5. A 6-breakpoint brand (aurora: xs..2xl)
  // otherwise silently drops its base `xs` grid, and a ≤3-breakpoint brand would read
  // `gridNode[mode]` undefined and crash. `LAYOUT_MODES` stays the DEFAULT breakpoint-name set
  // (a 4-floor brief auto-names them sm..xl); the emit follows whatever the brand generated.
  const modes = Object.keys(gridNode);

  // ONE description per grid variable, shared by every breakpoint mode (#1623 FG/F-1). A Figma variable
  // carries a single description across its modes, and the plan builder keeps the first mode file's, so a
  // per-breakpoint sentence ("grid xs — 4 columns") was the only text a designer saw in all six modes and
  // was false in five. The shared line lists the value per breakpoint instead, runs of equal values merged.
  const perBreakpoint = (valueOf: (mode: string) => number, unit: string): string => {
    const runs: { from: string; to: string; v: number }[] = [];
    for (const m of modes) {
      const v = valueOf(m);
      const last = runs[runs.length - 1];
      if (last && last.v === v) last.to = m; else runs.push({ from: m, to: m, v });
    }
    return runs.map((r) => `${r.from === r.to ? r.from : `${r.from}–${r.to}`} ${r.v}${unit}`).join(' · ');
  };
  const gridDescription = {
    columns: figmaGridVarDescription('columns', perBreakpoint((m) => gridNode[m].columns.$value as number, '')),
    ...Object.fromEntries((['gutter', 'margin', 'card-gap'] as const).map((key) => [key,
      figmaGridVarDescription(key, perBreakpoint((m) => pxFromValue(tree, gridNode[m][key].$value), 'px'))])),
  } as Record<'columns' | 'gutter' | 'margin' | 'card-gap', string>;

  return modes.map((mode) => {
    const variables: FigmaVar[] = [];

    // breakpoint/* — mode-invariant reference constants (same value in every
    // mode file; the materialiser handles the dedup by-name).
    for (const bpKey of Object.keys(bpNode)) {
      const leaf = bpNode[bpKey];
      variables.push({
        name: ns(`breakpoint/${bpKey}`),
        resolvedType: 'FLOAT',
        scopes: LAYOUT_BREAKPOINT_SCOPES,
        // #2935: with fluid type, each breakpoint says which `type-sets` mode its frames start from.
        description: figmaBreakpointDescription(pxFromValue(tree, leaf.$value),
          theme.typography.fluid ? defaultTypeMode(pxFromValue(tree, leaf.$value)) : undefined),
        value: pxFromValue(tree, leaf.$value),
        alias: null,
      });
    }

    // grid/* — per-mode. columns is a plain FLOAT; gutter/margin alias space/*.
    const g = gridNode[mode];
    variables.push({
      name: ns('grid/columns'),
      resolvedType: 'FLOAT',
      scopes: LAYOUT_COLUMNS_SCOPES,
      description: gridDescription.columns,
      value: g.columns.$value as number,
      alias: null,
    });
    for (const key of ['gutter', 'margin', 'card-gap'] as const) {
      const leaf = g[key];
      const isAlias = typeof leaf.$value === 'string' && /^\{.+\}$/.test(leaf.$value);
      variables.push({
        name: ns(`grid/${key}`),
        resolvedType: 'FLOAT',
        scopes: LAYOUT_GAP_SCOPES,
        description: gridDescription[key],
        value: pxFromValue(tree, leaf.$value),
        alias: isAlias ? { type: 'VARIABLE_ALIAS', name: key === 'card-gap' && leaf.$value.endsWith('.gutter}') ? ns('grid/gutter') : aliasFigName(leaf.$value) } : null,
      });
    }

    // container/max + container/narrow + container/min — viewport-invariant. Skip fluid (100%).
    for (const cKey of ['max', 'narrow', 'min'] as const) {
      const leaf = containerNode[cKey];
      variables.push({
        name: ns(`container/${cKey}`),
        resolvedType: 'FLOAT',
        scopes: LAYOUT_CONTAINER_SCOPES,
        description: figmaContainerDescription(cKey, pxFromValue(tree, leaf.$value)),
        value: pxFromValue(tree, leaf.$value),
        alias: null,
      });
    }

    return withCodeSyntax(tree, { $collection: 'layout', $mode: mode, variables }); // #4667
  });
};
