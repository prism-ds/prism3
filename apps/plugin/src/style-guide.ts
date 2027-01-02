/**
 * THE STYLE-GUIDE GENERATOR (#259, phases 1–2: COLOR; DIMENSION, FONT VARIABLES, TEXT STYLES) — a table per token
 * group, drawn from the file's own variables and text styles.
 *
 * Absorbed as a plugin feature (`docs/09` §4): the tables document the variables a theme write left in THIS
 * file, so they are read from `figma.variables`, not from the engine's emission. The design record for every
 * phase is `docs/45-style-guide-generator.md`; this module is phase 1 (every COLOR variable collection) and phase 2
 * (dimension and font variables, one table per collection and type, and the text styles; docs/45 §6, "How phase 2
 * decides").
 *
 * TWO HALVES, the shape every executor in this plugin takes:
 *   • `planStyleGuide` — PURE. A catalog of collections + variables and the engine's contrast contract in,
 *     a list of tables out: which page, which rows in which order, and per mode the value, the alias, the
 *     ground the specimen is drawn on and the measured contrast against it. `test-style-guide.ts` asserts
 *     it with no host.
 *   • `runStyleGuide` — the executor. Writes the plan into the file as sheets (`style-guide-sheet.ts`), from the shared
 *     Docs parts (`docs-parts.ts`), and does what a run does around them: finds what is there, saves nothing it can't
 *     keep, retires the tables of the look before, and lays the page out. Never throws for a missing optional piece: a
 *     missing page or a font the host cannot load is a skip, reported by name.
 *
 * EVERY TABLE IS A SECTION OF A SHEET (#4488, owner decision 2026-12-22). "Table" is still the word for one here, in its
 * marks and in the `tables` option, because that is what a file, the panel and the agent link name them by.
 *
 * OWNER DECISIONS (2026-09-27/28, recorded on #259) this module carries:
 *   1. PRIMITIVE collections go on `↳ Primitive tokens`, SEMANTIC ones on `↳ Semantic tokens`; a missing page
 *      is a skip, never created.
 *   2. A swatch stays BOUND to its variable and live, pinned to its mode; the value text is refreshed on a rerun.
 *   3. For a semantic COLOR, a measured contrast ratio per mode against the role's contracted ground, marked against
 *      the floor the engine contracts for it, both read from `modes.ts`'s resolved contract, never from description prose.
 *   4. RERUN updates in place — a table is found by its plugin data, never duplicated — and reports tokens
 *      added, removed and changed.
 *   5. A SUPERSEDED table (its group gone, or now drawn as narrower tables) is deleted when the generator made
 *      it and nothing has changed since it last wrote it; one a designer touched is left in place and reported.
 */
import { contrast, composite, type RGB } from '@prism3/engine';
import { asWritten as byWrittenModes, ofHost } from './written-modes';
import { isEarlierDocs, isSheetNode } from './sheet-place';
import { ANIMATION_STYLE_SEPARATOR, FORMER_ANIMATION_STYLE_SEPARATOR, BRAND_COLLECTION, SCRIPT_COLLECTION, STYLE_GUIDE_GROUPS, animationGuideOnlyRows, animationReducedWords, styleGuideGroup, styleGuideGroupOf } from '@prism3/engine/figma';
import { HEADINGS_SET, SECTION_HEADER_SET, isTemplateSet, type FNode } from './file-components';
import { LABEL_SET } from './furniture-templates';
import { HEADER_VARIANT } from './page-header';
import { FORMER_TABLE_PAGES, TAXONOMY, allLeaves, leafPageName, movesClause } from './file-taxonomy';
import type { DocsPart, DocsPartsResult, ModeColumn, PartDef } from './docs-parts';
import { examplePart, headerPart, modesPart, pinModes, pinRows, pinScript, rowPart, sectionPart, specimenPart, stagePart, stripPart, textPart } from './docs-parts';
import { CARD_W, LOOK_KEY, SHEET_GAP, SHEET_LOOK, cardOf, columnSets, columnWidth, asWritten, changedOn, contrastLine, isSheet, isSheetLook, lookOf, partsFor, sheetModes, sheetWriter, stepOf, textsAsLeft } from './style-guide-sheet';
import type { NotKept } from './style-guide-notes';
import { within } from './agent-writes';
import { overrideTypes } from './member-baseline';
import { realYield } from './write-components';
import { pacer } from './pace';
import { withFaces } from './stand-in-faces';
import { NOT_CARRIED, FIGMA_OPACITY_PROPS, FIGMA_POSITION_PROPS, FIGMA_SCALE_PROPS } from './write-animation-styles';
import type { YieldFn } from './write-components';

// ── The catalog: what the plan reads ───────────────────────────────────────────────────────────────
export interface SgMode { modeId: string; name: string }
/** `internal`: the brand layer of a file with an added brand (#5904), which no guide draws. Its values stay readable. */
export interface SgCollection { id: string; name: string; modes: readonly SgMode[]; defaultModeId?: string; internal?: true }
export interface SgVariable {
  id: string;
  name: string;
  variableCollectionId: string;
  resolvedType: string;
  description?: string;
  valuesByMode: Record<string, unknown>;
  /** The host's `scopes` — what the variable may be bound to. Phase 2 reads a FLOAT or STRING variable's kind from
   *  them first (`FONT_SIZE` is a font size, `CORNER_RADIUS` a radius), and from its name second. */
  scopes?: readonly string[];
}
/** A local text style (#259 phase 2), as `getLocalTextStylesAsync` returns it: the literal values and the
 *  variables its properties are bound to. */
export interface SgTextStyle {
  id: string;
  name: string;
  description?: string;
  fontName: { family: string; style: string };
  fontSize: number;
  lineHeight?: { unit: string; value?: number };
  letterSpacing?: { unit: string; value: number };
  paragraphSpacing?: number;
  textDecoration?: string;
  boundVariables?: Record<string, { id?: string } | undefined>;
  /** What the style binds in Arabic (#5818): each field's own value in that mode, a literal or an alias. */
  arabic?: { modeId: string; values: Record<string, unknown> };
}
/** One layer of an effect style (#2353 batch 2a), as the host's `Effect` holds it: a shadow's offset, blur (`radius`),
 *  spread and color, or a blur's radius alone. */
export interface SgEffect {
  type: string;
  color?: { r: number; g: number; b: number; a: number };
  offset?: { x: number; y: number };
  radius?: number;
  spread?: number;
  visible?: boolean;
}
/** A local effect style (#2353 batch 2a), as `getLocalEffectStylesAsync` returns it: its layers in the file's order. */
export interface SgEffectStyle { id: string; name: string; description?: string; effects: readonly SgEffect[] }
/** One stop of a gradient paint, as the host's `ColorStop` holds it: where it sits (0–1), its color, and the variable its
 *  color is bound to, if any. */
export interface SgStop { position: number; color: { r: number; g: number; b: number; a: number }; boundVariables?: { color?: { id?: string } } }
/** A local paint style (#2353 batch 2a), as `getLocalPaintStylesAsync` returns it. Only one holding a gradient paint is
 *  drawn, in the Gradient styles table. */
export interface SgPaintStyle { id: string; name: string; description?: string; paints: readonly { type: string; gradientStops?: readonly SgStop[] }[] }
/** One layout grid of a grid style (#3171), as the host's `LayoutGrid` holds it: a column grid's count, gutter and offset
 *  (its margin). */
export interface SgLayoutGrid { pattern: string; count?: number; gutterSize?: number; offset?: number; color?: { r: number; g: number; b: number; a: number } }
/** A local grid style (#3171), as `getLocalGridStylesAsync` returns it. */
export interface SgGridStyle { id: string; name: string; description?: string; layoutGrids: readonly SgLayoutGrid[] }
/** A local custom animation style (#2857 motion phase 3), as `getLocalCustomAnimationStylesAsync` returns it: its entries
 *  by the plain name of the Figma animation each was added from (`animationKindLabel`, #4717). */
export interface SgAnimationStyle { id: string; name: string; description?: string; entries: readonly string[]; notCarried?: readonly string[] }
export interface SgCatalog {
  collections: readonly SgCollection[];
  variables: readonly SgVariable[];
  textStyles?: readonly SgTextStyle[];
  effectStyles?: readonly SgEffectStyle[];
  paintStyles?: readonly SgPaintStyle[];
  gridStyles?: readonly SgGridStyle[];
  animationStyles?: readonly SgAnimationStyle[];
}

/** The engine's contrast contract, per mode: `resolveAllModes(theme)` satisfies it structurally. */
export type SgContract = readonly {
  mode: string;
  roles: Record<string, { against: string; min: number; model?: string; legibleFor?: string }>;
}[];

export type { SwatchType, ValueFormat, StyleGuideOptions, FontDisplay } from './messages';
import { prism3Built } from './canvas-furniture';
import { readPlaced, type PlacedReaders } from './style-guide-placed';
import { OVERVIEW_ID, OVERVIEW_WORDS, overviewTables, type OverviewPart } from './style-guide-overview';
import type { SwatchType, StyleGuideOptions, ValueFormat, StyleGuideCatalog, StyleGuideCatalogCollection, StyleGuideKind, StyleGuideCatalogTable, DocsWhy, DocsEdited } from './messages'; import { failureDetail } from './host-detail'; import { ASIDE } from './shown-words';
import { readRecord, shareRecords, writeRecord } from './file-record';   // #4253
import { formatPx, trimNum } from './format-px';

/** The types phases 1 and 2 document: `color`; `dimension` (spacing, size, radius and icon-size variables); `borderWidth`
 *  and `opacity` (#2353 batch 1); the five font-variable kinds, one table each; `typography`, the file's text styles;
 *  `shadow` and `gradient` (#2353 batch 2a), its effect styles and its gradient paint styles; and `grid` (#3171), its grid
 *  styles with the layout variables they copy. Everything else is named in the result as a later phase. Matched in any
 *  case. */
export const PHASE_TYPES = ['color', 'dimension', 'borderWidth', 'opacity', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'typography', 'shadow', 'gradient', 'grid', 'animation', 'overview'] as const;
/** The font-variable kinds, each its own table (proposed, owner to confirm: one table per kind). */
export const FONT_KINDS = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'] as const;
export type FontKind = (typeof FONT_KINDS)[number];
/** The REM base the owner's plugin printed against. */
export const REM_BASE = 16;

const leafName = (page: string): string => {
  const hit = allLeaves(TAXONOMY).find((l) => l.leaf.page === page);
  return hit ? leafPageName(hit.leaf) : `↳ ${page}`;
};
export const PRIMITIVE_PAGE = leafName('Primitive tokens');
export const SEMANTIC_PAGE = leafName('Semantic tokens');
/** The grid styles and the container widths (#3171, owner decisions Q3171.1–7, all A). */
export const GRIDS_PAGE = leafName('Grids & layouts');

/** The plugin-data key a table's wrapper frame carries — its value is the table's `key`. */
export const TABLE_KEY = 'prism3-style-guide';
/** The rows a table was last written with, for the rerun report. */
export const ROWS_KEY = 'prism3-style-guide-rows';

// ── The plan ───────────────────────────────────────────────────────────────────────────────────────
export interface SgContrast {
  /** The raw ratio — pass/fail is decided on this, never on the displayed figure. */
  ratio: number;
  min: number;
  pass: boolean;
}

export interface SgCell {
  modeId: string;
  modeName: string;
  /** The value as the table prints it, in the chosen format. */
  value: string;
  /** The first alias hop, as a token path, or null for a literal. */
  alias: string | null;
  /** The value independent of the print format — the first alias hop's id and the resolved RGBA — so the
   *  rerun report compares what the token holds, not how the table prints it. */
  raw: string;
  /** The variable the specimen's ground frame is bound to, or null to draw it on the cell. */
  groundId: string | null;
  /** The measured contrast, or null where the role has no contracted ground. */
  contrast: SgContrast | null;
  /** On the Modes sheet: the ink of the value on the color, white where it holds 4.5:1 and else black, which then does; and whether the page shows through it. */
  ink?: 'black' | 'white';
  sheer?: boolean;
  /** On a sheet: the step the value comes from, at the end of its aliases, and its contrast line. */
  from?: string;
  note?: string;
  /** Phase 2: the resolved number in this mode (a dimension's px, a font size or weight), which sizes a spacing
   *  bar and picks the font a weight binds; null for a string or an unresolved value. */
  num?: number | null;
  /** Phase 2: the resolved string in this mode (a font family), which the specimen loads before binding. */
  str?: string | null;
  /** A text style's font style in this mode, and the script it is set in where that is not Latin (#5818). */
  face?: string;
  script?: string;
  /** Phase 2: the value in REM, for the REM column that follows the value column; undefined where the table has none. */
  rem?: string;
}

/** A phase-2 row's specimen. A color row has none: its `display` names the swatch. */
export type SgSpecimen =
  /** A bar at the value's width, which is bound to the variable. */
  | { kind: 'spacing' }
  /** The swatches set's `type=radius` member, its four corners bound to the variable. */
  | { kind: 'radius' }
  /** The swatches set's `type=radius` member, its `radius-example` layer's stroke weight bound to the variable and its
   *  corners left at the member's own radius (#2506, owner direction on #2490). */
  | { kind: 'stroke' }
  /** A fill swatch drawn as a translucent color is (#2353, Q159 A): the swatches set's `type=transparency` member filling
   *  its cell, painted `OPACITY_INK`, its layer opacity bound to the variable. */
  | { kind: 'opacity' }
  /** "Abc 123" in a text cell, with one property bound to the variable, or none (`generic`). */
  | { kind: 'font'; bind: FontKind | null }
  /** "Abc 123" in a text cell with the text style applied. */
  | { kind: 'style' }
  /** A card with the effect style applied (#2353 batch 2a): the swatches set's `type=default` member at its own size,
   *  painted the cell's white, its own layers hidden, in a padded cell. */
  | { kind: 'effect' }
  /** A fill swatch filled with the paint style (#2353 batch 2a): the `type=default` member filling its cell edge to edge,
   *  as a color's fill swatch does, its fill the style. */
  | { kind: 'gradient' }
  /** A card playing the animation style (#2857 motion phase 3): the swatches set's type=default member, the style applied
   *  to it, so it previews what the style plays; a pattern with no style draws the card alone. */
  | { kind: 'animation' }
  /** A grid style drawn at 1:8 (#3171, Q3171.2 A): a frame `frame` px wide, its `columns` columns `gutter` apart inside a
   *  `margin` either side, as the style lays them out, and the content cap shaded where the frame is wider than `cap`.
   *  Plain frames, redrawn on rerun, as the value text is. */
  | { kind: 'grid'; frame: number; columns: number; gutter: number; margin: number; cap: number | null; color?: RGBA };

export interface SgRow {
  variableId: string;
  name: string;
  /** The name below the table's shared prefix: what ramp order sorts on and a miss report names the row by. */
  token: string;
  display: SwatchType;
  /** A color that lets what is behind it through, in any mode. Asked of the color: Color sample can set `display` to anything. */
  sheer?: true;
  cells: SgCell[];
  /** Phase 2: the specimen, when the row is not a color. */
  specimen?: SgSpecimen;
  /** Phase 2: values printed once per row, after the mode columns (a text style's family, weight, letter spacing).
   *  `always`: the chip is drawn whatever the Aliases toggle says, the plan having decided what it holds (#3171). */
  extra?: { value: string; alias: string | null; always?: boolean }[];
  /** The row's own collection, when it is not the table's (#2353: the focus ring's widths in the Border width table).
   *  Its cells' mode IDs are that collection's, and its specimens pin that collection. */
  collectionId?: string;
  /** On the Overview's palette rows: the title of the table the row is borrowed from, which its ramp is captioned with. */
  family?: string;
}

export interface SgTable {
  /** Stable across runs: `<type>|<collection>|<group path>`. */
  key: string;
  /** The key's first field: `color`, `dimension`, a font kind (`fontSize`) or `typography`. */
  type: string;
  kind: 'primitive' | 'semantic';
  page: string;
  collectionId: string;
  title: string;
  modes: readonly SgMode[];
  rows: SgRow[];
  /** A table of sizes better seen as shapes: heights, or squares. */
  shape?: 'height' | 'square';
  /** A section of the Overview sheet (#4488): which one. */
  overview?: OverviewPart;
  /** A Modes table's places: the modes and brands its cells are in (#4488). */
  columns?: readonly ModeColumn[];
  /** A semantic color table's path below its root, `color/text`: what a sheet's section says once for its rows. */
  path?: string;
  /** The group a fresh file draws it in (#2801), from the engine's table (`style-guide-groups.ts`), or null for a type
   *  with no group: it stands alone. Set by `planStyleGuide` once every table is planned. */
  group?: string | null;
}

export interface SgPlan {
  tables: SgTable[];
  notes: string[];
  /** The `tables` filter's names that match no table (#1778), as given. Each is also said in `notes`. */
  unmatched: string[];
}

type RGBA = { r: number; g: number; b: number; a: number };
const isRgba = (v: unknown): v is RGBA =>
  !!v && typeof v === 'object' && typeof (v as RGBA).r === 'number' && typeof (v as RGBA).g === 'number' && typeof (v as RGBA).b === 'number';
/** A tint's own value (#1646): a color, usually an alias, laid at an opacity of its own. */
const tintOf = (v: unknown): { color: unknown; opacity: unknown } | null => (!!v && typeof v === 'object' && 'color' in v && 'opacity' in v ? v as { color: unknown; opacity: unknown } : null);
/** The variable a value aliases, or a tint's color does; null for a literal. */
const aliasId = (v: unknown): string | null => {
  const a = (tintOf(v)?.color ?? v) as { type?: unknown; id?: unknown } | null | undefined;
  return !!a && typeof a === 'object' && a.type === 'VARIABLE_ALIAS' && typeof a.id === 'string' ? a.id : null;
};
/**
 * A TYPEFACE IS NOT DRAWN OR LISTED (#5642): a `core/font/typeface/<name>` holds the font its families alias, and a
 * family's row already prints that font. So it has no row, and a family that aliases one stays a primitive with no alias
 * to print, as it was when it held the font itself. Whether typefaces get a table of their own is the owner's call.
 */
const isTypeface = (v: SgVariable | undefined): boolean => !!v && v.resolvedType === 'STRING' && /(?:^|\/)font\/typeface\/[^/]+$/.test(v.name);
const to255 = (c: RGBA): RGB => ({ r: c.r * 255, g: c.g * 255, b: c.b * 255 });
const alphaOf = (c: RGBA): number => (typeof c.a === 'number' ? c.a : 1);

/** Numeric-aware order: `5 < 10 < 050 < 100 < 900`, words alphabetical. Primitive steps sort by this. */
export const naturalCompare = (a: string, b: string): number => {
  const as = a.split(/(\d+)/), bs = b.split(/(\d+)/);
  for (let i = 0; i < Math.min(as.length, bs.length); i++) {
    if (as[i] === bs[i]) continue;
    const an = /^\d+$/.test(as[i]), bn = /^\d+$/.test(bs[i]);
    if (an && bn) return Number(as[i]) - Number(bs[i]) || as[i].length - bs[i].length;
    return as[i] < bs[i] ? -1 : 1;
  }
  return as.length - bs.length;
};

/** Ramp order for a palette's steps: named values (`white`, `black`, `transparent`) first in the file's order,
 *  then numeric steps ascending (`5, 10, 025, 050, 100 … 950`). */
export const stepCompare = (a: string, b: string): number => {
  const an = /^\d+$/.test(a), bn = /^\d+$/.test(b);
  if (an !== bn) return an ? 1 : -1;
  return an ? Number(a) - Number(b) || a.length - b.length : 0;
};

/** How many leading path segments two names share — the tie-break that keeps a role's ground in its own root. */
const affinity = (a: string, b: string): number => {
  const x = a.split('/'), y = b.split('/');
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return i;
};

const commonPrefix = (paths: readonly string[][]): string[] => {
  if (!paths.length) return [];
  const out: string[] = [];
  for (let i = 0; ; i++) {
    const seg = paths[0][i];
    if (seg === undefined || paths.some((p) => p[i] !== seg)) return out;
    out.push(seg);
  }
};

const sentence = (s: string): string => {
  const w = s.replace(/[-_]/g, ' ');
  return w.charAt(0).toUpperCase() + w.slice(1);
};
/** A table's title from its family or palette name: sentence case, except that a one-letter word is a letter's name
 *  and keeps its capital, so the palette `brand-b-primary` reads "Brand B primary", as the Studio names the mode
 *  "Brand B" (#1729, owner decision 2026-11-19). */
const titleOf = (s: string): string => sentence(s).replace(/(^| )([a-z])(?= |$)/g, (_, sp: string, c: string) => sp + c.toUpperCase());

const pct = (a: number): string => `${Math.round(a * 100)}%`;
const hex2 = (n: number): string => Math.round(n * 255).toString(16).padStart(2, '0').toUpperCase();

/** A color in the chosen format. Translucent values carry their alpha in every format. */
export const formatColor = (c: RGBA, format: ValueFormat): string => {
  const a = Math.round(alphaOf(c) * 100) / 100;
  if (format === 'rgba') {
    const [r, g, b] = [c.r, c.g, c.b].map((x) => Math.round(x * 255));
    return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
  }
  if (format === 'hsl' || format === 'hsb') {
    const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b), d = max - min;
    let h = 0;
    if (d) h = max === c.r ? ((c.g - c.b) / d) % 6 : max === c.g ? (c.b - c.r) / d + 2 : (c.r - c.g) / d + 4;
    h = Math.round(((h * 60) + 360) % 360);
    let s: number, third: number;
    if (format === 'hsl') {
      third = (max + min) / 2;
      s = d ? d / (1 - Math.abs(2 * third - 1)) : 0;
    } else {
      third = max;
      s = max ? d / max : 0;
    }
    const body = `${h}, ${Math.round(s * 100)}%, ${Math.round(third * 100)}%`;
    return a < 1 ? `${format}(${body}, ${pct(a)})` : `${format}(${body})`;
  }
  const h = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return a < 1 ? `${h} · ${pct(a)}` : h;
};

/** A ratio as the table prints it: the engine's one formatter (#3697 L3), floored to two places, so a 4.499 never reads
 *  "4.50" beside a 4.5 floor. Re-exported under the name this module's readers import. */
export { formatRatio } from '@prism3/engine';

interface Index {
  byId: Map<string, SgVariable>;
  collections: Map<string, SgCollection>;
}

const defaultMode = (c: SgCollection | undefined): string | undefined => c?.defaultModeId ?? c?.modes[0]?.modeId;

/**
 * A variable's color in a mode, following aliases. An alias into the SAME collection resolves in the same
 * mode; one into another collection resolves in that collection's default mode — the value Figma shows for
 * a node that pins only this collection's mode. `pins` names the mode of another collection the node pins too.
 */
const NO_PINS: ReadonlyMap<string, string> = new Map();
const resolveColor = (ix: Index, v: SgVariable, modeId: string, pins: ReadonlyMap<string, string> = NO_PINS): RGBA | null => {
  let cur: SgVariable | undefined = v;
  let mode: string | undefined = modeId, share = 1;
  const modeIn = (from: SgVariable, to: SgVariable, m: string): string | undefined => (to.variableCollectionId === from.variableCollectionId ? m : pins.get(to.variableCollectionId) ?? defaultMode(ix.collections.get(to.variableCollectionId)));
  /** A tint's opacity, a percentage or an alias to one, as a share. */
  const shareOf = (v: unknown, from: SgVariable, m: string): number => {
    for (let at = from, hop = 0; hop < 16; hop++) {
      if (typeof v === 'number') return v / 100;
      const to = ix.byId.get(aliasId(v) ?? ''), next = to && modeIn(at, to, m);
      if (!to || !next) return 1;
      v = to.valuesByMode[next]; at = to; m = next;
    }
    return 1;
  };
  for (let hop = 0; cur && mode && hop < 16; hop++) {
    const raw: unknown = cur.valuesByMode[mode], tint = tintOf(raw);
    if (tint) share *= shareOf(tint.opacity, cur, mode);
    const plain = tint ? tint.color : raw;
    if (isRgba(plain)) return share === 1 ? plain : { ...plain, a: alphaOf(plain) * share };
    const next = aliasId(raw);
    if (!next) return null;
    const target = ix.byId.get(next);
    if (!target) return null;
    mode = modeIn(cur, target, mode);
    cur = target;
  }
  return null;
};

/** The variable at the end of a value's aliases, followed as `resolveColor` follows them; null for a literal. */
const lastAlias = (ix: Index, v: SgVariable, modeId: string): SgVariable | null => {
  let cur = v, mode: string | undefined = modeId;
  for (let hop = 0; hop < 16; hop++) {
    const target: SgVariable | undefined = mode ? ix.byId.get(aliasId(cur.valuesByMode[mode]) ?? '') : undefined;
    if (!target) return cur === v ? null : cur;
    if (target.variableCollectionId !== cur.variableCollectionId) mode = defaultMode(ix.collections.get(target.variableCollectionId));
    cur = target;
  }
  return cur;
};

/** A variable's role key in the contract — the LONGEST dotted suffix of its name that the contract names, so
 *  `…/inverse/text/primary` is `inverse.text.primary`, never `text.primary`. */
const roleKeyOf = (name: string, roles: ReadonlySet<string>): string | null => {
  const segs = name.split('/');
  for (let i = 0; i < segs.length; i++) {
    const k = segs.slice(i).join('.');
    if (roles.has(k)) return k;
  }
  return null;
};

/** The swatch a role draws with, from its name: text, icon or border by the first such segment, a
 *  translucent value as transparency, anything else the filled default. */
const autoDisplay = (segments: readonly string[], translucent: boolean): SwatchType => {
  const hit = segments.find((s) => s === 'text' || s === 'icon' || s === 'border');
  if (hit) return hit as SwatchType;
  return translucent ? 'transparency' : 'default';
};

/**
 * THE PLAN. One table per group of COLOR variables:
 *   • a PRIMITIVE collection (no variable in it aliases another) groups by parent path — one table per
 *     palette, drawn as a scale, rows in numeric step order;
 *   • a SEMANTIC collection groups by family — the first segment after the collection's shared prefix — rows
 *     in the file's own order, which is the engine's emission order.
 */
export const planStyleGuide = (catalog: SgCatalog, contract: SgContract | null, options: StyleGuideOptions = {}): SgPlan => {
  const notes: string[] = [];
  const format = options.valueFormat ?? 'hex';
  const wantTypes = (options.types ?? [...PHASE_TYPES]).map((t) => t.toLowerCase());
  const known = PHASE_TYPES.map((t) => t.toLowerCase());
  for (const t of wantTypes) if (!known.includes(t)) notes.push(`${t}: not in this phase — this phase draws ${PHASE_TYPES.join(', ')}`);
  const wantColor = wantTypes.includes('color');

  const ix: Index = {
    byId: new Map(catalog.variables.map((v) => [v.id, v])),
    collections: new Map(catalog.collections.map((c) => [c.id, c])),
  };
  const wantCollections = options.collections?.map((c) => c.toLowerCase());
  const contractByMode = new Map((contract ?? []).map((m) => [m.mode.toLowerCase(), m.roles]));
  const roleKeys = new Set<string>();
  for (const m of contract ?? []) for (const k of Object.keys(m.roles)) roleKeys.add(k);
  if (!contract && wantColor) notes.push('No saved brand in this file, so contrast reads "—". Run Update file with Theme ticked to save one.');

  catalog = drawable(catalog);
  const tables: SgTable[] = [];
  for (const col of wantColor ? catalog.collections : []) {
    if (wantCollections && !wantCollections.includes(col.name.toLowerCase())) continue;
    const vars = catalog.variables.filter((v) => v.variableCollectionId === col.id && v.resolvedType === 'COLOR');
    if (!vars.length) continue;
    const primitive = vars.every((v) => col.modes.every((m) => aliasId(v.valuesByMode[m.modeId]) === null));
    // ROOTS. A collection can hold the same tree under more than one root (`refds/color/…` and `pds3/color/…`):
    // no prefix is shared, but one is shared BELOW the first segment. Each root is then grouped on its own,
    // and a title names its root. A collection with no such shared sub-prefix is one tree, as before.
    const whole = commonPrefix(vars.map((v) => v.name.split('/').slice(0, -1)));
    const firsts = [...new Set(vars.map((v) => v.name.split('/')[0]))];
    const shared = whole.length === 0 && firsts.length > 1 ? commonPrefix(vars.map((v) => v.name.split('/').slice(1, -1))) : [];
    const multiRoot = shared.length > 0;
    const prefixOf = (name: string): string[] => (multiRoot ? [name.split('/')[0], ...shared] : whole);
    // A file mode the engine does not contract ("L (HC)") has no floors to measure against: said by name.
    if (!primitive && contract) for (const m of col.modes) if (!contractByMode.has(m.name.toLowerCase()))
      notes.push(`The ${m.name} mode in ${col.name} matches no mode the brand contracts (${contract.map((c) => c.mode).join(', ')}), so its contrast reads "—"`);

    // Group: by parent path for a primitive scale, by family for semantic roles, within each root. A variable
    // at the prefix itself has no group segment and lands in the base group. Keyed by the group's full path.
    // INVERSE SPLITS PER FAMILY (#2801, the owner's change of 2026-10-16): `inverse/text/primary` is in the Inverse
    // text table, not one Inverse table, so each inverse family can sit under the family it re-states. A role directly
    // under `inverse` keeps the Inverse table.
    const groups = new Map<string, { root: string; prefix: string[]; g: string; members: SgVariable[] }>();
    for (const v of vars) {
      const segs = v.name.split('/');
      const prefix = prefixOf(v.name);
      const depth = segs.length - prefix.length;
      const g = primitive ? segs.slice(prefix.length, -1).join('/')
        : depth > 2 && segs[prefix.length] === 'inverse' ? segs.slice(prefix.length, prefix.length + 2).join('/')
        : depth > 1 ? segs[prefix.length] : '';
      const path = [...prefix, ...(g ? g.split('/') : [])].join('/');
      if (!groups.has(path)) groups.set(path, { root: segs[0], prefix, g, members: [] });
      groups.get(path)!.members.push(v);
    }
    const groupsInRoot = (root: string): number => [...groups.values()].filter((x) => !multiRoot || x.root === root).length;
    for (const [path, { root, prefix, g, members }] of groups) {
      // The row's short name, the Token column's text in short mode (#2372): a primitive's STEP alone ("025"; the
      // title already names the palette and root), a role relative to its family ("primary" in Text).
      const display = (v: SgVariable): string => {
        const segs = v.name.split('/');
        return primitive ? segs[segs.length - 1] : segs.slice(prefix.length + (g ? g.split('/').length : 0)).join('/');
      };
      // RAMP ORDER for a scale (the owner's plugin sorted 10, 11, 112, 12); file order for roles.
      if (primitive) members.sort((a, b) => stepCompare(display(a), display(b)));
      // A collection holding more than one root names the root in every title ("Text — refds", "Core — refds base"),
      // since both roots draw the same families onto the same page.
      // An inverse family is "Inverse text": its own title, apart from "Text" (the tables filter matches a title).
      const family = !primitive && g.includes('/') ? g.split('/').join(' ') : g.split('/').pop()!;
      const title = g !== '' ? `${titleOf(family)}${multiRoot ? ` — ${root}` : ''}`
        : groupsInRoot(root) === 1 ? `${sentence(col.name)}${multiRoot ? ` — ${root}` : ''}`
        : `${sentence(col.name)} — ${multiRoot ? `${root} base` : 'base'}`;

      // A SHEET SHOWS LIGHT AND DARK (#4488): a semantic family is a section of one.
      const modes = primitive ? col.modes : sheetModes(col.modes);
      const rows: SgRow[] = members.map((v) => {
        const segs = v.name.split('/');
        const key = roleKeyOf(v.name, roleKeys);
        const tailSegs = key ? key.split('.') : segs.slice(prefix.length);
        const cells: SgCell[] = modes.map((m) => {
          const value = resolveColor(ix, v, m.modeId);
          const first = aliasId(v.valuesByMode[m.modeId]);
          const aliasVar = first ? ix.byId.get(first) : undefined;
          let groundId: string | null = null;
          let c: SgContrast | null = null;
          if (!primitive) {
            const roles = contractByMode.get(m.name.toLowerCase());
            const role = key && roles ? roles[key] : undefined;
            const ground = role && role.against !== 'self' ? groundVar(catalog, col, role.against, roleKeys, v.name) : null;
            groundId = ground?.id ?? fallbackGround(catalog, col, tailSegs, roleKeys, v.name)?.id ?? null;
            if (role && ground && role.min > 0 && value) {
              const gv = resolveColor(ix, ground, groundModeFor(ix, col, ground, m.modeId));
              if (gv) {
                const g255 = to255(gv);
                let ratio: number;
                if (role.model === 'ink-on-composite' && role.legibleFor) {
                  const inkVar = groundVar(catalog, col, role.legibleFor, roleKeys, v.name);
                  const iv = inkVar ? resolveColor(ix, inkVar, groundModeFor(ix, col, inkVar, m.modeId)) : null;
                  ratio = iv ? contrast(to255(iv), composite(g255, to255(value), alphaOf(value))) : NaN;
                } else {
                  const fg = alphaOf(value) < 1 ? composite(g255, to255(value), alphaOf(value)) : to255(value);
                  ratio = contrast(fg, g255);
                }
                if (Number.isFinite(ratio)) c = { ratio, min: role.min, pass: ratio >= role.min };
              }
            }
          }
          const step = !primitive && options.aliases !== false ? lastAlias(ix, v, m.modeId) : null;
          return {
            ...(primitive ? {} : { from: step ? stepOf(step.name) : '', note: contrastLine(c, contractByMode.has(m.name.toLowerCase())) }),
            modeId: m.modeId,
            modeName: m.name,
            value: value ? formatColor(value, format) : '—',
            alias: aliasVar ? aliasVar.name : null,
            raw: `${first ?? ''}|${value ? [value.r, value.g, value.b, value.a ?? 1].map((n) => Math.round(n * 1e6) / 1e6).join(',') : ''}`,
            groundId,
            contrast: c,
          };
        });
        const translucent = col.modes.some((m) => { const r = resolveColor(ix, v, m.modeId); return !!r && alphaOf(r) < 1; });
        const auto = autoDisplay(primitive ? [] : tailSegs, translucent);
        return {
          variableId: v.id,
          name: v.name,
          token: display(v),
          display: options.display && options.display !== 'auto' ? options.display : auto,
          ...(translucent ? { sheer: true as const } : {}),
          cells,
        };
      });

      tables.push({
        // Keyed by the collection's ID and the group's FULL path, so neither a renamed collection nor a sibling
        // group that shortens the shared prefix moves the key and duplicates the table.
        key: `color|${col.id}|${path}`,
        type: 'color',
        kind: primitive ? 'primitive' : 'semantic',
        page: primitive ? PRIMITIVE_PAGE : SEMANTIC_PAGE,
        collectionId: col.id,
        title,
        modes,
        rows,
        ...(primitive ? {} : { path: path.split('/').slice(multiRoot || prefix.length < 2 ? 0 : 1).join('/') }),
      });
    }
    if (!primitive) tables.push(...planModes(ix, col, vars, prefixOf, format));
  }
  // NO FONT-SIZE TABLE FOR THE TEXT STYLES' RESPONSIVE COLLECTION (owner decision, #2371 Q133 A). Its sizes are the
  // text styles' own, per mode, and the Text styles table prints them in context; the raw scale is the primitives' Font
  // size table. Dropped before titles are made unique, so the font-size table left keeps its plain title.
  const responsive = responsiveCollection(catalog.textStyles ?? [], ix);
  tables.push(...planVariableTables(catalog, ix, options, wantTypes, wantCollections, notes)
    .filter((t) => !(t.type === 'fontSize' && responsive && t.collectionId === responsive.id)));
  if (wantTypes.includes('typography') && !wantCollections) tables.push(...planTextStyles(catalog, ix));
  if (wantTypes.includes('shadow') && !wantCollections) tables.push(...planEffectStyles(catalog, format));
  if (wantTypes.includes('gradient') && !wantCollections) tables.push(...planGradientStyles(catalog, ix, options, format));
  if (wantTypes.includes('grid') && !wantCollections) tables.push(...planGridTable(catalog, ix, options));
  if (wantTypes.includes('animation') && !wantCollections) tables.push(...planAnimationStyles(catalog));
  // THE OVERVIEW FIRST (#4488, PR 8), from the tables above. A run narrowed to types without them plans them for it.
  if (wantTypes.includes('overview') && !wantCollections) {
    const all = options.types ? planStyleGuide(catalog, contract, { ...options, types: undefined, tables: undefined }).tables : tables;
    tables.unshift(...overviewTables(all.filter((t) => !t.overview), catalog, SEMANTIC_PAGE, (v) => {
      const col = ix.collections.get(v.variableCollectionId), n = col ? resolveLiteral(ix, v, defaultMode(col)!) : null;
      return typeof n === 'number' ? n : null;
    }));
  }
  // PHASE 2 TITLES ARE UNIQUE (proposed, owner to confirm): two collections can both hold a font-size table (`core`
  // and `type-sets`), so a title two phase-2 tables share names its collection, "Font size (core)". The tables filter
  // matches a title, so a shared one would draw both. Color titles are phase 1's and unchanged.
  // A PHASE-2 TITLE THAT A COLOR TABLE ON THE SAME PAGE ALREADY HAS takes its collection the same way (#2729, owner
  // decision A): a dimension collection named like a color family (`border`) is "Border (border)" beside the border
  // colors' "Border".
  // Two collections with a Modes section of one title: each says its own.
  for (const t of tables.filter((x) => x.columns)) if (tables.some((x) => x !== t && x.columns && x.key.split('|')[2] === t.key.split('|')[2] && x.collectionId !== t.collectionId)) {
    const col = catalog.collections.find((c) => c.id === t.collectionId);
    if (col) t.title = `${t.title} (${col.name})`;
  }
  const phase2 = tables.filter((t) => t.type !== 'color');
  const colorTitles = new Set(tables.filter((t) => t.type === 'color').map((t) => `${t.page}\n${t.title}`));
  const shared = new Set(phase2.filter((t) => phase2.filter((u) => u.title === t.title).length > 1).map((t) => t.title));
  for (const t of phase2) if (shared.has(t.title) || colorTitles.has(`${t.page}\n${t.title}`)) {
    const col = catalog.collections.find((c) => c.id === t.collectionId);
    if (col) t.title = `${t.title} (${col.name})`;
  }
  // THE GROUP A FRESH FILE DRAWS IT IN (#2801, Q378 decision 1): by type and tier, never by family name. A semantic
  // dimension table whose every row is a radius is Shape and depth's (the kind is read from scopes and names, `varKind`); an
  // inverse color family is Inverse colors' (owner decision, 2026-10-19).
  for (const t of tables) t.group = styleGuideGroupOf({ type: t.type, tier: t.kind, allRadius: t.rows.length > 0 && t.rows.every((r) => r.specimen?.kind === 'radius'), inverse: isInverseKey(t.key), interactive: pathSegs(t.key).includes('interactive'), overlay: /\/(scrim|veil)$/.test(t.key), modes: !!t.columns, container: t.type === 'dimension' && t.page === GRIDS_PAGE });
  return narrow(tables, notes, options.tables);
};

/** A color table's inverse family: an `inverse` segment in its path. */
const pathSegs = (key: string): string[] => key.split('|').slice(2).join('|').split('/');
const isInverseKey = (key: string): boolean => key.startsWith('color|') && pathSegs(key).includes('inverse');
// ── Phase 2: dimension, font variables and text styles (#259) ─────────────────────────────────────────
/** What a FLOAT or STRING variable documents. The dimension kinds (`spacing`, `size`, `radius`, `scale`) draw in one
 *  `dimension` table per collection; each font kind draws its own table; the rest wait for phase 3. */
export type VarKind = 'spacing' | 'size' | 'radius' | 'scale' | FontKind
  | 'fontStyle' | 'paragraphSpacing' | 'paragraphIndent' | 'effect' | 'gradient' | 'duration' | 'motion'
  | 'opacity' | 'borderWidth' | 'iconSize' | 'breakpoint' | 'grid' | 'container' | 'other';

/** A scope that names ONE property that is not a length on a frame: the variable is that property, whatever its
 *  name. The dimension scopes (WIDTH_HEIGHT, GAP, CORNER_RADIUS, STROKE_FLOAT) are read below, after the name. */
const PROPERTY_SCOPE: Record<string, VarKind> = {
  FONT_FAMILY: 'fontFamily', FONT_SIZE: 'fontSize', FONT_WEIGHT: 'fontWeight', LINE_HEIGHT: 'lineHeight', LETTER_SPACING: 'letterSpacing', FONT_STYLE: 'fontStyle',
  PARAGRAPH_SPACING: 'paragraphSpacing', PARAGRAPH_INDENT: 'paragraphIndent', EFFECT_FLOAT: 'effect', OPACITY: 'opacity', TEXT_CONTENT: 'other',
};
/** The scopes a length on a frame takes: a variable scoped to these alone is a dimension. */
const DIMENSION_SCOPES = new Set(['WIDTH_HEIGHT', 'GAP', 'CORNER_RADIUS', 'STROKE_FLOAT']);
/** The kinds a later phase draws, as the note names them. A font style a text style binds is not one: the Text styles
 *  table prints it in its Style column (#2353, Q161 A). One no text style binds is drawn nowhere, so it is named here. */
const LATER_KIND: Partial<Record<VarKind, string>> = {
  fontStyle: 'font style', paragraphSpacing: 'paragraph spacing', paragraphIndent: 'paragraph indent', effect: 'shadow and effect', gradient: 'gradient',
  duration: 'duration', motion: 'motion',
  other: 'other number or string',
};
/** The kinds the Grids table prints (#3171): a breakpoint's min width and a grid's columns, gutter and margin, per mode. */
const GRID_KINDS: readonly VarKind[] = ['breakpoint', 'grid'];
/** Whether a file has a Grids table to draw (#3171): a grid style, or a `grid/*` variable whose collection's modes are the
 *  breakpoints. A breakpoint variable alone has no row to sit in, so it stays a later phase. */
const hasGridTable = (catalog: SgCatalog): boolean => !!catalog.gridStyles?.length || catalog.variables.some((v) => varKind(v) === 'grid');

/**
 * A FLOAT or STRING variable's kind, from its SCOPES first and its NAME second (proposed, owner to confirm).
 *   1. A scope naming one property that is not a frame length is that property: `FONT_SIZE` a font size,
 *      `PARAGRAPH_SPACING` a paragraph spacing, `EFFECT_FLOAT` a shadow or effect, `OPACITY` an opacity.
 *   2. Then the name, read per segment and per word, in any case and camelCase included (`lineHeight`,
 *      `letter-spacing` and `letterspacing` read alike). The later-phase families come first (a gradient, a shadow, a
 *      duration or other motion value, a breakpoint, a grid, an opacity, an icon size, a border width, a paragraph
 *      spacing), so a `grid/gutter` is not drawn as spacing today and redrawn as a grid tomorrow, and a
 *      `motion/duration/200` is never drawn as a 200px bracket. Then the font kinds, a radius, a spacing, a size.
 *   3. Last, a dimension by scope or name: a variable scoped to frame lengths alone, or named `dimension` or
 *      `scale`, is a plain `scale` (`core/dimension/*`). ANYTHING ELSE IS `other`, a later phase: a FLOAT the name
 *      and scopes do not place is never drawn as a length (#259 review of `4faeb98a`: Prism2's unscoped
 *      `pds/motion/duration/*` drew as "200px · 12.5rem" brackets).
 * A TIMING is a `duration` and an EASING is `motion` (#2412). Any other type that is not a FLOAT or STRING: null.
 */
export const varKind = (v: SgVariable): VarKind | null => {
  // Figma's motion types (#2412) are motion by type, whatever their name: a later phase, named in the note.
  if (v.resolvedType === 'TIMING') return 'duration';
  if (v.resolvedType === 'EASING') return 'motion';
  if (v.resolvedType !== 'FLOAT' && v.resolvedType !== 'STRING') return null;
  const scopes = (v.scopes ?? []).filter((s) => s !== 'ALL_SCOPES');
  // Each segment whole, separators dropped ("lineheight", "paragraphspacing"), and each word in it ("line", "height").
  // A role names the property it is a role of: `line-height-role/tight` is a line height.
  const rawSegs = v.name.split('/').map((s) => s.replace(/-role$/, ''));
  const joined = new Set(rawSegs.map((s) => s.toLowerCase().replace(/[-_\s]/g, '')));
  const words = new Set(rawSegs.flatMap((s) => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[-_\s]+/)).filter(Boolean));
  const has = (...w: string[]): boolean => w.some((x) => joined.has(x) || words.has(x));
  const only = (s: string): boolean => scopes.length > 0 && scopes.every((x) => x === s);
  const property = [...new Set(scopes.map((s) => PROPERTY_SCOPE[s]))];
  if (scopes.length && property.length === 1 && property[0]) return property[0];
  if (has('gradient')) return 'gradient';
  if (has('shadow', 'effect', 'elevation', 'blur')) return 'effect';
  if (has('duration', 'delay')) return 'duration';
  if (has('motion', 'animation', 'transition', 'easing', 'spring')) return 'motion';
  if (v.resolvedType === 'STRING') return has('family', 'fontfamily') ? 'fontFamily' : has('style', 'fontstyle') ? 'fontStyle' : 'other';
  if (has('paragraphspacing')) return 'paragraphSpacing';
  if (has('paragraphindent')) return 'paragraphIndent';
  if (has('breakpoint', 'breakpoints')) return 'breakpoint';
  if (has('grid')) return 'grid';
  if (has('opacity', 'alpha')) return 'opacity';
  if (has('icon')) return 'iconSize';
  if (has('borderwidth', 'strokewidth', 'stroke') || (has('border') && has('width')) || only('STROKE_FLOAT')) return 'borderWidth';
  const font = has('font', 'type', 'typography', 'fontfluid');
  if (has('fontsize') || (font && has('size'))) return 'fontSize';
  if (has('lineheight', 'leading')) return 'lineHeight';
  if (has('letterspacing', 'tracking')) return 'letterSpacing';
  if (has('fontweight') || (font && has('weight'))) return 'fontWeight';
  if (has('radius', 'corner', 'cornerradius') || only('CORNER_RADIUS')) return 'radius';
  if (only('GAP') || has('space', 'spacing', 'gap', 'padding', 'inset', 'margin')) return 'spacing';
  // A CONTAINER WIDTH (#3171): drawn as a dimension, in the Container table on Grids & layouts. Decided after a radius,
  // a border width and a spacing, so a `border/radius/container/*` corner stays a radius, drawn with Borders.
  if (has('container')) return 'container';
  if (only('WIDTH_HEIGHT') || has('size', 'height', 'width')) return 'size';
  if ((scopes.length && scopes.every((s) => DIMENSION_SCOPES.has(s))) || has('dimension', 'dimensions', 'scale')) return 'scale';
  return 'other';
};
/** The kinds drawn in a collection's `dimension` table. An icon size is one (#2353, owner direction: "in the existing size
 *  and dimension tables, not a type of its own"), drawn as a size is. */
const DIMENSION_KINDS: readonly VarKind[] = ['spacing', 'size', 'radius', 'scale', 'iconSize', 'container'];
/** The table type a kind draws in: `dimension`, `borderWidth`, `opacity`, a font kind, or null for a later phase. */
const typeOfKind = (k: VarKind): string | null =>
  DIMENSION_KINDS.includes(k) ? 'dimension' : k === 'borderWidth' || k === 'opacity' || (FONT_KINDS as readonly string[]).includes(k) ? k : null;
const FONT_LABEL: Record<FontKind, string> = { fontFamily: 'Font family', fontSize: 'Font size', fontWeight: 'Font weight', lineHeight: 'Line height', letterSpacing: 'Letter spacing' };
/** A non-dimension table's title and the noun its description counts (#2353 adds border width and opacity). */
const TYPE_LABEL: Record<string, string> = { ...FONT_LABEL, borderWidth: 'Border width', opacity: 'Opacity' };
/** An opacity as the table prints it: Figma stores a layer opacity variable in percent (0–100), and so does the engine. */
export const formatOpacity = (n: number): string => `${trimNum(n, 2)}%`;

// `trimNum` and `formatPx` live in the leaf `format-px.ts` (#5269), so `doc-block.ts` can print a length without
// importing this file; `formatPx` is re-exported here for this file's callers.
export { formatPx };
/** The same length in REM at a 16px base (`REM_BASE`), for the REM column. */
export const formatRem = (px: number): string => `${trimNum(px / REM_BASE, 4)}rem`;
/** Whether a table's lengths get a REM column: the `rem` option, on by default. Every value column prints its base
 *  value; there is no option to leave it out (owner decision 20: the Pixels toggle is removed). */
const remOn = (o: StyleGuideOptions): boolean => o.rem !== false;
/** The style name of each numeric weight, the names Figma's font menus use. */
const WEIGHT_NAME: Record<number, string> = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
export const weightName = (w: number): string | undefined => WEIGHT_NAME[Math.round(w / 100) * 100];
/** The numeric weight a style name reads as ("Semi Bold Italic" → 600), or undefined when no weight word is in it. */
export const weightOf = (style: string): number | undefined => {
  const s = style.toLowerCase().replace(/[-_\s]/g, '');
  const order: [string, number][] = [['extralight', 200], ['ultralight', 200], ['semibold', 600], ['demibold', 600], ['extrabold', 800], ['ultrabold', 800],
    ['thin', 100], ['light', 300], ['regular', 400], ['medium', 500], ['bold', 700], ['black', 900], ['heavy', 900], ['italic', 400]];
  return order.find(([w]) => s.includes(w))?.[1];
};
const formatWeight = (w: number): string => { const n = weightName(w); return n ? `${trimNum(w, 0)} · ${n}` : trimNum(w, 0); };
/** A text style's line height: pixels as a length, a percentage as it is stored, AUTO as "auto". */
const formatLineHeight = (lh: SgTextStyle['lineHeight']): string =>
  !lh || lh.unit === 'AUTO' ? 'auto' : lh.unit === 'PERCENT' ? `${trimNum(lh.value ?? 0, 2)}%` : formatPx(lh.value ?? 0);

/**
 * A FILE WITH `scripts` SHOWS LATIN AND ARABIC IN ONE ROW (#5510, #5818). The text styles bind the `script` collection
 * there, a layer hidden from every picker, so the catalog leaves that collection out, each style's binding is read as the
 * variable its default mode, Latin, aliases, and what the style is in Arabic is kept beside it (`arabic`). The layer's
 * values by viewport stay readable, for a size that changes with it, and draw no table.
 */
const isScriptFluid = (v: { name: string }): boolean => /^[^/]+\/script-fluid\//.test(v.name);
/** A script's cut that a brand or mode moves, and its `brand` twin (#5510): Arabic's own, so no table lists it. */
const isScriptCut = (v: { name: string }): boolean => /^[^/]+\/(brand\/)?core\/font\/script-style\//.test(v.name);
const latinOf = (catalog: SgCatalog): SgCatalog => {
  const col = catalog.collections.find((c) => c.name === SCRIPT_COLLECTION);
  const layer = new Map(catalog.variables.filter((v) => v.variableCollectionId === col?.id && /^[^/]+\/script\/font\//.test(v.name)).map((v) => [v.id, v] as const));
  if (!col || !layer.size) return catalog;
  const mode = defaultMode(col)!, arabic = col.modes.find((m) => m.name === 'arabic')?.modeId;
  const ix: Index = { byId: new Map(catalog.variables.map((v) => [v.id, v])), collections: new Map(catalog.collections.map((c) => [c.id, c])) };
  /** A cut's variable leaves the catalog, so its value is read here. */
  const inArabic = (v: SgVariable): unknown => { const raw = v.valuesByMode[arabic!], to = ix.byId.get(aliasId(raw) ?? ''); return to && isScriptCut(to) ? resolveLiteral(ix, to, defaultMode(ix.collections.get(to.variableCollectionId)) ?? '') : raw; };
  return {
    ...catalog,
    collections: catalog.collections.filter((c) => c !== col),
    variables: catalog.variables.filter((v) => v.variableCollectionId !== col.id && !isScriptCut(v)),
    textStyles: catalog.textStyles?.map((s) => ({ ...s,
      ...(arabic && Object.values(s.boundVariables ?? {}).some((b) => b?.id && layer.has(b.id)) ? { arabic: { modeId: arabic, values: Object.fromEntries(Object.entries(s.boundVariables ?? {}).flatMap(([f, b]) => { const v = layer.get(b?.id ?? ''); return v ? [[f, inArabic(v)]] : []; })) } } : {}),
      boundVariables: Object.fromEntries(Object.entries(s.boundVariables ?? {}).flatMap(([field, b]) => {
      const v = b?.id ? layer.get(b.id) : undefined;
      if (!v) return [[field, b]];
      const to = aliasId(v.valuesByMode[mode]);
      return to ? [[field, { id: to }]] : [];
    })) })),
  };
};

const WHITE_255: RGB = { r: 255, g: 255, b: 255 };
/**
 * THE MODES SHEET (#4488, Q4488.4 A; #2807): every color role in every mode and brand, where a file has more than the two modes
 * the color sheets show, or more than one brand. A brand is a mode of the hidden brand layer, which the roles are read through,
 * so a column is a mode of the roles' own collection in one brand. With more than one brand, the roles that differ between them
 * are a section with a column for each mode of each brand, and the others one with the first brand's columns alone.
 */
const planModes = (ix: Index, col: SgCollection, vars: readonly SgVariable[], prefixOf: (name: string) => string[], format: ValueFormat): SgTable[] => {
  const reaches = (v: SgVariable): string | null => { const at = aliasId(Object.values(v.valuesByMode)[0]), to = at ? ix.byId.get(at)?.variableCollectionId : undefined; return to && ix.collections.get(to)?.internal ? to : null; };
  const layer = ix.collections.get(vars.map(reaches).find(Boolean) ?? ''), brands = layer && layer.modes.length > 1 ? layer.modes : [null];
  if (brands.length < 2 && col.modes.length <= sheetModes(col.modes).length) return [];
  const columns = brands.flatMap((b) => col.modes.map((m, i): ModeColumn => ({ name: modeWords(m.name), starts: i === 0, ...(b ? { brand: brandWords(b.name) } : {}),
    pins: [{ collectionId: col.id, modeId: m.modeId }, ...(b ? [{ collectionId: layer!.id, modeId: b.modeId }] : [])] })));
  const colorIn = (v: SgVariable, c: ModeColumn): RGBA | null => resolveColor(ix, v, c.pins[0].modeId, new Map(c.pins.slice(1).map((p) => [p.collectionId, p.modeId])));
  const rawOf = (c: RGBA | null): string => (c ? [c.r, c.g, c.b, c.a ?? 1].map((n) => Math.round(n * 1e6) / 1e6).join(',') : '');
  const out: SgTable[] = [];
  const prefixes = new Set(vars.map((v) => prefixOf(v.name).join('/')));
  for (const prefix of prefixes) {
    const mine = vars.filter((v) => prefixOf(v.name).join('/') === prefix), page = mine.find((v) => v.name === [prefix, 'background/primary'].filter(Boolean).join('/'));
    const grounds = columns.map((c) => (page ? colorIn(page, c) : null));
    const rows = mine.map((v): SgRow => ({ variableId: v.id, name: v.name, token: v.name.split('/').slice(prefix ? prefix.split('/').length : 0).join('/'), display: 'default',
      cells: columns.map((c, i): SgCell => {
        const value = colorIn(v, c), sheer = !!value && alphaOf(value) < 1, ground = grounds[i];
        const shown = value && (sheer ? composite(ground ? to255(ground) : WHITE_255, to255(value), alphaOf(value)) : to255(value));
        return { modeId: c.pins.map((p) => p.modeId).join('+'), modeName: c.name, value: value ? formatColor(value, format) : '—', alias: null, raw: rawOf(value), groundId: null, contrast: null,
          ink: shown && contrast(shown, WHITE_255) >= 4.5 ? 'white' : 'black', ...(sheer ? { sheer } : {}) };
      }) }));
    const n = col.modes.length, differs = (r: SgRow): boolean => r.cells.some((c, i) => c.raw !== r.cells[i % n].raw);
    const first = (r: SgRow): SgRow => ({ ...r, cells: r.cells.slice(0, n) });
    const table = (key: string, title: string, of: SgRow[], cs: readonly ModeColumn[]): void => {
      if (of.length) out.push({ key: `color|${col.id}|${[prefix, '~modes', key].filter(Boolean).join('/')}`, type: 'color', kind: 'semantic', page: SEMANTIC_PAGE, collectionId: col.id, title: prefixes.size > 1 ? `${title} — ${prefix.split('/')[0]}` : title, modes: col.modes, rows: of, columns: cs });
    };
    if (brands.length > 1) table('brands', 'Colors that change with the brand', rows.filter(differs), columns);
    table('', brands.length > 1 ? 'Colors every brand shares' : 'Colors in every mode', rows.filter((r) => !differs(r)).map(first), columns.slice(0, n));
  }
  return out;
};
/** A mode's and a brand's name in words: "HC dark" for `hc-dark`, "Brand B" for `brand-b`. */
const modeWords = (name: string): string => name.replace(/[-_]+/g, ' ').replace(/^hc\b/i, 'HC').replace(/^./, (c) => c.toUpperCase());
const brandWords = (name: string): string => name.replace(/[-_]+/g, ' ').replace(/(^| )[a-z]/g, (c) => c.toUpperCase());

/**
 * THE BRAND LAYER IS NEVER DRAWN (#5904). In a file with an added brand, a `brand` collection hidden from publishing carries
 * each brand's values to the real tokens, which alias it. So it stays in the catalog, where a value is read through it, and
 * leaves what a table or the page lists. Named, not "every hidden collection": `core`, the palettes and raw sizes, is hidden
 * too, and it is drawn. A `brand` collection holding anything published is a designer's own.
 */
const isBrandLayer = (c: { id: string; name: string }, vs: readonly { variableCollectionId: string; hiddenFromPublishing?: boolean }[]): boolean => {
  const own = c.name === BRAND_COLLECTION ? vs.filter((v) => v.variableCollectionId === c.id) : [];
  return own.length > 0 && own.every((v) => v.hiddenFromPublishing === true);
};
const drawable = (catalog: SgCatalog): SgCatalog => {
  const hidden = new Set(catalog.collections.filter((c) => c.internal).map((c) => c.id));
  return hidden.size ? { ...catalog, collections: catalog.collections.filter((c) => !hidden.has(c.id)), variables: catalog.variables.filter((v) => !hidden.has(v.variableCollectionId)) } : catalog;
};

/** A variable's literal in a mode, following aliases the way `resolveColor` does: a number, a string, or null. */
const resolveLiteral = (ix: Index, v: SgVariable, modeId: string): unknown => {
  let cur: SgVariable | undefined = v;
  let mode: string | undefined = modeId;
  for (let hop = 0; cur && mode && hop < 16; hop++) {
    const raw: unknown = cur.valuesByMode[mode];
    const next = aliasId(raw);
    if (!next) return raw ?? null;
    const target = ix.byId.get(next);
    if (!target) return null;
    mode = target.variableCollectionId === cur.variableCollectionId ? mode : defaultMode(ix.collections.get(target.variableCollectionId));
    cur = target;
  }
  return null;
};

/** Sort a table's rows in RAMP ORDER when every row is one step (`0, 025, 050 … 1200`; `none, sm, md` keep the file's
 *  order), and keep the file's order when a row is a path (`xs/height`). */
const rampSort = <T extends { token: string }>(rows: T[]): T[] =>
  rows.every((r) => !r.token.includes('/')) ? [...rows].sort((a, b) => stepCompare(a.token, b.token)) : rows;

/**
 * THE DIMENSION AND FONT-VARIABLE TABLES (#259 phase 2). One table per collection (and root) per type: every
 * dimension variable in a collection in one `dimension` table, each font kind in its own. PRIMITIVE when no variable
 * in the table aliases another (`core/dimension/*`, on `↳ Primitive tokens`), SEMANTIC otherwise (`space`, `radius`,
 * on `↳ Semantic tokens`), the phase 1 rule applied per table. One specimen + value column per mode, as color.
 */
const planVariableTables = (catalog: SgCatalog, ix: Index, options: StyleGuideOptions, wantTypes: readonly string[],
  wantCollections: readonly string[] | undefined, notes: string[]): SgTable[] => {
  const out: SgTable[] = [];
  const later = new Map<string, number>();
  const wanted = (c: SgCollection | undefined): boolean => !!c && (!wantCollections || wantCollections.includes(c.name.toLowerCase()));
  // THE FONT STYLES THE TEXT STYLES BIND (#2353, Q161 A): printed in the Text styles table's Style column, so they are
  // drawn, and are no later phase.
  const styleBound = new Set((catalog.textStyles ?? []).map((s) => s.boundVariables?.fontStyle?.id).filter((id): id is string => !!id));
  // ONE BORDER WIDTH TABLE (#2353, owner direction: the focus ring's width and offset "go in with the border widths, not a
  // table of their own"): every border-width variable in the run's collections, in the file's order, drawn in the table
  // of the first collection that holds one (`border-width`), which keys it.
  // A family that aliases its typeface reads as it did when it held the font itself (#5642, `isTypeface`).
  const drawnAlias = (v: SgVariable, modeId: string): string | null => {
    const a = aliasId(v.valuesByMode[modeId]);
    return a && isTypeface(ix.byId.get(a)) ? null : a;
  };
  const border = catalog.variables.filter((v) => varKind(v) === 'borderWidth' && wanted(ix.collections.get(v.variableCollectionId)));
  const borderHome = catalog.collections.find((c) => border.some((v) => v.variableCollectionId === c.id));
  for (const col of catalog.collections) {
    if (!wanted(col)) continue;
    const buckets = new Map<string, { v: SgVariable; kind: VarKind }[]>();
    for (const v of catalog.variables) {
      if (v.variableCollectionId !== col.id || isTypeface(v) || isScriptFluid(v)) continue;
      const kind = varKind(v);
      if (!kind) continue;
      const type = typeOfKind(kind);
      if (!type) {
        if (kind === 'fontStyle' && styleBound.has(v.id)) continue;
        // Printed in the Grids table (#3171), when the file has one, so no later phase.
        if (GRID_KINDS.includes(kind) && hasGridTable(catalog)) continue;
        const l = LATER_KIND[kind] ?? kind; later.set(l, (later.get(l) ?? 0) + 1); continue;
      }
      if (!wantTypes.includes(type.toLowerCase())) continue;
      if (type === 'borderWidth') continue;
      if (!buckets.has(type)) buckets.set(type, []);
      buckets.get(type)!.push({ v, kind });
    }
    if (col === borderHome && wantTypes.includes('borderwidth')) buckets.set('borderWidth', border.map((v) => ({ v, kind: 'borderWidth' as VarKind })));
    // A row from another collection reads the column's mode by its name there, else that collection's default mode.
    const modeIn = (v: SgVariable, m: SgMode): string => {
      if (v.variableCollectionId === col.id) return m.modeId;
      const own = ix.collections.get(v.variableCollectionId);
      return own?.modes.find((x) => x.name === m.name)?.modeId ?? defaultMode(own) ?? m.modeId;
    };
    for (const [type, members] of buckets) {
      // ROOTS, as for color: the same tree under two first segments (`refds/space/…`, `pds3/space/…`) is one table each.
      const firsts = [...new Set(members.map((m) => m.v.name.split('/')[0]))];
      const whole = commonPrefix(members.map((m) => m.v.name.split('/').slice(0, -1)));
      const multiRoot = whole.length === 0 && firsts.length > 1 && commonPrefix(members.map((m) => m.v.name.split('/').slice(1, -1))).length > 0;
      const literal = (m: { v: SgVariable }): boolean => col.modes.every((md) => drawnAlias(m.v, modeIn(m.v, md)) === null);
      for (const root of multiRoot ? firsts : [null]) {
        const inRoot = members.filter((m) => root === null || m.v.name.split('/')[0] === root);
        // FONT WEIGHT SPLITS (owner decision, #2371 Q133 A): the raw weights are primitives, drawn on Primitive tokens
        // beside font family and size; the weight roles that alias them stay on Semantic tokens. One table held both,
        // and a table with any alias in it is semantic, so the raw weights were drawn as roles. Line heights and letter
        // spacings split the same way.
        const split = (type === 'fontWeight' || type === 'lineHeight' || type === 'letterSpacing') && inRoot.some(literal) && !inRoot.every(literal);
        for (const mine of split ? [inRoot.filter(literal), inRoot.filter((m) => !literal(m))] : [inRoot]) {
          const prefix = commonPrefix(mine.map((m) => m.v.name.split('/').slice(0, -1)));
          // RADII ARE ROLES WHATEVER HOLDS THEM (#4488): a brand's corners are plain numbers in a `radius` collection, and
          // are drawn with Shape and depth. A scale under `core` stays a primitive.
          const radii = type === 'dimension' && mine.every((m) => m.kind === 'radius') && !prefix.includes('core');
          const primitive = !radii && mine.every(literal);
          // A LINE HEIGHT OR A LETTER SPACING KEPT AS A SHARE OF THE SIZE (1.05, -0.04) IS PRINTED AS ONE: 105%, -4%. No
          // line is under 4px high, and no table of tracking in px holds nothing above a fifth of one.
          const most = type === 'lineHeight' ? 4 : type === 'letterSpacing' ? 0.2 : 0;
          const share = most > 0 && mine.every((m) => col.modes.every((md) => { const x = resolveLiteral(ix, m.v, modeIn(m.v, md)); return typeof x !== 'number' || Math.abs(x) < most; }));
          // A TABLE OF CONTAINER WIDTHS IS DRAWN ON GRIDS & LAYOUTS (#3171, Q3171.5 A): moved there unchanged, its key
          // kept, so a file drawn before keeps its table (`relocateTables`).
          const container = type === 'dimension' && mine.every((m) => m.kind === 'container');
          // DRAFT for the owner (#2371): the roles' title when the weights are split, so the two tables' titles differ.
          // AN ICON-SIZE TABLE IS "Icon size" (#2728, owner decision Q341 A): titled from its collection it read "Icon",
          // the icon colors' title on the same page. The key is unchanged, so a rerun retitles the table in place.
          // A TABLE OF HEIGHTS IS "Control height", as the approved drawing names it (#4488); a rerun retitles it the same way.
          const icons = type === 'dimension' && mine.every((m) => m.kind === 'iconSize');
          const heights = type === 'dimension' && !primitive && mine.every((m) => /\/(min-)?height$/.test(m.v.name));
          const unrooted = type === 'dimension'
            ? (icons ? 'Icon size' : heights ? 'Control height' : primitive && prefix.length ? sentence(prefix[prefix.length - 1]) : sentence(col.name))
            : split && !primitive ? `${TYPE_LABEL[type]} roles` : TYPE_LABEL[type];
          const title = root ? `${unrooted} — ${root}` : unrooted;
          // A REM COLUMN after each Value column, in a table of lengths (dimension, border width, font size, line height,
          // letter spacing), when REM is on (owner decision, 2026-09-29). A family, a weight or an opacity is not a length.
          const lengths = remOn(options) && !share && (type === 'dimension' || type === 'borderWidth' || type === 'fontSize' || type === 'lineHeight' || type === 'letterSpacing');
          const rows: SgRow[] = rampSort(mine.map(({ v, kind }) => {
            const cells: SgCell[] = col.modes.map((m) => {
              const modeId = modeIn(v, m);
              const lit = resolveLiteral(ix, v, modeId);
              const first = drawnAlias(v, modeId);
              const aliasVar = first ? ix.byId.get(first) : undefined;
              const num = typeof lit === 'number' ? lit : null;
              const str = typeof lit === 'string' ? lit : null;
              const value = num === null ? (str ?? '—')
                : type === 'fontWeight' ? formatWeight(num) : type === 'opacity' ? formatOpacity(num) : share ? `${trimNum(num * 100, 2)}%` : formatPx(num);
              const rem = lengths ? (num === null ? '—' : formatRem(num)) : undefined;
              return { modeId, modeName: m.name, value, rem, ...(aliasVar && options.aliases !== false ? { from: stepOf(aliasVar.name) } : {}), alias: aliasVar ? aliasVar.name : null, raw: `${first ?? ''}|${lit ?? ''}`, groundId: null, contrast: null, num, str };
            });
            const token = v.name.split('/').slice(prefix.length).join('/');
            return { variableId: v.id, name: v.name, token, display: 'default' as SwatchType, cells, specimen: specimenOf(type, kind, options),
              ...(v.variableCollectionId !== col.id ? { collectionId: v.variableCollectionId } : {}) };
          }));
          // A borrowed collection's modes that no column reads, by name or as the fallback, are not drawn; the notes say so
          // rather than dropping them silently (#2505, owner decisions Q247 A and Q261 A: the wording is the owner's).
          for (const id of new Set(mine.map((m) => m.v.variableCollectionId))) {
            if (id === col.id) continue;
            const own = ix.collections.get(id);
            const v = mine.find((m) => m.v.variableCollectionId === id)!.v;
            const drawn = new Set(col.modes.map((m) => modeIn(v, m)));
            const left = (own?.modes ?? []).filter((x) => !drawn.has(x.modeId)).map((x) => x.name);
            if (left.length) notes.push(left.length === 1
              ? `${title}: ${own!.name}'s mode ${left[0]} has no column here, so its values aren't drawn`
              : `${title}: ${own!.name}'s modes ${left.join(', ')} have no column here, so their values aren't drawn`);
          }
          out.push({
            key: `${type}|${col.id}|${prefix.join('/')}`,
            type,
            kind: primitive ? 'primitive' : 'semantic',
            page: container ? GRIDS_PAGE : primitive ? PRIMITIVE_PAGE : SEMANTIC_PAGE,
            collectionId: col.id,
            title,
            ...(heights || (icons && !primitive) ? { shape: heights ? 'height' as const : 'square' as const } : {}),
            modes: col.modes,
            rows,
          });
        }
      }
    }
  }
  // Said once, so a designer knows why the opacity or breakpoint variables are not drawn (types left open only).
  if (!options.types && later.size) notes.push(`Not drawn until a later phase: ${[...later].map(([l, n]) => `${n} ${l}`).join(', ')} variable${[...later.values()].reduce((a, b) => a + b, 0) === 1 ? '' : 's'}`);
  return out;
};

/** A phase-2 row's specimen. A dimension draws a bar, but for a radius, which draws a corner. A font variable binds the property
 *  it is for, or the one the Font sample option names. */
const specimenOf = (type: string, kind: VarKind, options: StyleGuideOptions): SgSpecimen => {
  // A border width draws the radius example's stroke at the width (#2506), and an opacity its swatch at the opacity
  // (#2353): like a radius, a specimen of the property itself, never a spacing bar.
  if (type === 'borderWidth') return { kind: 'stroke' };
  if (type === 'opacity') return { kind: 'opacity' };
  if (type === 'dimension') {
    if (kind === 'radius') return { kind: 'radius' };
    return { kind: 'spacing' };
  }
  const f = options.fontDisplay ?? 'auto';
  const bind: FontKind | null = f === 'auto' ? kind as FontKind : f === 'generic' ? null
    : ({ family: 'fontFamily', size: 'fontSize', weight: 'fontWeight', letterSpacing: 'letterSpacing', lineHeight: 'lineHeight' } as const)[f];
  return { kind: 'font', bind };
};

/** THE RESPONSIVE COLLECTION of the text styles: the one holding the most of their bound font sizes, among collections
 *  with more than one mode (prism3's `type-sets`: desktop, mobile). The Text styles table takes its modes. */
const responsiveCollection = (styles: readonly SgTextStyle[], ix: Index): SgCollection | undefined => {
  const counts = new Map<string, number>();
  for (const s of styles) {
    const id = s.boundVariables?.fontSize?.id;
    const v = id ? ix.byId.get(id) : undefined;
    const c = v ? ix.collections.get(v.variableCollectionId) : undefined;
    if (c && c.modes.length > 1) counts.set(c.id, (counts.get(c.id) ?? 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  return top ? ix.collections.get(top[0]) : undefined;
};

/** The pseudo-collection a text-style table's key names: text styles belong to no variable collection. */
export const TEXT_STYLES_ID = 'text-styles';

/**
 * THE TEXT-STYLE TABLE (#259 phase 2): one row per local text style, in the file's own order, on `↳ Semantic tokens`.
 * The specimen is a sample line with the style applied, on the Type sheet (`style-guide-sheet.ts`). A style whose size is bound to a variable in a collection with
 * more than one mode (prism3's `type-sets`: desktop, mobile) is a responsive size, so the table takes that
 * collection's modes, side by side as every table does, each specimen pinned to its mode and each size printed in
 * it (proposed, owner to confirm: a fluid size shows as its modes, not as a min–max range).
 */
const planTextStyles = (catalog: SgCatalog, ix: Index): SgTable[] => {
  const styles = catalog.textStyles ?? [];
  if (!styles.length) return [];
  const boundVar = (s: SgTextStyle, field: string): SgVariable | undefined => {
    const id = s.boundVariables?.[field]?.id;
    return id ? ix.byId.get(id) : undefined;
  };
  const modeCol = responsiveCollection(styles, ix);
  const modes: readonly SgMode[] = modeCol ? modeCol.modes : [{ modeId: '', name: 'Specimen' }];
  // A bound value in a mode: in the responsive collection, that mode; elsewhere, the variable's own default.
  const inMode = (v: SgVariable, modeId: string): unknown =>
    resolveLiteral(ix, v, modeCol && v.variableCollectionId === modeCol.id && modeId ? modeId : (defaultMode(ix.collections.get(v.variableCollectionId)) ?? modeId));
  const numOr = (s: SgTextStyle, field: string, modeId: string, fallback: number | undefined): number | undefined => {
    const v = boundVar(s, field);
    const x = v ? inMode(v, modeId) : undefined;
    return typeof x === 'number' ? x : fallback;
  };
  const strOr = (s: SgTextStyle, field: string, modeId: string, fallback: string): string => {
    const v = boundVar(s, field);
    const x = v ? inMode(v, modeId) : undefined;
    return typeof x === 'string' ? x : fallback;
  };
  const prefix = commonPrefix(styles.map((s) => s.name.split('/').slice(0, -1)));
  const rows: SgRow[] = styles.map((s) => {
    const per = modes.map((m) => {
      const size = numOr(s, 'fontSize', m.modeId, s.fontSize) ?? 0;
      const lhPx = numOr(s, 'lineHeight', m.modeId, undefined);
      const lh = lhPx !== undefined ? { unit: 'PIXELS', value: lhPx } : s.lineHeight;
      const lsPx = numOr(s, 'letterSpacing', m.modeId, undefined);
      const ls = lsPx !== undefined ? { unit: 'PIXELS', value: lsPx } : s.letterSpacing;
      const family = strOr(s, 'fontFamily', m.modeId, s.fontName.family);
      const style = strOr(s, 'fontStyle', m.modeId, s.fontName.style);
      const weight = numOr(s, 'fontWeight', m.modeId, weightOf(style));
      return { m, size, lh, ls, family, style, weight };
    });
    // ARABIC, IN THE SAME ROW (#5818, Q4488.7 A): the same cells again, each value read in the script's own mode.
    const inArabic = (field: string, modeId: string): unknown => { const raw = s.arabic?.values[field], v = ix.byId.get(aliasId(raw) ?? ''); return v ? inMode(v, modeId) : raw; };
    const arabic: SgCell[] = s.arabic ? modes.map((m) => {
      const [size, lh, ls, family, style] = ['fontSize', 'lineHeight', 'letterSpacing', 'fontFamily', 'fontStyle'].map((f) => inArabic(f, m.modeId));
      return { modeId: `${s.arabic!.modeId}|${m.modeId}`, modeName: m.name, script: 'Arabic', value: `${formatPx(Number(size))} / ${formatPx(Number(lh))}`, alias: null,
        raw: JSON.stringify([family, style, size, lh, ls]), groundId: null, contrast: null, num: Number(size), str: String(family), face: String(style) };
    }) : [];
    const cells: SgCell[] = per.map(({ m, size, lh, ls, family, style, weight }) => ({
      modeId: m.modeId,
      modeName: m.name,
      value: `${formatPx(size)} / ${formatLineHeight(lh)}`,
      alias: boundVar(s, 'fontSize')?.name ?? null,
      // What the style holds in this mode, in pixels and its own units, so a REM toggle is not a change.
      raw: JSON.stringify([family, style, weight ?? null, size, lh ?? null, ls ?? null, s.paragraphSpacing ?? 0, s.textDecoration ?? 'NONE']),
      groundId: null,
      contrast: null,
      num: size,
      str: family,
      face: style,
    }));
    const token = s.name.split('/').slice(prefix.length).join('/');
    return { variableId: s.id, name: s.name, token, display: 'default' as SwatchType, cells: [...cells, ...arabic], specimen: { kind: 'style' } };
  });
  return [{
    key: `typography|${TEXT_STYLES_ID}|${prefix.join('/')}`,
    type: 'typography',
    kind: 'semantic',
    page: SEMANTIC_PAGE,
    collectionId: modeCol?.id ?? TEXT_STYLES_ID,
    title: 'Text styles',
    modes,
    rows,
  }];
};

/** The pseudo-collections the effect and gradient tables' keys name (#2353 batch 2a): styles belong to no collection. */
export const EFFECT_STYLES_ID = 'effect-styles';
export const GRADIENT_STYLES_ID = 'gradient-styles';
/** The one column a style table's specimen sits in when it has no modes, as the text styles' does without a responsive
 *  collection. */
const STYLE_SPECIMEN: SgMode = { modeId: '', name: 'Specimen' };
/** An effect layer's type as the table prints it. */
const EFFECT_NAME: Record<string, string> = { DROP_SHADOW: 'Drop shadow', INNER_SHADOW: 'Inner shadow', LAYER_BLUR: 'Layer blur', BACKGROUND_BLUR: 'Background blur' };
const isShadow = (e: SgEffect): boolean => e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW';
/** A gradient paint's type as the table prints it. */
const GRADIENT_NAME: Record<string, string> = { GRADIENT_LINEAR: 'Linear', GRADIENT_RADIAL: 'Radial', GRADIENT_ANGULAR: 'Angular', GRADIENT_DIAMOND: 'Diamond' };
const isGradient = (p: { type: string }): boolean => p.type in GRADIENT_NAME;
/** A gradient stop's position as the table prints it: the host stores 0–1, printed as a percentage of the gradient's length. */
export const formatStop = (position: number): string => `${trimNum(position * 100, 2)}%`;
/** One line a layer or stop, in the order the style holds them: the cell's text, a row's lines aligned across its columns. */
const lines = (xs: readonly string[]): string => xs.join('\n');

/**
 * THE EFFECT-STYLE TABLE (#2353 batch 2a; owner direction, 2026-10-09: "Shadows: effect styles, following the existing
 * style pattern"). One row per local effect style, in the file's order, on `↳ Semantic tokens`, as the text styles are:
 * every local effect style, whoever made it. The specimen is a card with the style applied, so it stays bound to the
 * style; the values print once per row, one line per layer in the style's order, so a two-layer elevation reads as two
 * lines in every column: the type, x, y, blur, spread and color. A blur layer has no offset, spread or color: "—".
 */
const planEffectStyles = (catalog: SgCatalog, format: ValueFormat): SgTable[] => {
  const styles = catalog.effectStyles ?? [];
  if (!styles.length) return [];
  const prefix = commonPrefix(styles.map((s) => s.name.split('/').slice(0, -1)));
  const rows: SgRow[] = styles.map((s) => {
    const shadow = (f: (e: SgEffect) => string): string => lines(s.effects.map((e) => (isShadow(e) ? f(e) : '—')));
    const cells: SgCell[] = [{
      modeId: STYLE_SPECIMEN.modeId,
      modeName: STYLE_SPECIMEN.name,
      value: lines(s.effects.map((e) => `${EFFECT_NAME[e.type] ?? sentence(e.type.toLowerCase())}${e.visible === false ? ' (hidden)' : ''}`)),
      alias: null,
      // What the style holds, independent of the print format, so a format toggle is not a change.
      raw: JSON.stringify(s.effects.map((e) => [e.type, e.visible !== false, e.offset?.x ?? null, e.offset?.y ?? null, e.radius ?? null, e.spread ?? null, e.color ?? null])),
      groundId: null,
      contrast: null,
    }];
    const extra = [
      { value: shadow((e) => formatPx(e.offset?.x ?? 0)), alias: null },
      { value: shadow((e) => formatPx(e.offset?.y ?? 0)), alias: null },
      { value: lines(s.effects.map((e) => formatPx(e.radius ?? 0))), alias: null },
      { value: shadow((e) => formatPx(e.spread ?? 0)), alias: null },
      { value: shadow((e) => (e.color ? formatColor(e.color, format) : '—')), alias: null },
    ];
    const token = s.name.split('/').slice(prefix.length).join('/');
    return { variableId: s.id, name: s.name, token, display: 'default' as SwatchType, cells, specimen: { kind: 'effect' }, extra };
  });
  return [{
    key: `shadow|${EFFECT_STYLES_ID}|${prefix.join('/')}`,
    type: 'shadow',
    kind: 'semantic',
    page: SEMANTIC_PAGE,
    collectionId: EFFECT_STYLES_ID,
    title: 'Effect styles',
    modes: [STYLE_SPECIMEN],
    rows,
  }];
};

/**
 * THE GRADIENT-STYLE TABLE (#2353 batch 2a; owner direction, 2026-10-09: "Gradient styles"). One row per local paint style
 * that holds a gradient, in the file's order, on `↳ Semantic tokens`; a solid paint style is no gradient, and is drawn
 * nowhere. The specimen is a swatch filled with the style, edge to edge as a color's fill swatch is, so it stays bound to
 * the style. The stops print once per row, one line a stop in the paint's order: its position, its color, and the
 * variable its color is bound to ("—" for a stop bound to none), that column left out when aliases are off.
 */
const planGradientStyles = (catalog: SgCatalog, ix: Index, options: StyleGuideOptions, format: ValueFormat): SgTable[] => {
  const styles = (catalog.paintStyles ?? []).filter((s) => s.paints.some(isGradient));
  if (!styles.length) return [];
  const aliases = options.aliases !== false;
  const prefix = commonPrefix(styles.map((s) => s.name.split('/').slice(0, -1)));
  const rows: SgRow[] = styles.map((s) => {
    const grads = s.paints.filter(isGradient);
    const stops = grads.flatMap((p) => p.gradientStops ?? []);
    const varOf = (st: SgStop): string | null => { const id = st.boundVariables?.color?.id; return (id && ix.byId.get(id)?.name) || null; };
    const cells: SgCell[] = [{
      modeId: STYLE_SPECIMEN.modeId,
      modeName: STYLE_SPECIMEN.name,
      value: grads.map((p) => GRADIENT_NAME[p.type]).join(' + '),
      alias: null,
      raw: JSON.stringify(grads.map((p) => [p.type, (p.gradientStops ?? []).map((st) => [st.position, st.color, st.boundVariables?.color?.id ?? null])])),
      groundId: null,
      contrast: null,
    }];
    const extra = [
      { value: lines(stops.map((st) => formatStop(st.position))), alias: null },
      { value: lines(stops.map((st) => formatColor(st.color, format))), alias: null },
      ...(aliases ? [{ value: lines(stops.map((st) => varOf(st) ?? '—')), alias: null }] : []),
    ];
    const token = s.name.split('/').slice(prefix.length).join('/');
    return { variableId: s.id, name: s.name, token, display: 'default' as SwatchType, cells, specimen: { kind: 'gradient' }, extra };
  });
  return [{
    key: `gradient|${GRADIENT_STYLES_ID}|${prefix.join('/')}`,
    type: 'gradient',
    kind: 'semantic',
    page: SEMANTIC_PAGE,
    collectionId: GRADIENT_STYLES_ID,
    title: 'Gradient styles',
    modes: [STYLE_SPECIMEN],
    rows,
  }];
};

/** The pseudo-collection the animation table's key names (#2857 motion phase 3): styles belong to no collection. */
export const ANIMATION_STYLES_ID = 'animation-styles';
/** The Modes sheet's entry in the page's list (#4488): its sections, one item each. */
export const MODES_ID = 'modes-sheet';
/** Every pattern is a folder holding its `default` and `reduced` styles (Q-PT20 as revised 2026-11-26), its segments
 *  joined by a plain slash (#4764, owner decision B). */
const ANIM_SEP = ANIMATION_STYLE_SEPARATOR;
/** A style's name as this build spells it (#4777). A file an earlier build themed holds every style under its former,
 *  spaced name until Apply Theme renames it, and building the style guide is not gated on that: so a name is read with
 *  either separator. */
const currentAnimationName = (name: string): string => name.split(FORMER_ANIMATION_STYLE_SEPARATOR).join(ANIM_SEP);
const DEFAULT_LEAF = new RegExp(`${ANIM_SEP.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}default$`);
/** The Plays cell of a pattern that has no animation style, only its style-guide row (Q-PT18 A). */
const STYLE_GUIDE_ONLY = 'Style guide only';
const listOf = (xs: readonly string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The plain name of each Figma animation an entry is added from (owner decision A on #4717, 2026-12-04), by the id
 *  `addAnimationEntryAsync` takes. */
const ANIMATION_KIND_LABELS: Record<string, string> = {
  Position: 'Position', Scale: 'Scale', Rotation: 'Rotation', Size: 'Size', Opacity: 'Opacity', Path: 'Path', TextStagger: 'Text stagger',
};
/** The animation each `props.type` the writer sets belongs to (`write-animation-styles.ts`). `custom` is on more than one,
 *  so it names none. */
const ANIMATION_KIND_BY_TYPE: Record<string, string> = {
  [FIGMA_OPACITY_PROPS.fadeIn]: 'Opacity', [FIGMA_OPACITY_PROPS.fadeOut]: 'Opacity',
  [FIGMA_POSITION_PROPS.slideIn]: 'Position', [FIGMA_POSITION_PROPS.slideOut]: 'Position',
  [FIGMA_SCALE_PROPS.scaleIn]: 'Scale', [FIGMA_SCALE_PROPS.scaleOut]: 'Scale',
};
/** The animation a localization key's tail names (`motion.preset_name.text_stagger` → `TextStagger`), its `_` or `-` dropped. */
const ANIMATION_KIND_BY_SLUG: Record<string, string> = Object.fromEntries(Object.keys(ANIMATION_KIND_LABELS).map((k) => [k.toLowerCase(), k]));
const ANIMATION_KEY_PREFIX = 'motion.preset_name.';
/** What a Plays cell says for an entry none of the three reads names. Owner-approved 2026-12-07 (#4956). */
const ANIMATION_KIND_UNKNOWN = 'Unknown';
const own = (table: Record<string, string>, key: string | undefined): string | undefined => (key !== undefined && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined);
/** An entry's kind, read off the entry itself (#4956). On a real host an entry read back off a style carries a node id as
 *  its `styleId` (`CodeComponentId:408:54314`, the JOB 133 and 134 Mac checks), which neither matches the add-time id nor
 *  resolves (`getNodeByIdAsync` throws on a CODE_COMPONENT). So the kind comes first from `props.type` (`fadeIn`,
 *  `slide_in`, `scaleIn` and their exits), then from the name, a localization key (`motion.preset_name.<kind>`), and only
 *  then from the `styleId`, which names a kind only as the shim and a fresh add give it. An id is never printed. */
const animationKindLabel = (e: { styleId?: string; name: string; props?: Readonly<Record<string, unknown>> }): string => {
  const type = e.props?.type;
  const byType = own(ANIMATION_KIND_BY_TYPE, typeof type === 'string' ? type : undefined);
  const byName = e.name.startsWith(ANIMATION_KEY_PREFIX) ? own(ANIMATION_KIND_BY_SLUG, e.name.slice(ANIMATION_KEY_PREFIX.length).replace(/[_-]/g, '').toLowerCase()) : undefined;
  const kind = byType ?? byName ?? (own(ANIMATION_KIND_LABELS, e.styleId) ? e.styleId : undefined);
  return kind ? ANIMATION_KIND_LABELS[kind] : ANIMATION_KIND_UNKNOWN;
};

/**
 * THE ANIMATION-STYLE TABLE (#2857 motion phase 3, Q-PT22 A): one row per animation style the file holds, its reduced
 * sibling in the same row, then one row per pattern that is style-guide only (hover and press until a style can carry a
 * fill color, Q-PT18 A; and each travel, the Tabs underline, the Switch thumb and the Segmented pill, Q-MF3 A). The specimen is a card playing the style. DRAFT copy, for the owner: the title, the column
 * names "Plays" and "Reduced", "Style guide only", and "—".
 */
const planAnimationStyles = (catalog: SgCatalog): SgTable[] => {
  // Either spelling (#4777). Where a file holds both spellings of one name, the plain one wins, as it does on Apply Theme.
  const read = (catalog.animationStyles ?? []).map((s) => ({ ...s, name: currentAnimationName(s.name), former: s.name !== currentAnimationName(s.name) }));
  const plain = new Set(read.filter((s) => !s.former).map((s) => s.name));
  const all = read.filter((s) => !s.former || !plain.has(s.name));
  if (!all.length) return [];
  const byName = new Map(all.map((s) => [s.name, s] as const));
  // A row is a folder: its default style is the specimen, and its reduced sibling's words sit in the same row.
  // A travel's row is drawn in place of the style an earlier build wrote for it (Q-MF3 A on #2857): Apply Theme leaves that
  // style in the file, because layers may play it, but no longer writes it, so the row says what Prism3 says today.
  const guideRows = animationGuideOnlyRows();
  const replaced = new Set(guideRows.filter((g) => g.replacesStyle).map((g) => g.name));
  const styles = all.filter((s) => DEFAULT_LEAF.test(s.name)).map((s) => ({ ...s, folder: s.name.replace(DEFAULT_LEAF, '') })).filter((s) => !replaced.has(s.folder));
  const guide = guideRows.filter((g) => g.replacesStyle || !byName.has(`${g.name}${ANIM_SEP}default`));
  const prefix = commonPrefix([...styles.map((s) => s.folder), ...guide.map((g) => g.name)].map((n) => n.split(ANIM_SEP).slice(0, -1)));
  const row = (id: string, name: string, plays: string, reduced: string, does = ''): SgRow => {
    const token = name.split(ANIM_SEP).slice(prefix.length).join(ANIM_SEP);
    return {
      variableId: id, name, token,
      display: 'default', specimen: { kind: 'animation' },
      // What it plays, then what reduced motion does and what the pattern is for, in the style's own words.
      cells: [{ modeId: STYLE_SPECIMEN.modeId, modeName: STYLE_SPECIMEN.name, value: plays, alias: null, raw: JSON.stringify([id, plays]), groundId: null, contrast: null }],
      extra: [{ value: reduced, alias: null }, { value: does, alias: null }],
    };
  };
  const rows: SgRow[] = [
    // A style's Plays cell says what it doesn't carry yet (#4608 review, finding 3), and a folder with no reduced style
    // says what reduced motion does to its element (the owner's decision of 2026-11-26 on #4608). DRAFT copy.
    ...styles.map((s) => {
      const plays = `${s.entries.join(' · ') || '—'}${s.notCarried?.length ? ` (not carried${s.notCarried.every((w) => w === NOT_CARRIED.distance) ? '' : ' yet'}: ${listOf(s.notCarried)})` : ''}`;
      const reduced = byName.get(`${s.folder}${ANIM_SEP}reduced`)?.description || animationReducedWords(s.folder) || '—';
      return row(s.id, s.folder, plays, reduced, s.description);
    }),
    ...guide.map((g) => row('', g.name, STYLE_GUIDE_ONLY, g.reduced, g.description)),
  ];
  return [{
    key: `animation|${ANIMATION_STYLES_ID}|${prefix.join(ANIM_SEP)}`,
    type: 'animation',
    kind: 'semantic',
    page: SEMANTIC_PAGE,
    collectionId: ANIMATION_STYLES_ID,
    title: 'Animation styles',
    modes: [STYLE_SPECIMEN],
    rows,
  }];
};

/** The pseudo-collection the Grids table's key names (#3171): grid styles belong to no collection. */
export const GRID_STYLES_ID = 'grid-styles';
/** Owner-approved wording (#3171, Q3171.3 A): a gutter or margin linked to a value that is not a space step. */
export const OFF_SPACE_SCALE = 'off space scale';
/** Owner-approved wording (#3171, Q3171.3 A): a gutter or margin that is a plain value, linked to no variable. */
export const UNLINKED_PX = '⚠ unlinked px';
/** The grid style holds `style` where the variable holds `variable` (#3171, Q3171.3 A). DRAFT wording for the owner: the
 *  wireframe's chip with a comma for its not-equal sign (U+2260), which the chrome's subset of Inter does not carry, so the
 *  build's glyph gate (`apps/studio/chrome/glyphs.mjs`) refuses it in any string the panel can be handed. */
export const gridMismatch = (style: number, variable: number): string => `⚠ style ${trimNum(style, 2)}, variable ${trimNum(variable, 2)}`;
/** DRAFT wording for the owner (#3171): a breakpoint the layout variables have and no grid style is named for. */
export const NO_GRID_STYLE = '⚠ no grid style';
/**
 * THE GRIDS TABLE (#3171, owner decisions Q3171.1–4, all A). One row per breakpoint, which is one per grid style: the
 * modes of the collection holding the `grid/*` variables, each matched to the grid style of its name (`sm`, or Prism3's
 * old `Grid / sm`), on `↳ Grids & layouts`. A grid style no mode names is a row of its own after them. In the shape of
 * the Effect styles table: Token | Specimen | Min width | Columns | Gutter | Margin | Column | Max width | Description.
 *   • MIN WIDTH is `breakpoint/<mode>`, MAX WIDTH `container/max`, COLUMNS, GUTTER and MARGIN the `grid/*` variables in
 *     that mode: always the variables, never the style, so a style that drifted from them shows as drift.
 *   • THE LINK CHIP under a gutter or margin (#3052 / #3065 order): the space step it aliases; else the variable it aliases
 *     (a core dimension), marked `OFF_SPACE_SCALE`; else `UNLINKED_PX`. Read from the variable's own alias, so nothing new
 *     is emitted. Shown with the alias chips (the Aliases toggle), as every link is.
 *   • THE MISMATCH CHIP, the plugin-side twin of the engine's G1 gate: only where the grid style's count, gutter or offset
 *     differs from the variable, on that column, whatever the Aliases toggle says.
 *   • THE SPECIMEN is the style's grid at 1:8 in a frame the breakpoint's min width wide (`container/min` for a breakpoint
 *     that starts at 0), the content cap shaded where that is wider than `container/max`. COLUMN is the width the style
 *     gives a column there.
 */
const planGridTable = (catalog: SgCatalog, ix: Index, options: StyleGuideOptions): SgTable[] => {
  const styles = catalog.gridStyles ?? [];
  const gridVars = catalog.variables.filter((v) => varKind(v) === 'grid');
  const layout = gridVars.length ? ix.collections.get(gridVars[0].variableCollectionId) : undefined;
  if (!styles.length && !layout) return [];
  const inLayout = (kind: VarKind, last: string): SgVariable | undefined =>
    layout ? catalog.variables.find((v) => v.variableCollectionId === layout.id && varKind(v) === kind && v.name.split('/').pop() === last) : undefined;
  const columnsVar = inLayout('grid', 'columns'), gutterVar = inLayout('grid', 'gutter'), marginVar = inLayout('grid', 'margin');
  const maxVar = inLayout('container', 'max'), minVar = inLayout('container', 'min');
  const at = (v: SgVariable | undefined, modeId: string | undefined): number | null => {
    if (!v || modeId === undefined) return null;
    const lit = resolveLiteral(ix, v, modeId);
    return typeof lit === 'number' ? lit : null;
  };
  const aliasesOn = options.aliases !== false;
  const styleFor = (name: string): SgGridStyle | undefined =>
    styles.find((st) => st.name === name) ?? styles.find((st) => st.name.split('/').pop()!.trim() === name);
  const modes = layout?.modes ?? [];
  const matched = new Set<SgGridStyle>();
  const entries: { mode: SgMode | null; style: SgGridStyle | undefined }[] = modes.map((m) => {
    const st = styleFor(m.name);
    if (st) matched.add(st);
    return { mode: m, style: st };
  });
  for (const st of styles) if (!matched.has(st)) entries.push({ mode: null, style: st });
  const rows: SgRow[] = entries.map(({ mode, style }) => {
    const modeId = mode?.modeId;
    const cols = at(columnsVar, modeId), gutter = at(gutterVar, modeId), margin = at(marginVar, modeId);
    const bpVar = mode ? inLayout('breakpoint', mode.name) : undefined;
    const bp = at(bpVar, modeId), max = at(maxVar, modeId), min = at(minVar, modeId);
    const grid = style?.layoutGrids.find((g) => g.pattern === 'COLUMNS') ?? style?.layoutGrids[0];
    // The style's own numbers lay the specimen and the column width out; the variables', where the file has no style.
    const sCount = grid?.count ?? cols ?? 0, sGutter = grid?.gutterSize ?? gutter ?? 0, sMargin = grid?.offset ?? margin ?? 0;
    const frame = bp || min || 0;
    const mismatch = (styleN: number | undefined, varN: number | null): string =>
      style && typeof styleN === 'number' && varN !== null && Math.abs(styleN - varN) > 0.001 ? gridMismatch(styleN, varN) : '';
    const chip = (...parts: (string | null | undefined)[]): string | null => parts.filter(Boolean).join(' · ') || null;
    const nameOf = (v: SgVariable | undefined): string | null => (aliasesOn && v ? v.name : null);
    const length = (n: number | null): string => (n === null ? '—' : remOn(options) ? `${formatPx(n)} · ${formatRem(n)}` : formatPx(n));
    /** The link a gutter or margin resolves through, in this mode (#3052 / #3065 order). */
    const link = (v: SgVariable | undefined): string | null => {
      if (!aliasesOn || !v || modeId === undefined) return null;
      const target = ix.byId.get(aliasId(v.valuesByMode[modeId]) ?? '');
      if (!target) return UNLINKED_PX;
      return varKind(target) === 'spacing' ? target.name : `${target.name} · ${OFF_SPACE_SCALE}`;
    };
    const cells: SgCell[] = [{
      modeId: STYLE_SPECIMEN.modeId,
      modeName: STYLE_SPECIMEN.name,
      value: bp === null ? '—' : formatPx(bp),
      alias: nameOf(bpVar),
      // What the row holds, independent of the print format: the variables in this mode and the style's column grid.
      raw: JSON.stringify([bp, cols, gutter, margin, max, min, grid ? [grid.count ?? null, grid.gutterSize ?? null, grid.offset ?? null] : null]),
      groundId: null,
      contrast: null,
    }];
    const cw = columnWidth(frame, sCount, sGutter, sMargin);
    const extra = [
      { value: cols === null ? '—' : trimNum(cols, 2), alias: chip(nameOf(columnsVar), mismatch(grid?.count, cols), mode && !style ? NO_GRID_STYLE : ''), always: true },
      { value: length(gutter), alias: chip(link(gutterVar), mismatch(grid?.gutterSize, gutter)), always: true },
      { value: length(margin), alias: chip(link(marginVar), mismatch(grid?.offset, margin)), always: true },
      { value: frame ? `${formatPx(cw)}\nat ${formatPx(frame)}` : '—', alias: null },
      { value: max === null ? '—' : formatPx(max), alias: nameOf(maxVar) },
    ];
    const token = style?.name ?? mode!.name;
    return {
      variableId: style?.id ?? `${layout!.id}|${modeId}`, name: token, token,
      display: 'default' as SwatchType, cells, extra,
      specimen: { kind: 'grid', frame, columns: sCount, gutter: sGutter, margin: sMargin, cap: max, ...(grid?.color ? { color: grid.color } : {}) },
    };
  });
  return [{
    key: `grid|${GRID_STYLES_ID}|`,
    type: 'grid',
    kind: 'semantic',
    page: GRIDS_PAGE,
    collectionId: GRID_STYLES_ID,
    title: 'Grid styles',
    // Owner-approved wording (#3171, the proposal's wireframe).
    modes: [STYLE_SPECIMEN],
    rows,
  }];
};


/**
 * THE TABLES FILTER (#1778): keep the tables named, each by its title as drawn ("Primary — refds") or its key, in
 * any case. A name that matches nothing is reported by name, with the titles this run could draw, so a typo is
 * never a silent no-op. Applied after the plan is built, so a title means what it means in an unfiltered run.
 */
const TITLES_LISTED = 8;
const narrow = (tables: SgTable[], notes: string[], want: readonly string[] | undefined): SgPlan => {
  if (!want) return { tables, notes, unmatched: [] };
  const hit = (t: SgTable, name: string): boolean => {
    const n = name.trim().toLowerCase();
    return t.title.toLowerCase() === n || t.key.toLowerCase() === n;
  };
  const unmatched = [...new Set(want)].filter((name) => !tables.some((t) => hit(t, name)));
  if (unmatched.length) {
    // The first TITLES_LISTED titles, then a count: the owner's file draws 43, which is no longer a note.
    const titles = tables.map((t) => t.title);
    const listed = titles.length > TITLES_LISTED ? `${titles.slice(0, TITLES_LISTED).join(', ')} and ${titles.length - TITLES_LISTED} more` : titles.join(', ');
    const here = tables.length ? `the tables this run can draw are ${listed}` : 'this run draws no tables';
    notes.push(`No table is titled or keyed ${unmatched.map((n) => `"${n}"`).join(', ')}; ${here}`);
  }
  return { tables: tables.filter((t) => want.some((name) => hit(t, name))), notes, unmatched };
};

/** WHAT A GROUND IS LOOKED UP IN (#6126), worked out once per catalog and set of roles: each collection's variables by role
 *  key, and the variables a trailing path matches. A lookup used to work out every variable's role key again for every
 *  cell. A catalog is the run's own copy of the file (`readCatalog`), never written to, so the index can't go stale. */
interface GroundIndex { byKey: Map<string, SgVariable[]>; byTail: Map<string, readonly SgVariable[]> }
const groundIndexes = new WeakMap<SgCatalog, WeakMap<ReadonlySet<string>, GroundIndex>>();
const NO_ROLES: ReadonlySet<string> = new Set();
const groundIndex = (catalog: SgCatalog, roleKeys: ReadonlySet<string>): GroundIndex => {
  let of = groundIndexes.get(catalog);
  if (!of) groundIndexes.set(catalog, (of = new WeakMap()));
  const had = of.get(roleKeys);
  if (had) return had;
  const ix: GroundIndex = { byKey: new Map(), byTail: new Map() };
  for (const v of catalog.variables) {
    const key = roleKeyOf(v.name, roleKeys);
    if (key === null) continue;
    const at = `${v.variableCollectionId}|${key}`;
    ix.byKey.set(at, [...(ix.byKey.get(at) ?? []), v]);
  }
  of.set(roleKeys, ix);
  return ix;
};
/** The variables `find` finds, searched for once under `key`. */
const hitsOnce = (ix: GroundIndex, key: string, find: () => readonly SgVariable[]): readonly SgVariable[] => {
  const hits = ix.byTail.get(key) ?? find();
  ix.byTail.set(key, hits);
  return hits;
};

/** A ground or ink the contract names — a role key (`background.primary`) in this collection first, then a
 *  palette step (`neutral.050`) anywhere, by trailing path, the shortest name winning. */
const groundVar = (catalog: SgCatalog, col: SgCollection, key: string, roleKeys: ReadonlySet<string>, near: string): SgVariable | null => {
  const ix = groundIndex(catalog, roleKeys);
  // In a two-root collection both roots carry the key; the one sharing the role's root wins.
  const same = nearest(ix.byKey.get(`${col.id}|${key}`) ?? [], near);
  if (same) return same;
  const tail = key.split('.');
  const hits = [...hitsOnce(ix, key, () => catalog.variables.filter((v) => {
    const segs = v.name.split('/');
    return segs.length >= tail.length && tail.every((t, i) => segs[segs.length - tail.length + i] === t);
  }))];
  hits.sort((a, b) => affinity(b.name, near) - affinity(a.name, near) || a.name.length - b.name.length);
  return hits[0] ?? null;
};

/** The candidate sharing the most leading segments with `near`, the first on a tie. */
const nearest = (vs: readonly SgVariable[], near: string): SgVariable | null =>
  vs.reduce<SgVariable | null>((best, v) => (!best || affinity(v.name, near) > affinity(best.name, near) ? v : best), null);

/**
 * The ground a role with NO contracted ground is drawn on — proposed, owner to confirm (`docs/45`): the page
 * surface, `background.primary`, or `inverse.background.primary` for an inverse role, so inverse ink is
 * never drawn on white. Found by role key when a contract is present, by trailing path otherwise.
 */
const fallbackGround = (catalog: SgCatalog, col: SgCollection, tail: readonly string[], roleKeys: ReadonlySet<string>, near: string): SgVariable | null => {
  const want = tail[0] === 'inverse' ? ['inverse', 'background', 'primary'] : ['background', 'primary'];
  const ix = groundIndex(catalog, roleKeys);
  const byKey = nearest(ix.byKey.get(`${col.id}|${want.join('.')}`) ?? [], near);
  if (byKey) return byKey;
  return nearest(hitsOnce(ix, `${col.id}|${want.join('/')}`, () => catalog.variables.filter((v) => {
    if (v.variableCollectionId !== col.id) return false;
    const segs = v.name.split('/');
    const tailHere = segs.slice(segs.length - want.length);
    // `background/primary` must not match `inverse/background/primary`.
    return want.every((w, i) => tailHere[i] === w) && (want[0] === 'inverse' || segs[segs.length - want.length - 1] !== 'inverse');
  })), near);
};


/** AN INVERSE TOKEN (#2331): one whose path has an `inverse` segment, read off the WHOLE variable name. Never off the path
 *  below a table's common prefix: the Inverse table's prefix is `<root>/color/inverse` itself, so `inverse/text/primary`
 *  read there as `text/primary` and drew on the white page ground, where `#F7F7F7` cannot be seen (the owner's report). */
export const isInverse = (name: string): boolean => /(^|\/)inverse(\/|$)/.test(name);

/** The mode a ground resolves in: this mode when it shares the collection, its own default otherwise. */
const groundModeFor = (ix: Index, col: SgCollection, v: SgVariable, modeId: string): string =>
  v.variableCollectionId === col.id ? modeId : (defaultMode(ix.collections.get(v.variableCollectionId)) ?? modeId);

// ── The rerun report ───────────────────────────────────────────────────────────────────────────────
/** What a table held when it was last written: variable ID → its name and, per mode ID, the raw value. Keyed by
 *  ID so a rename is a rename, not an add and a remove; raw so a new print format is not a change. */
export type RowsSnapshot = Record<string, { name: string; values: Record<string, string> }>;

export const snapshotOf = (t: SgTable): RowsSnapshot =>
  Object.fromEntries(t.rows.map((r) => [r.variableId, { name: r.name, values: Object.fromEntries(r.cells.map((c) => [c.modeId, c.raw])) }]));

export interface RowsDiff { added: string[]; removed: string[]; changed: string[]; renamed: string[] }

export const diffRows = (before: RowsSnapshot, after: RowsSnapshot): RowsDiff => {
  const was = (id: string): { name: string; values: Record<string, string> } | undefined => (Object.prototype.hasOwnProperty.call(before, id) ? before[id] : undefined);
  const ids = Object.keys(after);
  return {
    added: ids.filter((id) => !was(id)).map((id) => after[id].name),
    removed: Object.keys(before).filter((id) => !Object.prototype.hasOwnProperty.call(after, id)).map((id) => before[id].name),
    changed: ids.filter((id) => was(id) && JSON.stringify(was(id)!.values) !== JSON.stringify(after[id].values)).map((id) => after[id].name),
    renamed: ids.filter((id) => was(id) && was(id)!.name !== after[id].name).map((id) => `${was(id)!.name} → ${after[id].name}`),
  };
};

// ── The executor ───────────────────────────────────────────────────────────────────────────────────
/** The node surface this module reads: `FNode` plus the geometry, tree and instance
 *  members a real `SceneNode` has. Optional-everything, as in `file-components.ts`. */
export interface CellNode extends FNode {
  readonly id?: string;
  readonly type?: string;
  x?: unknown;
  y?: unknown;
  rotation?: unknown;
  topLeftRadius?: unknown;
  /** A layer's constraints inside a frame without auto layout (the spacing bracket's parts). */
  constraints?: unknown;
  setPluginData?(key: string, value: string): void;
  getPluginData?(key: string): string;
  getSharedPluginData?(namespace: string, key: string): string;
  setSharedPluginData?(namespace: string, key: string, value: string): void;
  readonly width?: number;
  readonly height?: number;
  readonly parent?: CellNode | null;
  readonly children?: readonly CellNode[];
  findOne?(predicate: (n: CellNode) => boolean): CellNode | null;
  findAll?(predicate: (n: CellNode) => boolean): CellNode[];
  createInstance?(): CellNode;
}

/** The node surface the executor writes: `CellNode` plus plugin data, grid placement, mode pinning and
 *  removal — members a real `FrameNode`/`InstanceNode` has. */
export interface SgNode extends CellNode {
  /** An instance let go of its component: a frame, which can hold other layers. */
  detachInstance?(): unknown;
  readonly removed?: boolean;
  characters?: unknown;
  textAutoResize?: unknown;
  textTruncation?: unknown;
  explicitVariableModes?: unknown;
  gridRowCount?: unknown;
  gridColumnCount?: unknown;
  gridRowGap?: unknown;
  gridColumnGap?: unknown;
  gridColumnSizes?: { type: string; value?: number }[];
  gridRowSizes?: { type: string; value?: number }[];
  readonly componentProperties?: Record<string, { type?: string; value?: unknown }>;
  appendChildAt?(node: unknown, row: number, column: number): void;
  /** Put a child at an index among the children, as an auto layout orders them (Q412 A: a group's new grid takes the
   *  place its first guide held). */
  insertChild?(index: number, child: unknown): void;
  setPluginData?(key: string, value: string): void;
  getPluginData?(key: string): string;
  /** #4154: the marks are kept in shared data (`file-record.ts`), so both plugin builds know a table as Prism3's. */
  getSharedPluginData?(namespace: string, key: string): string;
  setSharedPluginData?(namespace: string, key: string, value: string): void;
  setExplicitVariableModeForCollection?(collection: unknown, modeId: string): void;
  setProperties?(props: Record<string, string | boolean>): void;
  getStyledTextSegments?(fields: ('fontName' | 'fontSize' | 'fontWeight' | 'textStyleId' | 'boundVariables' | 'textStyleOverrides')[]): readonly { fontName: unknown }[];
  getMainComponentAsync?(): Promise<unknown>;
  remove?(): void;
  /** Phase 2: bind a node property (a bar's `width`, a corner, a text's `fontSize`) to a variable. */
  setBoundVariable?(field: string, variable: unknown): void;
  /** Phase 2: apply a text style to a text node (the dynamic-page form). */
  setTextStyleIdAsync?(id: string): Promise<void>;
  textStyleId?: unknown;
  /** #2353 batch 2a: apply an effect style or a fill (paint) style to a node (the dynamic-page forms). */
  setEffectStyleIdAsync?(id: string): Promise<void>;
  /** Applies an animation style to the node (#2857 motion phase 3), where this Figma has Motion. */
  applyAnimationStyle?(styleId: string, data?: { type: 'CUSTOM' }): string;
  setFillStyleIdAsync?(id: string): Promise<void>;
  effectStyleId?: unknown;
  fillStyleId?: unknown;
  /** A text's line height: a font-size specimen takes the font's own (`AUTO`, #2267). */
  lineHeight?: unknown;
  /** A floor on an auto-layout or grid child's size (a palette swatch that FILLs its cell). */
  minWidth?: unknown;
  minHeight?: unknown;
}

export interface SgPage {
  readonly id?: string;
  readonly name: string;
  readonly type?: string;
  readonly children: readonly unknown[];
  appendChild(child: unknown): void;
  /** The links added in Dev Mode on the page and everything in it. */
  getDevResourcesAsync?(o: { includeChildren: boolean }): Promise<readonly { url: string; name?: string; nodeId: string; inheritedNodeId?: string }[]>;
  findAllWithCriteria?(criteria: { types: ('FRAME')[]; sharedPluginData?: { namespace: string; keys: string[] } }): readonly unknown[];
}

/** How long a page's Dev Mode links may take to read before the run goes on without them. */
const DEV_LINKS_MS = 10_000;
/** The links added in Dev Mode on a page, by the id of the layer each is on, or null where they can't be read. */
type DevLinks = ReadonlyMap<string, readonly { url: string; name?: string }[]>;
type DevLinksOn = (p: SgPage) => Promise<DevLinks | null>;
/** Reads each page's Dev Mode links once, the first time it is asked. */
const devLinksReader = (): DevLinksOn => {
  const on = new Map<SgPage, Promise<DevLinks | null>>();
  const read = async (p: SgPage): Promise<DevLinks | null> => {
    try {
      const by = new Map<string, { url: string; name?: string }[]>();
      // One a component gives its instances is the component's, and stays on it.
      for (const d of await within(p.getDevResourcesAsync!({ includeChildren: true }), DEV_LINKS_MS)) if (!d.inheritedNodeId) { if (!by.has(d.nodeId)) by.set(d.nodeId, []); by.get(d.nodeId)!.push({ url: d.url, name: d.name }); }
      return by;
    } catch { return null; }
  };
  return (p) => {
    if (!p.getDevResourcesAsync) return Promise.resolve(new Map());
    if (!on.has(p)) on.set(p, read(p));
    return on.get(p)!;
  };
};
/** #6542: whether somebody added a Dev Mode link on `f` or on a layer in it. Where they can't be read, one may be there, so it counts as one. */
const linkedInDev = async (f: SgNode, p: SgPage, dev: DevLinksOn): Promise<boolean> => {
  const links = await dev(p);
  return !links || (links.size > 0 && (links.has(String(f.id)) || !!f.findOne?.((n) => links.has(String((n as SgNode).id)))));
};

export interface StyleGuideApi {
  root: {
    readonly children: readonly SgPage[];
    findAllWithCriteria(criteria: { types: ('COMPONENT_SET')[] }): readonly unknown[];
  };
  loadAllPagesAsync(): Promise<void>;
  loadFontAsync(font: { family: string; style: string }): Promise<void>;
  createFrame(): SgNode;
  /** Phase 2: the file's local text styles, in the file's order. Optional: without it, no text-style table. */
  getLocalTextStylesAsync?(): Promise<readonly unknown[]>;
  /** #2353 batch 2a: the file's local effect and paint styles, in the file's order. Optional: without one, no table of it. */
  getLocalEffectStylesAsync?(): Promise<readonly unknown[]>;
  getLocalPaintStylesAsync?(): Promise<readonly unknown[]>;
  /** #3171: the file's local grid styles, in the file's order. Optional: without it, the Grids table reads the layout
   *  variables alone. */
  getLocalGridStylesAsync?(): Promise<readonly unknown[]>;
  /** The file's custom animation styles (#2857 motion phase 3), where this Figma has them. */
  getLocalCustomAnimationStylesAsync?(): Promise<readonly unknown[]>;
  /** The fonts the host has, for the face a family specimen is set in (#2371). Optional: without it, the faces the
   *  file's text styles use and the cell's own style are tried. */
  listAvailableFontsAsync?(): Promise<ReadonlyArray<{ fontName: { family: string; style: string } }>>;
  variables: {
    getLocalVariableCollectionsAsync(): Promise<readonly unknown[]>;
    getLocalVariablesAsync(type?: string): Promise<readonly unknown[]>;
    setBoundVariableForPaint(paint: unknown, field: 'color', variable: unknown): unknown;
  };
}

/** Why a superseded table is left in place rather than deleted. `moved` covers a table put inside another frame
 *  or onto another page; `no-collection` and `nothing-drawn` are the run's own guards (its variables may have
 *  moved to a library); `not-removable` is an unedited table the host would not let the generator remove. */
export type KeepReason = 'edited' | 'moved' | 'copied' | 'unrecorded' | 'no-collection' | 'nothing-drawn' | 'not-removable';
/** The kept reasons a run offers for removal (Q412 A, #2816): the designer's own call to make. The run's guards and a
 *  host refusal are not offered: a guard says this run cannot tell, and a refusal would be refused again. */
const OFFERED: ReadonlySet<KeepReason> = new Set<KeepReason>(['edited', 'moved', 'copied', 'unrecorded']);

/** One table's outcome. */
export type TableOutcome =
  | { key: string; title: string; page: string; status: 'created'; rows: number }
  | { key: string; title: string; page: string; status: 'updated'; rows: number; diff: RowsDiff }
  | { key: string; title: string; page: string; status: 'skipped'; reason: 'no-page' | 'no-cells' }
  /** The host threw while this table was drawn (S11.2, owner decision P6): the run went on to the next table. What
   *  the table had drawn before the throw stays where it is; a rerun finds it by its key and updates it in place. */
  | { key: string; title: string; page: string; status: 'failed'; reason: string };

export interface StyleGuideResult {
  tables: TableOutcome[];
  /** SUPERSEDED tables — a previous run wrote them and this run does not draw them — whose group no longer
   *  exists. Each is either deleted or kept; `deleted` and `kept` say which. */
  stale: string[];
  /** Superseded tables for a group this run splits into narrower ones (one per root and family, where an earlier
   *  build drew one per root), named apart from `stale`. Deleted or kept, as `stale`. */
  replaced: string[];
  /** Superseded tables deleted: the generator made them and nothing has changed since it last wrote them. */
  deleted: string[];
  /** Superseded tables left in place, and why: `edited` (its content or size differs from what the generator
   *  last wrote), `moved`, `copied` (a duplicate carries the generator's plugin data but is not the frame it
   *  wrote), or `unrecorded` (written before the generator recorded a fingerprint, so an edit cannot be ruled out). */
  kept: { name: string; reason: KeepReason }[];
  /** Swatches drawn with nothing bound: the member has no node that carries a fill (or, for border, a stroke). */
  unbound: number;
  /** #6865: of those, the specimens whose font Figma couldn't load, and each such font. Absent when none. */
  noFont?: { specimens: number; fonts: string[] };
  notes: string[];
  /** Named, recoverable misses: fonts, a header set, a variant approximated, a node with nothing to bind. */
  misses: string[];
  /** The `tables` filter's names that match no table (#1778). Not a pass: the designer asked for a table
   *  this run could not find. */
  unmatched: string[];
  /** The groups (#2801): drawn this run, and empty ones removed. */
  groups?: { drawn: string[]; removed: string[] };
  /** #4488: the tables of the look before the sheets that this run replaced: how many were removed, and the ones a designer
   *  had changed, by name, kept in Earlier docs. #6896: so is a section somebody typed on, drawn new since, and one an
   *  earlier build drew where that can't be told, whose name ends in `ASIDE.unsure`. */
  swapped?: { removed: number; kept: string[] };
  /** THE CLEANUP OFFER (Q412 A, #2816): the superseded tables this run left in place that the designer may remove,
   *  each by node id and name. Never removed by the run: the panel lists them and `removeRetiredTables` removes the
   *  ones the designer confirms. Only `edited`, `moved`, `copied` and `unrecorded` are offered; a table kept by the
   *  run's own guards (`no-collection`, `nothing-drawn`) or one the host refused to remove is not. */
  retired?: { id: string; name: string; unrecorded?: true }[];
  /** #3171: the tables this run moved to the page they are drawn on now (`relocateTables`), before it drew. */
  relocated?: TableMove[];
  /** #7108: a person's own frames and layers this run moved to make room, by name, in the order of the page. */
  pushed?: string[];
  /** Set when `StyleGuideRun.stop` ended the run early (S11.2, owner decision P7): `done` of `total` tables were
   *  reached. A stopped run judges no superseded table and re-flows nothing it did not draw, as a filtered one. */
  stopped?: { done: number; total: number };
  /** #6524: the notes and links people put on rows that couldn't be put on the new ones, each with its row and why. */
  notKept?: NotKept[];
}

/** A progress reading (#1778): `done` of `total` tables drawn, the last one's title and what it cost. */
export interface StyleGuideProgress { done: number; total: number; title: string; tableMs: number;
  /** Where a sheet's section spent its time, in ms by step (#4488): for the console's line. */
  spent?: Readonly<Record<string, number>> }

/** How the executor shares the host's thread (#1778) — never part of `StyleGuideOptions`, which crosses the
 *  bridge: these are the caller's, the way `ComponentApplyOptions` carries the component writer's. */
export interface StyleGuideRun {
  /** How control returns to the host. Defaults to the component writer's `realYield`, a `setTimeout(0)`. */
  yieldTo?: YieldFn;
  /** Called before the first table (`done: 0`) and after each. Synchronous: it posts and returns. */
  onProgress?: (p: StyleGuideProgress) => void;
  /** Called once, before the first table, with every table the run will try (S11.2). */
  onPlan?: (tables: readonly SgTable[]) => void;
  /** Called as each table moves (S11.2): `drawing` before it, then `done`, or `failed` with the reason. A skipped table
   *  (no page) reads `failed`, with the words the summary uses for it. */
  onTable?: (e: { index: number; status: 'drawing' | 'done' | 'failed'; reason?: string }) => void;
  /** Read after each table (S11.2, owner decision P7): true stops the run there. The table being drawn is finished
   *  first, and nothing already drawn is removed. */
  stop?: () => boolean;
  /** Called once with the table count, after the plan is laid and before anything is written (#2828): the plugin saves its
   *  named version here. A rejection ends the run with nothing written. */
  beforeWrite?: (tables: number) => Promise<void>;
  /** #4488: finds the shared Docs parts a sheet is drawn from, building the ones the file lacks, once the version is saved.
   *  Null where the file has no page for them. */
  parts?: (want: readonly PartDef[]) => Promise<DocsPartsResult | null>;
  /** The saved brand's name, for a sheet's header. */
  brand?: string;
}

/** Why a skipped table was not drawn, in the summary's words (`styleGuideSummary`), for the page's table list. The page is
 *  named as the list names it, without the taxonomy's "↳" (review of #2171). */
export const SKIP_REASON = (t: { page: string }, reason: 'no-page' | 'no-cells'): string => reason === 'no-cells'
  ? 'this file has no File Components page for the parts style guides are drawn from, and Set up file adds it'
  : `this file has no ${t.page.replace(/^↳\s*/, '')} page, and Set up file adds it`;


/** How a catalog read shares the thread (#4882). `tick` is offered after each variable and style, and throws to end the read;
 *  `turns` counts the hand-backs taken, so a read made in one turn is known to be whole. */
export interface CatalogPace { readonly tick: () => Promise<void>; readonly turns: () => number }
export const catalogPace = (yieldTo: YieldFn = realYield, check?: () => void): CatalogPace => {
  let n = 0;
  const paced = pacer(async () => { n++; await yieldTo(); });
  return { turns: () => n, tick: async () => { await paced(); check?.(); } };
};
/** How many paced reads may each find the file changed before it is read in one turn instead. */
const CATALOG_READS = 4;

/** Read the file's collections, variables and text styles into the plan's catalog, keeping the host objects by id.
 *  Every variable, not only COLOR: phase 2 reads FLOAT and STRING ones (the #146 lesson — a type-filtered fetch
 *  misses the font family and size variables). The effect and paint styles too (#2353 batch 2a), when asked for.
 *
 *  #4882: PACED, AND NEVER TORN. A full theme is about 16,000 host reads, so with `pace` the thread is handed back between
 *  batches, and a person can change a variable between two of them. Figma reports no event for that. So a read that handed
 *  the thread back is made again, and stands only when both hold the same: nothing changed from the end of the first to the
 *  start of the second, so it is the file as it was then. If they differ, the later one is checked by another, up to
 *  `CATALOG_READS`; a file still changing then is read in one turn, which holds the thread but can't be torn. A variable
 *  deleted between batches throws as it is read, and counts as a change. */
export const readCatalog = async (vars: StyleGuideApi['variables'], textStyles?: () => Promise<readonly unknown[]>,
  styles: Parameters<typeof readCatalogOnce>[2] = {}, pace?: CatalogPace): ReturnType<typeof readCatalogOnce> => {
  let ended = false, was: string | null = null;
  const tick = async (): Promise<void> => { try { await pace!.tick(); } catch (e) { ended = true; throw e; } };
  for (let i = 0; pace && i < CATALOG_READS; i++) {
    const from = pace.turns();
    try {
      const read = await readCatalogOnce(vars, textStyles, styles, tick);
      if (pace.turns() === from) return read;
      const now = JSON.stringify(read.catalog);
      if (now === was) return read;
      was = now;
    } catch (e) { if (ended) throw e; was = null; }
  }
  return readCatalogOnce(vars, textStyles, styles);
};
const readCatalogOnce = async (vars: StyleGuideApi['variables'], textStyles?: () => Promise<readonly unknown[]>,
  styles: { effect?: () => Promise<readonly unknown[]>; paint?: () => Promise<readonly unknown[]>; grid?: () => Promise<readonly unknown[]>; animation?: () => Promise<readonly unknown[]> } = {}, tick?: () => Promise<void>): Promise<{ catalog: SgCatalog; collectionById: Map<string, unknown>; variableById: Map<string, unknown> }> => {
  const cols = ((await vars.getLocalVariableCollectionsAsync()) as readonly (SgCollection & { id: string })[]).map((c) => byWrittenModes(c));
  const vs = (await vars.getLocalVariablesAsync()) as readonly (SgVariable & { hiddenFromPublishing?: boolean })[];
  const ts = (textStyles ? await textStyles() : []) as readonly SgTextStyle[];
  const es = (styles.effect ? await styles.effect() : []) as readonly SgEffectStyle[];
  const ps = (styles.paint ? await styles.paint() : []) as readonly SgPaintStyle[];
  const gs = (styles.grid ? await styles.grid() : []) as readonly SgGridStyle[];
  const as = (styles.animation ? await styles.animation() : []) as readonly { id: string; name: string; description?: string; animationEntries?: readonly { styleId?: string; name: string; props?: Readonly<Record<string, unknown>> }[]; getSharedPluginData?(ns: string, key: string): string }[];
  // With no `tick` nothing below waits, so the whole of it is one turn.
  const each = async <T, R>(xs: readonly T[], read: (x: T) => R): Promise<R[]> => { const out: R[] = []; for (const x of xs) { out.push(read(x)); if (tick) await tick(); } return out; };
  const hidden: { variableCollectionId: string; hiddenFromPublishing?: boolean }[] = [];
  const variables = await each(vs, (v) => {
    const scopes = v.scopes, row = { id: v.id, name: v.name, variableCollectionId: v.variableCollectionId, resolvedType: v.resolvedType, description: v.description, valuesByMode: v.valuesByMode, scopes: scopes ? [...scopes] : undefined };
    hidden.push({ variableCollectionId: row.variableCollectionId, hiddenFromPublishing: v.hiddenFromPublishing });
    return row;
  });
  const collections = await each(cols, (c) => { const row = { id: c.id, name: c.name, modes: c.modes.map((m) => ({ modeId: m.modeId, name: m.name })), defaultModeId: c.defaultModeId }; return { ...row, ...(isBrandLayer(row, hidden) ? { internal: true as const } : {}) }; });
  const catalog: SgCatalog = {
    collections, variables,
    textStyles: await each(ts, (t) => ({
      id: t.id, name: t.name, description: t.description, fontName: { family: t.fontName?.family, style: t.fontName?.style }, fontSize: t.fontSize,
      lineHeight: t.lineHeight, letterSpacing: t.letterSpacing, paragraphSpacing: t.paragraphSpacing, textDecoration: t.textDecoration, boundVariables: t.boundVariables,
    })),
    effectStyles: await each(es, (t) => ({
      id: t.id, name: t.name, description: t.description,
      effects: (t.effects ?? []).map((e) => ({ type: e.type, color: e.color, offset: e.offset, radius: e.radius, spread: e.spread, visible: e.visible })),
    })),
    paintStyles: await each(ps, (t) => ({
      id: t.id, name: t.name, description: t.description,
      paints: (t.paints ?? []).map((p) => ({ type: p.type, gradientStops: p.gradientStops?.map((st) => ({ position: st.position, color: st.color, boundVariables: st.boundVariables })) })),
    })),
    gridStyles: await each(gs, (t) => ({
      id: t.id, name: t.name, description: t.description,
      layoutGrids: (t.layoutGrids ?? []).map((g) => ({ pattern: g.pattern, count: g.count, gutterSize: g.gutterSize, offset: g.offset, color: g.color })),
    })),
    animationStyles: await each(as, (t) => {
      // What the style doesn't carry yet, as the animation writer stamps it (#4608 review, finding 3).
      let notCarried: string[] = [];
      try { const raw = t.getSharedPluginData?.('prism3', 'animation-not-carried'); if (raw) notCarried = JSON.parse(raw) as string[]; } catch { /* unreadable: none said */ }
      return { id: t.id, name: t.name, description: t.description, entries: (t.animationEntries ?? []).map(animationKindLabel), ...(notCarried.length ? { notCarried } : {}) };
    }),
  };
  return { catalog: latinOf(catalog), collectionById: new Map(collections.map((c, i) => [c.id, ofHost(cols[i])])), variableById: new Map(variables.map((v, i) => [v.id, vs[i]])) };
};

/** The file's catalog, with every kind of style this host has a read for, handing the thread back as it reads. */
const catalogOf = (api: StyleGuideApi, yieldTo?: YieldFn): ReturnType<typeof readCatalog> => readCatalog(api.variables, api.getLocalTextStylesAsync?.bind(api), {
  effect: api.getLocalEffectStylesAsync?.bind(api), paint: api.getLocalPaintStylesAsync?.bind(api), grid: api.getLocalGridStylesAsync?.bind(api), animation: api.getLocalCustomAnimationStylesAsync?.bind(api),
}, catalogPace(yieldTo));

const fontKeyOf = (f: { family: string; style: string }): string => `${f.family} ${f.style}`;
const PLACEHOLDER_PAINT = { type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 } };
const WHITE = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 1, b: 1 } }];
/**
 * THE GROUPS (#2801, Q378; the owner approved the wireframe and its eight recommendations). Each group Prism3 draws is a
 * top-level frame, `Style guides — <title>`: a VERTICAL auto layout, transparent, padded 88 on top (the middle of the
 * measured 80–96) and 160 on the sides and bottom, with a `_Section-header` Size=Large holding the title only, then
 * 80 below it a GRID of guides, 160 between them. Inverse colors (owner decision, 2026-10-19) is drawn directly below
 * Semantic colors, 320 under it, each inverse guide in the column of the default-surface guide it re-states: the two
 * grids share their column widths and their left edge. Groups stack down the page in the engine table's order, 320
 * apart, left-aligned; ungrouped guides (effect styles) go below the last group.
 */
const GROUP_PAD_TOP = 88;
const GROUP_PAD = 160;
const GROUP_HEAD_GAP = 80;
const GUIDE_GAP = 160;
const GROUP_GAP = 320;
const GROUP_HEADER_VARIANT = 'Size=Large';
/** A group frame's paints and corner (#2953, the owner's reference file): roles found by name below the file's root. */
const GROUP_FILL_ROLE = 'color/foreground/primary';
const GROUP_STROKE_ROLE = 'color/border/secondary';
const GROUP_RADIUS = 2;
/** The variable a role name names below the file's root, as the usage panel and the furniture find theirs. */
const byTail = <T extends { name: string }>(all: readonly T[], tail: string): T | undefined =>
  all.find((v) => v.name === tail || v.name.endsWith(`/${tail}`));
/** On a group frame Prism3 drew: the engine table's group id. */
const GROUP_KEY = 'prism3-style-guide-group';
/** On a group frame Prism3 drew: the title it wrote, so a designer's retitle is never overwritten. */
const GROUP_TITLE_KEY = 'prism3-style-guide-group-title';
/** On a group frame Prism3 drew: `<page id>|<frame id>`, which tells the frame from a designer's copy of it. */
const GROUP_MARK_KEY = 'prism3-style-guide-group-mark';
/** On a group frame Prism3 drew: where it last put it, `x,y`. A group no longer there was moved by a designer. */
const GROUP_AT_KEY = 'prism3-style-guide-group-at';
/** On a guide: the id of the group frame it was last found in or put in. A guide with this record that sits loose on
 *  the page was dragged out of its group by a designer, and stays loose (Q5 A). A loose guide without it was drawn
 *  before groups existed, and joins its group. */
const IN_GROUP_KEY = 'prism3-style-guide-in-group';
/** #3928: on the card at the start of the semantic page, `<page id>|<frame id>` as `MARK_KEY` is; on each sheet beside it,
 *  that the page was given one, so a card a designer deleted isn't drawn again. */
const CARD_KEY = 'prism3-style-guide-card';
const PART_KEY = 'prism3-style-guide-part';
/** `PART_KEY` on a component instance the Overview sheet placed, which is read against its component (`readPlaced`). */
const LIVE_PART = 'live';
const isLive = (n: SgNode): boolean => n.type === 'INSTANCE' && readRecord(n, PART_KEY) === LIVE_PART;
/** Whether a table places components, so a print of it and a search for notes read them against their components. */
const placesComponents = (f: SgNode): boolean => readRecord(f, TABLE_KEY).startsWith('overview|');
/** The header text a run wrote, so the next run can tell its own words from a designer's. */
const TITLE_KEY = 'prism3-style-guide-title';
const DESC_KEY = 'prism3-style-guide-description';
/** Where the generator last put a table, `x,y` — a table no longer there was moved by a designer. */
const AT_KEY = 'prism3-style-guide-at';
/** What a table held when the generator last wrote it (`fingerprintOf`) — a superseded table that still matches
 *  is deleted, one that does not was edited by hand and is kept. */
const PRINT_KEY = 'prism3-style-guide-print';
/** What the Name column held when last written (`nameColumnPrint`), which `PRINT_KEY` leaves out. */
const NAME_PRINT_KEY = 'prism3-style-guide-name-print';
/**
 * THE TABLE'S PRINT, SECOND FORM (#4482). The first form (no prefix) read each text's resolved font, size and weight. A
 * Text styles table draws its specimens in the file's text styles, and a Font family table binds its specimens' family
 * to the variable; a theme that changes a family re-resolves both, so a superseded table nobody touched read as edited
 * and was kept, offered for removal by hand. The second form reads a styled text as its style and the overrides listed
 * over it, and a bound font field as its variable (`fingerprintOf`'s `bindings` and `overrides`). A print in the first
 * form is still compared in that form: untouched, it matches until the theme's fonts change, and then reads as edited,
 * as it did, since nothing recorded the old font. A table carries the second form from its next draw.
 */
const TABLE_PRINT_V2 = '2:';
/** A sheet's section (#4488): the second form, with each instance read as itself (`fingerprintOf`'s `instances`). */
const SECTION_PRINT = '3:';
/** #5961: a section's print that also reads how its own frames align and clip what they hold (`arranged`). One taken in the form
 *  before is compared in that form, until the section's next draw. */
const ARRANGED_PRINT = '4:';
const tablePrint = async (wrap: SgNode, unfinished = true, form = isSheetLook(wrap) ? ARRANGED_PRINT : TABLE_PRINT_V2): Promise<string> =>
  `${form}${await fingerprintOf(wrap, { bindings: true, overrides: true, measured: true, instances: form !== TABLE_PRINT_V2, arranged: form === ARRANGED_PRINT, unfinished, live: placesComponents(wrap) })}`;
const tablePrintMatches = async (wrap: SgNode, print: string, unfinished = true): Promise<boolean> => {
  const form = [TABLE_PRINT_V2, SECTION_PRINT, ARRANGED_PRINT].find((x) => print.startsWith(x));
  return !!print && (form ? await tablePrint(wrap, unfinished, form) : await fingerprintOf(wrap)) === print;
};
/** `<page id>|<frame id>`: where the generator wrote the table, and the frame it wrote. Plugin data travels with a
 *  duplicate and the id does not, so the frame id tells the generator's own frame from a designer's copy of it; the
 *  page id tells a table left on its page from one moved to another page at the same x and y. */
const MARK_KEY = 'prism3-style-guide-mark';
/** On a title cell (owner decision 15): the variable or style ID of its row, so its text is found again on rerun. */
export const NAME_CELL_KEY = 'prism3-style-guide-name';
/** On a table: `{ <row ID>: { auto, text } }`, the generated default and the text shown, per row, the last time the
 *  title column was drawn. A cell whose text is not its `auto` is a designer's edit, and survives the rerun. */
const NAMES_KEY = 'prism3-style-guide-names';
/** #4488: on a table of the look before the sheets that a designer changed by hand, kept in Earlier docs: the key it was
 *  drawn under. It no longer carries `TABLE_KEY`, so no run takes it for the table. */
const EARLIER_KEY = 'prism3-style-guide-earlier';
/** A group frame's layer name: the form a table's has (#4318). Earlier docs is only its title. */
const groupName = (id: string, title: string): string => (id === 'earlier' ? title : `Style guide — ${title}`);
/** The form a group's name took before (#4318): still read as Prism3's own, and renamed on the next draw. */
const formerGroupName = (title: string): string => `Style guides — ${title}`;
/** #4154: every mark a table's or a group's own frame may carry. */
const MARK_KEYS = [TABLE_KEY, ROWS_KEY, GROUP_KEY, GROUP_TITLE_KEY, GROUP_MARK_KEY, GROUP_AT_KEY, IN_GROUP_KEY, TITLE_KEY, DESC_KEY, AT_KEY, PRINT_KEY, NAME_PRINT_KEY, MARK_KEY, NAMES_KEY] as const;
/** #4154: the marks on a layer inside one: its header, its grid, its name cells. They are read at any depth (a designer may
 *  have put a frame around one), so they are shared at any depth. A filtered or stopped run draws only some tables again,
 *  and the other build reads a typed name, and whether a table was edited, only from marks it can see. */
const INNER_KEYS = [PART_KEY, NAME_CELL_KEY] as const;
/** The `NAME_CELL_KEY` value on the title column's header cell, which holds no row. */
const NAME_HEADER = '#header';
/** "Space: 050, 100, 150 and 15 more; Radius: md", from `<table>\u241f<token>` entries, per table in order. */
const placesOf = (ws: readonly string[]): string => {
  const by = new Map<string, string[]>();
  for (const w of ws) { const [tb, tk] = w.split('\u241f'); if (!by.has(tb)) by.set(tb, []); if (!by.get(tb)!.includes(tk)) by.get(tb)!.push(tk); }
  return [...by].map(([tb, tks]) => `${tb}: ${tks.slice(0, 3).join(', ')}${tks.length > 3 ? ` and ${tks.length - 3} more` : ''}`).join('; ');
};
const AUTO_LAYOUT = new Set(['HORIZONTAL', 'VERTICAL']);
/** Set a node's horizontal sizing where the host allows it: HUG and FILL throw on a node outside auto layout. */
const sizing = (n: SgNode, v: 'HUG' | 'FILL' | 'FIXED'): boolean => {
  try { n.layoutSizingHorizontal = v; return true; } catch { return false; }
};
const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.5;
/**
 * FNV-1a, 32 bits, twice: forward and over the reversed string. The same construction as the engine's
 * `planStamp` (`anatomy-figma.ts`, which holds the reasoning), written here because that helper is not exported
 * and this runs in the Figma sandbox, where `node:crypto` does not exist.
 */
export const fnv = (s: string, reverse: boolean): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(reverse ? s.length - 1 - i : i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
};

/** A value as the fingerprint reads it: `figma.mixed` (a symbol) is "mixed", numbers to 4 places, objects with
 *  their keys sorted so the host's key order cannot move it. */
export const stable = (v: unknown): string => {
  if (typeof v === 'symbol') return 'mixed';
  if (v === undefined) return '';
  if (typeof v === 'number') return String(Math.round(v * 1e4) / 1e4);
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${k}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v);
};

/** A paint list as the fingerprint reads it. A BOUND paint is its variable's id, never its color or its opacity:
 *  the host carries a color variable's alpha in the paint's `opacity`, so a variable's value moving repaints the
 *  swatch on both, and that is not a designer's edit to the table. */
export const paintsKey = (ps: unknown): string => {
  if (!Array.isArray(ps)) return ps === undefined ? '' : 'mixed';
  return ps.map((p) => {
    const q = (p ?? {}) as { type?: unknown; visible?: unknown; opacity?: unknown; blendMode?: unknown; color?: { r?: unknown; g?: unknown; b?: unknown }; boundVariables?: { color?: { id?: unknown } } };
    const bound = q.boundVariables?.color?.id;
    const body = typeof bound === 'string' ? `@${bound}`
      : q.color ? `${[q.color.r, q.color.g, q.color.b].map((x) => Math.round(Number(x) * 1e4)).join(',')}:${Math.round(Number(q.opacity ?? 1) * 1e4)}`
      : stable(p);
    return `${String(q.type)}:${q.visible === false ? 0 : 1}:${String(q.blendMode ?? '')}:${body}`;
  }).join(';');
};

/** Read a property the host may refuse (a getter that throws under dynamic-page, or on the wrong node type). */
const read = (n: SgNode, k: string): unknown => { try { return (n as Record<string, unknown>)[k]; } catch { return undefined; } };

/** The node properties a designer changes by hand, beyond size, text, paint and pinned modes. Each is keyed as the
 *  host returns it; `figma.mixed` reads "mixed", except the text font, which reads its segments (below). */
const FINGERPRINT_FIELDS = [
  // corners
  'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
  // effects
  'effects', 'effectStyleId',
  // stroke geometry
  'strokeWeight', 'strokeAlign',
  // layer
  'opacity', 'blendMode',
  // styles
  'fillStyleId', 'strokeStyleId',
  // auto layout
  'layoutMode', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'itemSpacing',
] as const;
/** How a frame arranges what it holds, read by a print taken with `arranged`. */
const ARRANGED = ['clipsContent', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'layoutPositioning'] as const;
const FONT_FIELDS = ['fontName', 'fontSize', 'fontWeight', 'textStyleId'] as const;

/**
 * A TEXT'S TYPE BY WHAT IT IS BOUND TO (#4470), for a print taken with `bindings`. A text in a text style reads as that
 * style's id, never the font, size or weight the style resolves to: the file's text styles bind their family to a font
 * variable, so a theme that changes the display or title family re-resolves every styled text's `fontName`, and a print
 * that read it called every panel with a styled text edited by hand (35 usage panels on the template, 2026-11-22). A
 * text in no style reads its font, size and weight, each field bound to a variable as that variable's id. A run of
 * several styles (a code span drawn in the code style, #3552) reads each segment the same way.
 *
 * What a designer does still moves it: a font, size or weight set by hand on a styled text detaches the style, so the
 * text then reads by its values; a different style reads a different id; a value typed over a variable reads the value.
 */
type FontRead = { fontName?: unknown; fontSize?: unknown; fontWeight?: unknown; textStyleId?: unknown; boundVariables?: unknown; textStyleOverrides?: unknown };
const BOUND_FONT = { family: 'fontFamily', style: 'fontStyle', size: 'fontSize', weight: 'fontWeight' } as const;
// A TextNode lists a bound text field as an array of aliases (`VariableAlias[]`); a styled segment's `boundVariables`
// holds one alias. Read both: an array as every alias's id, in order.
const boundOf = (bv: unknown, k: string): string | null => {
  const b = bv && typeof bv === 'object' ? (bv as Record<string, unknown>)[k] : undefined;
  const idOf = (a: unknown): unknown => (a && typeof a === 'object' ? (a as { id?: unknown }).id : undefined);
  const ids = (Array.isArray(b) ? b.map(idOf) : [idOf(b)]).filter((id): id is string => typeof id === 'string' && id !== '');
  return ids.length ? ids.join(',') : null;
};
/** The overrides a segment lists over its text style (`SEMANTIC_WEIGHT`, `SEMANTIC_ITALIC`, …), sorted; '' when none. */
const overridesOf = (v: unknown): string => overrideTypes(v).sort().join(',');
const typeByBinding = (t: FontRead, overrides = false): string => {
  if (typeof t.textStyleId === 'string' && t.textStyleId) {
    const over = overrides ? overridesOf(t.textStyleOverrides) : '';
    return over ? `style:${t.textStyleId}+${over}` : `style:${t.textStyleId}`;
  }
  const bv = t.boundVariables;
  const f = (t.fontName && typeof t.fontName === 'object' ? t.fontName : {}) as { family?: unknown; style?: unknown };
  const at = (k: keyof typeof BOUND_FONT, v: unknown): unknown => { const id = boundOf(bv, BOUND_FONT[k]); return id ? `@${id}` : v; };
  const font = typeof t.fontName === 'object' && t.fontName ? { family: at('family', f.family), style: at('style', f.style) } : t.fontName;
  return stable([font, at('size', t.fontSize), at('weight', t.fontWeight)]);
};
const SEGMENT_FIELDS = ['fontName', 'fontSize', 'fontWeight', 'textStyleId'] as const;
/**
 * THE OVERRIDES OVER A STYLE (#4482, review B1 of #4486), read when `overrides` is asked for. A bold or italic set over a
 * whole styled line (Cmd+B, Cmd+I) keeps the text style and lists the override on its segments (`textStyleOverrides`,
 * `SEMANTIC_WEIGHT` / `SEMANTIC_ITALIC`), so a styled text read by its style id alone would not see it. With `overrides`,
 * a styled text also reads the overrides each run lists. A host that cannot list them has the run's resolved face read
 * instead: a family change leaves the face, and a face that moves reads as an edit, the safe direction.
 */
const overrideKey = (n: SgNode): string => {
  let segs: unknown;
  try { segs = n.getStyledTextSegments?.(['textStyleOverrides']); } catch { segs = undefined; }
  if (!Array.isArray(segs)) { const f = read(n, 'fontName') as { style?: unknown } | null | undefined; return `face:${String(f?.style)}`; }
  return segs.map((s) => { const q = (s ?? {}) as { start?: unknown; end?: unknown; textStyleOverrides?: unknown }; const o = overridesOf(q.textStyleOverrides); return o ? `${String(q.start)}-${String(q.end)}:${o}` : ''; })
    .filter(Boolean).join(';');
};
const boundTypeKey = (n: SgNode, overrides = false): string => {
  const own: FontRead = { fontName: read(n, 'fontName'), fontSize: read(n, 'fontSize'), fontWeight: read(n, 'fontWeight'), textStyleId: read(n, 'textStyleId'), boundVariables: read(n, 'boundVariables') };
  if (![own.fontName, own.fontSize, own.fontWeight, own.textStyleId].some((v) => typeof v === 'symbol')) {
    const key = typeByBinding(own);
    const over = overrides && typeof own.textStyleId === 'string' && own.textStyleId ? overrideKey(n) : '';
    return over ? `${key}+${over}` : key;
  }
  // Mixed: each run as its own, with its bindings (and, asked, its overrides) where the host can list them.
  const extra = overrides ? (['boundVariables', 'textStyleOverrides'] as const) : (['boundVariables'] as const);
  let segs: readonly unknown[] | undefined;
  try { segs = n.getStyledTextSegments?.([...SEGMENT_FIELDS, ...extra]); } catch { segs = undefined; }
  if (!segs) { try { segs = n.getStyledTextSegments?.([...SEGMENT_FIELDS]); } catch { segs = undefined; } }
  if (!Array.isArray(segs)) return 'mixed';
  return segs.map((s) => { const q = (s ?? {}) as FontRead & { start?: unknown; end?: unknown }; return `${String(q.start)}-${String(q.end)}:${typeByBinding(q, overrides)}`; }).join(';');
};

/**
 * A SIZE MEASURED FROM A FONT (#4482, review B1 of #4568), read when a print asks for `measured`. A text whose font
 * follows a text style or a bound font field is re-measured when the theme moves that font: Figma sets a hugging text's
 * width, and an AUTO line height's height, from the font it resolves to. Every size measured from it moves with it: a
 * frame that hugs it, a grid cell that fills the track it sits in (the track takes its widest cell), the grid that hugs
 * its tracks, the table that hugs its grid. Those sizes are the host's to measure, not a designer's, so they are left
 * out. Any other size stays, a hugging one too: a spacing bar hugs its bound padding, and a moved value still moves it
 * (section 21). A text in no style and with no bound font field keeps its size: nothing a theme moves re-measures it.
 */
const FONT_BINDINGS = ['fontFamily', 'fontStyle', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing'] as const;
const followsFont = (n: SgNode): boolean => {
  const style = read(n, 'textStyleId');
  if (typeof style === 'symbol' || (typeof style === 'string' && !!style)) return true;
  return FONT_BINDINGS.some((k) => !!boundOf(read(n, 'boundVariables'), k));
};
type Axis = 'w' | 'h';
/** Whether a node's size on an axis is measured from what it holds (hugs) or from its track or parent (fills). */
const sizingOf = (n: SgNode, axis: Axis): 'HUG' | 'FILL' | 'FIXED' => {
  const v = read(n, axis === 'w' ? 'layoutSizingHorizontal' : 'layoutSizingVertical');
  if (v === 'HUG' || v === 'FILL') return v;
  if (v !== undefined) return 'FIXED';
  // A host or frame that leaves the sizing unset hugs by its auto layout's axis modes.
  const mode = read(n, 'layoutMode');
  const along = (axis === 'w') === (mode === 'HORIZONTAL');
  const auto = read(n, along ? 'primaryAxisSizingMode' : 'counterAxisSizingMode') === 'AUTO';
  return (mode === 'HORIZONTAL' || mode === 'VERTICAL') && auto ? 'HUG' : 'FIXED';
};
/** The print's reading of which sizes are measured from a font, one node and axis at a time, each worked out once. */
const fontMeasure = (): ((n: SgNode, axis: Axis) => boolean) => {
  const memo = new Map<SgNode, { w?: boolean; h?: boolean }>();
  const kids = (n: SgNode): SgNode[] => ((n.children ?? []) as SgNode[]).filter((k) => k.visible !== false && read(k, 'layoutPositioning') !== 'ABSOLUTE');
  // What a node offers its parent on an axis: a text its font-set size; a frame what it holds, unless FIXED.
  const content = (n: SgNode, axis: Axis): boolean => {
    if (n.type === 'TEXT') {
      const fit = read(n, 'textAutoResize');
      return followsFont(n) && (fit === 'WIDTH_AND_HEIGHT' || (axis === 'h' && fit === 'HEIGHT'));
    }
    return sizingOf(n, axis) !== 'FIXED' && kids(n).some((k) => content(k, axis));
  };
  // Which of a grid's tracks hold a cell offering a font-measured size, worked out once per grid and axis (#6119). Asking
  // it of every cell for every cell read a table of N cells N x N times.
  const tracks = new Map<SgNode, { w?: Set<number>; h?: Set<number> }>();
  const fontTracks = (grid: SgNode, axis: Axis): Set<number> => {
    const had = tracks.get(grid) ?? {};
    if (had[axis]) return had[axis]!;
    const at = axis === 'w' ? gridColOf : gridRowOf;
    const out = new Set<number>();
    for (const k of kids(grid)) { const i = at(k); if (!out.has(i) && content(k, axis)) out.add(i); }
    tracks.set(grid, { ...had, [axis]: out });
    return out;
  };
  const measured = (n: SgNode, axis: Axis): boolean => {
    const m = memo.get(n) ?? {};
    if (m[axis] !== undefined) return m[axis]!;
    memo.set(n, m);
    m[axis] = false; // a cycle reads as not measured: the size stays, the safe direction
    let out: boolean;
    if (n.type === 'TEXT') out = content(n, axis);
    else {
      const sz = sizingOf(n, axis), p = n.parent as SgNode | null | undefined;
      if (sz === 'HUG') out = kids(n).some((k) => content(k, axis));
      else if (sz === 'FILL' && p && read(p, 'layoutMode') === 'GRID') {
        out = fontTracks(p, axis).has((axis === 'w' ? gridColOf : gridRowOf)(n));
      } else if (sz === 'FILL' && p) out = measured(p, axis);
      else out = false;
    }
    m[axis] = out;
    return out;
  };
  return measured;
};
/**
 * WHAT A MEASURED SIZE IS MEASURED FROM, read in its place. A size left out still moved with a hand edit to what it is
 * measured from, so those inputs are read instead: the sizing modes (a frame dragged to a width reads FIXED), a text's
 * resize, the grid's gaps and its tracks (a FIXED track by its value, a HUG one by its type alone, since the host
 * measures it), the wrap and its spacing, and the bounds.
 */
const MEASURED_FROM = ['layoutSizingHorizontal', 'layoutSizingVertical', 'textAutoResize', 'gridRowGap', 'gridColumnGap',
  'layoutWrap', 'counterAxisSpacing', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight'] as const;
const tracksOf = (v: unknown): string => (Array.isArray(v)
  ? v.map((t) => { const q = (t ?? {}) as { type?: unknown; value?: unknown }; return q.type === 'HUG' ? 'HUG' : `${String(q.type)}:${String(q.value)}`; }).join(',') : '');
const measuredFrom = (n: SgNode): string =>
  [...MEASURED_FROM.map((k) => stable(read(n, k))), tracksOf(read(n, 'gridColumnSizes')), tracksOf(read(n, 'gridRowSizes'))].join('|');

/** How a placed component's layers are read (`readPlaced`): as a print reads any layer. A text hugs on what it resizes to. */
const PLACED: PlacedReaders = {
  stable: (v) => stable(v),
  look: (n) => [n.type === 'TEXT' ? boundTypeKey(n, true) : '', paintsKey(n.fills), paintsKey(n.strokes), ...FINGERPRINT_FIELDS.map((k) => stable(read(n, k)))],
  fixed: (n, axis) => {
    const fit = n.type === 'TEXT' ? read(n, 'textAutoResize') : null;
    return fit !== 'WIDTH_AND_HEIGHT' && !(fit === 'HEIGHT' && axis === 'h') && sizingOf(n, axis) === 'FIXED';
  },
};
/** The components the In use card takes, and the set of one among `sets`: the one of the name that Prism3 built. A person's
 *  own `button` is theirs, and two can't be told apart. */
const CARD_SETS = ['button', 'badge', 'divider'] as const;
const prism3Set = (sets: readonly SgNode[], id: string): SgNode | null => {
  const hits = sets.filter((n) => n.name === id && !n.removed && prism3Built(n as unknown as Parameters<typeof prism3Built>[0]));
  return hits.length === 1 ? hits[0] : null;
};
/** On the In use section: which of those sets the file had when it was drawn. */
const CARD_SETS_KEY = 'prism3-style-guide-card-sets';
const cardSets = (sets: readonly SgNode[]): string[] => CARD_SETS.filter((id) => !!prism3Set(sets, id));
/** Of a read of the file's components, a page at a time, the sets the card takes: told by the types and names that read
 *  kept, so no node is asked again (#3301). */
export const cardSetsIn = <T>(read: { nodes: readonly T[]; kinds: readonly string[]; names: readonly string[] }): T[] =>
  read.nodes.filter((_, i) => read.kinds[i] === 'COMPONENT_SET' && (CARD_SETS as readonly string[]).includes(read.names[i]));
/** Whether a person put a note, lock or the like on a component the sheet placed, or in it (`carriesNotes` leaves those to
 *  here: it can't ask for the component). True where that can't be told. */
const notedPlaced = async (f: SgNode): Promise<boolean> => {
  if (!placesComponents(f)) return false;
  for (const n of (f.findAll?.((k) => isLive(k as SgNode)) ?? []) as SgNode[]) if ((await readPlaced(n, PLACED)).noted) return true;
  return false;
};
/** AN INSTANCE READ AS ITSELF (#4488, #6119): its name, whether it shows, its width, its component properties (its variant and
 *  its words), each layer in it that differs from its component, with the fields Figma lists and the paints they hold, and each
 *  layer's pinned modes and variables, which Figma's list leaves out (`NodeChangeProperty` names neither). A
 *  sheet's row is one instance of about twenty layers, so reading every field of each cost 1,430 reads a row against 26 to draw
 *  it. Null where the host lists no overrides, and the layers are read one by one as before. */
const instanceKey = (n: SgNode): string | null => {
  const list = (n as { overrides?: unknown }).overrides as readonly { id: string; overriddenFields: readonly string[] }[] | undefined;
  if (!Array.isArray(list)) return null;
  // A note or link on it isn't read here: `carriesNotes` reads those, and a print taken with one would call the row edited after
  // somebody takes it off (#6524).
  const of = new Map(list.flatMap((o): [string, string[]][] => { const f = (o.overriddenFields as readonly string[]).filter((k) => !/^(annotations|hyperlink|reactions)$/.test(k)); return f.length || !o.overriddenFields.length ? [[String(o.id), f.sort()]] : []; })), own = of.get(String(n.id)) ?? [];
  const inner = [...of].filter(([id]) => id !== String(n.id));
  const typed = new Set(inner.filter(([, f]) => f.some((k) => /^(textStyleId|font)/.test(k))).map(([id]) => id));
  const painted = new Set(inner.filter(([, f]) => f.some((k) => /^(fills|strokes)$/.test(k))).map(([id]) => id));
  const paints = new Map<string, string>(), unlisted = (k: SgNode): string => `${stable(read(k, 'explicitVariableModes'))}/${stable(read(k, 'boundVariables'))}`, pins = [unlisted(n)];
  // One search, which goes parent first and in order, in place of asking each layer for its children.
  for (const k of (n.findAll?.(() => true) ?? []) as SgNode[]) {
    pins.push(unlisted(k));
    if (painted.size || typed.size) { const id = String(k.id); if (painted.has(id) || typed.has(id)) paints.set(id, `${painted.has(id) ? `${paintsKey(k.fills)}/${paintsKey(k.strokes)}` : ''}${typed.has(id) ? boundTypeKey(k, true) : ''}`); }
  }
  return [n.type, n.name, n.visible === false ? 'hidden' : '', Math.round(n.width ?? 0), stable(read(n, 'componentProperties')), own.join(','), pins.join(';'),
    ...(own.some((k) => /^(fills|strokes)$/.test(k)) ? [paintsKey(n.fills), paintsKey(n.strokes)] : []),
    ...inner.map(([id, f]) => `${id}:${f.join(',')}:${paints.get(id) ?? ''}`).sort()].join('\u241f');
};

/**
 * THE FINGERPRINT of a table: what a designer would change, read off the frame. Every node in it, in order (its
 * children and their order), each with its type, name, visibility, size, text, fills and strokes (a bound paint by
 * its variable's id), pinned modes, `FINGERPRINT_FIELDS`, its text font, and for an instance its main component and
 * component properties. The frame's own position is NOT in it: that is `AT_KEY`, which the re-stack moves along
 * with the frame, so a re-stacked table keeps its fingerprint.
 *
 * Over-sensitive by design: a change the eye cannot see (a layer renamed, a size moved by a pixel, an edit to the
 * cell component that reaches every instance) reads as an edit, and the table is kept. That is the safe direction,
 * since the other one deletes a designer's work. Async because an instance's main component is read with
 * `getMainComponentAsync` under dynamic-page.
 *
 * `bindings` (#4470) reads each text's type by what it is bound to (`boundTypeKey`) instead of the values it resolves
 * to. Off by default: every print recorded before it (the style guide's tables, the About frame, a usage panel's fourth
 * form) was taken over the resolved values, and is still compared the way it was taken. `overrides` (#4482) also reads,
 * with `bindings`, the overrides a styled text lists over its style (`overrideKey`); a table's print asks for it.
 * `measured` (#4482, review B1 of #4568) leaves out each size the host measures from a font (`fontMeasure`) and reads
 * what it is measured from instead (`measuredFrom`); a table's print asks for it, a usage panel's does not.
 * `instances` (#4488) reads each instance as itself (`instanceKey`), not layer by layer; a sheet's section asks for it.
 * `arranged` (#5961) also reads how a frame aligns, clips and places what it holds; a sheet's section asks for it.
 * `unfinished: false` (#6683) leaves out each block a run was closed in the middle of filling (`filling`).
 */
export const fingerprintOf = async (wrap: SgNode, opts: { bindings?: boolean; overrides?: boolean; measured?: boolean; instances?: boolean; arranged?: boolean; unfinished?: boolean; live?: boolean } = {}): Promise<string> => {
  const parts: string[] = [];
  // A TITLE CELL IS NOT AN EDIT (owner decision 15): a designer renames rows there, so a table with a title column
  // leaves the title column out (its cells and its "Name" header, which fills the column), and with it the widths that follow the title column's width: the table's own, its
  // grid's and its header's (all hug or fill to the grid). A table without a title column reads exactly as before,
  // so a fingerprint recorded before the title cell still matches.
  // A sheet's section has no title column, so it isn't searched for one.
  const titled = !opts.instances && !!wrap.findOne?.((n) => !!readRecord(n as SgNode, NAME_CELL_KEY));
  const fromFont = opts.measured ? fontMeasure() : null;
  const walk = async (n: SgNode, depth: number, inHeader = false): Promise<void> => {
    if (titled && readRecord(n, NAME_CELL_KEY)) return;
    // A component it placed is read against its component: what a person changed, and nothing the component brings. Where
    // that can't be told, the print never matches again, and the section is kept.
    if (opts.live && isLive(n)) {
      const r = await readPlaced(n, PLACED);
      parts.push([depth, LIVE_PART, ...r.edits, ...(r.known ? [] : [`unknown ${Math.random()}`])].join('\u241f'));
      return;
    }
    // What hugs such a component takes its size, on the axis it hugs.
    const holds = !!opts.live && !!n.findOne?.((k) => isLive(k as SgNode));
    const whole = opts.instances && n.type === 'INSTANCE' ? instanceKey(n) : null;
    if (whole !== null) { parts.push(`${depth}\u241f${whole}`); return; }
    const part = readRecord(n, PART_KEY);
    if (opts.unfinished === false && part === 'filling') return;
    const header = inHeader || part === 'header';
    // On a sheet a shape's size or corner is its variable's, so it is read as the variable: a theme that moves the value is
    // not a designer's edit.
    const bv = opts.instances ? read(n, 'boundVariables') : null;
    const axes = { w: !!boundOf(bv, 'width') || !!fromFont?.(n, 'w'), h: !!boundOf(bv, 'height') || !!fromFont?.(n, 'h') };
    const w = (holds && sizingOf(n, 'w') === 'HUG') || axes.w || (titled && (depth === 0 || part === 'table' || header)) ? '' : Math.round(n.width ?? 0);
    const h = (holds && sizingOf(n, 'h') === 'HUG') || axes.h ? '' : Math.round(n.height ?? 0);
    const modes = n.explicitVariableModes && typeof n.explicitVariableModes === 'object'
      ? Object.entries(n.explicitVariableModes as Record<string, unknown>).map(([k, v]) => `${k}=${String(v)}`).sort().join(',') : '';
    const fields = FINGERPRINT_FIELDS.map((k) => boundOf(bv, k === 'cornerRadius' ? 'topLeftRadius' : k) ?? stable(read(n, k)));
    // A text set in more than one font reads `figma.mixed` on these; its segments carry each run's font instead.
    const font = FONT_FIELDS.map((k) => read(n, k));
    const fontKey = opts.bindings ? boundTypeKey(n, !!opts.overrides) : font.some((v) => typeof v === 'symbol')
      ? stable(n.getStyledTextSegments?.([...FONT_FIELDS]) ?? 'mixed') : stable(font);
    let main = '';
    if (n.type === 'INSTANCE') {
      const m = (n.getMainComponentAsync ? await n.getMainComponentAsync().catch(() => null) : read(n, 'mainComponent')) as { id?: unknown } | null | undefined;
      main = `${String(m?.id ?? '')}:${stable(read(n, 'componentProperties'))}`;
    }
    parts.push([depth, n.type, n.name, n.visible === false ? 'hidden' : '', w, h,
      typeof n.characters === 'string' ? n.characters : '', paintsKey(n.fills), paintsKey(n.strokes), modes, ...fields, fontKey, main,
      ...(opts.measured ? [measuredFrom(n)] : []), ...(opts.arranged ? [ARRANGED.map((k) => stable(read(n, k))).join('|')] : [])].join('\u241f'));
    for (const c of (n.children ?? []) as SgNode[]) await walk(c, depth + 1, header);
  };
  await walk(wrap, 0);
  const s = parts.join('\n');
  return `${fnv(s, false)}${fnv(s, true)}`;
};

/** Give a node a FIXED width, keeping its height hugging its content — the header's fallback where FILL is refused. */
const setWidth = (n: SgNode, w: number): void => {
  sizing(n, 'FIXED');
  n.resize?.(w, n.height ?? 0);
  try { n.layoutSizingVertical = 'HUG'; } catch { /* a root outside auto layout keeps its height */ }
};

/** The collections a table key can name that this file still holds: its variable collections, and the text, effect and
 *  gradient styles' pseudo-collections while it has any. A table whose collection is gone is never removed. */
/** A node's box on its page's canvas, as read. */
interface Box { x: number; y: number; w: number; h: number }
const boxOf = (n: SgNode): Box => ({ x: num(n.x), y: num(n.y), w: num(n.width), h: num(n.height) });
const overlapsX = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w;
const intersects = (a: Box, b: Box): boolean => overlapsX(a, b) && a.y < b.y + b.h && b.y < a.y + a.h;
/**
 * A POSITION IS WRITTEN ONLY WHEN THE HOST CAN TAKE IT (#5136). The host refuses an `x` or `y` that is not a finite number
 * ("in set_y: Property "y" failed validation: Expected number, received NaN"), and the refusal ended the whole style-guide
 * run. Every position the run writes goes through here: a non-finite one is not written, the node stays where it was, its
 * name goes on `unplaced` once, and the run goes on. Returns whether the node was placed.
 */
export const placeAt = (n: SgNode, x: number, y: number, unplaced: string[]): boolean => {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    const name = String(n.name ?? '') || 'a layer';
    if (!unplaced.includes(name)) unplaced.push(name);
    return false;
  }
  n.x = x;
  n.y = y;
  return true;
};
/** The run's miss for the layers `placeAt` left where they were, by name (#5136): approved by the owner, 2026-12-07; an unnamed layer is "a layer". */
export const unplacedMiss = (names: readonly string[]): string | null =>
  names.length ? `Could not place ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`}, so ${names.length === 1 ? 'it stays where it was' : 'they stay where they were'}` : null;
/**
 * NEVER CLIPPED (owner decision, 2026-10-19; live: a hand-made Semantic colors frame FIXED at 15160 wide, clipping its
 * content, clipped the right column of a 15676-wide grid). A frame fits what it holds: an auto layout its padding and
 * its in-flow children (summed along its axis, the widest across), a frame without one its children's extent and the
 * same inset on the far side. An axis that hugs already fits; a FIXED one grows to fit, and never shrinks. A resize
 * leaves an axis that hugged hugging.
 *
 * A ROW THAT WRAPS (#2856; live: the owner's groups are HORIZONTAL with wrap on, their `_section-header` on the first
 * row and the guides wrapping below it) needs only its widest child and its padding across: the children are laid in
 * rows, not summed into one, so summing them doubled Semantic colors to 30994 and put Borders' first guide beside its
 * header. Its height is its rows at the width it ends at: each row its tallest child, `counterAxisSpacing` between
 * rows (`itemSpacing` where the host leaves it unset), and its padding.
 *
 * A WRAPPED FRAME THE ONE-ROW SUM WIDENED (#2856, the copy file after #2827's run): #2827 records nothing on a frame it
 * grows, so the only sign of its widening is the width itself. A wrapped frame exactly as wide as that one-row sum of
 * the children it holds now (to the half pixel), and wider than its widest row needs, is put back to what its widest
 * row needs. Any other width is the owner's and is kept.
 */
const fitToContent = (f: SgNode): void => {
  if (f.type !== 'FRAME' || f.layoutMode === 'GRID') return;
  const kids = ((f.children ?? []) as SgNode[]).filter((k) => k.visible !== false && read(k, 'layoutPositioning') !== 'ABSOLUTE');
  if (!kids.length) return;
  const auto = AUTO_LAYOUT.has(String(f.layoutMode));
  const wraps = f.layoutMode === 'HORIZONTAL' && read(f, 'layoutWrap') === 'WRAP';
  const across = (k: SgNode, axis: 'h' | 'v'): number => (axis === 'h' ? num(k.width) : num(k.height));
  const fills = (k: SgNode, axis: 'h' | 'v'): boolean => read(k, axis === 'h' ? 'layoutSizingHorizontal' : 'layoutSizingVertical') === 'FILL';
  const padH = num(f.paddingLeft) + num(f.paddingRight), padV = num(f.paddingTop) + num(f.paddingBottom);
  const oneRow = (axis: 'h' | 'v'): number => {
    const along = (f.layoutMode === 'HORIZONTAL') === (axis === 'h');
    const sized = kids.filter((k) => !fills(k, axis)).map((k) => across(k, axis));
    return (axis === 'h' ? padH : padV) + (along ? sized.reduce((a, b) => a + b, 0) + num(f.itemSpacing) * Math.max(0, kids.length - 1) : Math.max(0, ...sized));
  };
  /** The wrapped rows' height at width `w`: a child starts a new row when it would pass the right padding. */
  const rowsHigh = (w: number): number => {
    const inner = w - padH, gap = num(f.itemSpacing);
    const rows: number[] = [];
    let run = 0;
    for (const [i, k] of kids.entries()) {
      const kw = num(k.width);
      if (i === 0 || run + gap + kw > inner + 0.5) { rows.push(num(k.height)); run = kw; }
      else { rows[rows.length - 1] = Math.max(rows[rows.length - 1], num(k.height)); run += gap + kw; }
    }
    const set = read(f, 'counterAxisSpacing'), between = typeof set === 'number' ? set : gap;
    return padV + rows.reduce((a, b) => a + b, 0) + between * Math.max(0, rows.length - 1);
  };
  const need = (axis: 'h' | 'v', w: number): number => {
    if (!auto) {
      const lo = Math.min(...kids.map((k) => num(axis === 'h' ? k.x : k.y)));
      return Math.max(...kids.map((k) => num(axis === 'h' ? k.x : k.y) + across(k, axis))) + Math.max(0, lo);
    }
    if (wraps) return axis === 'h' ? padH + Math.max(0, ...kids.filter((k) => !fills(k, 'h')).map((k) => num(k.width))) : rowsHigh(w);
    return oneRow(axis);
  };
  const fixed = (axis: 'h' | 'v'): boolean => {
    if (!auto) return true;
    const sz = read(f, axis === 'h' ? 'layoutSizingHorizontal' : 'layoutSizingVertical');
    if (sz) return sz === 'FIXED';
    return read(f, (f.layoutMode === 'HORIZONTAL') === (axis === 'h') ? 'primaryAxisSizingMode' : 'counterAxisSizingMode') === 'FIXED';
  };
  const w0 = num(f.width), h0 = num(f.height);
  const rowW = need('h', w0);
  const widened = wraps && fixed('h') && w0 > rowW + 0.5 && near(w0, oneRow('h'));
  const w = widened ? rowW : fixed('h') ? Math.max(w0, rowW) : w0;
  const h = fixed('v') ? Math.max(h0, need('v', w)) : h0;
  if (near(w, w0) && near(h, h0)) return;
  const was = ['primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutSizingHorizontal', 'layoutSizingVertical'].map((k) => [k, read(f, k)] as const);
  f.resize?.(w, h);
  for (const [k, v] of was) if (v === 'AUTO' || v === 'HUG') { try { (f as Record<string, unknown>)[k] = v; } catch { /* a host that refuses it keeps the size it was given */ } }
};

const collectionIdsOf = (catalog: SgCatalog): Set<string> => new Set([...catalog.collections.map((c) => c.id), ...(catalog.textStyles?.length ? [TEXT_STYLES_ID] : []),
  ...(catalog.effectStyles?.length ? [EFFECT_STYLES_ID] : []), ...(catalog.paintStyles?.some((st) => st.paints.some(isGradient)) ? [GRADIENT_STYLES_ID] : []),
  ...(hasGridTable(catalog) ? [GRID_STYLES_ID] : []),
  // The Overview borrows from the others, so it is in the file while any variable collection is.
  ...(catalog.collections.length ? [OVERVIEW_ID] : [])]);

const gridRowOf = (n: SgNode): number => num(read(n, 'gridRowAnchorIndex'));
const gridColOf = (n: SgNode): number => num(read(n, 'gridColumnAnchorIndex'));
const moveCell = (k: SgNode, r: number, c: number): void => (k as SgNode & { setGridChildPosition?(r: number, c: number): void }).setGridChildPosition?.(r, c);
/** Track counts set, every track HUG: assigned, as the table grid's are, and re-assigned whenever a count moves. */
const setTracks = (grid: SgNode, rows: number, cols: number): void => {
  if (num(grid.gridRowCount) !== rows) grid.gridRowCount = rows;
  if (num(grid.gridColumnCount) !== cols) grid.gridColumnCount = cols;
  for (const [key, n] of [['gridRowSizes', rows], ['gridColumnSizes', cols]] as const) {
    try { grid[key] = Array.from({ length: n }, () => ({ type: 'HUG' })); }
    catch { for (const sz of grid[key] ?? []) sz.type = 'HUG'; }
  }
};
/** A grid closed over its empty tracks: an empty column (and an empty last row) dropped, the guides keeping order. */
const closeGrid = (grid: SgNode): void => {
  const kids = (grid.children ?? []) as SgNode[];
  if (!kids.length) return;
  const cols = [...new Set(kids.map(gridColOf))].sort((a, b) => a - b);
  // Ascending, so each guide moves into a cell already left by the one before it.
  for (const k of [...kids].sort((a, b) => gridColOf(a) - gridColOf(b))) {
    const to = cols.indexOf(gridColOf(k));
    if (to !== gridColOf(k)) moveCell(k, gridRowOf(k), to);
  }
  setTracks(grid, Math.max(...kids.map(gridRowOf)) + 1, cols.length);
};

// ── Tables on a former page (#3171, owner decision Q3171.7 A) ──────────────────────────────────────────────
/** One style-guide table to move: by its frame's name and its key, from and to full page names. */
export type TableMove = { table: string; key: string; from: string; to: string };
/** The kind of table a frame is, as `FORMER_TABLE_PAGES` names it: `container`, a dimension table whose group path ends
 *  in a `container` segment and whose every row, as it was last written (`ROWS_KEY`), is named a container width, which
 *  is the Container table `planVariableTables` draws. A `border/radius/container` table ends the same way and is not one.
 *  `radius`, a table of radii outside `core`, which Shape and depth holds now (#4488). */
const tableKindOf = (key: string, f: SgNode): string | null => {
  if (!key.startsWith('dimension|')) return null;
  const rows = (() => { try { return Object.values(JSON.parse(readRecord(f, ROWS_KEY) || '{}') as RowsSnapshot); } catch { return []; } })();
  const named = (name: string): VarKind | null => varKind({ id: name, name, variableCollectionId: '', resolvedType: 'FLOAT', valuesByMode: {} });
  const all = (kind: VarKind): boolean => rows.length > 0 && rows.every((r) => named(r.name) === kind);
  return pathSegs(key).pop() === 'container' && all('container') ? 'container' : !pathSegs(key).includes('core') && all('radius') ? 'radius' : null;
};
/** The page each kind of table is drawn on now. */
const TABLE_PAGE: Record<string, string> = { container: GRIDS_PAGE, radius: SEMANTIC_PAGE };
const framesIn = (p: SgPage): SgNode[] => {
  try {
    return ((p.findAllWithCriteria ? p.findAllWithCriteria({ types: ['FRAME'] }) : p.children) as readonly SgNode[]).filter((n) => n.type === 'FRAME');
  } catch { return []; }
};
const sitsOn = (n: SgNode, p: SgPage): boolean => { const par = n.parent as { id?: unknown } | null | undefined; return !!par && (par === p || (p.id !== undefined && par.id === p.id)); };
/** Its mark names its own id: the frame the generator wrote, not a designer's copy that carries its plugin data. */
const markedOwn = (n: SgNode, key: string): boolean => { const mark = readRecord(n, key); return !!mark && mark.slice(mark.lastIndexOf('|') + 1) === String(n.id); };
/** #4762: the rows each table Prism3 drew last wrote (`ROWS_KEY`), by table key, from the pages named in `names`. A frame
 *  counts only where its mark names its own id (`markedOwn`); the first one found for a key wins. A record that does not
 *  parse reads as no rows, so the table reads as one a run would redraw. */
export const drawnRowsIn = (pages: readonly SgPage[], names: ReadonlySet<string>, sheets: ReadonlySet<string> = new Set()): Map<string, RowsSnapshot> => {
  const out = new Map<string, RowsSnapshot>();
  for (const p of pages) {
    if (!names.has(p.name)) continue;
    for (const f of framesIn(p)) {
      const key = readRecord(f, TABLE_KEY);
      if (!key || !markedOwn(f, MARK_KEY)) continue;
      // #4488: a table of the look before the sheets reads as no rows, so it is due, whatever stands beside it.
      if (sheets.has(key) && !isSheetLook(f)) { out.set(key, {}); continue; }
      if (out.has(key)) continue;
      let rows: RowsSnapshot = {};
      try { const v: unknown = JSON.parse(readRecord(f, ROWS_KEY) || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) rows = v as RowsSnapshot; } catch { /* unreadable: no rows */ }
      out.set(key, rows);
    }
  }
  return out;
};
/** The pages a sheet is drawn on: no other is searched. */
const DRAWN_ON: ReadonlySet<string> = new Set([PRIMITIVE_PAGE, SEMANTIC_PAGE, GRIDS_PAGE]);
/**
 * THE SECTIONS AN EARLIER BUILD DREW THAT NOBODY HAS CHANGED (#6683, #6685), by table key: their rows say what they did, and
 * their samples may not show it, so they are due whatever their rows say. One changed by hand is left out, and stays as it is.
 * A note or a link on a row is not a change here: a redraw carries it over (#6524).
 * A SHEET LAID OUT BY AN EARLIER BUILD (#3928), or by a run closed before it was done, has its first unchanged section due, and
 * the run that draws it lays out every sheet on the page. One whose every section was changed by hand waits for that.
 */
export const behindSections = async (pages: readonly SgPage[], tick: () => Promise<void> = async () => undefined, sets: readonly unknown[] = []): Promise<Set<string>> => {
  const out = new Set<string>();
  /** Whether a component the card takes has been built since the section was drawn, asked of `sets`, which the caller
   *  holds: no page is searched for them here. Whether Prism3 built a set is read off each of its members, a set a turn. */
  const builtSince = async (f: SgNode): Promise<boolean> => {
    const had = readRecord(f, CARD_SETS_KEY).split(',');
    for (const id of CARD_SETS.filter((x) => !had.includes(x))) {
      const there = !!prism3Set(sets as readonly SgNode[], id);
      await tick();
      if (there) return true;
    }
    return false;
  };
  for (const p of pages.filter((x) => DRAWN_ON.has(x.name))) for (const f of (p.findAllWithCriteria?.({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: [LOOK_KEY] } }) ?? framesIn(p)) as readonly SgNode[]) {
    const key = readRecord(f, TABLE_KEY);
    if (!key || !isSheetLook(f) || !markedOwn(f, MARK_KEY) || (readRecord(f, LOOK_KEY) === lookOf(key) && !(key.endsWith('|use') && await builtSince(f)))) continue;
    // Without the hidden rows a run closed partway left in it: the next run takes those out, and nobody changed the rest.
    if (await tablePrintMatches(f, readRecord(f, PRINT_KEY), false)) out.add(key);
    await tick();
  }
  for (const p of pages.filter((x) => DRAWN_ON.has(x.name))) for (const g of p.children as readonly SgNode[]) {
    if (!isOurGroup(g) || !isSheetLook(g) || readRecord(g, LOOK_KEY) === SHEET_LOOK) continue;
    const mine = ((guidesGridOf(g)?.children ?? []) as SgNode[]).filter((f) => readRecord(f, TABLE_KEY) && markedOwn(f, MARK_KEY));
    if (mine.some((f) => out.has(readRecord(f, TABLE_KEY)))) continue;
    for (const f of mine) {
      const same = await tablePrintMatches(f, readRecord(f, PRINT_KEY), false);
      await tick();
      if (same) { out.add(readRecord(f, TABLE_KEY)); break; }
    }
  }
  return out;
};
/** `n` sits directly on page `p`. */
const onPage = sitsOn;
/** Not a designer's copy, whose mark names this page and another frame (#5413); a frame with no mark is a new one. */
const isMine = (n: SgNode, p: SgPage): boolean => { const [on, id] = readRecord(n, MARK_KEY).split('|'); return !id || on !== String(p.id) || id === String(n.id); };
/** The page-level frame `n` sits in (itself when it is on the page), or null when it is on no page. */
const topOf = (n: SgNode, p: SgPage): SgNode | null => {
  let cur: SgNode = n;
  for (let i = 0; i < 256; i++) {
    if (onPage(cur, p)) return cur;
    const par = cur.parent as SgNode | null | undefined;
    if (!par) return null;
    cur = par;
  }
  return null;
};
/** A group Prism3 drew, and not a designer's copy of it. */
const isOurGroup = (n: SgNode): boolean => n.type === 'FRAME' && !!readRecord(n, GROUP_KEY) && markedOwn(n, GROUP_MARK_KEY);
/** Whether a layer at the top of a page is Prism3's own: a sheet, a table, Earlier docs, a header, or anything else its records are on. A frame somebody made to hold tables is theirs. */
const oursOnPage = (n: SgNode): boolean => isOurGroup(n) || !!readRecord(n, TABLE_KEY) || !!readRecord(n, EARLIER_KEY) || isEarlierDocs(n) || isSheetNode(n) || isTemplateSet(n.name, SECTION_HEADER_SET) || n.type === 'COMPONENT_SET';
/** A group's own layers; a sheet's body gives its sections. */
const layersOf = (g: SgNode): SgNode[] => ((g.children ?? []) as SgNode[]).flatMap((c) => (readRecord(c, PART_KEY) === 'body' ? (c.children ?? []) as SgNode[] : [c]));
const guidesGridOf = (g: SgNode): SgNode | null => (layersOf(g).find((c) => readRecord(c, PART_KEY) === 'guides') ?? null);
/** A group Prism3 drew that holds no guide, and nothing a designer put or typed there: a sheet's own header and notes
 *  count only while they read as Prism3 wrote them. */
const emptyGroup = (g: SgNode): boolean => {
  const grid = guidesGridOf(g);
  const ours = (n: SgNode): boolean => {
    const part = readRecord(n, PART_KEY);
    return part === 'group-header' ? asWritten(n) : (part === 'notes' || part === 'column') && textsAsLeft(n, part === 'column');
  };
  if (g.findOne?.((n) => !!readRecord(n as SgNode, TABLE_KEY)) || !layersOf(g).every((n) => ours(n) || (n === grid && !(grid.children ?? []).length))) return false;
  // A title retyped, a layer renamed, the description Prism3 switched off turned on, or a note, link or lock on it is a person's.
  // A title an earlier version drew without a record is held to the layer's name, which was made from it.
  const head = layersOf(g).find((n) => readRecord(n, PART_KEY) === 'group-header');
  const title = (head?.findAll?.((t) => t.type === 'TEXT' && String(t.name).toLowerCase() === 'title')?.[0] as SgNode | undefined)?.characters as string | undefined;
  const wrote = readRecord(g, GROUP_TITLE_KEY) || title || '';
  const shown = Object.entries(head?.componentProperties ?? {}).some(([k, p]) => /^Description(#|$)/.test(k) && (p as { value?: unknown }).value === true);
  // A run that left the group standing may have renamed its layer to the title it has now.
  const id = readRecord(g, GROUP_KEY), names = [groupName(id, wrote), formerGroupName(wrote), groupName(id, styleGuideGroup(id)?.title ?? wrote)];
  return (title === undefined || title === wrote) && names.includes(String(g.name)) && !shown && !carriesNotes(g);
};
/** The card on page `p`, and not a designer's copy of it. */
const cardOn = (p: SgPage): SgNode | null => (p.children as readonly SgNode[]).find((n) => n.type === 'FRAME' && markedOwn(n, CARD_KEY)) ?? null;
/** The card goes with the page's last sheet, unless somebody has written on it or put something in it. */
const dropCard = async (p: SgPage, dev: DevLinksOn): Promise<void> => {
  const card = cardOn(p);
  if (!card || (p.children as readonly SgNode[]).some((n) => isOurGroup(n) && isSheetLook(n))) return;
  if (!carriesNotes(card) && textsAsLeft(card) && !await linkedInDev(card, p, dev)) card.remove?.();
};
/** Where the generator last put `n`, or null with no record. */
const recordOf = (n: SgNode): { x: number; y: number } | null => {
  const s = readRecord(n, AT_KEY);
  const [x, y] = s.split(',').map(Number);
  return s && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
};
/** Whether a table holds something a person adds and its print doesn't read (#4994, #6316, #5961): an annotation, a prototype
 *  link, an export setting, a dev status, a lock, a web link, a dashed stroke, a mask, a turned layer, or an underline or
 *  strikethrough on text with no style (the print reads one set over a style). Prism3 writes none of them on a table, so one is
 *  proof enough, on a table drawn before this too. A turn inside an instance is its component's own: `_Docs-` parts draw one.
 *  What can't be read counts as one. */
const carriesNotes = (f: SgNode, alone = false): boolean => {
  const live = !alone && placesComponents(f);
  const some = (v: unknown): boolean => Array.isArray(v) && v.length > 0;
  const has = (n: SgNode, inside: boolean): boolean => {
    if (live && isLive(n)) return false;
    const x = n as unknown as Record<string, unknown>;
    return some(x.annotations) || some(x.reactions) || some(x.exportSettings) || !!x.devStatus || x.locked === true || !!x.hyperlink || some(x.dashPattern) || x.isMask === true
      || (!inside && !!x.rotation) || (n.type === 'TEXT' && !x.textStyleId && x.textDecoration !== undefined && x.textDecoration !== 'NONE')
      || (!alone && ((n.children ?? []) as SgNode[]).some((c) => has(c, inside || n.type === 'INSTANCE')));
  };
  try { return has(f, false); } catch { return true; }
};
/** Whether `f` is somewhere other than where the generator left it on page `p`, and how; null while it stands there. */
const whereLeft = (f: SgNode, p: SgPage): 'copied' | 'moved' | null => {
  const mark = readRecord(f, MARK_KEY);
  const bar = mark.lastIndexOf('|');
  if (mark.slice(bar + 1) !== String(f.id)) return 'copied';
  if (bar < 0 || mark.slice(0, bar) !== String(p.id)) return 'moved';
  // A GUIDE IN A GROUP (#2801) is where the generator left it while it is still in the group it was last found in,
  // on its page: the group's layout places it, so its x and y are not a record. Moved to another group, or dragged
  // out, it was moved by a designer.
  const inGroup = readRecord(f, IN_GROUP_KEY);
  if (inGroup) {
    const top = topOf(f, p);
    return !top || top === f || String(top.id) !== inGroup ? 'moved' : null;
  }
  const at = recordOf(f);
  return !onPage(f, p) || !at || !near(num(f.x), at.x) || !near(num(f.y), at.y) ? 'moved' : null;
};
/** Whether a section holds what a run keeps of somebody's (#7028): words typed over its heading, or a layer they put beside its
 *  blocks. The run takes the print again with it there, so the print alone would then call the section untouched. */
const holdsTheirs = (f: SgNode): boolean => isSheetLook(f) && ((f.children ?? []) as SgNode[]).some((b) => readRecord(b, PART_KEY) !== 'table' || ((b.children ?? []) as SgNode[]).some((k) => readRecord(k, PART_KEY) === 'header' && !asWritten(k)));
/** #5961, #7045: on a section's own frame and on each heading in it, how it looked when Prism3 drew it. A run keeps both as they
 *  are, and takes the section's print again with somebody's changes on them, so the print alone would then call it untouched. */
const LOOKED_KEY = 'prism3-style-guide-looked';
/** How a layer a run keeps looks now, without its words or what they measure. */
const lookedKey = (n: SgNode): string => {
  const bv = read(n, 'boundVariables'), own = [n.visible === false ? 'hidden' : '', Math.round(n.width ?? 0), stable(read(n, 'explicitVariableModes'))];
  const s = n.type === 'INSTANCE' ? [...own, n.name, ...changedOn(n)] : [...own, paintsKey(n.fills), paintsKey(n.strokes),
    ...FINGERPRINT_FIELDS.map((k) => boundOf(bv, k === 'cornerRadius' ? 'topLeftRadius' : k) ?? stable(read(n, k))), ...ARRANGED.map((k) => stable(read(n, k))), stable(read(n, 'layoutSizingVertical'))];
  return `${fnv(s.join('\u241f'), false)}${fnv(s.join('\u241f'), true)}`;
};
/** Whether a layer a run keeps looks as Prism3 draws one, for one with no record. */
const plain = (n: SgNode): boolean => (n.type === 'INSTANCE' ? !changedOn(n).length : !['fills', 'strokes', 'effects'].some((k) => (read(n, k) as unknown[] | undefined)?.length) && n.visible !== false && (read(n, 'opacity') ?? 1) === 1);
/** What a run keeps of section `f`: its own frame, and its headings. */
const keptIn = (f: SgNode): SgNode[] => [f, ...((f.children ?? []) as SgNode[]).flatMap((b) => ((b.children ?? []) as SgNode[]).filter((k) => readRecord(k, PART_KEY) === 'header'))];
/** Whether somebody changed how what a run keeps of a section looks. One with no record reads as it did before there was one. */
const relooked = (f: SgNode): boolean => isSheetLook(f) && keptIn(f).some((n) => { const was = readRecord(n, LOOKED_KEY); return !!was && was !== lookedKey(n); });
/** What a designer sets on a table of the look before the sheets that its print doesn't read, and Prism3 never set on one: Prism3
 *  draws those no more, so no new record can hold it (#5961). Clipping isn't here: it turned that off on each Effect styles cell. */
const NEVER_OURS = /^(textCase|letterSpacing|textAlignHorizontal|textAlignVertical|primaryAxisAlignItems|counterAxisAlignItems)$/;
/** What a text style or a variable sets: Prism3 put both on samples, and Figma may list what they give. */
const STYLED = /^(textCase|letterSpacing)$/;
const rearranged = (f: SgNode): boolean => {
  if (isSheetLook(f)) return false;
  // An instance lists every layer in it.
  if (f.type === 'INSTANCE') return ((f as { overrides?: readonly { id: string; overriddenFields: readonly string[] }[] }).overrides ?? []).some((o) => o.overriddenFields.some((k) => {
    if (!NEVER_OURS.test(k) || !STYLED.test(k)) return NEVER_OURS.test(k);
    const n = (String(o.id) === String(f.id) ? f : f.findOne?.((x) => String((x as SgNode).id) === String(o.id))) as SgNode | null | undefined;
    return !!n && !read(n, 'textStyleId') && !boundOf(read(n, 'boundVariables'), k);
  }));
  return (f.type === 'FRAME' && ['primaryAxisAlignItems', 'counterAxisAlignItems'].some((k) => !['', '"MIN"'].includes(stable(read(f, k))))) || ((f.children ?? []) as SgNode[]).some(rearranged);
};
/** Whether a designer changed the table `f` on page `p` since the generator last wrote it, and how: what a run asks of a
 *  superseded table, and Clean up of every table once Docs' style guides are None (#5411). Its Dev Mode links are asked for
 *  last, and only of a table nothing else keeps: they take a call of their own (#6542). */
const touchedOf = async (f: SgNode, p: SgPage, dev: DevLinksOn): Promise<'unrecorded' | 'copied' | 'moved' | 'edited' | 'unedited'> => {
  const print = readRecord(f, PRINT_KEY);
  if (!print) return 'unrecorded';
  const where = whereLeft(f, p);
  if (where) return where;
  return (await tablePrintMatches(f, print)) && !carriesNotes(f) && !await notedPlaced(f) && !holdsTheirs(f) && !relooked(f) && !rearranged(f) && !await linkedInDev(f, p, dev) ? 'unedited' : 'edited';
};
/** Whether a row's name in `f` is a designer's own. The print leaves names out (owner decision 15), so a table edited only
 *  there reads as unedited; removing it would lose the words, which a rerun keeps. Read from the cells and the record, which
 *  holds a name typed before the Name cell was turned off. */
const hasOwnNames = (f: SgNode): boolean => {
  let names: Record<string, { auto: string; text: string }>;
  try { names = JSON.parse(readRecord(f, NAMES_KEY) || '{}') as typeof names; } catch { return true; }
  if (Object.values(names).some((n) => n.text !== n.auto)) return true;
  return !!f.findOne?.((c) => {
    const id = readRecord(c as SgNode, NAME_CELL_KEY);
    if (!id || id === NAME_HEADER) return false;
    const texts = ((c as SgNode).findAll?.((t) => t.type === 'TEXT') ?? []) as SgNode[];
    const t = texts.find((x) => String(x.name).toLowerCase() === 'text') ?? texts[0];
    return !!t && Object.prototype.hasOwnProperty.call(names, id) && t.characters !== names[id].auto;
  });
};
/** The Name column of `f`, its header and every cell: words, paints, sizes and all. '' for a table without one. */
const nameColumnPrint = async (f: SgNode): Promise<string> => {
  const out: string[] = [];
  for (const c of (f.findAll?.((n) => !!readRecord(n as SgNode, NAME_CELL_KEY)) ?? []) as SgNode[]) out.push(await fingerprintOf(c, { bindings: true, overrides: true, measured: true }));
  return out.length ? fnv(out.join('\n'), false) + fnv(out.join('\n'), true) : '';
};
/** A table Prism3 drew, as Clean up lists it once Docs' style guides are None: `why` it may hold somebody's work, if it may. */
export interface OffTable { id: string; name: string; why?: 'edited' | 'unchecked' }
/** #5411: every table Prism3 drew, by node id and name, for Clean up once Docs' style guides are None. An edited, moved, copied
 *  or renamed one says so (Q-HE7 A), and so does one with no print, or with a Name column drawn before that column's print was
 *  kept: whether it was changed can't be told. */
export const offTables = async (pages: readonly SgPage[], tick: () => Promise<void> = async () => undefined): Promise<OffTable[]> => {
  const out: OffTable[] = [], dev = devLinksReader();
  for (const p of pages) for (const f of framesIn(p)) {
    if (!readRecord(f, TABLE_KEY)) continue;
    const names = readRecord(f, NAME_PRINT_KEY), column = await nameColumnPrint(f), how = await touchedOf(f, p, dev);
    const why = hasOwnNames(f) || (names && names !== column) || !/^(unedited|unrecorded)$/.test(how) ? 'edited' : names !== column || how === 'unrecorded' ? 'unchecked' : undefined;
    if (f.remove) out.push({ id: String(f.id), name: String(f.name), ...(why ? { why } : {}) });
    await tick();
  }
  return out;
};
/** The ones of them nobody has changed. */
export const untouchedTables = async (pages: readonly SgPage[], tick?: () => Promise<void>): Promise<{ id: string; name: string }[]> =>
  (await offTables(pages, tick)).filter((t) => !t.why).map(({ id, name }) => ({ id, name }));
/** #4994: how many tables Prism3 drew are in the file, changed since or not. */
export const tablesDrawn = (pages: readonly SgPage[]): number => pages.reduce((n, p) => n + framesIn(p).filter((f) => !!readRecord(f, TABLE_KEY)).length, 0);
/** Whether a sheet, or the card beside them, holds words of somebody's outside its sections (#7028): typed over its header, its notes
 *  or the column an earlier build drew, or a text they put in one. A run keeps them all. */
const wroteOn = (g: SgNode): boolean => {
  const theirs = (n: SgNode): boolean => ((n.children ?? []) as SgNode[]).some((k) => !asWritten(k) || !readRecord(k, PART_KEY));
  if (markedOwn(g, CARD_KEY)) return theirs(g);
  // The Overview's note is beside its sections.
  return [...((g.children ?? []) as SgNode[]), ...layersOf(g)].some((n) => { const part = readRecord(n, PART_KEY); return part === 'group-header' ? !asWritten(n) : (part === 'notes' || part === 'column') && theirs(n); });
};
/** #4882: the tables somebody changed by hand, and the ones set aside in Earlier docs. A table only moved is not one, nor is a
 *  designer's copy of one, nor one with no record of what it held. And the sheets somebody wrote on outside a table (#7028), by the
 *  group they show, or `card`. */
export const editedTables = async (pages: readonly SgPage[], tick: () => Promise<void>): Promise<DocsEdited[]> => {
  // Nothing is removed on this list's word, so where Dev Mode links can't be read it doesn't call every table changed.
  const out: DocsEdited[] = [], links = devLinksReader(), dev: DevLinksOn = async (p) => await links(p) ?? new Map();
  // The marked frames alone, by the host's indexed search: a component page's own frames are never read.
  const marked = (p: SgPage): readonly SgNode[] => (p.findAllWithCriteria?.({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: [TABLE_KEY, EARLIER_KEY, GROUP_KEY, CARD_KEY] } }) ?? framesIn(p)) as readonly SgNode[];
  for (const p of pages) for (const f of marked(p)) {
    await tick();
    if ((markedOwn(f, CARD_KEY) || (isOurGroup(f) && isSheetLook(f))) && wroteOn(f)) out.push({ layer: String(f.id), name: String(f.name), id: readRecord(f, GROUP_KEY) || 'card' });
    const aside = readRecord(f, EARLIER_KEY), key = aside || readRecord(f, TABLE_KEY);
    if (!key) continue;
    const names = readRecord(f, NAME_PRINT_KEY);
    if (aside || (markedOwn(f, MARK_KEY) && ((names && names !== await nameColumnPrint(f)) || hasOwnNames(f) || await touchedOf(f, p, dev) === 'edited')))
      out.push({ layer: String(f.id), name: String(f.name), id: key, ...(aside ? { aside: true as const } : {}) });
  }
  return out;
};
/** A table that is where the generator puts one: directly on the page, or inside a group Prism3 drew there. */
const whereDrawn = (f: SgNode, p: SgPage): boolean => {
  if (sitsOn(f, p)) return true;
  let cur = f.parent as SgNode | null | undefined;
  for (let i = 0; cur && i < 64 && !sitsOn(cur, p); i++) cur = cur.parent as SgNode | null | undefined;
  return !!cur && cur.type === 'FRAME' && !!readRecord(cur, GROUP_KEY) && markedOwn(cur, GROUP_MARK_KEY);
};
const tablesDue = (pages: readonly SgPage[]): { move: TableMove; frame: SgNode; from: SgPage; to: SgPage }[] => {
  const out: { move: TableMove; frame: SgNode; from: SgPage; to: SgPage }[] = [];
  for (const former of FORMER_TABLE_PAGES) {
    const from = pages.find((p) => p.name === leafName(former.page));
    const to = pages.find((p) => p.name === TABLE_PAGE[former.table]);
    if (!from || !to || from === to) continue;
    // A table already on its page is the one the run updates: a second is never moved in beside it.
    const there = new Set(framesIn(to).map((f) => readRecord(f, TABLE_KEY)).filter(Boolean));
    for (const f of framesIn(from)) {
      const key = readRecord(f, TABLE_KEY);
      if (!key || tableKindOf(key, f) !== former.table || there.has(key) || !markedOwn(f, MARK_KEY) || !whereDrawn(f, from)) continue;
      there.add(key);
      out.push({ move: { table: String(f.name), key, from: from.name, to: to.name }, frame: f, from, to });
    }
  }
  return out;
};

/** THE TABLE MOVES DUE (#3171), read off the pages and writing nothing, in `FORMER_TABLE_PAGES` order: each table
 *  Prism3 drew (its mark names its own id) on a page an earlier build drew it on, at the top level or in a group Prism3
 *  drew, where the page it is drawn on now exists and holds no table of that key. A copy, and a table a designer put on
 *  another page or in a frame of their own, are never due. Update file's dry run lists them (`pageMovesLine`). */
export const tableMovesDue = (pages: readonly unknown[]): TableMove[] => tablesDue(pages as readonly SgPage[]).map((d) => d.move);

/**
 * MAKE THE TABLE MOVES `tableMovesDue` reads now (#3171, owner decision Q3171.7 A): one function, which Update file and the
 * style-guide run both call, so the order a designer runs them in does not matter. Each table is appended to its page
 * (Figma's own move between pages, which keeps the node's id, so its hand edits come with it), below that page's content,
 * and its group record cleared, so the next style-guide run puts it in its group there. A grid of guides it leaves closes
 * over the gap, as it does for a deleted guide; every other guide keeps its order. No page is ever deleted.
 */
export const relocateTables = async (api: { root: { readonly children: readonly unknown[] }; loadAllPagesAsync(): Promise<void> }): Promise<{ moved: TableMove[]; unplaced: string[] }> => {
  await api.loadAllPagesAsync();
  const moved: TableMove[] = [];
  const unplaced: string[] = [];
  for (const d of tablesDue(api.root.children as readonly SgPage[])) {
    const grid = d.frame.parent as SgNode | null | undefined;
    const closes = !!grid && grid.layoutMode === 'GRID' && readRecord(grid, PART_KEY) === 'guides';
    // Measured before the move, so the table is not counted below itself.
    const shown = (d.to.children as readonly SgNode[]).filter((n) => n.visible !== false);
    const at = shown.length ? { x: Math.min(...shown.map((n) => num(n.x))), y: Math.max(...shown.map((n) => num(n.y) + num(n.height))) + GROUP_GAP } : { x: 0, y: 0 };
    // Where it stands now is Prism3's doing, so the run that draws it again doesn't take it for one moved by hand. One that a
    // designer had moved keeps the record of where Prism3 left it, and is still theirs.
    const own = !whereLeft(d.frame, d.from);
    d.to.appendChild(d.frame);
    if (placeAt(d.frame, at.x, at.y, unplaced) && own) writeRecord(d.frame, AT_KEY, `${at.x},${at.y}`);
    if (own) writeRecord(d.frame, MARK_KEY, `${String(d.to.id)}|${String(d.frame.id)}`);
    writeRecord(d.frame, IN_GROUP_KEY, '');
    if (closes) closeGrid(grid!);
    moved.push(d.move);
  }
  return { moved, unplaced };
};


/** Run the plan into the file. Never throws for a missing optional piece; the host throwing is the caller's.
 *  Yields to the host after every table and every few rows within one (#1778): a full run held
 *  Figma and the panel for its whole ~4.7 minutes before it did. */
export const runStyleGuide = async (api: StyleGuideApi, contract: SgContract | null, options: StyleGuideOptions = {}, run: StyleGuideRun = {}): Promise<StyleGuideResult> => {
  const yieldTo = run.yieldTo ?? realYield;
  await api.loadAllPagesAsync();
  const { catalog, collectionById, variableById } = await catalogOf(api, yieldTo);
  const plan = planStyleGuide(catalog, contract, options);
  const misses: string[] = [];
  const out: TableOutcome[] = [];
  const skip = (t: SgTable, reason: 'no-page' | 'no-cells'): void => { out.push({ key: t.key, title: t.title, page: t.page, status: 'skipped', reason }); };

  let saved = false;
  const save = async (): Promise<void> => { if (!saved) await run.beforeWrite?.(plan.tables.length); saved = true; };
  const pageNames = new Set(api.root.children.map((p) => p.name));
  let parts: DocsPartsResult | null = null;
  if (run.parts && plan.tables.some((t) => pageNames.has(t.page))) {
    await save();
    const defs: Readonly<Partial<Record<DocsPart, PartDef>>> = { row: rowPart, specimen: specimenPart, strip: stripPart, modes: modesPart, stage: stagePart, example: examplePart };
    parts = await run.parts([headerPart, sectionPart, textPart, ...partsFor(plan.tables).map((k) => defs[k]!)]);
    const lacks = parts?.misses ?? [];
    if (lacks.length) misses.push(`The Docs parts are drawn without ${lacks.slice(0, 3).join(', ')}${lacks.length > 3 ? ` and ${lacks.length - 3} more` : ''}`);
  }
  const rowsPart = parts?.parts.row as SgNode | undefined, specimens = parts?.parts.specimen as SgNode | undefined;
  /** Whether the file has the Docs parts a table's section is drawn from. */
  const ready = (t: SgTable): boolean => partsFor([t]).every((k) => parts?.parts[k]);
  if (plan.tables.length && !plan.tables.some(ready)) {
    run.onPlan?.(plan.tables);
    plan.tables.forEach((t, index) => { const why = pageNames.has(t.page) ? 'no-cells' : 'no-page'; skip(t, why); run.onTable?.({ index, status: 'failed', reason: SKIP_REASON(t, why) }); });
    return { tables: out, stale: [], replaced: [], deleted: [], kept: [], unbound: 0, notes: plan.notes, misses, unmatched: plan.unmatched };
  }
  if (plan.tables.length) await save();
  // A TABLE ON A FORMER PAGE MOVES FIRST (#3171, Q3171.7 A), once the version is saved, so the run finds it on its page and
  // updates it there, never drawing a second.
  /** The layers this run could not place (#5136, `placeAt`), named once in its misses. */
  const unplaced: string[] = [];
  const relocation = plan.tables.length ? await relocateTables(api) : null;
  const relocated = relocation?.moved ?? [];
  if (relocation) unplaced.push(...relocation.unplaced);
  const allSets = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly SgNode[];
  const headerSet = allSets.find((n) => n.name === SECTION_HEADER_SET) ?? allSets.find((n) => isTemplateSet(n.name, SECTION_HEADER_SET));
  const headerVariant = headerSet?.children?.find((c) => c.name === HEADER_VARIANT) as SgNode | undefined;
  const styleById = new Map((catalog.textStyles ?? []).map((st) => [st.id, st]));

  // Fonts, loaded once each on first need; a miss leaves that text at its placeholder and is named.
  const fonts = new Map<string, Promise<boolean>>();
  const ensureFont = (f: unknown): Promise<boolean> => {
    const font = f as { family?: unknown; style?: unknown } | undefined;
    if (!font || typeof font.family !== 'string' || typeof font.style !== 'string') return Promise.resolve(false);
    const k = fontKeyOf(font as { family: string; style: string });
    if (!fonts.has(k)) fonts.set(k, api.loadFontAsync({ family: font.family, style: font.style }).then(() => true, () => { misses.push(`${k} unavailable`); return false; }));
    return fonts.get(k)!;
  };
  // THE FACE A FAMILY SPECIMEN IS SET IN (#2371): one the family has. In order, the first that loads: the face of a text
  // style whose family is bound to this variable (the brand's own face for that role), the face of any text style in the
  // family, the cell's own style, then the first style the host lists for the family. A face tried here and not loaded is
  // not a miss; the bind names the one it needed if none loads. Null when none does.
  let available: Promise<Map<string, string[]> | null> | null = null;
  const stylesOf = async (family: string): Promise<string[] | null> => {
    available ??= (api.listAvailableFontsAsync ? api.listAvailableFontsAsync() : Promise.resolve(null)).then((fs) => {
      if (!fs) return null;
      const by = new Map<string, string[]>();
      for (const { fontName: f } of fs) { if (!by.has(f.family)) by.set(f.family, []); by.get(f.family)!.push(f.style); }
      return by;
    }, () => null);
    const by = await available;
    return by ? by.get(family) ?? [] : null;
  };
  const tried = new Map<string, Promise<boolean>>();
  const faceOf = async (family: string, variableId: string, cellStyle: string): Promise<string | null> => {
    const styles = catalog.textStyles ?? [];
    const has = await stylesOf(family);
    const candidates = [...new Set([
      ...styles.filter((s) => s.boundVariables?.fontFamily?.id === variableId && s.fontName.family === family).map((s) => s.fontName.style),
      ...styles.filter((s) => s.fontName.family === family).map((s) => s.fontName.style),
      cellStyle,
      ...(has ?? []),
    ])].filter((s) => !has || has.includes(s));
    for (const style of candidates) {
      const k = fontKeyOf({ family, style });
      if (fonts.has(k) && await fonts.get(k)) return style;
      if (!tried.has(k)) tried.set(k, api.loadFontAsync({ family, style }).then(() => true, () => false));
      if (await tried.get(k)) { fonts.set(k, Promise.resolve(true)); return style; }
    }
    return null;
  };
  // A text node set in more than one font reads `fontName` as `figma.mixed`: every segment's font is loaded, and
  // one the host does not list is a named miss, never a cell left silently at its sample text.
  const writeText = async (n: SgNode | null | undefined, text: string): Promise<void> => {
    if (!n) return;
    const one = n.fontName as { family?: unknown } | undefined;
    const used = one && typeof one === 'object' && typeof one.family === 'string' ? [n.fontName] : (n.getStyledTextSegments?.(['fontName']) ?? []).map((seg) => seg.fontName);
    if (!used.length) {
      const note = `${String(n.name)}: its fonts could not be read, so the cell keeps its sample text`;
      if (!misses.includes(note)) misses.push(note);
      return;
    }
    const ready = await Promise.all(used.map(ensureFont));
    if (ready.every(Boolean)) n.characters = text;
  };
  const textNodes = (n: SgNode): SgNode[] => (n.findAll?.((c) => c.type === 'TEXT') ?? []) as SgNode[];
  /** A header's fonts, loaded before it is made, so nothing waits between making it and putting it in its frame (#5940). */
  const facesOf = (v: SgNode | undefined): Promise<unknown> => Promise.all((v ? textNodes(v) : []).map((t) => ensureFont(t.fontName)));
  const byName = (n: SgNode, name: string): SgNode | null =>
    (n.findOne?.((c) => c.type === 'TEXT' && typeof c.name === 'string' && c.name.toLowerCase() === name.toLowerCase()) as SgNode | null) ?? null;

  // A TABLE FIGMA REFUSES TAKES BACK WHAT IT MADE (#5940): every layer the table being drawn has made and not finished,
  // emptied where a part of it is whole (its frame and header, then its rows). The rest is the page as it was.
  const made: SgNode[] = [];
  const keep = (n: SgNode): SgNode => { made.push(n); return n; };
  const unboundIn = new Map<string, number>();
  // PHASE-2 MISSES, each by what it is and WHERE: the table and the token, per specimen (a mode-varying row counts
  // once a mode). Every one counts as unbound, so the run is not a pass (the live finding on
  // 4faeb98a: the owner's line cells drew one 8px bracket for all 41 rows and the run read "unbound: 0").
  const missAt = (m: Map<string, string[]>, what: string, where: string): void => { if (!m.has(what)) m.set(what, []); m.get(what)!.push(where); };
  /** Specimens the host would not bind, by what they are ("type=radius", "font size"). */
  const unboundSpec = new Map<string, string[]>();
  /** #6865: the unbound specimens whose font didn't load, and those fonts. */
  const noFont = new Set<string>();
  let noFontSpecimens = 0;
  /** Bind `field` on `node` to the variable; false where there is no node or variable, or the host refuses. */
  const bindTo = (node: SgNode | null | undefined, field: string, variable: unknown): boolean => {
    if (!node?.setBoundVariable || !variable) return false;
    try { node.setBoundVariable(field, variable); return true; } catch { return false; }
  };
  /** Whether Figma shows a sample at its row's size and in its row's font, read back off the layer (#6683). A value the cell or
   *  the host doesn't give isn't asked about. */
  const shows = (text: SgNode, spec: SgSpecimen, cell: SgCell): boolean => {
    const { fontName, fontSize, fontWeight } = text as { fontName?: { family?: unknown }; fontSize?: unknown; fontWeight?: unknown };
    const is = (got: unknown, want: unknown): boolean => typeof got !== typeof want || (typeof want === 'number' ? near(got as number, want) : got === want);
    const style = spec.kind === 'style', bind = spec.kind === 'font' ? spec.bind : null;
    return ((!style && bind !== 'fontSize') || is(fontSize, cell.num)) && ((!style && bind !== 'fontFamily') || is(fontName?.family, cell.str)) && (bind !== 'fontWeight' || is(fontWeight, cell.num));
  };
  /** Take a field off its variable, where it is on one. */
  const loosen = (text: SgNode, field: string): void => { if (boundOf(read(text, 'boundVariables'), field)) try { text.setBoundVariable?.(field, null); } catch { /* read back below */ } };
  /** Set a sample in the row's text style, or in the one property its variable is for; a miss is named by where it is. */
  const setType = async (text: SgNode | null | undefined, row: SgRow, spec: SgSpecimen, cell: SgCell, where: string): Promise<void> => {
    let bound = true, what = 'text-style', lacked: string | null = null;
    /** `ensureFont`, keeping the font that didn't load. */
    const load = async (f: unknown): Promise<boolean> => { const got = await ensureFont(f); if (!got && f) lacked = fontKeyOf(f as { family: string; style: string }); return got; };
    if (spec.kind === 'style') {
      const st = styleById.get(row.variableId);
      bound = false;
      // Arabic is the same style in the script's mode, whose font is another.
      if (text && st && await load(st.fontName) && (!cell.script || await load({ family: cell.str, style: cell.face }))) {
        try {
          if (text.setTextStyleIdAsync) await text.setTextStyleIdAsync(st.id);
          else text.textStyleId = st.id;
          bound = true;
        } catch { /* named below */ }
      }
    } else if (spec.kind === 'font' && spec.bind) {
      what = FONT_LABEL[spec.bind].toLowerCase();
      const variable = variableById.get(row.variableId);
      // THE STYLE GOES FIRST AND THE ROW'S OWN PROPERTY LAST (#6683). The part's sample is in a text style. A plain value set
      // over it makes Figma let the style go and write the style's own bindings back, over the one just bound. The style's
      // font style stays bound too, and holds the face whatever weight is bound beside it.
      if (text?.textStyleId && text.setTextStyleIdAsync) try { await text.setTextStyleIdAsync(''); } catch { /* read back below */ }
      if (text && spec.bind !== 'fontSize') loosen(text, 'fontStyle');
      // A FONT SIZE AT THE FONT'S OWN LINE HEIGHT (#2267): the sample's own is made for one size, and a bigger one spilled over the rows around it.
      if (text && spec.bind === 'fontSize') { loosen(text, 'lineHeight'); try { text.lineHeight = { unit: 'AUTO' }; } catch { /* the host keeps the part's own */ } }
      let font = (text?.fontName ?? {}) as { family?: unknown; style?: unknown };
      // A FAMILY IN A STYLE IT HAS (#2371): the cell's style is "Regular", and a family with no Regular (one whose only
      // face is Light Condensed) could not be bound. The text takes the family in a face it has first.
      if (spec.bind === 'fontFamily' && cell.str && text && typeof font.style === 'string') {
        const face = await faceOf(cell.str, row.variableId, font.style);
        if (face && face !== font.style) { try { text.fontName = { family: cell.str, style: face }; font = { family: cell.str, style: face }; } catch { /* named below, unbound */ } }
      }
      // The host sets a bound family or weight only in a font it has loaded: that family in the cell's style, or the
      // cell's family at that weight.
      const needs = spec.bind === 'fontFamily' && cell.str && typeof font.style === 'string' ? { family: cell.str, style: font.style }
        : spec.bind === 'fontWeight' && typeof cell.num === 'number' && typeof font.family === 'string' ? { family: font.family, style: weightName(cell.num) ?? 'Regular' }
        : null;
      bound = (!needs || await load(needs)) && bindTo(text, spec.bind, variable);
    }
    if (!bound || !text || !shows(text, spec, cell)) {
      missAt(unboundSpec, what, where);
      if (lacked) { noFont.add(lacked); noFontSpecimens++; }
    }
  };
  /** Put the row's effect or paint style on a node. */
  const setStyle = async (n: SgNode, kind: 'effect' | 'gradient', row: SgRow, where: string): Promise<void> => {
    try {
      if (kind === 'effect') { if (n.setEffectStyleIdAsync) await n.setEffectStyleIdAsync(row.variableId); else n.effectStyleId = row.variableId; }
      else if (n.setFillStyleIdAsync) await n.setFillStyleIdAsync(row.variableId); else n.fillStyleId = row.variableId;
    } catch { missAt(unboundSpec, `${kind}-style`, where); }
  };
  /** WHERE A MARK IS DRAWN (#2331, #4488): a text, border or icon sample sits on the ground its role is contracted against, so
   *  the ratio beside it is the one seen. An INVERSE role with no inverse ground of its own sits on the collection's
   *  inverse background, found by path; any other never sits on an inverse one (the page ground instead). */
  const groundFor = (row: SgRow, cell: SgCell, collectionId: string): unknown => {
    const col = catalog.collections.find((c) => c.id === collectionId);
    const byPath = (want: string[]): unknown => {
      const hit = col ? fallbackGround(catalog, col, want, NO_ROLES, row.name) : null;
      return hit ? variableById.get(hit.id) : undefined;
    };
    const own = cell.groundId ? catalog.variables.find((v) => v.id === cell.groundId) : undefined;
    const inverse = isInverse(row.name);
    if (own && isInverse(own.name) === inverse) return variableById.get(own.id);
    return byPath([...(inverse ? ['inverse'] : []), 'background', 'primary']);
  };
  // Pages and existing tables.
  const pages = new Map(api.root.children.map((p) => [p.name, p]));
  const framesOn = (p: SgPage): SgNode[] =>
    ((p.findAllWithCriteria ? p.findAllWithCriteria({ types: ['FRAME'] }) : p.children) as readonly SgNode[]).filter((n) => n.type === 'FRAME');
  // #4154: a table or group drawn before its marks were shared keeps them in this build's private data, and an update in
  // place writes only the marks that move. So each one is shared here, with the marks on its header, its grids and their name cells, at any depth.
  for (const p of api.root.children) for (const f of framesOn(p))
    if (f.getPluginData?.(TABLE_KEY) || f.getPluginData?.(GROUP_KEY)) {
      shareRecords(f, MARK_KEYS);
      for (const n of (f.findAll?.((k) => INNER_KEYS.some((key) => !!(k as SgNode).getPluginData?.(key))) ?? []) as SgNode[]) shareRecords(n, INNER_KEYS);
    }
  // ── GROUPS (#2801) ─────────────────────────────────────────────────────────────────────────────────
  // A group is a sheet (`style-guide-sheet.ts`), found on its page by its mark. The groups of the look before stay while a
  // table is in them. The one group still drawn as a frame around tables is Earlier docs.
  const fullPlan = options.tables ? planStyleGuide(catalog, contract, { ...options, tables: undefined }) : plan;
  const groupAt = (n: SgNode): boolean => {
    const [x, y] = readRecord(n, GROUP_AT_KEY).split(',').map(Number);
    return Number.isFinite(x) && Number.isFinite(y) && !!readRecord(n, GROUP_AT_KEY) && near(num(n.x), x) && near(num(n.y), y);
  };
  // Where the page's groups stack from (Q2 A), read BEFORE anything is drawn: the groups Prism3 left in place, else
  // the guides an earlier build drew loose (its category rows), so a file drawn before groups is grouped where its
  // tables were. A page with neither stacks from where its first new group lands.
  const origins = new Map<SgPage, { x: number; y: number }>();
  /** Each group Prism3 drew, as it stood before this run: where and how tall (a partial run's push-down reads it). */
  const groupsBefore = new Map<SgNode, { y: number; h: number }>();
  /** Every top-level node's box as it stood before this run: what moved or grew is told from it (NEVER OVERLAP, below). */
  const boxesBefore = new Map<SgNode, Box>();
  for (const p of pages.values()) {
    for (const n of p.children as readonly SgNode[]) if (n.visible !== false) boxesBefore.set(n, boxOf(n));
    const kids = (p.children as readonly SgNode[]).filter((n) => n.type === 'FRAME' && n.visible !== false);
    const ours = kids.filter((n) => isOurGroup(n));
    for (const g of ours) groupsBefore.set(g, { y: num(g.y), h: num(g.height) });
    // The card stands where the row starts, so the page's groups stack from it.
    const card = cardOn(p), placed = [...ours.filter(groupAt), ...(card && groupAt(card) ? [card] : [])];
    const loose = kids.filter((n) => !!readRecord(n, TABLE_KEY) && !readRecord(n, IN_GROUP_KEY));
    const from = placed.length ? placed : loose;
    if (from.length) origins.set(p, { x: Math.min(...from.map((n) => num(n.x))), y: Math.min(...from.map((n) => num(n.y))) });
  }
  const groupHeaderVariant = (headerSet?.children?.find((c) => c.name === GROUP_HEADER_VARIANT) as SgNode | undefined) ?? headerVariant;
  const groupsDrawn: string[] = [];
  /** The groups this run drew: placed against the page as it stood then, so a partial run's push-down leaves them. */
  const newGroups = new Set<SgNode>();
  /** A new group, drawn below the page's content (measured before the frame exists, #2269); a full run re-stacks it. */
  const belowPage = (p: SgPage): { x: number; y: number } => {
    const shown = (p.children as readonly SgNode[]).filter((n) => n.visible !== false);
    return shown.length ? { x: Math.min(...shown.map((n) => num(n.x))), y: Math.max(...shown.map((n) => num(n.y) + num(n.height))) + GROUP_GAP } : { x: 0, y: 0 };
  };
  /** Earlier docs on a page, found or drawn. */
  const earlierDocs = async (p: SgPage): Promise<SgNode> => {
    const id = 'earlier', had = (p.children as readonly SgNode[]).find((n) => isOurGroup(n) && readRecord(n, GROUP_KEY) === id);
    if (had) return had;
    await facesOf(groupHeaderVariant);
    const g = styleGuideGroup(id)!, at = belowPage(p);
    const f = keep(api.createFrame());
    f.name = groupName(id, g.title);
    f.layoutMode = 'VERTICAL';
    f.primaryAxisSizingMode = 'AUTO';
    f.counterAxisSizingMode = 'AUTO';
    f.paddingTop = GROUP_PAD_TOP; f.paddingBottom = GROUP_PAD; f.paddingLeft = GROUP_PAD; f.paddingRight = GROUP_PAD;
    f.itemSpacing = GROUP_HEAD_GAP;
    // No paint of the host's default: the group's own paints are put on below, with every group Prism3 drew (#2953).
    f.fills = [];
    writeRecord(f, GROUP_KEY, id);
    p.appendChild(f);
    if (placeAt(f, at.x, at.y, unplaced)) writeRecord(f, GROUP_AT_KEY, `${at.x},${at.y}`);
    writeRecord(f, GROUP_MARK_KEY, `${String(p.id)}|${String(f.id)}`);
    let header: SgNode | null = null;
    if (groupHeaderVariant?.createInstance) {
      if (groupHeaderVariant === headerVariant && headerSet) {
        const note = `${String(headerSet.name)} has no ${GROUP_HEADER_VARIANT} variant, so group titles use ${HEADER_VARIANT}`;
        if (!misses.includes(note)) misses.push(note);
      }
      header = keep(groupHeaderVariant.createInstance() as SgNode);
      // Title only (decision 2): the Description is switched off.
      const descKey = Object.keys(header.componentProperties ?? {}).find((k) => k === 'Description' || k.startsWith('Description#'));
      if (descKey) header.setProperties?.({ [descKey]: false });
      await writeText(byName(header, 'Title'), g.title);
      if (byName(header, 'Title')?.characters === g.title) writeRecord(f, GROUP_TITLE_KEY, g.title);
      writeRecord(header, PART_KEY, 'group-header');
      f.appendChild?.(header);
    }
    const grid = keep(api.createFrame());
    grid.name = 'Guides';
    grid.fills = [];
    writeRecord(grid, PART_KEY, 'guides');
    grid.layoutMode = 'GRID';
    setTracks(grid, 1, 1);
    grid.gridRowGap = GUIDE_GAP;
    grid.gridColumnGap = GUIDE_GAP;
    f.appendChild?.(grid);
    sizing(grid, 'HUG');
    try { grid.layoutSizingVertical = 'HUG'; } catch { /* a host that refuses it leaves the grid as created */ }
    // The header spans the group, as a table's spans its table: FILL, FIXED at the grid's width where FILL is refused.
    if (header && !sizing(header, 'FILL')) setWidth(header, num(grid.width));
    groupsDrawn.push(g.title);
    newGroups.add(f);
    return f;
  };
  /** Put a table of the look before into Earlier docs, at the end of its row. */
  const keepEarlier = async (wrap: SgNode, p: SgPage): Promise<void> => {
    const f = await earlierDocs(p), c = guidesGridOf(f) ?? f;
    const col = Math.max(0, ...((c.children ?? []) as SgNode[]).filter((k) => k !== wrap).map((k) => gridColOf(k) + 1));
    setTracks(c, Math.max(num(c.gridRowCount), 1), Math.max(num(c.gridColumnCount), col + 1));
    c.appendChildAt?.(wrap, 0, col);
    sizing(wrap, 'HUG');
    try { wrap.layoutSizingVertical = 'HUG'; } catch { /* outside auto layout it hugs by its own sizing modes */ }
    writeRecord(wrap, IN_GROUP_KEY, String(f.id));
  };

  /** Take back what a refused table made. A layer someone else put in it stays, and so does the frame it's in. */
  const takeBack = (): void => {
    const mine = made.splice(0), ids = new Set(mine.map((n) => n.id));
    const all = (n: SgNode): boolean => ids.has(n.id) && (n.type === 'INSTANCE' || ((n.children ?? []) as SgNode[]).every(all));
    for (const n of mine) {
      const group = newGroups.has(n) && !n.removed ? readRecord(n, GROUP_KEY) : '';
      try { if (n.removed || !all(n)) continue; n.remove?.(); } catch { continue; }
      if (group) { newGroups.delete(n); groupsDrawn.splice(groupsDrawn.indexOf(styleGuideGroup(group)!.title), 1); }
    }
  };

  const drawnOn = new Set<SgPage>();
  /** The frames carrying a mark, found by Figma itself: a sheet holds thousands of layers, and each read here costs a call. */
  const markedOn = (p: SgPage, key: string): SgNode[] => ((p.findAllWithCriteria?.({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: [key] } }) ?? framesOn(p)) as readonly SgNode[]).filter((n) => !!readRecord(n, key));
  // ── SHEETS (#4488) ─────────────────────────────────────────────────────────────────────────────────────
  // A sheet is its group's frame, and each of its tables a section in it, both marked `LOOK_KEY`. The section carries the
  // same marks a table does, so a rerun, a drag out of the sheet, a hand edit and Clean up read it the same way.
  const swapped = { removed: 0, kept: [] as string[] };
  /** The frames made in Earlier docs for sections somebody typed on. */
  const asides: SgNode[] = [];
  /** The groups this run took a table of the look before out of. */
  const emptied = new Set<SgNode>();
  /** The tables of the look before the sheets on `p` that a run draws as `key` now. */
  const earlierOf = (p: SgPage, key: string): SgNode[] => markedOn(p, TABLE_KEY).filter((n) => readRecord(n, TABLE_KEY) === key && !isSheetLook(n) && markedOwn(n, MARK_KEY));
  const colorPaints = new Map<string, unknown>();
  const colorPaint = (id: string): unknown => {
    if (!colorPaints.has(id)) { const v = variableById.get(id); colorPaints.set(id, v && api.variables.setBoundVariableForPaint(PLACEHOLDER_PAINT, 'color', v)); }
    return colorPaints.get(id);
  };
  // Never a brand's own variable, whose path ends as the role's does.
  const roles = drawable(catalog).variables, pageColor = byTail(roles, 'color/background/primary');
  const spent: Record<string, number> = {};
  const during = async <T>(step: string, f: () => Promise<T>): Promise<T> => { const at = Date.now(); try { return await f(); } finally { spent[step] = (spent[step] ?? 0) + Date.now() - at; } };
  /** Where a row is, for a miss: its table and its token. */
  const placeOf = (row: SgRow): string => `${plan.tables.find((t) => t.rows.includes(row))?.title ?? ''}\u241f${row.token}`;
  const dev = devLinksReader();
  const sheet = sheetWriter({
    createFrame: () => keep(api.createFrame()), made: keep, whole: () => { made.length = 0; }, parts: parts?.parts ?? {}, ensureFont, paint: colorPaint,
    groundOf: (row, i) => { const g = (groundFor(row, row.cells[i], catalog.variables.find((v) => v.id === row.variableId)!.variableCollectionId) as { id?: string } | undefined)?.id; return g && g !== pageColor?.id ? g : null; },
    page: pageColor ? [colorPaint(pageColor.id)] : WHITE,
    record: (n, part) => writeRecord(n, PART_KEY, part), part: (n) => readRecord(n, PART_KEY), noted: carriesNotes,
    hash: (s) => `${fnv(s, false)}${fnv(s, true)}`, asLeft: (wrap) => tablePrintMatches(wrap, readRecord(wrap, PRINT_KEY)),
    yieldTo: async () => { await yieldTo(); }, miss: (m) => { if (!misses.includes(m)) misses.push(m); },
    spent,
    unbound: (member) => { unboundIn.set(member, (unboundIn.get(member) ?? 0) + 1); },
    type: (n, row, cell) => setType(n, row, row.specimen!, cell, placeOf(row)),
    // A BAR IS SIZED BY ITS PADDING, the one width a plugin can set on a layer inside an instance (live, 0.205.0). HUG, bind,
    // then FIXED and HUG again: a hugging frame whose bound padding shrinks keeps its width until HUG is set from another
    // sizing (live QA of 0.210.0). Its rest width is 0.01, since it never hugs narrower than its component's own.
    bar: (parts, row, twice) => {
      const v = variableById.get(row.variableId), sides = twice ? ['paddingLeft', 'paddingRight'] : ['paddingLeft'];
      let bound = true;
      for (const n of parts) {
        sizing(n, 'HUG');
        bound = sides.map((k) => bindTo(n, k, v)).every(Boolean) && bound;
        sizing(n, 'FIXED');
        sizing(n, 'HUG');
      }
      if (!bound) missAt(unboundSpec, 'spacing', placeOf(row));
    },
    bind: (n, fields, row, what) => { if (!fields.map((k) => bindTo(n, k, variableById.get(row.variableId))).every(Boolean)) missAt(unboundSpec, what, placeOf(row)); },
    pin: (marks, collectionId, modeId) => { for (const m of marks) if (m) m.setExplicitVariableModeForCollection?.(collectionById.get(collectionId), modeId); },
    play: (n, row) => { try { n.applyAnimationStyle!(row.variableId, { type: 'CUSTOM' }); } catch { missAt(unboundSpec, 'animation-style', placeOf(row)); } },
    style: (n, kind, row) => setStyle(n, kind, row, placeOf(row)),
    role: (name) => { const v = byTail(roles, name); return v ? colorPaint(v.id) : PLACEHOLDER_PAINT; },
    live: async (id, axes, label) => {
      const set = prism3Set(allSets, id);
      if (!set) return null;
      const members = (set.children ?? []) as SgNode[], usual = (set as { defaultVariant?: SgNode }).defaultVariant ?? members[0];
      const of = (n: SgNode): Record<string, string> => Object.fromEntries(String(n.name).split(', ').map((p) => p.split('=') as [string, string]));
      const want = { ...of(usual), ...Object.fromEntries(Object.entries(axes).filter(([k]) => k in of(usual))) };
      const member = members.find((m) => Object.entries(want).every(([k, v]) => of(m)[k] === v));
      if (!member?.createInstance || !(await Promise.all(textNodes(member).map((t) => ensureFont(t.fontName)))).every(Boolean)) return null;
      const i = keep(member.createInstance() as SgNode);
      writeRecord(i, PART_KEY, LIVE_PART);
      const key = label === undefined ? undefined : Object.keys(i.componentProperties ?? {}).find((k) => k === 'label' || k.startsWith('label#'));
      if (key) i.setProperties?.({ [key]: label! });
      return i;
    },
    devLinks: async (n) => {
      const p = api.root.children.find((x) => topOf(n, x)), links = p ? await dev(p) : new Map<string, never[]>();
      if (!links) { const m = 'Links added in Dev Mode couldn’t be read, so any on a style guide’s rows aren’t kept'; if (!misses.includes(m)) misses.push(m); }
      return links ?? new Map();
    },
    modeNamed: (name) => {
      const c = catalog.collections.find((x) => x.id === pageColor?.variableCollectionId), m = c?.modes.find((x) => x.name.toLowerCase() === name.toLowerCase());
      return m ? { collection: collectionById.get(c!.id), modeId: m.modeId } : null;
    },
  });
  /** The sheets on a page, in the order they sit side by side. */
  const rankOf = (g: SgNode): number => STYLE_GUIDE_GROUPS.findIndex((x) => x.id === readRecord(g, GROUP_KEY));
  const sheetsOn = (p: SgPage): SgNode[] => (p.children as readonly SgNode[]).filter((n) => isOurGroup(n) && isSheetLook(n)).sort((a, b) => rankOf(a) - rankOf(b));
  /** The modes a sheet draws, where its file has more, or more brands: what the card names. */
  const shownIn = (group: string): readonly SgMode[] | null => plan.tables.find((x) => x.group === group && x.kind === 'semantic' && x.type === 'color' && !x.columns && fullPlan.tables.some((m) => m.columns && m.collectionId === x.collectionId))?.modes ?? null;
  /** The space the card takes at the start of the row. */
  const CARD_STEP = CARD_W + SHEET_GAP;
  /** The sheets whose side column held something of a person's, now under the notes. */
  const movedNotes: string[] = [];
  /** The semantic page's card, drawn once and refreshed on each run that draws there. */
  const cardFor = async (p: SgPage): Promise<void> => {
    const row = sheetsOn(p), had = cardOn(p);
    if (p.name !== SEMANTIC_PAGE || !row.length || (!had && row.some((g) => !!readRecord(g, CARD_KEY)))) return;
    const groups = row.map((g) => readRecord(g, GROUP_KEY)), shown = groups.map(shownIn).find(Boolean) ?? null;
    await sheet.card(had, cardOf(groups.flatMap(tablesOf), shown, groups.includes('modes')), (f) => {
      const at = belowPage(p);
      p.appendChild(f);
      placeAt(f, at.x, at.y, unplaced); // until `layRow` gives it its place
      writeRecord(f, CARD_KEY, `${String(p.id)}|${String(f.id)}`);
    });
    // Whole, so nothing refused from here on takes it back.
    made.length = 0;
    for (const g of row) if (!readRecord(g, CARD_KEY)) writeRecord(g, CARD_KEY, 'drawn');
  };
  /** Every table a sheet holds, drawn in this run or not. */
  const tablesOf = (group: string): SgTable[] => fullPlan.tables.filter((x) => x.group === group);
  const sheetFor = async (p: SgPage, t: SgTable): Promise<SgNode> => {
    const had = sheetsOn(p).find((n) => readRecord(n, GROUP_KEY) === t.group);
    if (had) return had;
    // A sheet that comes before every one there, as the Overview does in an older file, starts where the row does: the row
    // is laid from its first sheet, so one left below the page would take the others down to it (#4488). The row starts
    // beside the card, or else at the first sheet still where Prism3 put it, whatever a person has moved.
    const there = sheetsOn(p), card = cardOn(p), rank = STYLE_GUIDE_GROUPS.findIndex((x) => x.id === t.group);
    const placed = there.find(groupAt), start = card && groupAt(card) ? { x: num(card.x) + CARD_STEP, y: num(card.y) } : placed ? { x: num(placed.x), y: num(placed.y) } : null;
    const at = (there.length && there.every((g) => rank < rankOf(g)) && start) || belowPage(p);
    const { frame: f } = await sheet.build(t.group!, tablesOf(t.group!));
    const title = styleGuideGroup(t.group!)!.title;
    f.name = groupName(t.group!, title);
    writeRecord(f, GROUP_KEY, t.group!);
    writeRecord(f, GROUP_TITLE_KEY, title);
    writeRecord(f, LOOK_KEY, 'sheet');
    p.appendChild(f);
    if (placeAt(f, at.x, at.y, unplaced)) writeRecord(f, GROUP_AT_KEY, `${at.x},${at.y}`);
    writeRecord(f, GROUP_MARK_KEY, `${String(p.id)}|${String(f.id)}`);
    groupsDrawn.push(title);
    newGroups.add(f);
    return f;
  };
  /** A table of the earlier look, now that its section is drawn: removed while it is as Prism3 left it, else moved into
   *  Earlier docs with every edit in it (Q4488.6 A). */
  const retireEarlier = async (f: SgNode, p: SgPage): Promise<void> => {
    const name = String(f.name), top = topOf(f, p);
    if (top && top !== f) emptied.add(top);
    if (f.remove && !hasOwnNames(f) && readRecord(f, NAME_PRINT_KEY) === await nameColumnPrint(f) && await touchedOf(f, p, dev) === 'unedited') { f.remove(); swapped.removed++; return; }
    writeRecord(f, EARLIER_KEY, readRecord(f, TABLE_KEY));
    writeRecord(f, TABLE_KEY, '');
    await keepEarlier(f, p);
    swapped.kept.push(name);
  };
  // The text styles come first on Type, before the roles they are made of, and the grids before the container widths.
  const order = new Map(fullPlan.tables.map((t, i) => [t.key, t.type === 'typography' || t.type === 'grid' ? -1 : i]));
  const drawSection = async (t: SgTable, page: SgPage, around: { next: readonly SgTable[]; refused: readonly SgTable[]; outside: readonly SgTable[]; now: boolean }): Promise<boolean> => {
    let wrap = markedOn(page, TABLE_KEY).find((n) => readRecord(n, TABLE_KEY) === t.key && isSheetLook(n) && isMine(n, page)) ?? null;
    const created = !wrap;
    if (!wrap) {
      const f = await sheetFor(page, t), sections = guidesGridOf(f);
      wrap = sheet.wrapOf();
      wrap.name = `Style guide — ${t.title}`;
      writeRecord(wrap, TABLE_KEY, t.key);
      writeRecord(wrap, LOOK_KEY, 'sheet');
      writeRecord(wrap, IN_GROUP_KEY, String(f.id));
      // In the plan's order, before the first section that comes after it.
      const kids = (sections?.children ?? []) as SgNode[], at = kids.findIndex((k) => (order.get(readRecord(k, TABLE_KEY)) ?? -1) > (order.get(t.key) ?? 0));
      if (at >= 0 && sections?.insertChild) sections.insertChild(at, wrap); else sections?.appendChild?.(wrap);
    } else {
      const top = topOf(wrap, page), wrote = readRecord(wrap, TITLE_KEY);
      if (top && top !== wrap) writeRecord(wrap, IN_GROUP_KEY, String(top.id));
      if (wrote && wrap.name === `Style guide — ${wrote}`) wrap.name = `Style guide — ${t.title}`;
    }
    const was = (() => { try { return JSON.parse(readRecord(wrap, ROWS_KEY) || '{}') as RowsSnapshot; } catch { return {}; } })();
    // #6896: the rows somebody typed on, whole, in a frame of their own in Earlier docs.
    const section = wrap;
    // One an earlier build drew has no record of its look: it is taken now, where the print says nobody changed it.
    const bare = created ? [] : keptIn(wrap).filter((n) => !readRecord(n, LOOKED_KEY));
    if (bare.length) { const ours = await tablePrintMatches(wrap, readRecord(wrap, PRINT_KEY)); for (const n of bare) writeRecord(n, LOOKED_KEY, ours || plain(n) ? lookedKey(n) : 'theirs'); }
    const keepRows = async (unsure: boolean): Promise<SgNode> => {
      const f = sheet.asideOf();
      f.name = `${String(section.name)}${unsure ? ASIDE.unsure : ASIDE.edited}`;
      writeRecord(f, EARLIER_KEY, t.key);
      await keepEarlier(f, page);
      asides.push(f);
      return f;
    };
    if (!await sheet.section(wrap, t, { ...around, names: was, aside: keepRows })) return false;
    for (const n of keptIn(wrap)) if (!readRecord(n, LOOKED_KEY)) writeRecord(n, LOOKED_KEY, lookedKey(n));
    writeRecord(wrap, TITLE_KEY, t.title);
    writeRecord(wrap, LOOK_KEY, lookOf(t.key));
    const after = snapshotOf(t);
    writeRecord(wrap, ROWS_KEY, JSON.stringify(after));
    writeRecord(wrap, MARK_KEY, `${String(page.id)}|${String(wrap.id)}`);
    if (t.overview === 'use') writeRecord(wrap, CARD_SETS_KEY, cardSets(allSets).join(','));
    writeRecord(wrap, PRINT_KEY, await during('record', () => tablePrint(wrap!)));
    // A section whose old rows waited for this one is whole now.
    for (const w of sheet.settled) { sheet.settled.delete(w); writeRecord(w, PRINT_KEY, await tablePrint(w)); }
    await during('old table', async () => { for (const f of earlierOf(page, t.key)) await retireEarlier(f, page); });
    out.push({ key: t.key, title: t.title, page: t.page, rows: t.rows.length, ...(created ? { status: 'created' } : { status: 'updated', diff: diffRows(was, after) }) });
    drawnOn.add(page);
    return true;
  };
  if (rowsPart) {
    const pins = new Map(plan.tables.filter((t) => t.type === 'color' && t.kind === 'semantic' && !t.columns).map((t) => [t.collectionId, { collection: collectionById.get(t.collectionId) as { id: string }, modes: t.modes.map((m) => m.modeId) }]));
    pinRows(rowsPart as unknown as Parameters<typeof pinRows>[0], [...pins.values()]);
  }
  const wideRows = parts?.parts.modes;
  if (wideRows) {
    // Every section of the file is drawn from the one part: the places of all of them, and widths for the most any has.
    pinModes(wideRows, fullPlan.tables.flatMap((t) => (t.columns ? [columnSets(t.columns)[0]] : [])), (id) => collectionById.get(id));
  }
  const arabic = (catalog.textStyles ?? []).find((s) => s.arabic)?.arabic?.modeId;
  if (specimens && arabic) {
    const col = [...collectionById.values()].find((c) => (c as SgCollection).name === SCRIPT_COLLECTION);
    if (col) await withFaces((f) => api.loadFontAsync(f), () => pinScript(specimens as unknown as Parameters<typeof pinScript>[0], col as { id: string }, arabic));
  }
  /** `around`: the run's other tables, for a note whose row has moved to one of them (#6524). False where `t` is put off. */
  const drawTable = async (t: SgTable, around: Parameters<typeof drawSection>[2]): Promise<boolean> => {
    const page = pages.get(t.page);
    if (!page) skip(t, 'no-page'); else if (!ready(t)) skip(t, 'no-cells'); else return drawSection(t, page, around);
    return true;
  };
  // ONE TABLE AT A TIME, YIELDING BETWEEN THEM (#1778): the host repaints, the panel's pill counts up, and a
  // designer can scroll while the rest draw.
  //
  // ONE FAILED TABLE DOES NOT STOP THE RUN (S11.2, owner decision P6): a throw while one table is drawn is that table's
  // outcome, `failed` with the host's words, and the run goes on to the next. And a STOP is read after each table
  // (P7): the table being drawn is finished, the rest are not started.
  run.onPlan?.(plan.tables);
  if (plan.tables.length) run.onProgress?.({ done: 0, total: plan.tables.length, title: '', tableMs: 0 });
  let stopped: StyleGuideResult['stopped'];
  /** The tables in the order they are drawn. One goes to the end, once, where a row with a note has moved to a later one (#6524):
   *  the old row keeps the note until the new one has it. */
  const queue = plan.tables.map((_, i) => i), putOff = new Set<number>(), refused: SgTable[] = [];
  /** The tables a filtered run leaves alone that the file has drawn. */
  const mine = new Set(plan.tables.map((t) => t.key)), others = fullPlan.tables.filter((t) => !mine.has(t.key));
  const outside = others.filter((t) => { const p = pages.get(t.page); return !!p && markedOn(p, TABLE_KEY).some((n) => readRecord(n, TABLE_KEY) === t.key && isSheetLook(n)); });
  for (let done = 0; queue.length;) {
    const i = queue.shift()!, t = plan.tables[i];
    const started = Date.now();
    run.onTable?.({ index: i, status: 'drawing' });
    try {
      const next = queue.map((k) => plan.tables[k]).filter((x) => pages.has(x.page) && ready(x));
      if (!await drawTable(t, { next, refused, outside, now: putOff.has(i) })) { putOff.add(i); queue.push(i); continue; }
      const o = out[out.length - 1];
      run.onTable?.(o?.key === t.key && o.status === 'skipped' ? { index: i, status: 'failed', reason: SKIP_REASON(t, o.reason) } : { index: i, status: 'done' });
    } catch (e) {
      takeBack();
      refused.push(t);
      const reason = failureDetail(e);
      out.push({ key: t.key, title: t.title, page: t.page, status: 'failed', reason });
      run.onTable?.({ index: i, status: 'failed', reason });
    }
    done++;
    run.onProgress?.({ done, total: plan.tables.length, title: t.title, tableMs: Date.now() - started, spent: { ...spent } });
    for (const k of Object.keys(spent)) delete spent[k];
    await yieldTo();
    if (queue.length && run.stop?.()) { stopped = { done, total: plan.tables.length }; break; }
  }
  // Said for each one with a row in it, whatever Figma refused after.
  for (const f of asides) if (!f.removed && f.children?.length) swapped.kept.push(String(f.name));
  // A STOPPED run is a partial one: like a run filtered to named tables, it judges no superseded table and re-flows
  // only around what it drew. Every write after the stop would be one the designer asked not to happen.
  const partial = !!options.tables || !!stopped;

  // SUPERSEDED TABLES (owner decision, 2026-09-28: "delete superseded tables if unedited"). A table an earlier run
  // wrote that this run does not draw — its group is gone (stale), or it is now drawn as narrower tables (replaced).
  // Only tables this run could have drawn are candidates: its types, and its collections (by ID, the key's second
  // field) when filtered. A run filtered to named TABLES (#1778) covers only those, and draws every one of them, so
  // it has no candidate at all: the tables it skipped are not stale, and an earlier build's wider table is not
  // replaced by one narrow table drawn alone. Checked before the re-stack, so the stack closes over a deleted table.
  const planned = new Set(plan.tables.map((t) => t.key));
  const types = new Set((options.types ?? [...PHASE_TYPES]).map((t) => t.toLowerCase()));
  // Text styles belong to no collection; their table's key names the pseudo-collection, present while the file has any.
  const wantIds = options.collections ? new Set(catalog.collections.filter((c) => options.collections!.some((w) => w.toLowerCase() === c.name.toLowerCase())).map((c) => c.id)) : null;
  const stale: string[] = [];
  const replaced: string[] = [];
  const deleted: string[] = [];
  const kept: { name: string; reason: KeepReason }[] = [];
  const retired: { id: string; name: string; unrecorded?: true }[] = [];
  // Deleted only when every check passes, in this order. The run's own guards first: the table's collection is
  // still in this file, and this run drew something — a file whose variables moved to a library reads an empty
  // catalog, and every table would otherwise read as stale. Then: a fingerprint exists (a table from before it was
  // recorded is never deleted — owner decision, 2026-09-28); this is the frame the generator wrote, not a duplicate
  // that carries its plugin data; it sits directly on the page the generator wrote it to, where the generator put
  // it; and it still holds what was written.
  const collectionIds = collectionIdsOf(catalog);
  const verdictOf = async (f: SgNode, p: SgPage, colId: string): Promise<KeepReason | 'unedited'> => {
    if (!collectionIds.has(colId)) return 'no-collection';
    if (!plan.tables.length) return 'nothing-drawn';
    return touchedOf(f, p, dev);
  };
  // A REMOVED TABLE'S SUBTREE IS NEVER READ AGAIN (#2704). `framesOn` is gathered before the loop and holds every frame
  // on the page, the frames inside each table too (its grid, its cells, its header instance's sublayers). The host
  // invalidates all of them with the table, so the loop skips each one by its id, gathered before the remove: reading
  // the first after it threw ("in getPluginData: The node (instance sublayer or table cell) … does not exist"), and the
  // run stopped after one deletion, before the re-flow.
  const gone = new Set<string>();
  for (const p of api.root.children) for (const f of framesOn(p)) {
    if (f.id !== undefined && gone.has(String(f.id))) continue;
    // The generator's key is what makes a frame a candidate at all: a frame without it is never touched,
    // whatever it is named. (The type check below would also refuse one, since its type reads ''; this line is
    // the stated rule, and removing it alone turns nothing red.)
    const k = readRecord(f, TABLE_KEY);
    if (!k || planned.has(k)) continue;
    const [type, colId] = k.split('|');
    if (!types.has(type.toLowerCase()) || (wantIds && !wantIds.has(colId))) continue;
    if (partial) continue;
    // A key that is an ANCESTOR of a planned one is a table this run now draws as narrower tables — an earlier
    // build drew one table per root where a collection holds two (`…|refds` → `…|refds/color/text`).
    if ([...planned].some((q) => q.startsWith(`${k}/`))) replaced.push(String(f.name));
    else stale.push(String(f.name));
    const v = await verdictOf(f, p, colId);
    if (v === 'unedited' && f.remove) {
      // EVERYTHING READ BEFORE THE REMOVE (#1795): the host invalidates a removed node, and reading its `name`, `x` or
      // `y` afterwards throws ("in get_name: … does not exist"), the shape of #1791 and #1794.
      const name = String(f.name);
      for (const d of (f.findAll?.(() => true) ?? []) as SgNode[]) if (d.id !== undefined) gone.add(String(d.id));
      f.remove();
      deleted.push(name);
    } else {
      const reason: KeepReason = v === 'unedited' ? 'not-removable' : v;
      kept.push({ name: String(f.name), reason });
      if (OFFERED.has(reason) && f.id !== undefined) retired.push({ id: String(f.id), name: String(f.name), ...(reason === 'unrecorded' ? { unrecorded: true as const } : {}) });
    }
  }

  // EARLIER DOCS IS OFFERED ON EVERY RUN (Q4488.6 A), the tables an earlier run put there too.
  for (const p of api.root.children) for (const f of markedOn(p, EARLIER_KEY)) if (f.id !== undefined) retired.push({ id: String(f.id), name: String(f.name) });

  // A FILTERED run that draws a table for the first time, where the same collection still holds a table the
  // generator no longer draws — a group renamed, drawn under its new title — says the old table stays: it judges
  // no superseded table, so without this note the designer would see both and not know why.
  const notes = [...plan.notes];
  if (options.tables) {
    const newCols = new Set(out.filter((o) => o.status === 'created').map((o) => plan.tables.find((t) => t.key === o.key)?.collectionId));
    const everyKey = new Set(fullPlan.tables.map((t) => t.key));
    const left = api.root.children.flatMap((p) => framesOn(p)).filter((f) => {
      const k = readRecord(f, TABLE_KEY);
      return !!k && !everyKey.has(k) && newCols.has(k.split('|')[1]);
    }).map((f) => String(f.name));
    if (left.length) notes.push(`${left.join(', ')} ${left.length === 1 ? 'stays' : 'stay'} in place: Prism3 no longer draws ${left.length === 1 ? 'it' : 'them'}, and a run filtered to named tables deletes nothing. The next run without a Tables filter decides whether to delete ${left.length === 1 ? 'it' : 'them'}`);
  }

  // THE GROUP THE SHEETS REPLACED (#4488). Once its last table is out, the group Prism3 drew for them goes, and the sheets
  // take its place on the page; until then (a stopped or a filtered run) it closes over the tables that left it. A frame a designer made around the old tables is theirs, and stays.
  for (const p of drawnOn) {
    for (const g of (p.children as readonly SgNode[]).filter((n) => emptied.has(n) && isOurGroup(n) && !isSheetLook(n))) {
      const grid = guidesGridOf(g);
      if (!emptyGroup(g) || await linkedInDev(g, p, dev)) { if (grid?.layoutMode === 'GRID') closeGrid(grid); continue; }
      const lead = sheetsOn(p)[0];
      if (lead && groupAt(g) && newGroups.has(lead) && num(g.y) < num(lead.y) && placeAt(lead, num(g.x), num(g.y), unplaced)) writeRecord(lead, GROUP_AT_KEY, `${num(g.x)},${num(g.y)}`);
      g.remove?.();
      groupsBefore.delete(g);
    }
    // Every sheet's header names the sheets that are there. The card comes first, so a run closed here leaves a sheet due.
    // What Figma refuses here is taken back too, and that sheet's section stays due.
    const row = sheetsOn(p), titles = row.map((g) => styleGuideGroup(readRecord(g, GROUP_KEY))!.title);
    try {
      await cardFor(p);
      for (const [i, g] of row.entries()) {
        if (await sheet.head(g, titles[i], readRecord(g, GROUP_KEY), run.brand ?? '', titles, tablesOf(readRecord(g, GROUP_KEY)))) movedNotes.push(titles[i]);
        made.length = 0;
      }
    } catch (e) { takeBack(); throw e; }
  }
  /** The sheets side by side, right of the first: each new one, and each still where Prism3 put it. */
  const layRow = (p: SgPage): void => {
    const [lead, ...rest] = sheetsOn(p), card = cardOn(p);
    // THE CARD STANDS WHERE THE ROW STARTS (#3928): one new to the page, or beside a first sheet that is, takes that sheet's
    // place, and the sheet moves over; then it follows the sheet. It goes only where nothing else stands, as beside a sheet
    // somebody moved. Read off where the two are, so a run Figma refused halfway is finished by the next.
    const seat = card ? readRecord(card, GROUP_AT_KEY) : '';
    if (lead && card && (!seat || groupAt(card))) {
      const free = newGroups.has(lead) || groupAt(lead), at = (x: number): boolean => near(num(card.x), x) && near(num(card.y), num(lead.y));
      const put = (x: number): void => {
        const y = num(lead.y), to = { ...boxOf(card), x, y };
        if ((p.children as readonly SgNode[]).some((n) => n !== card && n.visible !== false && !(isOurGroup(n) && isSheetLook(n)) && intersects(to, boxOf(n)))) return;
        if (placeAt(card, x, y, unplaced)) writeRecord(card, GROUP_AT_KEY, `${x},${y}`);
      };
      if (free && !at(num(lead.x) - CARD_STEP) && (!seat || newGroups.has(lead))) put(num(lead.x));
      if (free && at(num(lead.x)) && placeAt(lead, num(lead.x) + CARD_STEP, num(lead.y), unplaced)) writeRecord(lead, GROUP_AT_KEY, `${num(lead.x)},${num(lead.y)}`);
      if (!at(num(lead.x) - CARD_STEP)) put(num(lead.x) - CARD_STEP);
    }
    let x = lead ? num(lead.x) + num(lead.width) + SHEET_GAP : 0;
    for (const g of rest) {
      // A sheet a person moved holds no place in the row, so the others don't land on it where it now stands.
      if (!newGroups.has(g) && !groupAt(g)) continue;
      if (placeAt(g, x, num(lead.y), unplaced)) writeRecord(g, GROUP_AT_KEY, `${x},${num(lead.y)}`);
      x += num(g.width) + SHEET_GAP;
    }
  };

  // GROUPS AFTER A FULL RUN (#2801). A partial run (filtered or stopped) removes no group and closes no gap.
  //   • AN EMPTY GROUP IS REMOVED: one Prism3 drew that holds no guide and nothing a designer added, only its own title
  //     and an empty grid. A hand-made group is never removed: Prism3 did not draw it (Q378, an owner question on the PR).
  //   • A GRID CLOSES OVER A REMOVED GUIDE: an empty column (and an empty inverse row) is dropped, the guides keeping
  //     their order, so a group narrows when a guide leaves it.
  //   • THE GROUPS RE-STACK (Q2 A, Q1 A): Prism3's groups still where it left them, in the engine table's order, down
  //     one column from where the page's groups started, GROUP_GAP apart. A group a designer moved, and a hand-made
  //     one, stay where they are.
  // A GROUP PRISM3 DREW IS PAINTED WHILE IT HAS NO PAINT (#2953, the owner's reference file): a fill bound to the file's
  // GROUP_FILL_ROLE and a 1px inside stroke bound to GROUP_STROKE_ROLE, each found by role name below the file's root,
  // as the usage panel finds its own; a corner of GROUP_RADIUS. Every run, partial or not, so a group an earlier build
  // drew bare is painted too. A group with any fill or stroke a designer set is never repainted, and a hand-made group
  // Prism3 adopted is not its own (`isOurGroup`). Both roles or neither: a stroke alone would read as a designer's paint
  // to the next run, which then never adds the fill.
  const roleVariable = (role: string): unknown => { const v = byTail(drawable(catalog).variables, role); return v ? variableById.get(v.id) : undefined; };
  const groupFill = roleVariable(GROUP_FILL_ROLE), groupStroke = roleVariable(GROUP_STROKE_ROLE);
  const bare = (n: SgNode): boolean => !(Array.isArray(n.fills) && n.fills.length) && !(Array.isArray(n.strokes) && n.strokes.length);
  const paintGroup = (g: SgNode): void => {
    if (!bare(g)) return;
    if (!groupFill || !groupStroke) {
      const note = `Style guide groups are drawn without a fill or stroke: the file has no ${[groupFill ? '' : GROUP_FILL_ROLE, groupStroke ? '' : GROUP_STROKE_ROLE].filter(Boolean).join(' or ')} variable`;
      if (!misses.includes(note)) misses.push(note);
      return;
    }
    g.fills = [api.variables.setBoundVariableForPaint(PLACEHOLDER_PAINT, 'color', groupFill)];
    g.strokes = [api.variables.setBoundVariableForPaint(PLACEHOLDER_PAINT, 'color', groupStroke)];
    g.strokeWeight = 1;
    g.strokeAlign = 'INSIDE';
    if (g.cornerRadius === undefined || g.cornerRadius === 0) g.cornerRadius = GROUP_RADIUS;
  };
  // DRAFT (#3928).
  if (movedNotes.length) notes.push(`What you wrote or changed beside a sheet is kept, now under its notes: ${movedNotes.join(', ')}`);
  const groupsRemoved: string[] = [];
  const pagesWithGroups = new Set<SgPage>([...drawnOn, ...[...groupsBefore.keys()].map((g) => [...pages.values()].find((p) => onPage(g, p))).filter((p): p is SgPage => !!p)]);
  // A GROUP'S TITLE IS REFRESHED ONLY WHILE IT READS WHAT PRISM3 WROTE (the rule guides follow, `TITLE_KEY`): a group a
  // designer retitled keeps its title, its frame name likewise. Every run, partial or not.
  for (const p of pagesWithGroups) for (const g of (p.children as readonly SgNode[]).filter((n) => isOurGroup(n))) {
    const def = styleGuideGroup(readRecord(g, GROUP_KEY));
    if (!def || isSheetLook(g)) continue;
    paintGroup(g);
    const wrote = readRecord(g, GROUP_TITLE_KEY);
    const head = ((g.children ?? []) as SgNode[]).find((c) => readRecord(c, PART_KEY) === 'group-header');
    const title = head ? byName(head, 'Title') : null;
    if (wrote && (g.name === groupName(def.id, wrote) || g.name === formerGroupName(wrote))) g.name = groupName(def.id, def.title);
    if (title && wrote && title.characters === wrote) await writeText(title, def.title);
    if (title?.characters === def.title) writeRecord(g, GROUP_TITLE_KEY, def.title);
  }
  const freedGroupsOn = new Map<SgPage, { x: number; y: number }[]>();
  if (!partial) for (const p of pagesWithGroups) {
    const freedGroups: { x: number; y: number }[] = [];
    freedGroupsOn.set(p, freedGroups);
    for (const g of (p.children as readonly SgNode[]).filter((n) => isOurGroup(n))) {
      const grid = guidesGridOf(g);
      if (emptyGroup(g) && !await linkedInDev(g, p, dev)) {
        const name = String(g.name);
        if (groupAt(g)) freedGroups.push({ x: num(g.x), y: num(g.y) });
        g.remove?.();
        groupsBefore.delete(g);
        groupsRemoved.push(name);
        continue;
      }
      if (grid?.layoutMode === 'GRID') closeGrid(grid);
    }
    await dropCard(p, dev);
  }

  /** The pages this run lays out: every page with groups on a full run, only the pages it drew on otherwise (#1778). */
  const laidOut = (p: SgPage): boolean => !partial || drawnOn.has(p);

  // NEVER CLIPPED (owner decision, 2026-10-19): a frame that holds a guide fits its content, on every page this run drew
  // on. One that hugs already does; one a designer fixed grows to fit it on that axis, and is never made smaller — but for
  // a wrapped frame #2827's one-row sum widened, put back to its widest row (#2856).
  for (const p of [...new Set([...drawnOn, ...pagesWithGroups])].filter(laidOut)) {
    const chain = new Set<SgNode>();
    for (const f of framesOn(p)) {
      if (!readRecord(f, TABLE_KEY)) continue;
      const top = topOf(f, p);
      if (!top || top === f) continue;
      for (let n = f.parent as SgNode | null | undefined; n && !onPage(n, p); n = n.parent as SgNode | null | undefined) chain.add(n);
      chain.add(top);
    }
    const depth = (n: SgNode): number => { let d = 0; for (let q = n.parent as SgNode | null | undefined; q; q = q.parent as SgNode | null | undefined) d++; return d; };
    for (const n of [...chain].sort((x, y) => depth(y) - depth(x))) fitToContent(n);
  }

  if (!partial) for (const p of pagesWithGroups) {
    const freedGroups = freedGroupsOn.get(p) ?? [];
    // The sheets take one place down the stack, side by side.
    const beside = sheetsOn(p).slice(1);
    const stack = (p.children as readonly SgNode[]).filter((n) => isOurGroup(n) && groupAt(n) && !beside.includes(n)).sort((a, b) => rankOf(a) - rankOf(b));
    if (!stack.length) continue;
    const o = origins.get(p) ?? { x: Math.min(...stack.map((g) => num(g.x))), y: Math.min(...stack.map((g) => num(g.y))) };
    const x = Math.min(o.x, ...freedGroups.map((f) => f.x));
    let y = Math.min(o.y, ...freedGroups.map((f) => f.y));
    for (const g of stack) {
      // The first sheet stands past the card, where Prism3's own is at the start of the row.
      const card = isSheetLook(g) ? cardOn(p) : null, at = card && groupAt(card) ? x + CARD_STEP : x;
      if (placeAt(g, at, y, unplaced)) writeRecord(g, GROUP_AT_KEY, `${at},${y}`);
      y += Math.max(num(g.height), ...(isSheetLook(g) ? beside.filter(groupAt).map((n) => num(n.height)) : [])) + GROUP_GAP;
    }
  }
  // A PARTIAL RUN KEEPS GROUPS FROM OVERLAPPING, as it does rows (#1778): a group that grew or shrank moves what sits
  // below it, where the generator left it, by exactly its change in height. Nothing else moves.
  // A group removed this run is never read again (#2704): `groupsBefore` drops it as it goes.
  // The sheets are one row: what is below moves once, by the change in the tallest (#3928), not by the sum of them all.
  if (partial) for (const [g, b0] of groupsBefore) {
    const p = [...pages.values()].find((q) => onPage(g, q));
    const row = p && isSheetLook(g) ? sheetsOn(p).filter((n) => groupsBefore.has(n) && near(groupsBefore.get(n)!.y, b0.y)) : [g];
    if (row[0] !== g) continue;
    const b = { y: b0.y, h: Math.max(...row.map((n) => groupsBefore.get(n)!.h)) }, dh = Math.max(...row.map((n) => num(n.height))) - b.h;
    if (!p || near(dh, 0)) continue;
    for (const n of p.children as readonly SgNode[]) {
      if (n === g || !(num(n.y) > b.y)) continue;
      const ours = isOurGroup(n) && groupAt(n) && !newGroups.has(n);
      if (ours && placeAt(n, num(n.x), num(n.y) + dh, unplaced)) writeRecord(n, GROUP_AT_KEY, `${num(n.x)},${num(n.y)}`);
    }
  }

  for (const p of drawnOn) {
    layRow(p);
    // Last, so a run closed or refused before the row is whole leaves each of its sheets due (`behindSections`).
    for (const g of sheetsOn(p)) if (readRecord(g, LOOK_KEY) !== SHEET_LOOK) writeRecord(g, LOOK_KEY, SHEET_LOOK);
  }

  const leftAt = (n: SgNode): boolean => { const a = recordOf(n); return !!a && near(num(n.x), a.x) && near(num(n.y), a.y); };
  // NEVER OVERLAP (owner decision, 2026-10-19; live: a hand-made Semantic colors frame grew from about 4,700 to 9,175
  // tall when the inverse row was added, and ran over the Borders and Fonts frames that sat just below it). Last, on
  // every page this run laid out. A frame this run changed — a group drawn, placed, moved or grown, or a frame that holds
  // guides and grew — that now runs over a top-level frame pushes it clear, by the frame's side it sits on:
  //   • BESIDE (owner question on #2827, review of 4be045f4: a frame 100px to the right of a fixed frame that grew 516px
  //     wide to stop clipping was pushed down, dragging Inverse colors off "directly below", and the next run moved
  //     things again): a frame that sat clear of it to its right before the run, its top above the frame's bottom edge
  //     then. It moves right, with everything to its right in the rows they span, so it keeps the gap it had.
  //   • BELOW: any other, its top at or under the changed frame's own top. It moves down, with everything below it in the columns they span, all by the same
  //     distance, so their order and the gaps between them are kept. The distance restores the gap the first of them
  //     had below the frame before the run, or GROUP_GAP for a frame that was not there.
  // Nothing moves up or left, a frame above is never moved, and a frame that changed nothing pushes
  // nothing. A moved frame Prism3 placed keeps its record, so it is still where Prism3 left it.
  for (const p of [...new Set([...drawnOn, ...pagesWithGroups])].filter(laidOut)) {
    const sibs = (p.children as readonly SgNode[]).filter((n) => n.visible !== false);
    const holdsGuides = (n: SgNode): boolean => n.type === 'FRAME' && (isOurGroup(n) || (!readRecord(n, TABLE_KEY) && !!n.findOne?.((k) => !!readRecord(k as SgNode, TABLE_KEY))));
    const changed = (n: SgNode): boolean => {
      const b = boxesBefore.get(n), now = boxOf(n);
      return !b || !near(b.x, now.x) || !near(b.y, now.y) || now.w > b.w + 0.5 || now.h > b.h + 0.5;
    };
    /** Moves a frame, and moves its record with it while it is where Prism3 left it. */
    const shift = (n: SgNode, dx: number, dy: number): void => {
      const ours = isOurGroup(n) && groupAt(n);
      const table = !!readRecord(n, TABLE_KEY) && leftAt(n);
      if (!placeAt(n, num(n.x) + dx, num(n.y) + dy, unplaced)) return;
      if (ours) writeRecord(n, GROUP_AT_KEY, `${num(n.x)},${num(n.y)}`);
      if (table) writeRecord(n, AT_KEY, `${num(n.x)},${num(n.y)}`);
    };
    const queue = sibs.filter((n) => holdsGuides(n) && changed(n));
    /** A frame moved: what it pushes is looked at again. */
    const moved = (n: SgNode): void => {
      if (!queue.includes(n)) queue.push(n);
    };
    const overlapsY = (a: Box, b: Box): boolean => a.y < b.y + b.h && b.y < a.y + a.h;
    for (let guard = 0; queue.length && guard < 512; guard++) {
      queue.sort((a, b) => num(a.y) - num(b.y));
      const f = queue.shift()!;
      const fb = boxOf(f), fb0 = boxesBefore.get(f);
      const pushable = (n: SgNode): boolean => n !== f;
      const hits = sibs.filter((n) => pushable(n) && intersects(fb, boxOf(n)));
      // Beside: clear of the frame, to its right, before the run (where the frame was then, or where it is, if new).
      const was = fb0 ?? fb;
      const beside = hits.filter((n) => { const b = boxesBefore.get(n); return !!b && b.x >= was.x + was.w && b.y < was.y + was.h; });
      const below = hits.filter((n) => !beside.includes(n) && num(n.y) >= fb.y);
      if (below.length) {
        const gapOf = (n: SgNode): number => { const b = boxesBefore.get(n); return fb0 && b && b.y >= fb0.y + fb0.h ? b.y - (fb0.y + fb0.h) : GROUP_GAP; };
        const dy = Math.max(...below.map((n) => fb.y + fb.h + gapOf(n) - num(n.y)));
        const from = Math.min(...below.map((n) => num(n.y)));
        const moving = new Set<SgNode>(below);
        for (let more = true; more;) {
          more = false;
          for (const n of sibs) if (pushable(n) && !moving.has(n) && num(n.y) >= from && [...moving].some((m) => overlapsX(boxOf(m), boxOf(n)))) { moving.add(n); more = true; }
        }
        for (const n of moving) shift(n, 0, dy);
        for (const n of moving) moved(n);
      }
      if (beside.length) {
        const gapOf = (n: SgNode): number => boxesBefore.get(n)!.x - (was.x + was.w);
        const dx = Math.max(...beside.map((n) => fb.x + fb.w + gapOf(n) - num(n.x)));
        if (dx <= 0) continue;
        const from = Math.min(...beside.map((n) => num(n.x)));
        const moving = new Set<SgNode>(beside);
        for (let more = true; more;) {
          more = false;
          for (const n of sibs) if (pushable(n) && !moving.has(n) && num(n.x) >= from && [...moving].some((m) => overlapsY(boxOf(m), boxOf(n)))) { moving.add(n); more = true; }
        }
        for (const n of moving) shift(n, dx, 0);
        for (const n of moving) moved(n);
      }
    }
  }

  // #7108: what somebody put on these pages themselves and this run moved to make room, by name. By where each stands now, so one pushed and pushed again counts once.
  const pushed = [...boxesBefore].filter(([n, b]) => !n.removed && !oursOnPage(n) && (!near(num(n.x), b.x) || !near(num(n.y), b.y))).map(([n]) => String(n.name));
  const notKept = sheet.notKept;
  // #5136: each layer a position could not be worked out for, by name, once.
  const notPlaced = unplacedMiss(unplaced);
  if (notPlaced) misses.push(notPlaced);
  const count = (...ms: Map<string, string[]>[]): number => ms.flatMap((m) => [...m.values()]).reduce((a, w) => a + w.length, 0);
  const unbound = [...unboundIn.values()].reduce((a, b) => a + b, 0) + count(unboundSpec);
  const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
  for (const [variant, n] of unboundIn) misses.push(`${n} ${n === 1 ? 'swatch' : 'swatches'} in ${variant} have no layer that takes a fill, so they show the component's own color`);
  // Q272 A (#2353): an effect or gradient style's miss names the style in plain words ("15 effect styles are not bound
  // to their style"), never the internal kind key. The older kinds' wording is approved and stays as it was.
  const plainStyle: Readonly<Record<string, string>> = { 'effect-style': 'effect style', 'gradient-style': 'gradient style', 'animation-style': 'animation style' };
  for (const [what, ws] of unboundSpec) { const n = ws.length; misses.push(`${n} ${plainStyle[what] ?? `${what} specimen`}${plural(n, ' is', 's are')} not bound to ${plural(n, 'its', 'their')} ${what.endsWith('-style') ? 'style' : 'variable'} (${placesOf(ws)})`); }
  return { tables: out, stale, replaced, deleted, kept, unbound, ...(noFontSpecimens ? { noFont: { specimens: noFontSpecimens, fonts: [...noFont] } } : {}), notes, misses, unmatched: plan.unmatched, ...(relocated.length ? { relocated } : {}), ...(pushed.length ? { pushed } : {}),
    groups: { drawn: groupsDrawn, removed: groupsRemoved}, retired, ...(swapped.removed || swapped.kept.length ? { swapped } : {}), ...(stopped ? { stopped } : {}), ...(notKept.length ? { notKept } : {}) };
};

/**
 * THE CLEANUP, CONFIRMED (Q412 A, #2816): remove the tables the designer confirmed from a run's offer (`retired`), the
 * Prune stale pattern: the run's result is the dry list, and this acts only on a fresh read. A table is removed only
 * when it is one of `ids`, still carries the generator's key, the generator still does not draw it (an unfiltered plan
 * of the file as it is now), the file still holds its collection, and the plan draws something (a file whose variables
 * moved to a library reads an empty catalog). Anything else is left, and its id comes back in `left`. `untouched`
 * (#5411): the ones of `ids` listed because nobody had changed them, once Docs' style guides are None. Those go whether or not
 * the plan draws them, and only while that is still so (`untouchedTables`, read again here): one typed on since stays (#7028). `off`: style guides are None, so one of the others goes though the plan
 * draws it: a person ticked it, and it was listed as edited (Q-HE7 A).
 */
export const removeRetiredTables = async (api: StyleGuideApi, contract: SgContract | null, ids: readonly string[], untouched: readonly string[] = [], off = false): Promise<{ removed: string[]; left: string[] }> => {
  await api.loadAllPagesAsync();
  const { catalog } = await catalogOf(api);
  const plan = planStyleGuide(catalog, contract, {});
  const planned = new Set(plan.tables.map((t) => t.key));
  const collectionIds = collectionIdsOf(catalog);
  const want = new Set(ids);
  const held = new Set(untouched), free = new Set(held.size ? (await untouchedTables(api.root.children)).map((t) => t.id) : []);
  const removed: string[] = [], dev = devLinksReader();
  // A removed table's subtree is never read again (#2704).
  const gone = new Set<string>();
  for (const p of api.root.children) {
    const from = new Set<SgNode>();
    const frames = ((p.findAllWithCriteria ? p.findAllWithCriteria({ types: ['FRAME'] }) : p.children) as readonly SgNode[]).filter((n) => n.type === 'FRAME');
    for (const f of frames) {
      const id = f.id === undefined ? '' : String(f.id);
      if (gone.has(id) || !want.has(id)) continue;
      const k = readRecord(f, TABLE_KEY);
      if (!f.remove || !(held.has(id) ? free.has(id) : (readRecord(f, EARLIER_KEY) || (off && k) || (k && !planned.has(k) && plan.tables.length && collectionIds.has(k.split('|')[1]))))) continue;
      const name = String(f.name);
      const top = topOf(f, p);
      if (top && top !== f && isOurGroup(top)) from.add(top);
      for (const d of (f.findAll?.(() => true) ?? []) as SgNode[]) if (d.id !== undefined) gone.add(String(d.id));
      f.remove();
      want.delete(id);
      removed.push(name);
    }
    // A group the removal emptied goes with its last guide, as a run's own does, unless a designer retitled it; one still
    // holding some closes up.
    for (const g of from) {
      const grid = guidesGridOf(g);
      if (emptyGroup(g) && !await linkedInDev(g, p, dev)) g.remove?.();
      else if (grid?.layoutMode === 'GRID') closeGrid(grid);
    }
    if (from.size) await dropCard(p, dev);
  }
  return { removed, left: [...want] };
};


/** The verdict line for the panel and the agent result. `lines` is the summary's items (#2177), the same parts it joins
 *  with `. `, one line each in the Activity drawer. */
export const styleGuideSummary = (r: StyleGuideResult): { ok: boolean; headline: string; summary: string; lines: string[]; short?: string } => {
  const made = r.tables.filter((t) => t.status === 'created');
  const upd = r.tables.filter((t): t is Extract<TableOutcome, { status: 'updated' }> => t.status === 'updated');
  const skipped = r.tables.filter((t): t is Extract<TableOutcome, { status: 'skipped' }> => t.status === 'skipped');
  const failed = r.tables.filter((t): t is Extract<TableOutcome, { status: 'failed' }> => t.status === 'failed');
  const parts: string[] = [];
  // A failed table first, by its title and the host's reason (S11.2): it is what the designer has to act on.
  for (const t of failed) parts.push(`${t.title}: ${t.reason}`);
  if (r.stopped) parts.push(`Stopped after table ${r.stopped.done} of ${r.stopped.total}. The tables already drawn stay`);
  // #6524: what a person put on a row and this run couldn't keep, each by its words. DRAFT.
  for (const n of r.notKept ?? []) parts.push(`${n.what} on ${n.row} couldn’t be kept: ${n.why}`);
  // #3171: a table moved to its page, in Update file's words (#2989, Q3 A).
  if (r.relocated?.length) parts.push(movesClause(r.relocated.map((m) => ({ name: m.table, from: m.from, to: m.to })), true));
  // A filtered run (#1778) often draws one table, so every count here agrees with its number.
  const tables = (n: number): string => `${n} table${n === 1 ? '' : 's'}`;
  if (made.length) parts.push(`${tables(made.length)} created (${made.slice(0, 3).map((t) => t.title).join(', ')}${made.length > 3 ? '…' : ''})`);
  if (upd.length) {
    const changes = upd.flatMap((t) => {
      const d = t.diff;
      const bits = [d.added.length && `${d.added.length} added`, d.removed.length && `${d.removed.length} removed`, d.changed.length && `${d.changed.length} changed`, d.renamed.length && `${d.renamed.length} renamed`].filter(Boolean);
      return bits.length ? [`${t.title}: ${bits.join(', ')}`] : [];
    });
    parts.push(`${tables(upd.length)} updated in place — ${changes.length ? changes.join('; ') : 'no token changes'}`);
  }
  const noCells = skipped.filter((t) => t.reason === 'no-cells');
  if (noCells.length) parts.push(`${tables(noCells.length)} skipped — ${SKIP_REASON(noCells[0], 'no-cells')}`);
  const noPage = [...new Set(skipped.filter((t) => t.reason === 'no-page').map((t) => t.page))];
  for (const p of noPage) parts.push(`${tables(skipped.filter((t) => t.page === p).length)} skipped — ${SKIP_REASON({ page: p }, 'no-page')}`);
  // Superseded tables: the deleted ones by name, since a deletion names its scope; the kept ones grouped by the
  // reason each was kept; a table from before the fingerprint apart, with what to do about it. Wording proposed,
  // owner to confirm (docs/45 §8).
  const list = (xs: readonly string[]): string => (xs.length > 3 ? `${xs.slice(0, 3).join(', ')} and ${xs.length - 3} more` : xs.join(', '));
  const noLonger = (n: number): string => `${n} table${n === 1 ? '' : 's'} Prism3 no longer draws ${n === 1 ? 'was' : 'were'}`;
  if (r.deleted.length) parts.push(`${noLonger(r.deleted.length)} deleted, unedited: ${list(r.deleted)}`);
  // The groups (#2801): what this run drew and removed, by title.
  const groupsOf = (n: number): string => `${n} sheet${n === 1 ? '' : 's'}`;
  // #7108, DRAFT.
  if (r.pushed?.length) parts.push(`Moved to make room for the sheets: ${list(r.pushed)}`);
  if (r.groups?.drawn.length) parts.push(`${groupsOf(r.groups.drawn.length)} drawn: ${list(r.groups.drawn)}`);
  // #4488: what became of the tables the sheets replaced. DRAFT.
  if (r.swapped?.removed) parts.push(`${tables(r.swapped.removed)} in the earlier look replaced`);
  const [unsure, yours] = [true, false].map((x) => (r.swapped?.kept ?? []).filter((n) => n.endsWith(ASIDE.unsure) === x)), are = (n: number): string => `${n === 1 ? 'is' : 'are'} kept in Earlier docs, at the bottom of the page`;
  if (yours.length) parts.push(`${tables(yours.length)} you changed by hand ${are(yours.length)}: ${list(yours)}`);
  if (unsure.length) parts.push(`${tables(unsure.length)} drawn by an earlier version ${are(unsure.length)}, because Prism3 can’t tell whether anybody typed on ${unsure.length === 1 ? 'it' : 'them'}: ${list(unsure)}`);
  if (r.groups?.removed.length) parts.push(`${groupsOf(r.groups.removed.length)} removed, empty: ${list(r.groups.removed)}`);
  const REASON: Record<Exclude<KeepReason, 'unrecorded'>, string> = {
    edited: 'edited', moved: 'moved', copied: 'a copy', 'no-collection': 'its collection is not in this file',
    'nothing-drawn': 'nothing was drawn this run', 'not-removable': 'could not be deleted',
  };
  const left = r.kept.filter((k) => k.reason !== 'unrecorded');
  if (left.length) {
    const groups = (Object.keys(REASON) as (keyof typeof REASON)[]).map((why) => [why, left.filter((k) => k.reason === why).map((k) => k.name)] as const).filter(([, ns]) => ns.length);
    parts.push(`${noLonger(left.length)} left in place — ${groups.map(([why, ns]) => `${REASON[why]}: ${list(ns)}`).join('; ')}`);
  }
  const unrecorded = r.kept.filter((k) => k.reason === 'unrecorded').map((k) => k.name);
  if (unrecorded.length) {
    const one = unrecorded.length === 1;
    parts.push(`${noLonger(unrecorded.length)} left in place — drawn before edits were tracked, so Prism3 never deletes ${one ? 'it' : 'them'}; delete ${one ? 'it' : 'them'} by hand if no longer needed: ${list(unrecorded)}`);
  }
  // THE CLEANUP OFFER (Q412 A): said in the run's result; the page asks before it removes anything.
  const offered = r.retired?.length ?? 0;
  if (offered) parts.push(`${tables(offered)} Prism3 no longer draws can be removed on the Style guides page, once you confirm`);
  parts.push(...r.notes, ...r.misses);
  const drawn = made.length + upd.length;
  const noun = r.misses.some((m) => / specimens? (is|are) not (bound|sized|drawn)/.test(m)) || r.noFont ? 'specimens' : 'swatches';
  // #6865: every table asked for is drawn and the only shortfall is unbound specimens: said in plain words, and no failure,
  // so Update file goes on. A stopped run didn't draw them all, so it says nothing of the kind. DRAFT.
  const short = r.unbound && drawn && !r.stopped && !failed.length && !skipped.length && !r.unmatched.length ? unboundWhy(r, noun) : undefined;
  if (short) parts.unshift(short);
  // A partial run is not a pass: a skipped table is a page the designer expected and does not have, and an
  // unbound swatch is a specimen that does not show its token, so the pill says so and the detail opens on it.
  // Every form fits the 24-char pill at any count below 1000.
  // A table the designer named that no table matches (#1778) is the same: they asked for something not drawn.
  // A failed table is the same (S11.2): "⚠ 31 drawn, 1 failed", the approved words (P12).
  const ok = skipped.length === 0 && failed.length === 0 && r.unbound === 0 && r.unmatched.length === 0;
  const headline = drawn === 0 ? (failed.length ? `⚠ 0 drawn, ${failed.length} failed` : skipped.length ? '✗ style guide skipped' : r.unmatched.length ? '✗ no table matched' : '✓ style guide: 0 tables')
    : failed.length ? `⚠ ${drawn} drawn, ${failed.length} failed`
    : skipped.length ? `⚠ ${drawn} drawn, ${skipped.length} skipped`
    : r.unmatched.length ? `⚠ ${drawn} drawn, ${r.unmatched.length} not found`
    : r.unbound ? `⚠ ${r.unbound} ${noun} unbound`
    : r.deleted.length ? `✓ ${tables(drawn)}, ${r.deleted.length} deleted` : `✓ style guide: ${tables(drawn)}`;
  const items = parts.join('. ') ? parts : ['Nothing to draw: this file has no variables or text styles of the types this run covers'];
  return { ok, headline: headline.length > 24 ? (ok ? '✓ style guide written' : '⚠ style guide partial') : headline, summary: items.join('. '), lines: items, ...(short ? { short } : {}) };
};

/** #6865: why specimens are unbound, in a sentence without its period. A font Figma couldn't load is named. DRAFT. */
const unboundWhy = (r: StyleGuideResult, noun: 'specimens' | 'swatches'): string => {
  const n = r.unbound, one = n === 1, what = one ? noun.slice(0, -1) : noun;
  const unboundTo = `${n} ${what} ${one ? 'isn’t bound to its token' : 'aren’t bound to their tokens'}`;
  if (!r.noFont) return `The sheets are drawn, but ${unboundTo}`;
  const { specimens, fonts } = r.noFont;
  const named = fonts.length > 3 ? `${fonts.slice(0, 3).join(', ')} and ${fonts.length - 3} more` : fonts.length > 1 ? `${fonts.slice(0, -1).join(', ')} and ${fonts[fonts.length - 1]}` : fonts[0];
  return specimens === n ? `The sheets are drawn, but ${unboundTo} because Figma can’t load ${named}`
    : `The sheets are drawn, but ${unboundTo}, ${specimens} of them because Figma can’t load ${named}`;
};

// ── The Build style guides page (UI redesign S11.2) ───────────────────────────────────────────────────
/** Whether Set up file has run (owner decision P8): both token pages, without which a table is skipped `no-page`, and at least
 *  one template setup builds after its pages, so a setup that stopped at them still reads as not set up. Any one, because a
 *  template deleted by hand is offered back instead (`setup-incomplete.ts`). The cell sets an earlier build made
 *  for its tables count too, so a file that has them and none of the others still reads as set up. */
export const isSetUp = (root: StyleGuideApi['root']): boolean => {
  const pages = new Set(root.children.map((p) => p.name));
  if (!pages.has(PRIMITIVE_PAGE) || !pages.has(SEMANTIC_PAGE)) return false;
  const made = [SECTION_HEADER_SET, HEADINGS_SET, LABEL_SET, '_style-guide-swatches', '_style-guide-text-cells', '_style-guide-spacing-cells'];
  return (root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly SgNode[]).some((n) => made.some((name) => isTemplateSet(n.name, name)));
};

/** Border width and opacity (#2353) are grouped with spacing and size; the effect and gradient styles (#2353 batch 2a)
 *  are a kind each, as the text styles are. */
const KIND_OF_TYPE = (type: string): StyleGuideKind =>
  type === 'color' || type === 'overview' ? 'color' : type === 'dimension' || type === 'borderWidth' || type === 'opacity' ? 'dimension' : type === 'typography' ? 'text'
    : type === 'shadow' ? 'effect' : type === 'gradient' ? 'gradient' : type === 'grid' ? 'grid' : type === 'animation' ? 'animation' : 'font';
/** The variable kinds whose number is a length, printed in px in the tree. */
const LENGTH_KINDS: ReadonlySet<VarKind> = new Set<VarKind>(['spacing', 'size', 'radius', 'scale', 'fontSize', 'lineHeight', 'letterSpacing',
  'paragraphSpacing', 'paragraphIndent', 'borderWidth', 'iconSize', 'breakpoint', 'grid', 'container']);

/**
 * WHAT THE PAGE SHOWS BEFORE A RUN (S11.2): every collection with its variables, the text styles, and for each the
 * table an UNFILTERED run would draw it in, from the same planner the run uses, so a title on the page is a title the
 * `tables` option matches. A variable no phase draws has table -1: the page shows it, tagged and not pickable (P5).
 * PURE: the caller reads the catalog and decides `setUp`.
 *
 * #4762 (owner decision B, 2026-12-02): with the file's pages passed (`pages`), each table also says how the file holds it
 * (`drawn`): absent while no table Prism3 drew holds its key, `current` while the rows it last wrote (`ROWS_KEY`) are the
 * rows this plan draws, else `changed`. Update file offers Style guides from that alone, as it offers usage panels only
 * once they are drawn and one needs drawing. Only the pages a table is drawn on are read (`TABLE_PAGE` too), and a frame
 * counts only where its mark names it, so a designer's copy carrying the record is never the table.
 * `behind` (`behindSections`): the tables to draw again though their rows are the same.
 */
export const catalogFor = (catalog: SgCatalog, contract: SgContract | null, setUp: boolean, pages: readonly SgPage[] | null = null, behind: ReadonlySet<string> = new Set()): StyleGuideCatalog => {
  const plan = planStyleGuide(catalog, contract, {});
  const drawn = pages ? drawnRowsIn(pages, new Set([...plan.tables.map((t) => t.page), ...Object.values(TABLE_PAGE)]), new Set(plan.tables.filter(isSheet).map((t) => t.key))) : null;
  const drawnOf = (t: SgTable): Pick<StyleGuideCatalogTable, 'drawn' | 'why'> => {
    const was = drawn?.get(t.key);
    if (!was) return {};
    const d = diffRows(was, snapshotOf(t));
    // #4882: no rows at all is a table of an earlier look, or one whose record doesn't read (`drawnRowsIn`).
    const why: DocsWhy[] = !Object.keys(was).length ? (t.rows.length ? ['look'] : [])
      : [...(d.changed.length ? ['values' as const] : []), ...(d.added.length || d.removed.length ? ['tokens' as const] : []), ...(d.renamed.length ? ['names' as const] : []), ...(behind.has(t.key) ? ['look' as const] : [])];
    return why.length ? { drawn: 'changed', why } : { drawn: 'current' };
  };
  const tableOf = new Map<string, number>();
  plan.tables.forEach((t, i) => { if (!t.columns && !t.overview) for (const r of t.rows) if (!tableOf.has(r.variableId)) tableOf.set(r.variableId, i); });
  // A text style's bound font size with no table of its own (the responsive collection's, #2371), and its bound font
  // style (#2353, Q161 A), are drawn in the Text styles table, so the page lists them there, not as a later phase.
  const textTable = plan.tables.findIndex((t) => t.type === 'typography');
  if (textTable >= 0) for (const st of catalog.textStyles ?? []) for (const field of ['fontSize', 'fontStyle']) {
    const id = st.boundVariables?.[field]?.id;
    if (id && !tableOf.has(id)) tableOf.set(id, textTable);
  }
  // The breakpoint and grid variables (#3171) are printed in the Grids table, so the page lists them there.
  const gridTable = plan.tables.findIndex((t) => t.type === 'grid');
  if (gridTable >= 0) for (const v of catalog.variables) { const k = varKind(v); if (k && GRID_KINDS.includes(k) && !tableOf.has(v.id)) tableOf.set(v.id, gridTable); }
  const ix: Index = { byId: new Map(catalog.variables.map((v) => [v.id, v])), collections: new Map(catalog.collections.map((c) => [c.id, c])) };
  const valueOf = (v: SgVariable, col: SgCollection): string => {
    const mode = defaultMode(col);
    if (!mode) return '';
    if (v.resolvedType === 'COLOR') { const c = resolveColor(ix, v, mode); return c ? formatColor(c, 'hex') : ''; }
    const lit = resolveLiteral(ix, v, mode);
    if (typeof lit === 'string') return lit;
    if (typeof lit === 'boolean') return String(lit);
    if (typeof lit !== 'number') return '';
    const kind = varKind(v);
    return kind === 'fontWeight' ? trimNum(lit, 0) : kind === 'opacity' ? formatOpacity(lit) : kind && LENGTH_KINDS.has(kind) ? formatPx(lit) : trimNum(lit, 2);
  };
  const collections: StyleGuideCatalogCollection[] = drawable(catalog).collections.map((col) => ({
    id: col.id,
    name: col.name,
    modes: col.modes.map((m) => m.name),
    items: catalog.variables.filter((v) => v.variableCollectionId === col.id && !isTypeface(v) && !isScriptFluid(v)).map((v) => ({ name: v.name, table: tableOf.get(v.id) ?? -1, value: valueOf(v, col) })),
  }));
  const styles = catalog.textStyles ?? [];
  if (styles.length) collections.push({ id: TEXT_STYLES_ID, name: 'Text styles', modes: [], textStyles: true, items: styles.map((st) => ({ name: st.name, table: tableOf.get(st.id) ?? -1, value: '' })) });
  // The effect styles and the gradient paint styles (#2353 batch 2a), each one more entry after the text styles. A solid
  // paint style is no gradient: no table draws it, and the page does not list it.
  const effects = catalog.effectStyles ?? [];
  if (effects.length) collections.push({ id: EFFECT_STYLES_ID, name: 'Effect styles', modes: [], effectStyles: true, items: effects.map((st) => ({ name: st.name, table: tableOf.get(st.id) ?? -1, value: '' })) });
  const gradients = (catalog.paintStyles ?? []).filter((st) => st.paints.some(isGradient));
  if (gradients.length) collections.push({ id: GRADIENT_STYLES_ID, name: 'Gradient styles', modes: [], gradientStyles: true, items: gradients.map((st) => ({ name: st.name, table: tableOf.get(st.id) ?? -1, value: '' })) });
  // The grid styles (#3171), one more entry after them.
  const grids = catalog.gridStyles ?? [];
  if (grids.length) collections.push({ id: GRID_STYLES_ID, name: 'Grid styles', modes: [], gridStyles: true, items: grids.map((st) => ({ name: st.name, table: tableOf.get(st.id) ?? -1, value: '' })) });
  // The animation styles (#4815), one more entry after them: an item per row the table draws, a pattern folder each,
  // so the page counts and picks the table like any other. A row is a folder, not a style (its default and reduced
  // styles share it), and a style-guide-only pattern has a row and no style, so the items are the table's rows.
  const animation = plan.tables.findIndex((t) => t.type === 'animation');
  if (animation >= 0) collections.push({ id: ANIMATION_STYLES_ID, name: 'Animation styles', modes: [], animationStyles: true, items: plan.tables[animation].rows.map((r) => ({ name: r.name, table: animation, value: '' })) });
  // The Overview's sections (#4488), one item each, listed first: its sheet is first. Their rows are listed where the
  // sheets after it draw them.
  const front = plan.tables.flatMap((t, i) => (t.overview ? [{ name: OVERVIEW_WORDS[t.overview][0], table: i, value: '' }] : []));
  if (front.length) collections.unshift({ id: OVERVIEW_ID, name: 'Overview', modes: [], overviewSheet: true, items: front });
  // The Modes sheet's sections (#4488), one item each: its roles are listed under the sections that draw them first.
  const wide = plan.tables.flatMap((t, i) => (t.columns ? [{ name: t.title, table: i, value: '' }] : []));
  if (wide.length) collections.push({ id: MODES_ID, name: 'Modes', modes: [], modesSheet: true, items: wide });
  return {
    setUp,
    collections,
    tables: plan.tables.map((t) => ({ key: t.key, title: t.title, kind: KIND_OF_TYPE(t.type), page: t.page.replace(/^↳\s*/, ''), rows: t.rows.length, ...(t.group ? { group: t.group } : {}), ...drawnOf(t) })),
    notes: plan.notes,
  };
};
