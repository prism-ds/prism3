/**
 * STYLE GUIDES (#259, #4488): the plan, and what a run does around the sheets it draws.
 *
 *   npx tsx apps/plugin/test-style-guide.ts
 *
 * Drives `style-guide.ts` against an in-memory NODE SHIM of a Figma file whose variables are the REAL prism3 emission, plus a
 * small foreign collection with steps stored out of order. The shim lays frames out (7px a character), refuses what Figma
 * refuses, and re-resolves a bound value where Figma does. What a sheet looks like, and what a row costs, is in
 * `test-style-guide-sheets.ts` and `test-style-guide-foundations.ts`. Checked here, by the number each label opens with:
 *
 *   3, 4    the plan of the color tables: their pages, titles, order, grounds and contrast;
 *   5–6c    a first run, a rerun, and a file both plugin builds have drawn in (#4154);
 *   7       a missing page, or no page for the parts, is a skip that is said, never a throw;
 *   8, 9    keys, and a file with two roots;
 *   11      a superseded table is deleted only while nobody has changed it, each kind of change by name;
 *   13      a run for some tables touches no other; 14 yields; 15 one run at a time;
 *   21      what a FLOAT is; a bar follows its variable; a font is loaded before it is bound; a refused bind is counted;
 *   25–37   REM; the page's catalog; a table Figma refuses; border widths, icons, opacity, effects and gradients; groups;
 *   38b     what None offers to remove; 39, 40 a frame a designer drew around sections; 43 the grids page and the moves;
 *   44      a theme's font change is not a hand edit; 45 motion; 46 a position that can't be worked out.
 *
 * Expected values are typed or read off the emission, never off the planner (docs/34). Where a check names a mutation, it
 * was proven red with it. The tables drawn as grids of cells, and the checks that held them, went with #4488.
 *
 * THE SHIM DOES NOT REPAINT: a bound paint keeps the placeholder color `setBoundVariableForPaint` stamped. The value-change
 * arm replays the host's repaint onto the drawn nodes itself, and asserts at least one paint moved.
 */
import { textStyleOverrides } from './text-override-shape';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ensureDocsParts, type DocsPartsApi, type DocsPartsPage } from './src/docs-parts';
import { STYLE_GUIDE_GROUPS, styleGuideGroupOf } from '@prism3/engine/figma';
import { planStyleGuide, runStyleGuide as runAsGiven, removeRetiredTables, untouchedTables, fingerprintOf, styleGuideSummary, varKind, catalogFor, isSetUp, tableMovesDue, relocateTables, placeAt, unplacedMiss } from './src/style-guide';
import { createRunGuard, busyMessage } from './src/run-guard';
import type { StyleGuideApi, SgNode, SgCatalog, SgCollection, SgVariable, SgTable, TableOutcome, StyleGuideResult, StyleGuideRun, StyleGuideOptions, StyleGuideProgress } from './src/style-guide';
import { parseDesignMd, brandTheme, resolveAllModes } from '@prism3/engine';

let failures = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (!cond) { failures++; console.error(`  ✗ ${label}`); }
  else console.log(`  ✓ ${label}`);
};

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '../../packages/engine/out/figma/prism3');
const readJson = (f: string, dir = OUT) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as {
  $collection: string; $mode: string;
  variables: { name: string; resolvedType: string; description: string; value: { r: number; g: number; b: number; a: number }; alias: { name: string } | null }[];
};

// ── The shim ─────────────────────────────────────────────────────────────────────────────────────────
let nextId = 1;
/** Phase 2: when set, every `setBoundVariable` throws, as the host does for a binding it refuses. */
let refuseBinding = false;
/** When set, `resize` throws on a node it matches, as a host that refuses to resize a layer inside an instance would
 *  (the review of `4faeb98a`: the spacing bar's resize had no guard, so one refusal aborted the whole run). */
let refuseResize: ((n: N) => boolean) | null = null;
/** When set, `resize` does nothing on a node it matches and says nothing: the silent answer, as the live run's
 *  brackets looked (every one 8px, "unbound: 0"). */
let ignoreResize: ((n: N) => boolean) | null = null;
/** When set, a padding bind on a node it matches is accepted and changes nothing: a width that does not follow. */
let ignorePadding: ((n: N) => boolean) | null = null;
/** When set, a layer inside an instance refuses a new `constraints` (and, with `refuseMove`, a new `x`): the two host
 *  answers this build cannot rule out offline for the owner's bracket, whose parts are all constrained MIN. */
let refuseConstraints = false;
let refuseMove = false;
const insideInstance = (n: N): boolean => { for (let p = n.parent; p; p = p.parent) if (p.type === 'INSTANCE') return true; return false; };

/**
 * THE HOST'S FONT RULE, modeled (review of `4faeb98a`: font loading was untested). A text's font-bound property, or
 * `setTextStyleIdAsync`, throws unless the text's font is loaded, and binding a family or weight also needs the font
 * it resolves to: the bound family in the text's style, or the text's family at the weight's style. The variable is
 * resolved in the node's mode AT THE MOMENT IT IS BOUND (the mode pinned on it or an ancestor, else the collection's
 * default), which is what makes the order of pin and bind matter. Each shim keeps its own loaded fonts; a run
 * starts with `loadAllPagesAsync`, which makes its shim the one whose fonts, variables and styles a bind reads.
 * Its own weight table, not the plugin's (docs/34): the style a host picks for a weight.
 */
interface World { fonts: Set<string>; loads: string[]; cols: ShimCol[]; vars: ShimVar[]; styles: ShimStyle[]; effectStyles: ShimEffectStyle[]; paintStyles: ShimPaintStyle[]; gridStyles: ShimGridStyle[]; animationStyles: ShimAnimationStyle[] }
/** When set, applying an effect or a paint style throws, as the host does for a style it refuses (#2353 batch 2a). */
let refuseStyle = false;
let active: World | null = null;
const SHIM_WEIGHT_STYLE: Record<number, string> = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
const FONT_BOUND = new Set(['fontFamily', 'fontStyle', 'fontWeight', 'fontSize', 'letterSpacing', 'lineHeight', 'paragraphSpacing', 'paragraphIndent']);
const fontId = (f: unknown): string => { const x = f as { family?: unknown; style?: unknown } | undefined; return `${String(x?.family)} ${String(x?.style)}`; };
/** A variable's value in the mode `node` sits in now, following aliases. */
const valueAt = (w: World, node: N, v: ShimVar): unknown => {
  let cur: ShimVar | undefined = v;
  for (let hop = 0; cur && hop < 16; hop++) {
    const col = w.cols.find((c) => c.id === cur!.variableCollectionId);
    let mode: string | undefined;
    for (let n: N | null = node; n && !mode; n = n.parent) mode = n.explicitVariableModes[cur.variableCollectionId];
    const raw = cur.valuesByMode[mode ?? col?.defaultModeId ?? ''] as { type?: string; id?: string } | undefined;
    if (raw?.type !== 'VARIABLE_ALIAS') return raw;
    cur = w.vars.find((x) => x.id === raw.id);
  }
  return undefined;
};
/** The shim's text metric: every character 7px wide, lines split at "\n". Its own figure, not the plugin's. */
const CHAR_W = 7;
const isAuto = (n: N | null | undefined): boolean => n?.layoutMode === 'HORIZONTAL' || n?.layoutMode === 'VERTICAL';
/** A padding as the host lays it out: a BOUND padding is its variable's value in the node's mode, read live, so a
 *  frame sized by a bound paddingLeft follows its variable (the owner's live run of 0.205.0). */
const padOf = (n: N, side: 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'paddingBottom'): number => {
  const b = n.boundVariables?.[side];
  const v = b && active ? active.vars.find((x) => x.id === b.id) : undefined;
  return v ? Number(valueAt(active!, n, v)) : Number(n[side] ?? 0);
};
const padX = (n: N): number => padOf(n, 'paddingLeft') + padOf(n, 'paddingRight');
/**
 * THE HOST RE-MEASURES A TEXT BY ITS FONT (#4482, review B1 of #4568). Off by default, so every other section keeps 7px a
 * character and 20px a line; section 44 switches it on. A hugging text is as wide as its characters times its family's
 * `width` factor (1 for a family not listed), and a text whose line height is AUTO (its style's, when it has one) is its
 * lines times its font size times its family's `autoLine` factor (1.2 when not listed). A family change then moves a
 * hugging text's width and an AUTO text's height, and every size that follows from them, as it does in Figma. Its own
 * figures, not the plugin's.
 */
let familyMetrics: { width: Record<string, number>; autoLine: Record<string, number> } | null = null;
const familyOf = (t: N): string => String((t.fontName as { family?: unknown } | undefined)?.family ?? '');
/** A text node's width set on one line. */
const naturalOf = (t: N): number => Math.max(0, ...String(t.characters ?? '').split('\n').map((l) => l.length)) * CHAR_W
  * (familyMetrics?.width[familyOf(t)] ?? 1);
/** The lines a text sets in: one per "\n" while it hugs; a HEIGHT text breaks at spaces to its box, and a word
 *  wider than the box breaks inside it, as the host does ("Default" in 30px is two lines). 20px a line. */
const linesOf = (t: N): number => String(t.characters ?? '').split('\n').reduce((n, para) => {
  if (t.textAutoResize !== 'HEIGHT') return n + 1;
  // The box is the width the text lays out at: its stored width, or its parent's less padding when it FILLs.
  const box = Math.max(CHAR_W, t.width);
  let lines = 1, run = -CHAR_W;
  for (const word of para.split(' ')) {
    const w = word.length * CHAR_W;
    if (run >= 0 && run + CHAR_W + w > box) { lines++; run = w; } else run += CHAR_W + w;
    if (w > box) { lines += Math.ceil(w / box) - 1; run = w % box || box; }
  }
  return n + lines;
}, 0);
const LINE_H = 20;
/** A text's line: 20px, or, with `familyMetrics` on and an AUTO line height, its font size by its family's factor. */
const lineOf = (t: N): number => {
  if (!familyMetrics) return LINE_H;
  const st = t.textStyleId ? active?.styles.find((x) => x.id === t.textStyleId) : undefined;
  const lh = (st ? st.lineHeight : (t as { lineHeight?: unknown }).lineHeight) as { unit?: string } | undefined;
  if (lh?.unit !== 'AUTO') return LINE_H;
  return Math.round(Number(st?.fontSize ?? (t as { fontSize?: unknown }).fontSize ?? 16) * (familyMetrics.autoLine[familyOf(t)] ?? 1.2));
};
const padY = (n: N): number => padOf(n, 'paddingTop') + padOf(n, 'paddingBottom');
/** Out of an auto-layout frame's flow: an ABSOLUTE child takes no part in what the frame hugs. */
const inFlow = (k: N): boolean => k.layoutPositioning !== 'ABSOLUTE';
/**
 * A ROW THAT WRAPS (`layoutWrap: 'WRAP'`, a HORIZONTAL frame of a fixed width), as the host lays it out: its in-flow
 * children left to right, `itemSpacing` apart, and a child that would pass the right padding starts the next row at the
 * left padding (the first in a row always stays, however wide). Each row is as tall as its tallest child; the rows sit
 * `counterAxisSpacing` apart (the host's `itemSpacing` where it is unset). The shim's own rule, for #2856.
 */
const wrapRows = (n: N): { kids: N[]; at: Map<N, number>; h: number }[] => {
  const inner = n.w - padX(n), gap = Number(n.itemSpacing ?? 0);
  const rows: { kids: N[]; at: Map<N, number>; h: number; run: number }[] = [];
  for (const k of n.children.filter((c) => c.visible !== false && inFlow(c))) {
    const r = rows[rows.length - 1];
    if (!r || r.run + gap + k.width > inner) rows.push({ kids: [k], at: new Map([[k, 0]]), h: k.height, run: k.width });
    else { r.at.set(k, r.run + gap); r.kids.push(k); r.h = Math.max(r.h, k.height); r.run += gap + k.width; }
  }
  return rows;
};
/** THE LAYOUT EPOCH: bumped by every write to every node (each `N` is a proxy that counts its writes), so a grid's
 *  tracks are computed once per state of the file rather than once per read. A 124-row table's fingerprint reads
 *  1,750 cell widths, each a column of 125 cells: uncached, the suite ran ~8× slower. The proxy cannot see a write
 *  inside a nested object; the only layout-bearing ones are a node's `children` (bumped by hand in `appendChild`)
 *  and a grid track's `type` written in place, which the plugin does only where assigning the whole array throws,
 *  and the shim's assignment never throws. */
let epoch = 0;
/** A REMOVED NODE IS INVALID (#1795, the host's behavior #1791 and #1794 met): after `remove()`, reading any property
 *  but `id` and `removed` throws, as Figma's "in get_name: … does not exist" does, and so does a second `remove()`.
 *  Mirrored here, not imported from #1794's removal shim, which is not on this branch. */
const REMOVED_READABLE = new Set<PropertyKey>(['id', 'removed', '_removed', 'constructor']);
/** Installed on a node's own handler by `remove()`, and only then (#6153). A read is most of what a run asks of a node, and
 *  a `get` trap on every node made it the slowest thing in this suite; a proxy with no `get` trap reads its target. */
const REFUSE_READ: NonNullable<ProxyHandler<object>['get']> = (t, k, r) => {
  if (!REMOVED_READABLE.has(k) && typeof k === 'string') throw new Error(`in get_${k}: The node (${(t as { id?: string }).id}) does not exist`);
  return Reflect.get(t, k, r);
};
const BUMP: ProxyHandler<object> = {
  set: (t, k, v, r) => { epoch++; return Reflect.set(t, k, v, r); },
  defineProperty: (t, k, d) => { epoch++; return Reflect.defineProperty(t, k, d); },
  deleteProperty: (t, k) => { epoch++; return Reflect.deleteProperty(t, k); },
};
/** Each node's own handler, so one node's removal says nothing about another's. */
const handlerOf = new WeakMap<object, ProxyHandler<object>>();
/** The host refuses a position that is not a finite number, in its own words (#5136, the owner's Update file run). */
const finiteOrRefuse = (axis: 'x' | 'y', v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`in set_${axis}: Property "${axis}" failed validation: Expected number, received ${typeof v === 'number' ? String(v) : typeof v}`);
  return v;
};
class N {
  id = `node:${nextId++}`;
  name = '';
  children: N[] = [];
  parent: N | null = null;
  /** The stored width — what `resize` sets. `width` reads it unless the node's sizing computes one. */
  w = 0;
  /** `layoutSizingHorizontal`, behind a setter that refuses what the host refuses. */
  lsh?: string;
  /** The stored height — what `resize` sets. `height` reads it unless the node's layout computes one. */
  h = 0;
  private _x = 0;
  // An ABSOLUTE child constrained MAX keeps its distance to its parent's right edge however the parent's width is
  // reached (a hug from a bound padding included); `_anchor` is where it sat, and how wide its parent was, when its
  // constraints were set in the component.
  get x(): number {
    const a = this._anchor as { pw: number; x: number; w: number } | undefined;
    if (a && this.parent && this.layoutPositioning === 'ABSOLUTE' && this._constraints?.horizontal === 'MAX') return this.parent.width - (a.pw - a.x);
    // AN IN-FLOW CHILD OF AN AUTO LAYOUT sits where the layout puts it, as the host reads it back: its parent's left
    // padding, and in a row every in-flow child before it and the spacing after each (children aligned to the start).
    const p = this.parent;
    if (p && isAuto(p) && inFlow(this)) {
      if (p.layoutMode === 'VERTICAL') return padOf(p, 'paddingLeft');
      if (p.layoutWrap === 'WRAP') return padOf(p, 'paddingLeft') + (wrapRows(p).find((r) => r.kids.includes(this))?.at.get(this) ?? 0);
      const before = p.children.slice(0, p.children.indexOf(this)).filter((k) => k.visible !== false && inFlow(k));
      return padOf(p, 'paddingLeft') + before.reduce((sum, k) => sum + k.width + Number(p.itemSpacing ?? 0), 0);
    }
    return this._x;
  }
  set x(v: number) { if (refuseMove && insideInstance(this)) throw new Error('cannot move a layer inside an instance'); this._x = finiteOrRefuse('x', v); }
  private _y = 0;
  get y(): number { return this._y; }
  set y(v: number) { this._y = finiteOrRefuse('y', v); }
  private _constraints?: { horizontal: string; vertical: string };
  get constraints(): { horizontal: string; vertical: string } | undefined { return this._constraints; }
  set constraints(v: { horizontal: string; vertical: string } | undefined) {
    if (refuseConstraints && insideInstance(this)) throw new Error('cannot override constraints inside an instance');
    this._constraints = v ? { ...v } : v;
    if (v && this.parent && this.layoutPositioning === 'ABSOLUTE') this._anchor = { pw: this.parent.width, x: this._x, w: this.w };
  }
  fills: unknown = [];
  strokes: unknown = [];
  characters?: string;
  fontName?: unknown;
  /** A mixed-font text node's segments, as `getStyledTextSegments(['fontName'])` returns them. A segment may list the
   *  overrides applied over its text style (`textStyleOverrides`, #4482): a semantic bold or italic keeps the style. */
  segments?: { fontName: unknown; textStyleOverrides?: string[]; start?: number; end?: number }[];
  visible = true;
  mainComponent: N | null = null;
  componentProperties?: Record<string, { type: string; value: unknown }>;
  explicitVariableModes: Record<string, string> = {};
  pluginData: Record<string, string> = {};
  gridRow?: number;
  gridCol?: number;
  gridColumnSizes: { type: string; value?: number }[] = [];
  gridRowSizes: { type: string; value?: number }[] = [];
  private _cols = 0;
  private _rows = 0;
  [k: string]: unknown;
  constructor(public type: string) {
    const handler = { ...BUMP };
    const node = new Proxy(this, handler) as N;
    handlerOf.set(node, handler);
    return node;
  }
  // THE LAYOUT MODEL. A WIDTH_AND_HEIGHT text is its words' width; a FILL child in a grid is its column's track, in
  // an auto-layout frame the frame's width less its padding; a hugging auto-layout frame is its padding plus its
  // in-flow children (summed across a row, the widest down a column); a hugging grid is its tracks; anything else
  // is its stored width.
  get width(): number {
    const a = this._anchor as { pw: number; x: number; w: number } | undefined;
    if (a && this.parent && this.layoutPositioning === 'ABSOLUTE' && this._constraints?.horizontal === 'STRETCH') return a.w + this.parent.width - a.pw;
    if (this.type === 'TEXT' && this.textAutoResize === 'WIDTH_AND_HEIGHT') return naturalOf(this);
    const p = this.parent;
    if (this.lsh === 'FILL' && p) {
      if (p.layoutMode === 'GRID' && this.gridCol !== undefined) return Math.max(trackW(p, this.gridCol), Number(this.minWidth ?? 0));
      if (isAuto(p)) return p.width - padX(p);
    }
    if (this.layoutMode === 'GRID' && this.lsh === 'HUG') return hugGridW(this);
    if (this.hugsW() && isAuto(this)) return this.emptyRow() ? Math.max(Number(this._floor ?? 0), Number(this._held ?? this.w), padX(this)) : contentW(this);
    return this.w;
  }
  private hugsW(): boolean {
    return this.lsh === 'HUG' || (this.lsh === undefined && ((this.layoutMode === 'HORIZONTAL' && this.primaryAxisSizingMode === 'AUTO') || (this.layoutMode === 'VERTICAL' && this.counterAxisSizingMode === 'AUTO')));
  }
  /**
   * A HUGGING ROW WITH NOTHING IN FLOW, the spacing specimen's frame, as measured live on the owner's cells (live QA of
   * 0.210.0, 2026-09-30). Its width is the widest of three things:
   *   • `_floor`, the main component's own width when the instance was made: a layer inside an instance never hugs
   *     narrower than its main (an 8px rest width left every value of 8 or less at 8);
   *   • `_held`, the width it holds: a padding that decreases, or a padding of 0, leaves it where it was, and only
   *     setting HUG from another sizing sets it again (to its padding, or, with no padding, to its last width);
   *   • its padding, which it grows to as soon as that is wider.
   */
  private emptyRow(): boolean { return this.layoutMode === 'HORIZONTAL' && !this.children.some(inFlow); }
  set width(v: number) { this.w = v; }
  // Heights: a text is its lines; a FILL child in a grid is its row's track; a hugging grid is its row tracks; an
  // auto-layout frame that hugs vertically is its padding plus its children (summed down a column, the tallest
  // across a row).
  get height(): number {
    if (this.type === 'TEXT') return linesOf(this) * lineOf(this);
    const lsv = this.layoutSizingVertical as string | undefined;
    const p = this.parent;
    if (lsv === 'FILL' && p?.layoutMode === 'GRID' && this.gridRow !== undefined) return Math.max(trackH(p, this.gridRow), Number(this.minHeight ?? 0));
    if (this.layoutMode === 'GRID') return lsv === 'FIXED' ? this.h : hugGridH(this);
    const hug = lsv === 'HUG' || (lsv === undefined && ((this.layoutMode === 'VERTICAL' && this.primaryAxisSizingMode === 'AUTO') || (this.layoutMode === 'HORIZONTAL' && this.counterAxisSizingMode === 'AUTO')));
    if (hug && isAuto(this)) return contentH(this);
    return this.h;
  }
  set height(v: number) { this.h = v; }
  get layoutSizingHorizontal(): string | undefined { return this.lsh; }
  set layoutSizingHorizontal(v: string | undefined) {
    if (v === 'HUG' && this.type !== 'TEXT' && !isAuto(this) && this.layoutMode !== 'GRID') throw new Error('HUG needs an auto-layout frame');
    if (v === 'FILL' && !(isAuto(this.parent) || this.parent?.layoutMode === 'GRID')) throw new Error('FILL needs an auto-layout or grid parent');
    if (this.type === 'TEXT' && v === 'HUG') this.textAutoResize = 'WIDTH_AND_HEIGHT';
    // FIXED keeps the width it has now, as the host does.
    if (v === 'FIXED' && this.type !== 'TEXT' && this.lsh !== 'FIXED') this.w = this.width;
    // HUG SET FROM ANOTHER SIZING re-reads an empty row: its padding, or with none, its last width. Set again while it
    // already hugs, it changes nothing (the live QA of 0.210.0: rebound from 24 to 2, HUG again stayed 24).
    if (v === 'HUG' && isAuto(this) && this.emptyRow() && !this.hugsW()) { const cur = this.width, p = padX(this); this._held = p > 0 ? p : cur; }
    this.lsh = v;
  }
  get gridColumnCount(): number { return this._cols; }
  // The host refuses to drop a track a child still occupies.
  set gridColumnCount(n: number) { if (this.children.some((k) => (k.gridCol ?? -1) >= n)) throw new Error('cannot remove an occupied column'); this._cols = n; this.gridColumnSizes = Array.from({ length: n }, () => ({ type: 'FLEX' })); }
  get gridRowCount(): number { return this._rows; }
  set gridRowCount(n: number) { if (this.children.some((k) => (k.gridRow ?? -1) >= n)) throw new Error('cannot remove an occupied row'); this._rows = n; this.gridRowSizes = Array.from({ length: n }, () => ({ type: 'FLEX' })); }
  /** A grid's cells by column and by row — the shim's own index, so a track reads its cells without a scan of the
   *  whole grid (a 124-row table holds 1,750). Kept by `appendChildAt` and `detach`, the only ways a cell moves. */
  byCol = new Map<number, Set<N>>();
  byRow = new Map<number, Set<N>>();
  private detach(): void {
    const p = this.parent;
    if (!p) return;
    p.children = p.children.filter((x) => x !== this);
    if (this.gridCol !== undefined) p.byCol.get(this.gridCol)?.delete(this);
    if (this.gridRow !== undefined) p.byRow.get(this.gridRow)?.delete(this);
    this.parent = null;
  }
  appendChild(c: N): void {
    c.detach();
    c.parent = this;
    this.children.push(c);
    epoch++;
  }
  /** As the host's: at `i` among the children (an auto layout's order), taken from wherever it was (Q412 A). */
  insertChild(i: number, c: N): void {
    c.detach();
    c.parent = this;
    this.children.splice(Math.max(0, Math.min(i, this.children.length)), 0, c);
    epoch++;
  }
  /** THE HOST'S GRID BOUNDS (#4814): a cell past the last column or row, or before the first, is refused, in the host's
   *  own words, measured on a real file (the #4799 Mac check, RESULT 118): "appendChildAt: Column index 5 or row index 1
   *  out of bounds for grid with 5 columns and 36 rows". The animation table appended one column past its grid there,
   *  and no shim section drew that table, so nothing here caught it. */
  outOfBounds(call: string, r: number, col: number): Error | null {
    return r < 0 || col < 0 || r >= this._rows || col >= this._cols
      ? new Error(`${call}: Column index ${col} or row index ${r} out of bounds for grid with ${this._cols} columns and ${this._rows} rows`) : null;
  }
  appendChildAt(c: N, r: number, col: number): void {
    if (this.layoutMode !== 'GRID') throw new Error('appendChildAt on a non-grid');
    const off = this.outOfBounds('appendChildAt', r, col);
    if (off) throw off;
    if ([...(this.byRow.get(r) ?? [])].some((k) => k.gridCol === col)) throw new Error(`grid cell ${r},${col} occupied`);
    this.appendChild(c);
    c.gridRow = r; c.gridCol = col;
    if (!this.byCol.has(col)) this.byCol.set(col, new Set());
    if (!this.byRow.has(r)) this.byRow.set(r, new Set());
    this.byCol.get(col)!.add(c);
    this.byRow.get(r)!.add(c);
  }
  /** A grid child's cell, as the host reads it (#2801): the row and column it is anchored at. */
  get gridRowAnchorIndex(): number { return this.gridRow ?? 0; }
  get gridColumnAnchorIndex(): number { return this.gridCol ?? 0; }
  /** Move a grid child to another cell, refused where the host refuses it: out of bounds or occupied. */
  setGridChildPosition(r: number, col: number): void {
    const p = this.parent;
    if (!p || p.layoutMode !== 'GRID') throw new Error('setGridChildPosition outside a grid');
    const off = p.outOfBounds('setGridChildPosition', r, col);
    if (off) throw off;
    if ([...(p.byRow.get(r) ?? [])].some((k) => k !== this && k.gridCol === col)) throw new Error(`grid cell ${r},${col} occupied`);
    if (this.gridCol !== undefined) p.byCol.get(this.gridCol)?.delete(this);
    if (this.gridRow !== undefined) p.byRow.get(this.gridRow)?.delete(this);
    this.gridRow = r; this.gridCol = col;
    if (!p.byCol.has(col)) p.byCol.set(col, new Set());
    if (!p.byRow.has(r)) p.byRow.set(r, new Set());
    p.byCol.get(col)!.add(this); p.byRow.get(r)!.add(this);
    epoch++;
  }
  /** An instance let go of its component is a frame with the same layers (#4488: a stage, and an example on it). */
  detachInstance(): N { if (this.type !== 'INSTANCE') throw new Error('in detachInstance: not an instance'); this.type = 'FRAME'; this.mainComponent = null; return this; }
  _removed = false;
  get removed(): boolean { return this._removed; }
  // A REMOVED NODE TAKES ITS SUBTREE WITH IT (#2704): the host invalidates every descendant too, an instance's
  // sublayers included ("in getPluginData: The node (instance sublayer or table cell) with id "I180:15550;1:689" does
  // not exist", live on a full rerun at engine 0.237.0). A list of nodes gathered before the remove still holds them.
  remove(): void {
    if (this._removed) throw new Error(`in remove: The node (${this.id}) does not exist`);
    this.detach();
    const gone = [this, ...this.findAll(() => true)];
    for (const n of gone) { n._removed = true; handlerOf.get(n)!.get = REFUSE_READ; }
  }
  // THE HOST'S QUIRK (live, 2026-09-28, and measured in the plugin runtime 2026-09-29 on the owner's run of 0.205.0):
  // a width written to ANY layer inside an INSTANCE is silently dropped, no throw: the owner's 29px label stayed 29px
  // under resize(296, h), and every spacing specimen stayed 8px. Its height still moves. A frame that hugs or fills is
  // FIXED once resized, on both axes, as a designer's drag leaves it.
  resize(w: number, h: number): void {
    if (refuseResize?.(this)) throw new Error(`cannot resize ${this.name}`);
    if (ignoreResize?.(this)) return;
    let inInstance = false;
    for (let p = this.parent; p; p = p.parent) if (p.type === 'INSTANCE') { inInstance = true; break; }
    // CONSTRAINTS: a frame without auto layout carries its children by theirs when resized — MAX keeps the distance
    // to the right edge, STRETCH keeps both, CENTER splits the change; MIN (and none) stays put.
    if (this.type !== 'TEXT' && !isAuto(this) && this.layoutMode !== 'GRID') {
      const dx = w - this.w;
      for (const k of this.children) {
        const hz = k.constraints?.horizontal;
        if (hz === 'MAX') k._x += dx;
        else if (hz === 'CENTER') k._x += dx / 2;
        else if (hz === 'STRETCH') k.w += dx;
      }
    }
    if (!inInstance) this.w = w;
    this.h = h;
    if (this.type !== 'TEXT') {
      if (this.lsh === 'HUG' || this.lsh === 'FILL') this.lsh = 'FIXED';
      if (this.layoutSizingVertical === 'HUG' || this.layoutSizingVertical === 'FILL') this.layoutSizingVertical = 'FIXED';
    }
  }
  findAll(pred: (n: N) => boolean): N[] {
    const out: N[] = [];
    const walk = (n: N) => { for (const c of n.children) { if (pred(c)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
  findOne(pred: (n: N) => boolean): N | null { return this.findAll(pred)[0] ?? null; }
  findAllWithCriteria(c: { types: string[] }): N[] { return this.findAll((n) => c.types.includes(n.type)); }
  getStyledTextSegments(): { fontName: unknown }[] { return this.segments ?? [{ fontName: this.fontName }]; }
  // #4154: Figma keeps private plugin data per plugin id and shared data per namespace. `pluginData` is the shared data
  // under `prism3`, where the marks live; `own` is the private data, one map per plugin id, and `N.plugin` the one running.
  static plugin = 'prism3-theming-plugin';
  own: Record<string, Record<string, string>> = {};
  setSharedPluginData(ns: string, k: string, v: string): void { if (ns !== 'prism3') throw new Error(`a mark under the namespace ${ns}`); this.pluginData[k] = v; }
  getSharedPluginData(ns: string, k: string): string { return ns === 'prism3' ? this.pluginData[k] ?? '' : ''; }
  setPluginData(k: string, v: string): void { (this.own[N.plugin] ??= {})[k] = v; }
  getPluginData(k: string): string { return this.own[N.plugin]?.[k] ?? ''; }
  setExplicitVariableModeForCollection(collection: unknown, modeId: string): void {
    // Under dynamic-page the collection OBJECT is required — an id string throws in the host.
    if (!collection || typeof collection !== 'object' || typeof (collection as { id?: unknown }).id !== 'string') throw new Error('collection object required');
    this.explicitVariableModes[(collection as { id: string }).id] = modeId;
  }
  /** Phase 2: a node property bound to a variable, recorded as the host's `boundVariables` reads it. A shim-wide switch
   *  makes the host refuse, as it does for a text field whose font is not loaded. */
  boundVariables: Record<string, { type: string; id: string }> = {};
  setBoundVariable(field: string, v: { id: string } | null): void {
    if (refuseBinding) throw new Error(`cannot bind ${field}`);
    const w = active;
    if (w && v && this.type === 'TEXT' && FONT_BOUND.has(field)) {
      if (!w.fonts.has(fontId(this.fontName))) throw new Error(`unloaded font ${fontId(this.fontName)}`);
      const cur = this.fontName as { family: string; style: string };
      const value = valueAt(w, this, v as ShimVar);
      const next = field === 'fontFamily' ? { family: String(value), style: cur.style }
        : field === 'fontWeight' ? { family: cur.family, style: SHIM_WEIGHT_STYLE[Math.round(Number(value) / 100) * 100] ?? 'Regular' } : null;
      if (next && !w.fonts.has(fontId(next))) throw new Error(`unloaded font ${fontId(next)}`);
      if (next) this.fontName = next;
    }
    // A bound WIDTH on a layer inside an instance is dropped too, silently, as a written one is.
    if (v && field === 'width' && insideInstance(this)) return;
    if (v && /^padding/.test(field) && ignorePadding?.(this)) return;
    const firstPad = /^padding/.test(field) && !Object.keys(this.boundVariables).some((k) => /^padding/.test(k));
    // An empty row holds the width it has now: a padding bound smaller does not shrink it (live QA of 0.210.0).
    if (v && /^padding/.test(field) && isAuto(this) && this.emptyRow() && this.hugsW()) this._held = this.width;
    if (v) this.boundVariables[field] = { type: 'VARIABLE_ALIAS', id: v.id };
    // THE FREEZE (measured live, 2026-09-29): after its first padding bind a hugging frame can freeze at FIXED at the
    // width that bind gave it, and then no longer follows its variable until HUG is set again.
    if (v && firstPad && this.lsh === 'HUG' && isAuto(this)) { const w0 = this.width; this.lsh = 'FIXED'; this.w = w0; }
  }
  /** #2353 batch 2a: an effect or a fill style applied, as the host does under dynamic-page: the node takes the style's id
   *  and its layers or paints. A style the file does not hold throws. */
  effectStyleId = '';
  fillStyleId = '';
  async setEffectStyleIdAsync(id: string): Promise<void> {
    const st = active?.effectStyles.find((x) => x.id === id);
    if (refuseStyle || !st) throw new Error(`cannot apply effect style ${id}`);
    this.effectStyleId = id;
    this.effects = st.effects.map((e) => ({ ...e }));
  }
  async setFillStyleIdAsync(id: string): Promise<void> {
    const st = active?.paintStyles.find((x) => x.id === id);
    if (refuseStyle || !st) throw new Error(`cannot apply paint style ${id}`);
    this.fillStyleId = id;
    this.fills = st.paints.map((x) => ({ ...x }));
  }
  /** #4814: an animation style applied, as the host's `applyAnimationStyle`: the node takes the style's id. A style the
   *  file does not hold throws. */
  animationStyleId = '';
  applyAnimationStyle(id: string, data?: { type: string }): string {
    const st = active?.animationStyles.find((x) => x.id === id);
    if (refuseStyle || !st || data?.type !== 'CUSTOM') throw new Error(`cannot apply animation style ${id}`);
    this.animationStyleId = id;
    return id;
  }
  textStyleId = '';
  async setTextStyleIdAsync(id: string): Promise<void> {
    const st = active?.styles.find((x) => x.id === id);
    if (active && st && !active.fonts.has(fontId(st.fontName))) throw new Error(`unloaded font ${fontId(st.fontName)}`);
    this.textStyleId = id;
    if (st) this.fontName = { ...st.fontName };
  }
  setProperties(p: Record<string, unknown>): void {
    for (const [k, v] of Object.entries(p)) if (this.componentProperties?.[k]) this.componentProperties[k].value = v;
    // #4488: a layer that refers to a property takes its value, as the Docs parts' words do.
    for (const n of this.findAll((x) => !!x.componentPropertyReferences)) {
      const ref = n.componentPropertyReferences as { characters?: string; visible?: string };
      if (ref.characters && ref.characters in p) n.characters = String(p[ref.characters]);
      if (ref.visible && ref.visible in p) n.visible = p[ref.visible] as boolean;
    }
  }
  /** #4488: a property added to a component or a set, which every instance made after it lists. */
  addComponentProperty(name: string, type: string, value: unknown): string {
    const id = `${name}#${nextId++}:0`;
    this.componentProperties = { ...this.componentProperties, [id]: { type, value } };
    return id;
  }
  createInstance(): N {
    const clone = (n: N): N => {
      const c = new N(n === this ? 'INSTANCE' : n.type);
      for (const k of ['name', 'w', 'lsh', 'h', 'layoutSizingVertical', 'x', 'y', 'fills', 'strokes', 'characters', 'fontName', 'segments', 'visible', 'layoutMode',
        'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'itemSpacing', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'textAutoResize', 'textTruncation',
        'layoutPositioning', 'constraints', '_anchor', 'clipsContent', 'cornerRadius', 'topLeftRadius', 'componentPropertyReferences', 'textStyleId']) (c as Record<string, unknown>)[k] = (n as Record<string, unknown>)[k];
      // An instance's layer never hugs narrower than its main's width (live QA of 0.210.0).
      if (n !== this) c._floor = n.width;
      if (n !== this) c.explicitVariableModes = { ...n.explicitVariableModes };
      for (const k of n.children) c.appendChild(clone(k));
      return c;
    };
    const inst = clone(this);
    inst.mainComponent = this;
    const props = this.parent?.componentProperties ?? this.componentProperties;
    if (props) inst.componentProperties = JSON.parse(JSON.stringify(props));
    return inst;
  }
}

// ── The shim's grid model (the owner's, measured live on "↳ Style Guide Examples", 2026-09-29) ─────────────────
// A HUG track is as wide as its widest cell's CONTENT: a FILL cell counts what it would hug, any other its own width.
// A FILL cell then takes the whole track. A hugging grid is its tracks and gaps. A grid a designer dragged wider
// (FIXED) leaves its HUG tracks at their content: the typings define HUG as CSS `fit-content(100%)`, which does not
// grow past its content. Whether the host shares the extra out at all is a live-check (docs/45 §7), so section 12
// asserts only what holds either way: a FILL cell is as wide as its track.
/** A node's width as it hugs its content, whatever its own sizing says. */
const contentW = (n: N): number => {
  if (n.type === 'TEXT') return n.textAutoResize === 'WIDTH_AND_HEIGHT' ? naturalOf(n) : n.w;
  if (n.layoutMode === 'GRID') return hugGridW(n);
  // A FILL child without auto layout has no content to hug: it offers a HUG track its floor, `minWidth`, and nothing
  // more (the host's answer is a live-check, docs/45 §7). So a palette swatch that FILLs its cell without a floor
  // collapses its column to its header's text.
  if (!isAuto(n)) return n.lsh === 'FILL' ? Number(n.minWidth ?? 0) : n.w;
  const ws = n.children.filter((k) => k.visible !== false && k.lsh !== 'FILL' && inFlow(k)).map((k) => k.width);
  const inner = n.layoutMode === 'HORIZONTAL' ? ws.reduce((a, b) => a + b, 0) + Number(n.itemSpacing ?? 0) * Math.max(0, ws.length - 1) : Math.max(0, ...ws);
  return padX(n) + inner;
};
const contentH = (n: N): number => {
  if (n.type === 'TEXT') return linesOf(n) * lineOf(n);
  if (n.layoutMode === 'GRID') return hugGridH(n);
  if (!isAuto(n)) return n.layoutSizingVertical === 'FILL' ? Number(n.minHeight ?? 0) : n.h;
  if (n.layoutMode === 'HORIZONTAL' && n.layoutWrap === 'WRAP') {
    const rows = wrapRows(n);
    return padY(n) + rows.reduce((a, r) => a + r.h, 0) + Number(n.counterAxisSpacing ?? n.itemSpacing ?? 0) * Math.max(0, rows.length - 1);
  }
  const hs = n.children.filter((k) => k.visible !== false && inFlow(k)).map((k) => k.height);
  return padY(n) + (n.layoutMode === 'VERTICAL' ? hs.reduce((a, b) => a + b, 0) + Number(n.itemSpacing ?? 0) * Math.max(0, hs.length - 1) : Math.max(0, ...hs));
};
/** A track's size: FIXED is its value, HUG (or FLEX) its widest cell. */
const baseTrack = (g: N, axis: 'col' | 'row', i: number): number => {
  const s = (axis === 'col' ? g.gridColumnSizes : g.gridRowSizes)[i];
  if (s?.type === 'FIXED') return Number(s.value);
  const cells = [...((axis === 'col' ? g.byCol : g.byRow).get(i) ?? [])].filter((k) => k.visible !== false);
  return Math.max(0, ...cells.map((k) => (axis === 'col' ? (k.lsh === 'FILL' ? contentW(k) : k.width) : (k.layoutSizingVertical === 'FILL' ? contentH(k) : k.height))));
};
const tracks = (g: N, axis: 'col' | 'row'): number[] => {
  const sizes = axis === 'col' ? g.gridColumnSizes : g.gridRowSizes;
  return sizes.map((_, i) => baseTrack(g, axis, i));
};
/** A grid's tracks for the current epoch: computed on the first read after any write, then reused. */
const trackMemo = new WeakMap<N, { e: number; col?: number[]; row?: number[] }>();
const axisOf = (g: N, a: 'col' | 'row'): number[] => {
  let m = trackMemo.get(g);
  if (!m || m.e !== epoch) { m = { e: epoch }; trackMemo.set(g, m); }
  return (m[a] ??= tracks(g, a));
};
const trackW = (g: N, c: number): number => axisOf(g, 'col')[c] ?? 0;
const trackH = (g: N, r: number): number => axisOf(g, 'row')[r] ?? 0;
const hugGridW = (g: N): number => axisOf(g, 'col').reduce((a, b) => a + b, 0) + Number(g.gridColumnGap ?? 0) * Math.max(0, g.gridColumnSizes.length - 1);
const hugGridH = (g: N): number => axisOf(g, 'row').reduce((a, b) => a + b, 0) + Number(g.gridRowGap ?? 0) * Math.max(0, g.gridRowSizes.length - 1);

const page = (name: string): N => { const p = new N('PAGE'); p.name = name; return p; };



/** The `_Section-header` set the page header reads: Size members with Title/Description text. Set up file builds XL,
 *  Large, Medium and Small; a group's title takes Large (#2801). `sizes` drops one, as the owner's hand-made set has. */
const headerSet = (name = '_Section-header', sizes: readonly string[] = ['XL', 'Large', 'Medium']): N => {
  const set = new N('COMPONENT_SET');
  set.name = name;
  set.componentProperties = { 'Description#1:0': { type: 'BOOLEAN', value: true } };
  for (const size of sizes) {
    const m = new N('COMPONENT');
    m.name = `Size=${size}`;
    // The owner's header component is page-wide: 2,517px, FIXED (live, 2026-09-29).
    m.lsh = 'FIXED'; m.w = 2517;
    const box = new N('FRAME'); box.name = 'Text';
    for (const [tn, tx] of [['Title', 'Section header'], ['Description', 'Descriptive Text']]) {
      const t = new N('TEXT'); t.name = tn; t.characters = tx; t.fontName = { family: 'Inter', style: tn === 'Title' ? 'Bold' : 'Regular' }; box.appendChild(t);
    }
    m.appendChild(box);
    set.appendChild(m);
  }
  return set;
};

interface Shim { api: StyleGuideApi; pages: N[]; vars: ShimVar[]; cols: ShimCol[]; fontFails: Set<string>; styles: ShimStyle[]; world: World; effectStyles: ShimEffectStyle[]; paintStyles: ShimPaintStyle[]; gridStyles: ShimGridStyle[]; animationStyles: ShimAnimationStyle[] }
/** A local custom animation style, as `getLocalCustomAnimationStylesAsync` returns one (#4814). Each entry carries a
 *  `styleId`, its `name` and its `props`. Read back off a style on a real host (the JOB 134 Mac probe on #4956), the
 *  `styleId` is a node id that names no kind and doesn't resolve (`CodeComponentId:408:54314`), the name is a localization
 *  key (`motion.preset_name.position`), and `props.type` says the kind (`slide_in`). A fresh add's `styleId` is the
 *  add-time id (`Position`). The not-carried list rides on shared plugin data, as the writer stamps it. Empty unless a
 *  section adds some. */
interface ShimAnimationStyle {
  id: string; name: string; description: string;
  animationEntries: { styleId?: string; name: string; props?: Record<string, unknown> }[];
  getSharedPluginData?(ns: string, key: string): string;
}
/** A local grid style, as `getLocalGridStylesAsync` returns one (#3171). Empty unless a section adds some. */
interface ShimGridStyle { id: string; name: string; description: string; layoutGrids: { pattern: string; alignment?: string; count?: number; gutterSize?: number; offset?: number; color?: { r: number; g: number; b: number; a: number } }[] }
/** A local effect style and a local paint style, as `getLocalEffectStylesAsync` and `getLocalPaintStylesAsync` return them
 *  (#2353 batch 2a). Empty unless a section adds some. */
interface ShimEffectStyle { id: string; name: string; description: string; effects: { type: string; color?: { r: number; g: number; b: number; a: number }; offset?: { x: number; y: number }; radius: number; spread?: number; visible: boolean; blendMode?: string }[] }
interface ShimPaintStyle { id: string; name: string; description: string; paints: { type: string; color?: unknown; gradientStops?: { position: number; color: { r: number; g: number; b: number; a: number }; boundVariables?: { color: { type: string; id: string } } }[]; gradientTransform?: unknown }[] }
interface ShimCol { id: string; name: string; modes: { modeId: string; name: string }[]; defaultModeId: string }
interface ShimVar { id: string; name: string; variableCollectionId: string; resolvedType: string; description: string; valuesByMode: Record<string, unknown>; scopes?: string[] }
/** A local text style as `getLocalTextStylesAsync` returns one (phase 2). */
interface ShimStyle {
  id: string; name: string; description: string; fontName: { family: string; style: string }; fontSize: number;
  lineHeight: { unit: string; value?: number }; letterSpacing: { unit: string; value: number }; paragraphSpacing: number; textDecoration: string;
  boundVariables: Record<string, { type: string; id: string }>;
}

const makeShim = (pages: N[], cols: ShimCol[], vars: ShimVar[], styles: ShimStyle[] = []): Shim => {
  const fontFails = new Set<string>();
  const effectStyles: ShimEffectStyle[] = [];
  const paintStyles: ShimPaintStyle[] = [];
  const gridStyles: ShimGridStyle[] = [];
  const animationStyles: ShimAnimationStyle[] = [];
  const world: World = { fonts: new Set(), loads: [], cols, vars, styles, effectStyles, paintStyles, gridStyles, animationStyles };
  const root = {
    get children() { return pages; },
    findAllWithCriteria: (c: { types: string[] }) => pages.flatMap((p) => p.findAllWithCriteria(c)),
  };
  const api = {
    root,
    loadAllPagesAsync: async () => { active = world; },
    loadFontAsync: async (f: { family: string; style: string }) => {
      if (fontFails.has(`${f.family} ${f.style}`)) throw new Error('no font');
      world.fonts.add(fontId(f));
      world.loads.push(fontId(f));
    },
    // The host adds a new frame to the CURRENT page at once, 100 × 100 at 0, 0 (#2269). A test that names a current page
    // gets that; otherwise a new frame is detached until appended, as before.
    currentPage: null as N | null,
    createFrame(): N {
      const f = new N('FRAME');
      // The host's new frame is white (#2371): a frame the plugin leaves unfilled must clear it, or it stays white.
      f.fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 1, b: 1 } }];
      if (this.currentPage) { f.w = 100; f.h = 100; f.x = 0; f.y = 0; this.currentPage.appendChild(f); }
      return f;
    },
    getLocalTextStylesAsync: async () => styles,
    getLocalEffectStylesAsync: async () => effectStyles,
    getLocalPaintStylesAsync: async () => paintStyles,
    getLocalGridStylesAsync: async () => gridStyles,
    getLocalCustomAnimationStylesAsync: async () => animationStyles,
    createComponent: () => new N('COMPONENT'),
    // The host's default for a new text node: it sizes to its words.
    createText: () => { const t = new N('TEXT'); t.textAutoResize = 'WIDTH_AND_HEIGHT'; return t; },
    combineAsVariants: (nodes: N[], parent: N) => {
      const set = new N('COMPONENT_SET');
      for (const n of nodes) set.appendChild(n);
      parent.appendChild(set);
      set.w = 400; set.height = 400;
      return set;
    },
    variables: {
      getLocalVariableCollectionsAsync: async () => cols,
      getLocalVariablesAsync: async (t?: string) => vars.filter((v) => !t || v.resolvedType === t),
      setBoundVariableForPaint: (paint: object, field: string, v: { id: string }) => ({ ...paint, boundVariables: { [field]: { type: 'VARIABLE_ALIAS', id: v.id } } }),
    },
  };
  return { api: api as unknown as StyleGuideApi, pages, vars, cols, fontFails, styles, world, effectStyles, paintStyles, gridStyles, animationStyles };
};

/** The prism3 variables, as a theme write leaves them: `core` (Default) and `color` (four modes). */
/** `dir` is another brand's committed Figma emission, for the one arm that needs a wash the house brand no longer
 *  emits (#4604, Hover fill None). */
const prism3Variables = (dir = OUT): { cols: ShimCol[]; vars: ShimVar[] } => {
  // The four appearance modes' file: Brand B (#1729), the default theme's custom mode, is left out with its two ramps,
  // so every count below is the four-mode file's. The style guide draws a custom mode's ramps like any other palette.
  const core0 = readJson('core.palette.json', dir);
  const core = { ...core0, variables: core0.variables.filter((v) => !/\/core\/palette\/brand-b-/.test(v.name)) };
  const modes = ['light', 'dark', 'hc-light', 'hc-dark'];
  const byMode = modes.map((m) => readJson(`color.${m}.json`, dir));
  const cols: ShimCol[] = [
    { id: 'VariableCollectionId:core', name: 'core', modes: [{ modeId: 'core:0', name: 'Default' }], defaultModeId: 'core:0' },
    { id: 'VariableCollectionId:color', name: 'color', modes: modes.map((m, i) => ({ modeId: `color:${i}`, name: m })), defaultModeId: 'color:0' },
    // A foreign primitive collection: unpadded steps, stored out of numeric order.
    { id: 'VariableCollectionId:legacy', name: 'legacy', modes: [{ modeId: 'legacy:0', name: 'Value' }], defaultModeId: 'legacy:0' },
  ];
  const vars: ShimVar[] = [];
  const idOf = new Map<string, string>();
  core.variables.forEach((v, i) => { const id = `VariableID:core:${i}`; idOf.set(v.name, id); vars.push({ id, name: v.name, variableCollectionId: cols[0].id, resolvedType: v.resolvedType, description: v.description, valuesByMode: { 'core:0': v.value } }); });
  // Brand B is a brand since #4472, so light and dark alias their `brand` twins: followed here to prism3's own twin, so the
  // file stays the four-mode, one-brand file every count below is for.
  const ownTwins = existsSync(join(dir, 'brand.prism3.json')) ? new Map(readJson('brand.prism3.json', dir).variables.map((t) => [t.name, t] as const)) : new Map<string, never>();
  const throughTwin = (mv: { alias?: { name: string } | null; value: unknown }) => (mv.alias && ownTwins.has(mv.alias.name) ? ownTwins.get(mv.alias.name)! : mv);
  byMode[0].variables.forEach((v, i) => {
    const id = `VariableID:color:${i}`;
    idOf.set(v.name, id);
    const valuesByMode: Record<string, unknown> = {};
    byMode.forEach((file, m) => {
      const mv = throughTwin(file.variables.find((x) => x.name === v.name)!);
      valuesByMode[`color:${m}`] = mv.alias ? { type: 'VARIABLE_ALIAS', id: idOf.get(mv.alias.name) } : mv.value;
    });
    vars.push({ id, name: v.name, variableCollectionId: cols[1].id, resolvedType: v.resolvedType, description: v.description, valuesByMode });
  });
  ['100', '5', '900', '50'].forEach((s, i) => vars.push({ id: `VariableID:legacy:${i}`, name: `legacy/ramp/${s}`, variableCollectionId: cols[2].id, resolvedType: 'COLOR', description: '', valuesByMode: { 'legacy:0': { r: 0.5, g: 0.5, b: 0.5, a: 1 } } }));
  return { cols, vars };
};

const input0 = parseDesignMd(readFileSync(join(here, '../../packages/engine/examples/prism3.design.md'), 'utf8')).input;
// The contract for the same four-mode file: prism3 without Brand B (#1729), its custom mode, palette swap and two ramps.
const { customModes: _bbModes, modePalettes: _bbSwap, modeLevers: _bbLevers, ...input1 } = input0;
// Brand B's own surfaces (its snapshot of light's, #1946) go with it: no mode reads them once it is gone. Its modes are
// `brand-b-light` and `brand-b-dark` since it became a brand (#4472).
const { 'brand-b-light': _bbSurfaces, 'brand-b-dark': _bbSurfacesDark, ...surfaces1 } = (input1.surfaces ?? {}) as Record<string, unknown>;
// And its own subtle-tint overrides (#4604 Q1 A), which name its ramps.
const { 'brand-b-light': _bbOverrides, 'brand-b-dark': _bbOverridesDark, ...overrides1 } = (input1.overrides ?? {}) as Record<string, unknown>;
const input = { ...input1, ...(input1.surfaces ? { surfaces: surfaces1 as typeof input1.surfaces } : {}), ...(input1.overrides ? { overrides: overrides1 as typeof input1.overrides } : {}), brandColors: (input1.brandColors ?? []).filter((c) => !c.name.startsWith('brand-b-')) };
const contract = resolveAllModes(brandTheme(input));

/** The prism3 emission's inverse families, in file order: one table each since #2801 (the owner's change of 2026-10-16),
 *  where they were one Inverse table. */
const SEM_INVERSE = ['Inverse background', 'Inverse foreground', 'Inverse text', 'Inverse border', 'Inverse icon', 'Inverse interactive', 'Inverse disabled', 'Inverse field'];
const PRIM = '↳ Primitive tokens';
const SEM = '↳ Semantic tokens';
const FC = '↳ File Components';

/** The owner's test file: TWO roots in the same collections — `refds/…` written first, then `pds3/…` — as a
 *  copy of the prism3 variables under `refds/`, with new ids and every alias pointed at the refds copy. */
const twoRootVariables = (): { cols: ShimCol[]; vars: ShimVar[] } => {
  const { cols, vars } = prism3Variables();
  const pds = vars.filter((v) => v.name.startsWith('pds3/'));
  const refLegacyId = new Map(pds.map((v) => [v.id, v.id.replace('VariableID:', 'VariableID:ref-legacy-')]));
  const nb = pds.map((v) => ({
    ...v,
    id: refLegacyId.get(v.id)!,
    name: v.name.replace(/^pds3\//, 'refds/'),
    valuesByMode: Object.fromEntries(Object.entries(v.valuesByMode).map(([m, x]) => {
      const a = x as { type?: string; id?: string };
      return [m, a.type === 'VARIABLE_ALIAS' ? { type: 'VARIABLE_ALIAS', id: refLegacyId.get(a.id!) } : x];
    })),
  }));
  return { cols, vars: [...nb, ...vars] };
};

/** PHASE 2's file (#259): the prism3 emission's dimension and font variables and its 68 text styles, as a theme write
 *  leaves them — `core` (dimension + font), `space`, `radius`, `size`, `type-sets` (desktop, mobile), `opacity` — plus
 *  two foreign collections: `density`, a dimension that varies by mode (compact 8/32, comfortable 12/40), and
 *  `metrics`, a size ramp stored out of order (16, 4, 100, 2) with a line height (24) and a letter spacing (−0.5). */
const phase2Variables = (): { cols: ShimCol[]; vars: ShimVar[]; styles: ShimStyle[] } => {
  type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
  const em = (f: string): Em[] => (JSON.parse(readFileSync(join(OUT, f), 'utf8')) as { variables: Em[] }).variables;
  const one = (id: string, name: string): ShimCol => ({ id: `VariableCollectionId:${id}`, name, modes: [{ modeId: `${id}:0`, name: 'Default' }], defaultModeId: `${id}:0` });
  const cols: ShimCol[] = [
    one('core', 'core'), one('space', 'space'), one('radius', 'radius'), one('size', 'size'),
    { id: 'VariableCollectionId:ts', name: 'type-sets', modes: [{ modeId: 'ts:0', name: 'desktop' }, { modeId: 'ts:1', name: 'mobile' }], defaultModeId: 'ts:0' },
    one('opacity', 'opacity'),
    { id: 'VariableCollectionId:density', name: 'density', modes: [{ modeId: 'density:0', name: 'compact' }, { modeId: 'density:1', name: 'comfortable' }], defaultModeId: 'density:0' },
    { id: 'VariableCollectionId:metrics', name: 'metrics', modes: [{ modeId: 'metrics:0', name: 'Default' }], defaultModeId: 'metrics:0' },
  ];
  // Every file's variables, per collection and mode, ids assigned before any alias is read.
  const sources: [string, string[], Em[][]][] = [
    // `core.font.json`: one mode since Brand B became a brand (#4472); its families alias their `brand` twins, followed below.
    ['core', ['core:0'], [[...em('core.dimension.json'), ...em('core.font.json')]]],
    ['space', ['space:0'], [em('space.json')]],
    ['radius', ['radius:0'], [em('radius.json')]],
    ['size', ['size:0'], [em('size.json')]],
    ['ts', ['ts:0', 'ts:1'], [em('type-sets.desktop.json'), em('type-sets.mobile.json')]],
    ['opacity', ['opacity:0'], [em('opacity.json')]],
  ];
  const idOf = new Map<string, string>();
  for (const [c, , files] of sources) files[0].forEach((v, i) => idOf.set(v.name, `VariableID:${c}:${i}`));
  const vars: ShimVar[] = [];
  // A family aliases its `brand` twin (#4472): followed to prism3's own, so this stays the one-brand file.
  const ownTwins = new Map(em('brand.prism3.json').map((t) => [t.name, t] as const));
  for (const [c, modes, files] of sources) files[0].forEach((v, i) => {
    const valuesByMode: Record<string, unknown> = {};
    modes.forEach((m, k) => {
      const found = files[k].find((x) => x.name === v.name)!;
      const mv = found.alias && ownTwins.has(found.alias.name) ? ownTwins.get(found.alias.name)! : found;
      valuesByMode[m] = mv.alias ? { type: 'VARIABLE_ALIAS', id: idOf.get(mv.alias.name) } : mv.value;
    });
    vars.push({ id: idOf.get(v.name)!, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, valuesByMode, scopes: v.scopes });
  });
  const add = (id: string, name: string, col: string, values: Record<string, unknown>, scopes: string[], resolvedType = 'FLOAT'): void => {
    idOf.set(name, id);
    vars.push({ id, name, variableCollectionId: `VariableCollectionId:${col}`, resolvedType, description: '', valuesByMode: values, scopes });
  };
  add('VariableID:density:0', 'density/space/gap', 'density', { 'density:0': 8, 'density:1': 12 }, ['GAP']);
  add('VariableID:density:1', 'density/size/row', 'density', { 'density:0': 32, 'density:1': 40 }, ['WIDTH_HEIGHT']);
  ['16', '4', '100', '2'].forEach((st, i) => add(`VariableID:metrics:${i}`, `metrics/step/${st}`, 'metrics', { 'metrics:0': Number(st) }, ['WIDTH_HEIGHT']));
  add('VariableID:metrics:lh', 'metrics/line-height/body', 'metrics', { 'metrics:0': 24 }, ['LINE_HEIGHT']);
  add('VariableID:metrics:ls', 'metrics/letter-spacing/tight', 'metrics', { 'metrics:0': -0.5 }, ['LETTER_SPACING']);

  // The text styles, as `getLocalTextStylesAsync` returns them: the literal values (a bound one at its default mode's
  // value, as the host stores it) and each bound property's variable.
  type EmProp = { bound?: boolean; variable?: string; value?: unknown };
  const emStyles = (JSON.parse(readFileSync(join(OUT, 'text-styles.json'), 'utf8')) as { styles: { name: string; description: string; properties: Record<string, EmProp> }[] }).styles;
  const literal = (p: EmProp): unknown => {
    if (!p.bound) return p.value;
    const v = vars.find((x) => x.name === p.variable)!;
    const col = cols.find((c) => c.id === v.variableCollectionId)!;
    let raw = v.valuesByMode[col.defaultModeId] as { type?: string; id?: string } | unknown;
    while ((raw as { type?: string })?.type === 'VARIABLE_ALIAS') {
      const t = vars.find((x) => x.id === (raw as { id: string }).id)!;
      raw = Object.values(t.valuesByMode)[0];
    }
    return raw;
  };
  const styles: ShimStyle[] = emStyles.map((st, i) => {
    const p = st.properties;
    const boundVariables: Record<string, { type: string; id: string }> = {};
    for (const [k, v] of Object.entries(p)) if (v.bound) boundVariables[k] = { type: 'VARIABLE_ALIAS', id: idOf.get(v.variable!)! };
    return {
      id: `S:${i}:`, name: st.name, description: st.description,
      fontName: { family: String(literal(p.fontFamily)), style: String(literal(p.fontStyle)) },
      fontSize: Number(literal(p.fontSize)),
      lineHeight: p.lineHeight.value as { unit: string; value: number },
      letterSpacing: p.letterSpacing.value as { unit: string; value: number },
      paragraphSpacing: 0,
      textDecoration: String(p.textDecoration.value),
      boundVariables,
    };
  });
  return { cols, vars, styles };
};

/** A run as the plugin makes one: the parts a color sheet is drawn from (#4488) are found or built on File Components. A run
 *  that names its own `parts` keeps them. */
const runStyleGuide: typeof runAsGiven = (api, contract, options, run) => runAsGiven(api, contract, options, {
  parts: async (want) => { const p = api.root.children.find((x) => x.name === FC); return p ? ensureDocsParts(api as unknown as DocsPartsApi, p as unknown as DocsPartsPage, want) : null; }, ...run,
});

/** Phase 2's file, drawn from: the pages and the header set Set up file builds. */
const phase2File = async (): Promise<Shim & { fc: N; prim: N; sem: N }> => {
  const fc = page(FC), prim = page(PRIM), sem = page(SEM);
  fc.appendChild(headerSet());
  const { cols, vars, styles } = phase2Variables();
  const s = makeShim([page('Cover'), prim, sem, fc], cols, vars, styles);
  return { ...s, fc, prim, sem };
};

const fullFile = async (variables = prism3Variables()): Promise<Shim & { fc: N; prim: N; sem: N }> => {
  const fc = page(FC), prim = page(PRIM), sem = page(SEM);
  fc.appendChild(headerSet());
  const { cols, vars } = variables;
  const s = makeShim([page('Cover'), prim, sem, fc], cols, vars);
  return { ...s, fc, prim, sem };
};

const setsNamed = (pages: N[], name: string): N[] => pages.flatMap((p) => p.findAllWithCriteria({ types: ['COMPONENT_SET'] })).filter((n) => n.name.toLowerCase() === name.toLowerCase());
const tablesOn = (p: N): N[] => p.findAll((n) => n.type === 'FRAME' && !!n.pluginData['prism3-style-guide']);
/** The frames directly on a page: the groups and the loose guides (#2801). Overlap is judged here: inside a group, the
 *  group's own layout places each guide. */
const pageFrames = (p: N): N[] => p.children.filter((n) => n.type === 'FRAME');
/** Every pair of a page's frames whose boxes intersect, read off the drawn frames. */
const pageOverlaps = (p: N): string[] => {
  const b = pageFrames(p).map((n) => ({ n: n.name.replace(/^Style guides? — /, ''), x: Number(n.x), y: Number(n.y), w: n.width, h: n.height }));
  return b.flatMap((a, i) => b.slice(i + 1).filter((c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)
    .map((c) => `${a.n} ${a.x},${a.y} ${a.w}×${a.h} × ${c.n} ${c.x},${c.y} ${c.w}×${c.h}`));
};
/** A group Prism3 drew (#2801), by its title. */
const groupFrame = (p: N, title: string): N | undefined => p.children.find((n) => n.name === `Style guide — ${title}`);
/** A group's guides grid, and a guide's cell in it as `row,col`. */
const guidesOf = (g: N | undefined): N | undefined => g?.findOne((c) => c.pluginData['prism3-style-guide-part'] === 'guides') ?? undefined;
const cellOf = (guide: N | undefined): string => (guide ? `${guide.gridRow},${guide.gridCol}` : 'none');
const tableFrame = (p: N, title: string): N | undefined => tablesOn(p).find((n) => n.name === `Style guide — ${title}`);
/** A sheet's section (#4488): its blocks' rows, each an instance named by its token; and a row's words but its swatch letters. */
const rowsIn = (wrap: N | undefined): N[] => (wrap?.children ?? []).flatMap((b) => b.children.filter((k) => k.type === 'INSTANCE' && k.name.includes('/')));
const wordsOf = (row: N | undefined): string[] => (row?.findAll((k) => k.type === 'TEXT' && k.name !== 'Mark') ?? []).map((k) => String(k.characters));
/** The first swatch of the row whose token ends in `token`: its mark, and the ground it stands on. */
const markOf = (wrap: N | undefined, token: string): { mark?: N; ground?: N } => { const mark = rowsIn(wrap).find((k) => k.name.endsWith(`/${token}`))?.findOne((k) => k.name === 'Mark') ?? undefined; return { mark, ground: mark?.parent ?? undefined }; };
/** A section's block of rows, by its mark. */
const bodyOf = (wrap: N | undefined): N | undefined => wrap?.children.find((c) => c.pluginData['prism3-style-guide-part'] === 'table');
/** A palette's steps as its strip shows them: each name under its swatch, and the swatch. */
const stepsIn = (wrap: N | undefined): { step: string; mark: N }[] => (bodyOf(wrap)?.children ?? []).filter((k) => k.type === 'INSTANCE' && k.mainComponent?.name === '_Docs-strip')
  .flatMap((k) => k.children.filter((c) => c.visible !== false)).map((c) => ({ step: String(c.children[1].characters), mark: c.children[0] }));
/** A stage's shapes, by the caption under each. */
const shapesIn = (wrap: N | undefined): { caption: string; shape: N }[] => (wrap?.findAll((k) => k.pluginData['prism3-style-guide-part'] === 'example') ?? []).map((k) => ({ caption: String(k.children[1].characters), shape: k.children[0] }));
/** The variable a node's paints are bound to: the bound paint among them, wherever it sits. A fill swatch paints its color
 *  over the cell's white since #2336, so its bound paint is the second, on top. */
const boundId = (paints: unknown): string | undefined => (paints as { boundVariables?: { color?: { id: string } } }[] | undefined)?.find((p) => p?.boundVariables?.color)?.boundVariables?.color?.id;
/** Every run here yields with `setImmediate`, a macrotask like the plugin's `setTimeout(0)` without its ~1ms floor:
 *  the suite's ~70 runs yield thousands of times. Section 12 injects its own counting `yieldTo`. */
const fastYield = (): Promise<void> => new Promise<void>((resolve) => { setImmediate(resolve); });
const draw = (api: StyleGuideApi, c: Parameters<typeof runStyleGuide>[1], o: StyleGuideOptions = {}, run: StyleGuideRun = {}): Promise<StyleGuideResult> =>
  runStyleGuide(api, c, o, { yieldTo: fastYield, ...run });

const main = async (): Promise<void> => {
  console.log('1. cell sets on a fresh file');

  console.log('3. the plan');
  const { cols, vars } = prism3Variables();
  const catalog: SgCatalog = { collections: cols, variables: vars };
  const plan = planStyleGuide(catalog, contract);
  const byTitle = (kind: string, title: string): SgTable | undefined => plan.tables.find((t) => t.kind === kind && t.title === title);
  {
    const sem = plan.tables.filter((t) => t.kind === 'semantic');
    ok(JSON.stringify(sem.map((t) => t.title)) === JSON.stringify(['Overview, in use', 'Overview, palette', 'Background', 'Foreground', 'Text', 'Border', 'Icon', 'Interactive', 'Disabled', 'Scrim', 'Glass', 'Veil', 'Field', 'Track', ...SEM_INVERSE, 'Colors in every mode']), '3: color groups by family, in file order, each inverse family its own table (#2801)');
    ok(sem.every((t) => t.page === SEM), '3: semantic tables go on ↳ Semantic tokens');
    const prim = plan.tables.filter((t) => t.kind === 'primitive');
    ok(JSON.stringify(prim.map((t) => t.title)) === JSON.stringify(['Core — base', 'Primary', 'Neutral', 'Accent', 'Success', 'Warning', 'Info', 'Danger', 'Black alpha', 'White alpha', 'Legacy']), '3: primitive tables per palette');
    ok(prim.every((t) => t.page === PRIM), '3: primitive tables go on ↳ Primitive tokens');
    ok(sem.filter((t) => !t.columns && !t.overview).reduce((n, t) => n + t.rows.length, 0) === 278 && prim.filter((t) => t.title !== 'Legacy').reduce((n, t) => n + t.rows.length, 0) === 164, `3: every color variable is a row (${sem.filter((t) => !t.columns && !t.overview).reduce((n, t) => n + t.rows.length, 0)} + ${prim.filter((t) => t.title !== 'Legacy').reduce((n, t) => n + t.rows.length, 0)}) (278 + 164; #6693 removed the tertiary text color and its inverse twin, #5483 added the selected segment's fill and the neutral column's 6 washes, #5637 added the transparent border, #5564 added the caret and its inverse twin, #5196 added the control track, #3049 added foreground.raised, #3346 the 18 selection marks, #4604 Hover fill None dropped the 19 wash variables, #5185 slice E's solid-tint wash added 18 subtle fills, #5185 added the 2 slider halos, #5185 slice B made the 20 subtle inks opt-in)`);
    const text = byTitle('semantic', 'Text')!;
    ok(JSON.stringify(text.modes.map((m) => m.name)) === JSON.stringify(['light', 'dark']), '3: a semantic table shows Light and Dark (#4488)');
    const tp = text.rows.find((r) => r.token === 'primary')!;
    const groundName = (c: { groundId: string | null }): string | undefined => vars.find((v) => v.id === c.groundId)?.name;
    ok(JSON.stringify(tp.cells.map((c) => c.note)) === JSON.stringify(['19.42:1, needs 7', '15.83:1, needs 7']), `3: text.primary on background.primary: 19.42 and 15.83 (${tp.cells.map((c) => c.note).join(' | ')})`);
    ok(tp.cells.every((c) => groundName(c) === 'pds3/color/background/primary'), '3: text.primary stands on background/primary');
    ok(tp.cells[0].from === 'neutral/950', `3: and its step reads by its palette, neutral/950 (${tp.cells[0].from})`);
    ok(tp.cells[0].value === '#0D0D0E' && tp.cells[0].alias === 'pds3/core/palette/neutral/950', '3: text.primary light is #0D0D0E, an alias of neutral/950');
    ok(tp.display === 'text', '3: a text role draws the text swatch');
    const bg = byTitle('semantic', 'Background')!.rows.find((r) => r.token === 'primary')!;
    ok(bg.cells.every((c) => c.contrast === null), '3: background.primary has no contracted ground — its contrast reads "—"');
    ok(bg.cells.every((c) => c.note === 'No contrast rule'), '3: and says it has no contrast rule');
    const scrim = byTitle('semantic', 'Scrim')!.rows[0];
    ok(scrim.cells[0].value === '#000000 · 40%' && scrim.display === 'transparency', '3: a translucent role prints its alpha and draws the checkerboard');
    const iconOnBrand = byTitle('semantic', 'Icon')!.rows.find((r) => r.token === 'on-brand')!;
    // 4.55 on #026DFD since #5185 slice E (7.82 on #1E1EFF).
    ok(iconOnBrand.cells[0].note === '4.55:1, needs 4.5' && groundName(iconOnBrand.cells[0]) === 'pds3/color/foreground/brand', `3: icon.on-brand measures against foreground/brand (${iconOnBrand.cells[0].note})`);
    // A palette-step ground, in another collection: resolved in ITS default mode, not the column's (`groundModeFor`).
    const fgBrand = byTitle('semantic', 'Foreground')!.rows.find((r) => r.token === 'brand')!;
    ok(fgBrand.cells[0].note === '4.02:1, needs 3' && groundName(fgBrand.cells[0]) === 'pds3/core/palette/neutral/050', `3: foreground.brand on neutral/050, light: 4.02:1, 3.75 before #3928 (${fgBrand.cells[0].note})`);
    // An ink-on-wash role: the ink measured over the wash composited on the ground. The house brand emits no wash since
    // #4604 (Hover fill None), so this reads aurora's committed emission and contract, on the default wash.
    {
      const av = prism3Variables(join(here, '../../packages/engine/out/figma/aurora'));
      const aIn = parseDesignMd(readFileSync(join(here, '../../packages/engine/examples/aurora.design.md'), 'utf8')).input;
      const aPlan = planStyleGuide({ collections: av.cols, variables: av.vars }, resolveAllModes(brandTheme(aIn)));
      const hover = aPlan.tables.find((t) => t.kind === 'semantic' && t.title === 'Interactive')?.rows.find((r) => r.token === 'primary/overlay/hover');
      ok(hover?.cells[0].note === '15.42:1, needs 4.5', `3: text/primary over interactive.primary.overlay.hover on background.primary, aurora light: 15.42:1 (${hover?.cells[0].note ?? 'no row'})`);
    }
    const noBrand = planStyleGuide(catalog, null);
    ok(noBrand.tables.every((t) => t.rows.every((r) => r.cells.every((c) => c.contrast === null && (c.note ?? '—') === '—'))) && noBrand.notes.some((n) => n.startsWith('No saved brand')), '3: no saved brand — every contrast "—", said once');
    ok(planStyleGuide(catalog, contract, { types: ['motion'] }).tables.length === 0 && planStyleGuide(catalog, contract, { types: ['motion'] }).notes.includes('motion: not in this phase — this phase draws color, dimension, borderWidth, opacity, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, typography, shadow, gradient, grid, animation, overview'), '3: a later-phase type is named, not drawn');
    ok(planStyleGuide(catalog, contract, { valueFormat: 'rgba' }).tables.find((t) => t.title === 'Scrim')!.rows[0].cells[0].value === 'rgba(0, 0, 0, 0.4)', '3: rgba format');
    // Brand B's two ramps (#1729), left out of the four-mode file above, title as the Studio names the mode: "Brand B
    // primary", never "Brand b primary" (owner decision 2026-11-19 on #4269). The titles are typed here.
    const bbCol: SgCollection = { id: 'VariableCollectionId:bb', name: 'core', modes: [{ modeId: 'bb:0', name: 'Default' }], defaultModeId: 'bb:0' };
    const bbVars: SgVariable[] = readJson('core.palette.json').variables.filter((v) => /\/core\/palette\/(brand-b-(primary|accent)|primary)\//.test(v.name))
      .map((v, i) => ({ id: `VariableID:bb:${i}`, name: v.name, variableCollectionId: bbCol.id, resolvedType: v.resolvedType, description: v.description, valuesByMode: { 'bb:0': v.value } }));
    const bbTitles = planStyleGuide({ collections: [bbCol], variables: bbVars }, null).tables.filter((t) => t.kind === 'primitive').map((t) => t.title);
    ok(JSON.stringify(bbTitles) === JSON.stringify(['Primary', 'Brand B primary', 'Brand B accent']), `3: #1729 Brand B's ramps title "Brand B primary" and "Brand B accent" (${JSON.stringify(bbTitles)})`);
  }
  console.log('4. numeric order');
  {
    ok(JSON.stringify(byTitle('primitive', 'Legacy')!.rows.map((r) => r.token)) === JSON.stringify(['5', '50', '100', '900']), '4: foreign ramp in numeric order');
    ok(JSON.stringify(byTitle('primitive', 'Black alpha')!.rows.map((r) => r.token.split('/').pop())) === JSON.stringify(['5', '10', '20', '30', '40', '50', '60', '70', '80', '90']), '4: black-alpha 5 before 10');
  }
  console.log('5. the executor');
  const f = await fullFile();
  const idOf = (name: string): string => f.vars.find((v) => v.name === name)!.id;
  const first = await draw(f.api, contract);
  {
    ok(tablesOn(f.sem).length === 23 && tablesOn(f.prim).length === 11, '5: 23 semantic and 11 primitive tables');
    ok(first.tables.every((t) => t.status === 'created'), '5: every table created on a first run');
    // A SEMANTIC TABLE IS A SECTION OF A SHEET (#4488): a row an instance of the Docs row, its words and its two swatches.
    const colorId = 'VariableCollectionId:color', secText = tableFrame(f.sem, 'Text');
    ok(JSON.stringify(pageFrames(f.sem).sort((a, b) => a.x - b.x).map((n) => n.name)) === JSON.stringify(['How to read these', 'Style guide — Overview', 'Style guide — Color', 'Style guide — Interactive color', 'Style guide — Inverse color', 'Style guide — Overlays', 'Style guide — Modes']), `5: the semantic colors are five sheets after the Overview, side by side, after the card (${pageFrames(f.sem).map((n) => n.name).join(', ')})`);
    ok(rowsIn(secText).length === 17 && JSON.stringify(wordsOf(rowsIn(secText)[0])) === JSON.stringify(['primary', '#0D0D0E', 'neutral/950', '19.42:1, needs 7', '#F0F1F1', 'neutral/050', '15.83:1, needs 7']), `5: Text is 17 rows, each with its short name, its values and their contrast (${rowsIn(secText).length}: ${wordsOf(rowsIn(secText)[0]).join(' | ')})`);
    const swatchesOf = (k: N | undefined): N[] => k?.findAll((x) => x.name === 'Mark') ?? [];
    const marks = swatchesOf(rowsIn(secText)[0]);
    ok(marks.length === 2 && marks.every((m, i) => m.parent!.explicitVariableModes[colorId] === `color:${i}`), "5: each text/primary swatch is pinned to its column's mode");
    ok(marks.every((m) => m.type === 'TEXT' && m.characters === 'Aa' && boundId(m.fills) === idOf('pds3/color/text/primary') && boundId(m.parent!.fills) === idOf('pds3/color/background/primary')), '5: a text role draws letters bound to it, on background/primary');
    const inv = markOf(tableFrame(f.sem, 'Inverse text'), 'primary');
    ok(boundId(inv.ground?.fills) === idOf('pds3/color/inverse/background/primary'), '5: inverse/text/primary is drawn on inverse/background/primary');
    ok(boundId(markOf(tableFrame(f.sem, 'Icon'), 'on-brand').ground?.fills) === idOf('pds3/color/foreground/brand'), '5: icon/on-brand is drawn on foreground/brand');
    const line = markOf(tableFrame(f.sem, 'Border'), 'primary').mark;
    ok(boundId(line?.strokes) === idOf('pds3/color/border/primary') && boundId(line?.fills) === undefined, '5: a border role binds the outline, not a fill');
    ok(boundId(markOf(tableFrame(f.sem, 'Background'), 'secondary').mark?.fills) === idOf('pds3/color/background/secondary'), '5: a fill role fills its swatch');
    // A PALETTE IS A STRIP (#4488, Q4488.8): its steps in one line, each a swatch bound to its step over its name.
    const neutral = stepsIn(tableFrame(f.prim, 'Neutral')), want5 = f.vars.filter((v) => v.name.startsWith('pds3/core/palette/neutral/'));
    ok(neutral.length === want5.length && neutral.every((x) => boundId(x.mark.fills) === idOf(`pds3/core/palette/neutral/${x.step}`)), `5: a palette is one strip, a swatch a step, each bound to it (${neutral.map((x) => x.step).join(', ')})`);
    ok(pageFrames(f.prim).length === 1 && tablesOn(f.prim).every((w) => stepsIn(w).length > 0), '5: every palette is a strip of one sheet, Palettes');
  }
  console.log('6a. a deleted table is not read after it is removed (#1795)');
  {
    // The host invalidates a removed node: reading its name afterwards threw "in get_name: … does not exist" (#1795,
    // the shape of #1791 and #1794), and the shim does the same. One run deletes TWO superseded, unedited tables
    // (density's and metrics' steps regrouped under new names, their variables and bindings unchanged), and must
    // name both. It runs here, before any other test deletes a table, so a read-after-remove fails by name.
    const rm = await phase2File();
    await draw(rm.api, contract, { types: ['dimension'] });
    for (const v of rm.vars) { if (/^density\//.test(v.name)) v.name = v.name.replace(/^density\//, 'dense/'); if (/^metrics\/step\//.test(v.name)) v.name = v.name.replace('/step/', '/rung/'); }
    let threw = '';
    let rr: StyleGuideResult | null = null;
    try { rr = await draw(rm.api, contract, { types: ['dimension'] }); } catch (e) { threw = String(e); }
    ok(!threw && JSON.stringify([...(rr?.deleted ?? [])].sort()) === JSON.stringify(['Style guide — Density', 'Style guide — Step']),
      `6a: one run deletes two superseded, unedited tables and names both, reading nothing off either after it is removed (${threw || JSON.stringify(rr?.deleted)})`);
  }
  console.log('6b. a full rerun deletes every superseded table, never reads one after it is removed, and re-flows (#2704)');
  {
    // The host invalidates a removed table's whole subtree, its `_Section-header` instance's sublayers included, and
    // the shim does the same. A FULL run (no filter) whose two tables are superseded must delete both, re-flow and
    // report: on the owner's file each run deleted one, then threw reading the next frame the loop had gathered, a
    // sublayer of the deleted table's header ("in getPluginData: … instance sublayer … does not exist").
    const overlapsOn = pageOverlaps;
    const regroup = (vars: ShimVar[]): void => {
      for (const v of vars) { if (/^density\//.test(v.name)) v.name = v.name.replace(/^density\//, 'dense/'); if (/^metrics\/step\//.test(v.name)) v.name = v.name.replace('/step/', '/rung/'); }
    };
    const OLD = ['Style guide — Density', 'Style guide — Step'];
    const fr = await phase2File();
    await draw(fr.api, contract);
    const olds = OLD.map((n) => [fr.prim, fr.sem].flatMap(tablesOn).find((t) => t.name === n));
    // The precondition the defect needs: each superseded table holds instances with frames inside them.
    const headerFrames = olds.map((t) => t?.findAll((k) => k.type === 'INSTANCE').flatMap((k) => k.findAll((x) => x.type === 'FRAME')).length ?? 0);
    ok(headerFrames.every((n) => n > 0), `6b: each superseded table holds an instance with a frame inside it (${headerFrames.join(', ')})`);
    regroup(fr.vars);
    let threw = '';
    let rr: StyleGuideResult | null = null;
    try { rr = await draw(fr.api, contract); } catch (e) { threw = String(e); }
    const sum = rr ? styleGuideSummary(rr) : null;
    ok(!threw && JSON.stringify([...(rr?.deleted ?? [])].sort()) === JSON.stringify(OLD) && olds.every((t) => t?.removed) && !!sum?.ok
      && overlapsOn(fr.prim).length === 0 && overlapsOn(fr.sem).length === 0,
      `6b: a full rerun deletes both superseded tables, re-flows and reports ok, reading nothing inside either after it is removed (${threw || `${JSON.stringify(rr?.deleted)}; ${sum?.headline}; ${[...overlapsOn(fr.prim), ...overlapsOn(fr.sem)].join('; ') || 'no overlap'}`})`);

    // AFTER A CRASHED RUN: the run drew every table, new ones at their anchors, then stopped before the re-flow (the
    // host refuses the delete here, as the read after it did live). The next full run lays the page out over nothing.
    const cr = await phase2File();
    await draw(cr.api, contract);
    regroup(cr.vars);
    const victim = [cr.prim, cr.sem].flatMap(tablesOn).find((t) => t.name === OLD[0])!;
    (victim as unknown as { remove: () => void }).remove = (): void => { throw new Error('in remove: refused'); };
    let crashed = '';
    try { await draw(cr.api, contract); } catch (e) { crashed = String(e); }
    const mid = overlapsOn(cr.prim).length + overlapsOn(cr.sem).length;
    delete (victim as unknown as { remove?: unknown }).remove;
    let again: StyleGuideResult | null = null;
    let threw2 = '';
    try { again = await draw(cr.api, contract); } catch (e) { threw2 = String(e); }
    ok(!!crashed && !threw2 && !!again && [cr.prim, cr.sem].flatMap(tablesOn).every((t) => !OLD.includes(t.name)) && overlapsOn(cr.prim).length === 0 && overlapsOn(cr.sem).length === 0,
      `6b: after a run that crashed before its re-flow, the next full run deletes what is superseded and overlaps nothing (${threw2 || `${crashed ? 'crashed' : 'did not crash'}, leaving ${mid} overlap${mid === 1 ? '' : 's'}; now ${[...overlapsOn(cr.prim), ...overlapsOn(cr.sem)].join('; ') || 'no overlap'}`})`);
  }
  console.log('6. rerun');
  {
    const text = tableFrame(f.sem, 'Text')!;
    const wrapId = text.id;
    const tpri = f.vars.find((v) => v.name === 'pds3/color/text/primary')!;
    tpri.valuesByMode['color:0'] = { type: 'VARIABLE_ALIAS', id: idOf('pds3/core/palette/neutral/400') };
    const gone = f.vars.findIndex((v) => v.name === 'pds3/color/text/success');
    f.vars.splice(gone, 1);
    f.vars.push({ id: 'VariableID:color:new', name: 'pds3/color/text/quaternary', variableCollectionId: 'VariableCollectionId:color', resolvedType: 'COLOR', description: 'New', valuesByMode: { 'color:0': { r: 0, g: 0, b: 0, a: 1 }, 'color:1': { r: 1, g: 1, b: 1, a: 1 }, 'color:2': { r: 0, g: 0, b: 0, a: 1 }, 'color:3': { r: 1, g: 1, b: 1, a: 1 } } });
    for (let i = f.vars.length - 1; i >= 0; i--) if (f.vars[i].name.startsWith('pds3/color/scrim/')) f.vars.splice(i, 1);
    const again = await draw(f.api, contract);
    ok(tablesOn(f.sem).length === 22, '6: rerun: 22 tables on the semantic page — none duplicated, the emptied Scrim deleted');
    ok(tableFrame(f.sem, 'Text')?.id === wrapId, '6: the Text table is updated in place');
    ok(tableFrame(f.sem, 'Text')!.children.length === 1 && bodyOf(tableFrame(f.sem, 'Text'))!.children.filter((c) => c.pluginData['prism3-style-guide-part'] === 'header').length === 1, '6: one block and one heading after the rerun');
    const t = again.tables.find((x) => x.title === 'Text') as Extract<TableOutcome, { status: 'updated' }>;
    ok(t?.status === 'updated', '6: reported as updated');
    ok(JSON.stringify(t?.diff) === JSON.stringify({ added: ['pds3/color/text/quaternary'], removed: ['pds3/color/text/success'], changed: ['pds3/color/text/primary'], renamed: [] }), '6: reports text/quaternary added, text/success removed, text/primary changed');
    const low = wordsOf(rowsIn(tableFrame(f.sem, 'Text')).find((k) => k.name === 'pds3/color/text/primary'));
    ok(low[3] === '3.23:1, below 7', `6: the refreshed contrast names the ratio and the floor it misses (${low[3]})`);
    ok(JSON.stringify(again.stale) === JSON.stringify(['Style guide — Scrim']), '6: the emptied Scrim table is superseded: stale');
    ok(!tableFrame(f.sem, 'Scrim') && JSON.stringify(again.deleted) === JSON.stringify(['Style guide — Scrim']) && again.kept.length === 0, '6: an unedited stale table is deleted');
    const s = styleGuideSummary(again);
    ok(s.summary.includes('Text: 1 added, 1 removed, 1 changed'), '6: the summary names the changes');
    ok(s.summary.includes('1 table Prism3 no longer draws was deleted, unedited: Style guide — Scrim'), '6: the summary names the deleted table');
  }
  console.log('6c. the offline build knows the tables the online build drew (#4154)');
  {
    // Prism3 ships two plugins with different ids, and Figma keeps private plugin data per id. The marks were private, so
    // the offline build found no table in a file the online build had drawn, and drew every table again beside it.
    const c = await fullFile();
    await draw(c.api, contract);
    const ids = (): string => JSON.stringify([...tablesOn(c.sem), ...tablesOn(c.prim)].map((t) => t.id).sort());
    const before = ids(), many = tablesOn(c.sem).length + tablesOn(c.prim).length;
    N.plugin = 'prism3-theming-plugin-offline';
    try {
      const r = await draw(c.api, contract);
      const guides = (p: N): number => p.children.filter((n) => /^Style guide — /.test(n.name) || n.findOne((k) => /^Style guide — /.test(k.name)) !== null).length;
      ok(many > 10 && ids() === before && r.tables.every((t) => t.status === 'updated'),
        `6c: #4154 the offline build updates the ${many} tables the online build drew, in place, and draws none again (${JSON.stringify([...new Set(r.tables.map((t) => t.status))])}; ${tablesOn(c.sem).length + tablesOn(c.prim).length} tables)`);
      ok(guides(c.sem) > 0, '6c: premise: the semantic page holds style guides');
      // A file drawn before #4154: the online build's marks are its private data. Its own next run finds them.
      const old = await fullFile();
      N.plugin = 'prism3-theming-plugin';
      await draw(old.api, contract);
      const was = JSON.stringify([...tablesOn(old.sem), ...tablesOn(old.prim)].map((t) => t.id).sort());
      for (const p of [old.sem, old.prim]) for (const n of p.findAll(() => true)) { if (Object.keys(n.pluginData).length) n.own[N.plugin] = n.pluginData; n.pluginData = {}; }
      const o = await draw(old.api, contract);
      ok(o.tables.length === many && o.tables.every((t) => t.status === 'updated') && JSON.stringify([...tablesOn(old.sem), ...tablesOn(old.prim)].map((t) => t.id).sort()) === was,
        `6c: #4154 a file drawn before keeps its tables: the build that drew it updates them in place and moves their marks to shared data (${JSON.stringify([...new Set(o.tables.map((t) => t.status))])})`);
    } finally { N.plugin = 'prism3-theming-plugin'; }
  }
  console.log('7. skips');
  {
    const fc = page(FC);
    fc.appendChild(headerSet());
    const prim = page(PRIM);
    const { cols: c2, vars: v2 } = prism3Variables();
    const s = makeShim([prim, fc], c2, v2);
      const r = await draw(s.api, contract);
    ok(r.tables.filter((t) => t.status === 'skipped' && t.reason === 'no-page').length === 23, '7: no Semantic tokens page — 23 tables skipped');
    ok(!s.pages.some((p) => p.name === SEM), '7: the missing page is not created');
    ok(r.tables.filter((t) => t.status === 'created').length === 11, '7: the primitive tables are still drawn');
    ok(styleGuideSummary(r).summary.includes('23 tables skipped — this file has no Semantic tokens page'), '7: the skip is named in the summary');
    const partial = styleGuideSummary(r);
    ok(!partial.ok && partial.headline === '⚠ 11 drawn, 23 skipped', `7: a partial run is not a pass — headline "${partial.headline}"`);
    // #2177: the Activity drawer's lines are the summary's items, the created tables, the skip and the group drawn (#2801),
    // each in the summary's words, and joined by `. ` they are the summary, byte for byte.
    ok(partial.lines.length >= 3 && partial.lines[0].startsWith('11 tables created (') && partial.lines[1] === '23 tables skipped — this file has no Semantic tokens page, and Set up file adds it'
      && partial.lines[2] === '1 sheet drawn: Palettes' && partial.summary === partial.lines.join('. '),
      `7 #2177: the summary's items are its lines (${JSON.stringify(partial.lines)})`);

    const bare = makeShim([page(PRIM), page(SEM)], c2, v2);
    const r2 = await draw(bare.api, contract);
    ok(r2.tables.length === 34 && r2.tables.every((t) => t.status === 'skipped' && t.reason === 'no-cells'), '7: no cell sets — every table skipped');
    const s2 = styleGuideSummary(r2);
    ok(!s2.ok && s2.headline === '✗ style guide skipped' && s2.summary.includes('this file has no File Components page for the parts style guides are drawn from, and Set up file adds it'), '7: with nowhere to build the cells, the verdict says what adds the page');

    // #5826: the parts are built once, after the version is saved and before any table, and only where a table has its page.
    // (mutations: asked before `beforeWrite` → `order`; asked with no page to draw on → `no page`)
    const order = async (ps: N[]): Promise<string> => {
      const s = makeShim(ps, c2, v2), said: string[] = [], fc = ps.find((p) => p.name === FC)!;
      const r = await runStyleGuide(s.api, contract, {}, { beforeWrite: async () => { said.push('version'); }, parts: async (want) => { said.push('parts'); return ensureDocsParts(s.api as unknown as DocsPartsApi, fc as unknown as DocsPartsPage, want); }, onTable: (e) => { if (!e.index && e.status === 'drawing') said.push('tables'); }, yieldTo: fastYield });
      return `${said.join(',')}:${r.tables.filter((t) => t.status === 'created').length}`;
    };
    const firstRun = await order([page(PRIM), page(SEM), page(FC)]), nowhere = await order([page(FC)]);
    ok(firstRun === 'version,parts,tables:34', `7 #5826 order: the first run saves a version, builds the parts, then draws every table (${firstRun})`);
    ok(nowhere === 'tables:0' || nowhere === ':0', `7 #5826 no page: with no page to draw a table on, it builds no parts and saves no version (${nowhere})`);

    const nohdr = page(FC);
    const s4 = makeShim([page(PRIM), page(SEM), nohdr], c2, v2);
    s4.fontFails.add('Inter Regular');
    const r4 = await draw(s4.api, contract, { collections: ['core'] });
    ok(r4.misses.some((m) => m.includes('Inter Regular')) || r4.tables.every((t) => t.status === 'failed'), '7: an unloadable font is named, not thrown');
  }
  console.log('8. keys, headers, the rerun report and fonts');
  {
    ok(byTitle('primitive', 'Legacy')!.key === 'color|VariableCollectionId:legacy|legacy/ramp' && byTitle('semantic', 'Text')!.key === 'color|VariableCollectionId:color|pds3/color/text', '8: a table is keyed by collection ID and the group\'s full path');

    const hc = { ...catalog, collections: catalog.collections.map((c) => c.name === 'color' ? { ...c, modes: [...c.modes, { modeId: 'color:9', name: 'L (HC)' }] } : c) };
    ok(planStyleGuide(hc, contract).notes.includes('The L (HC) mode in color matches no mode the brand contracts (light, dark, hc-light, hc-dark), so its contrast reads "—"'), '8: a file mode the engine does not contract is named');
    ok(!plan.notes.some((n) => n.includes('matches no mode')), '8: the four prism3 modes all match');

    const g = await fullFile();
    await draw(g.api, contract);
    const legacyKey = 'color|VariableCollectionId:legacy|legacy/ramp';
    g.vars.push({ id: 'VariableID:legacy:9', name: 'legacy/other/1', variableCollectionId: 'VariableCollectionId:legacy', resolvedType: 'COLOR', description: '', valuesByMode: { 'legacy:0': { r: 1, g: 0, b: 0, a: 1 } } });
    const sib = await draw(g.api, contract);
    ok(tablesOn(g.prim).filter((n) => n.pluginData['prism3-style-guide'] === legacyKey).length === 1 && tablesOn(g.prim).length === 12, '8: a sibling group added to legacy: the ramp table is kept, one new table, no duplicate');
    ok(sib.tables.find((t) => t.key === legacyKey)?.status === 'updated' && sib.stale.length === 0, '8: the ramp table is updated in place, nothing stale');
    g.cols[2].name = 'legacy renamed';
    const ren = await draw(g.api, contract);
    ok(tablesOn(g.prim).length === 12 && ren.tables.filter((t) => t.status === 'created').length === 0, '8: a renamed collection keeps its tables');

    g.vars.find((v) => v.name === 'pds3/color/text/primary')!.name = 'pds3/color/text/strong';
    const rn = await draw(g.api, contract);
    const td = (rn.tables.find((t) => t.title === 'Text') as Extract<TableOutcome, { status: 'updated' }>).diff;
    ok(JSON.stringify(td) === JSON.stringify({ added: [], removed: [], changed: [], renamed: ['pds3/color/text/primary → pds3/color/text/strong'] }), '8: a renamed variable is a rename, not an add and a remove');
    const rgba = await draw(g.api, contract, { valueFormat: 'rgba' });
    ok(rgba.tables.every((t) => t.status === 'updated' && !t.diff.added.length && !t.diff.removed.length && !t.diff.changed.length && !t.diff.renamed.length), '8: switching Hex to RGBA changes no row');

    const dim = await draw(g.api, contract, { types: ['dimension'] });
    ok(dim.tables.length === 0 && dim.stale.length === 0, '8: a dimension-only run reports no color table stale');
    const one = await draw(g.api, contract, { collections: ['core'] });
    ok(one.stale.length === 0 && one.tables.length === 10, '8: a one-collection run reports no other collection\'s table stale');

  }
  console.log('9. two roots in one collection, unbound swatches, step order');
  {
    const two = twoRootVariables();
    const p2 = planStyleGuide({ collections: two.cols, variables: two.vars }, contract);
    const fams = ['Background', 'Foreground', 'Text', 'Border', 'Icon', 'Interactive', 'Disabled', 'Scrim', 'Glass', 'Veil', 'Field', 'Track', ...SEM_INVERSE];
    ok(JSON.stringify(p2.tables.filter((t) => t.kind === 'semantic').map((t) => t.title)) === JSON.stringify(['Overview, in use', 'Overview, palette', ...fams.map((x) => `${x} — refds`), ...fams.map((x) => `${x} — pds3`), 'Colors in every mode — refds', 'Colors in every mode — pds3']), '9: a two-root color collection groups by family within each root, the root named in the title');
    const pal = ['Primary', 'Neutral', 'Accent', 'Success', 'Warning', 'Info', 'Danger', 'Black alpha', 'White alpha'];
    ok(JSON.stringify(p2.tables.filter((t) => t.kind === 'primitive').map((t) => t.title)) === JSON.stringify(['Core — refds base', ...pal.map((x) => `${x} — refds`), 'Core — pds3 base', ...pal.map((x) => `${x} — pds3`), 'Legacy']), '9: the two Primary palettes are told apart by their root; a one-root collection names none');
    const t9 = (title: string): SgTable => p2.tables.find((t) => t.title === title)!;
    ok(t9('Text — refds').key === 'color|VariableCollectionId:color|refds/color/text' && t9('Primary — refds').key === 'color|VariableCollectionId:core|refds/core/palette/primary', '9: keys stay collection ID + full path');
    ok(t9('Text — refds').rows[0].token === 'primary' && t9('Primary — refds').rows[0].token === '025', '9: rows are named inside their group — "primary", "025"');
    const refLegacyBrand = t9('Foreground — refds').rows.find((r) => r.token === 'brand')!;
    ok(refLegacyBrand.cells[0].note === '4.02:1, needs 3' && two.vars.find((v) => v.id === refLegacyBrand.cells[0].groundId)?.name === 'refds/core/palette/neutral/050', `9: an refds role measures against refds's own palette step (the house brand's values under a second root; 3.75 before #3928) (${refLegacyBrand.cells[0].note})`);

    const f9 = await fullFile(two);
    const id9 = (name: string): string => f9.vars.find((v) => v.name === name)!.id;
    const r9 = await draw(f9.api, contract);
    ok(tablesOn(f9.sem).length === 44 && tablesOn(f9.prim).length === 21, '9: 44 semantic and 21 primitive tables');
    const ground = (root: string): string | undefined => boundId(markOf(tableFrame(f9.sem, `Text — ${root}`), 'primary').ground?.fills);
    ok(ground('refds') === id9('refds/color/background/primary') && ground('pds3') === id9('pds3/color/background/primary'), "9: each root's text is drawn on its own root's background");
    ok(styleGuideSummary(r9).headline === '✓ style guide: 65 tables', `9: headline "✓ style guide: 65 tables" (got "${styleGuideSummary(r9).headline}")`);

    // A RERUN over the live run's tables: one per root for a semantic collection, keyed at the root, and primitive
    // tables titled without their root. Planted as that build left them.
    const old = new N('FRAME'); old.name = 'Style guide — Refds'; old.pluginData['prism3-style-guide'] = 'color|VariableCollectionId:color|refds'; f9.sem.appendChild(old);
    const prim = tableFrame(f9.prim, 'Primary — refds')!;
    prim.name = 'Style guide — Primary'; prim.pluginData['prism3-style-guide-title'] = 'Primary';
    const heading = (w: N): N => bodyOf(w)!.children[0].findOne((k) => k.name === 'Title')!;
    const neu = tableFrame(f9.prim, 'Neutral — refds')!, word = Object.keys(bodyOf(neu)!.children[0].componentProperties!).find((k) => k.startsWith('Title'))!;
    bodyOf(neu)!.children[0].setProperties({ [word]: 'Grays' });
    const again = await draw(f9.api, contract);
    ok(tablesOn(f9.sem).length === 45 && tablesOn(f9.prim).length === 21 && again.tables.every((t) => t.status === 'updated'), '9: rerun: every table updated in place, no duplicates');
    ok(JSON.stringify(again.replaced) === JSON.stringify(['Style guide — Refds']) && again.stale.length === 0, '9: the per-root table is reported as replaced, not stale');
    ok(old.parent === f9.sem && JSON.stringify(again.kept) === JSON.stringify([{ name: 'Style guide — Refds', reason: 'unrecorded' }]), '9: the per-root table has no fingerprint, so it is left in place');
    ok(styleGuideSummary(again).summary.includes('1 table Prism3 no longer draws was left in place — drawn before edits were tracked, so Prism3 never deletes it; delete it by hand if no longer needed: Style guide — Refds'), '9: the summary names the kept table and why it is kept');
    ok(prim.name === 'Style guide — Primary — refds' && heading(prim).characters === 'Primary — refds', `9: an earlier run's title is rewritten to name its root (${prim.name} / ${heading(prim).characters})`);
    ok(heading(neu).characters === 'Grays' && neu.name === 'Style guide — Neutral — refds', '9: a title the designer typed is kept');

    // A sheet's MARK needs its layer (#4488): with the row part's text mark deleted by hand, its text roles bind nothing, and
    // the verdict says how many: the 17 text roles in two modes, 34.
    const u9 = await fullFile();
    await draw(u9.api, contract, { tables: ['Text'] });
    for (const m of setsNamed(u9.pages, '_Docs-row')[0].children.find((k) => k.name === 'Type=text')!.findAll((k) => k.name === 'Mark')) m.remove();
    const us = styleGuideSummary(await draw(u9.api, contract, { tables: ['Text'] }));
    ok(!us.ok && us.headline === '⚠ 34 swatches unbound', `9: unbound swatches are not a pass — headline "${us.headline}"`);
    ok(us.summary.includes('34 swatches in Type=text have no layer that takes a fill'), `9: the summary counts them per variant (${us.summary.slice(0, 120)})`);

    // Named values first in the file's order, then the numeric steps ascending.
    const named = { collections: cols, variables: [...vars, ...['white', 'black'].map((n, i) => ({ id: `VariableID:legacy:n${i}`, name: `legacy/ramp/${n}`, variableCollectionId: 'VariableCollectionId:legacy', resolvedType: 'COLOR', description: '', valuesByMode: { 'legacy:0': { r: 1, g: 1, b: 1, a: 1 } } }))] };
    ok(JSON.stringify(planStyleGuide(named, contract).tables.find((t) => t.title === 'Legacy')!.rows.map((r) => r.token)) === JSON.stringify(['white', 'black', '5', '50', '100', '900']), '9: named values lead, in file order, then steps ascending');
  }
  console.log('10. groups on a rerun (#2801): a widened guide, a guide dragged out, tables from before groups');
  console.log('11. superseded tables: deleted when unedited, kept when a designer touched them');
  {
    // The legacy ramp split into two sub-palettes, same variables: its one table is now drawn as Dark and Light, so
    // `legacy/ramp` is an ancestor of both planned keys — REPLACED.
    const splitLegacy = (sh: Shim): void => {
      for (const v of sh.vars) if (v.name.startsWith('legacy/ramp/')) { const step = v.name.split('/').pop()!; v.name = `legacy/ramp/${Number(step) < 100 ? 'light' : 'dark'}/${step}`; }
    };
    // Every legacy variable deleted: its table matches no group — STALE. Run with `core` in scope too, so the run
    // still draws something and the empty-plan guard does not apply.
    const dropLegacy = (sh: Shim): void => { for (let i = sh.vars.length - 1; i >= 0; i--) if (sh.vars[i].name.startsWith('legacy/')) sh.vars.splice(i, 1); };
    const LEG = { collections: ['legacy'] };
    const WITH_CORE = { collections: ['core', 'legacy'] };
    const LEGACY = 'Style guide — Legacy';
    const names = (p: N): string[] => tablesOn(p).map((n) => n.name);
    const keptAs = (r: StyleGuideResult, reason: string): boolean => r.deleted.length === 0 && JSON.stringify(r.kept) === JSON.stringify([{ name: LEGACY, reason }]);
    const summaryOf = (r: StyleGuideResult): string => styleGuideSummary(r).summary;
    /** A file with the Legacy table drawn, `edit` applied to it by hand, then the ramp split so the table is replaced. */
    const afterEdit = async (edit: (t: N, sh: Shim & { prim: N }) => void): Promise<{ r: StyleGuideResult; t: N; sh: Shim & { prim: N }; at: { x: number; y: number; cell: string } }> => {
      const sh = await fullFile();
      await draw(sh.api, contract, LEG);
      const t = tableFrame(sh.prim, 'Legacy')!;
      edit(t, sh);
      splitLegacy(sh);
      // Where the table stood, read before the run that may delete it: a removed node cannot be read (#1795).
      const at = { x: t.x, y: t.y, cell: cellOf(t) };
      return { r: await draw(sh.api, contract, LEG), t, sh, at };
    };
    // The first step's cell of the strip: its swatch, and its name under it.
    const strip = (t: N): N => bodyOf(t)!.children.find((k) => k.type === 'INSTANCE' && k.mainComponent?.name === '_Docs-strip')!;
    const valueCell = (t: N): N => strip(t).children[0];
    const valueText = (t: N): N => valueCell(t).children[1];
    const ground = (t: N): N => valueCell(t).children[0];
    const swatch = ground;

    // THE CONTROL: the same run with nothing touched deletes the table, so every "kept" below is the edit's doing.
    const a = await afterEdit(() => {});
    const legA = a.t;
    ok(JSON.stringify(a.r.replaced) === JSON.stringify([LEGACY]) && JSON.stringify(a.r.deleted) === JSON.stringify([LEGACY]) && legA.removed
      && JSON.stringify(names(a.sh.prim)) === JSON.stringify(['Style guide — Dark', 'Style guide — Light']), `11: an unedited replaced table is deleted: Legacy, now drawn as Dark and Light (${names(a.sh.prim).join(', ')})`);
    ok(a.sh.prim.findAll((k) => k.pluginData['prism3-style-guide-part'] === 'header').length === 2, "11: the deleted table's heading and rows go with it");
    // Dark and Light were drawn after Legacy on its sheet, which closes over it.
    const dark = tableFrame(a.sh.prim, 'Dark')!, light = tableFrame(a.sh.prim, 'Light')!;
    ok(dark.parent === light.parent && JSON.stringify(dark.parent!.children.map((k) => k.name)) === JSON.stringify(['Style guide — Dark', 'Style guide — Light']), '11: and its sheet holds Dark and Light alone, in order');
    ok(summaryOf(a.r).includes('1 table Prism3 no longer draws was deleted, unedited: Style guide — Legacy'), '11: the summary names the deleted table');
    ok(styleGuideSummary(a.r).headline === '✓ 2 tables, 1 deleted', `11: the headline counts the deletion: "✓ 2 tables, 1 deleted" (got "${styleGuideSummary(a.r).headline}")`);

    // #6316, #5961: WHAT A PERSON ADDS THAT THE PRINT DOESN'T READ, on the table and on a layer inside it. Every one keeps
    // the table. Mutations, each failing by name: `carriesNotes` not asked in `touchedOf` → every one below and `38b notes`; one
    // of its fields dropped → that field's; the layers inside not looked at → every `a text inside`; a turn inside an
    // instance counted → the control.
    const NOTE = [{ label: 'ask legal' }], ADDED: ['the table' | 'a text inside', string, unknown][] = [['the table', 'annotations', NOTE], ['the table', 'rotation', 15], ['a text inside', 'annotations', NOTE],
      ['a text inside', 'reactions', [{ trigger: { type: 'ON_CLICK' } }]], ['a text inside', 'exportSettings', [{ format: 'PNG' }]], ['a text inside', 'devStatus', { type: 'READY_FOR_DEV' }], ['a text inside', 'locked', true],
      ['a text inside', 'dashPattern', [4, 4]], ['a text inside', 'isMask', true], ['a text inside', 'hyperlink', { type: 'URL', value: 'https://example.com' }], ['a text inside', 'textDecoration', 'UNDERLINE']];
    const put = (n: N, k: string, v: unknown): void => { Object.defineProperty(n, k, { configurable: true, enumerable: true, writable: true, value: v }); };
    for (const [where, k, v] of ADDED) {
      const e = await afterEdit((t) => put(where === 'the table' ? t : valueText(t), k, v));
      ok(keptAs(e.r, 'edited') && !e.t.removed, `11 #6316 ${k} on ${where}: the table is kept as edited (${JSON.stringify([e.r.deleted, e.r.kept])})`);
    }
    const turned = await afterEdit((t) => { const c = t.findOne((k) => k.type === 'INSTANCE')!; put(c.findOne(() => true)!, 'rotation', 45); });
    ok(turned.t.removed && turned.r.deleted.length === 1, `11 #6316 control: a layer a component itself turns, as the icon mark is, is no edit (${JSON.stringify(turned.r.deleted)})`);

    // A VARIABLE'S VALUE MOVING is not an edit. The host repaints a bound paint's color, and carries a color
    // variable's alpha in the paint's opacity; both are replayed onto the drawn nodes here, as the host would.
    let repainted = 0;
    const e1 = await afterEdit((t, sh) => {
      const v = sh.vars.find((x) => x.name === 'legacy/ramp/100')!;
      const next = { r: 0.2, g: 0.4, b: 0.6, a: 0.4 };
      v.valuesByMode['legacy:0'] = next;
      const repaint = (ps: unknown): unknown => (Array.isArray(ps) ? ps.map((p) => {
        if ((p as { boundVariables?: { color?: { id?: string } } }).boundVariables?.color?.id !== v.id) return p;
        repainted++;
        return { ...(p as object), color: { r: next.r, g: next.g, b: next.b }, opacity: next.a };
      }) : ps);
      for (const n of [t, ...t.findAll(() => true)]) { n.fills = repaint(n.fills); n.strokes = repaint(n.strokes); }
    });
    ok(repainted > 0 && JSON.stringify(e1.r.deleted) === JSON.stringify([LEGACY]), `11: a table whose bound variable's value (and alpha) changed between runs is still deleted (${repainted} paint repainted)`);

    // EACH KIND OF HAND EDIT keeps the table: the same size throughout unless size is the edit.
    const edits: [string, (t: N, sh: Shim & { prim: N }) => void][] = [
      ['one name retyped (5 → 6, the same length)', (t) => { const x = valueText(t); if (x.characters !== '5') throw new Error(`the first step reads ${x.characters}`); x.characters = '6'; }],
      ["a cell's fill repainted", (t) => { ground(t).fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }]; }],
      ['a stroke added to a cell', (t) => { valueCell(t).strokes = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 } }]; }],
      ['a swatch made 40px taller, nothing else', (t) => { const c = ground(t); c.resize(c.w, c.h + 40); }],
      ["a swatch's pinned mode changed", (t) => { swatch(t).explicitVariableModes['VariableCollectionId:legacy'] = 'legacy:9'; }],
      ['8px corners on a cell', (t) => { const g = ground(t); g.cornerRadius = 8; g.topLeftRadius = 8; g.topRightRadius = 8; g.bottomLeftRadius = 8; g.bottomRightRadius = 8; }],
      ['a drop shadow on the table', (t) => { t.effects = [{ type: 'DROP_SHADOW', visible: true, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0, a: 0.25 }, offset: { x: 0, y: 4 }, radius: 8, spread: 0 }]; }],
      ['a stroke weight and alignment changed', (t) => { const g = ground(t); g.strokeWeight = 2; g.strokeAlign = 'OUTSIDE'; }],
      ["a cell's layer opacity and blend mode changed", (t) => { const c = valueCell(t); c.opacity = 0.5; c.blendMode = 'MULTIPLY'; }],
      ['one cell made bold', (t) => { valueText(t).fontName = { family: 'Inter', style: 'Bold' }; }],
      ['a fill style applied to a cell', (t) => { ground(t).fillStyleId = 'S:brand-surface,1:2'; }],
      ["a cell's auto-layout padding changed", (t) => { const c = valueCell(t); c.paddingLeft = Number(c.paddingLeft ?? 0) + 8; }],
      ["a swatch swapped to another component", (t) => { const s = strip(t); s.mainComponent = s.mainComponent!.parent!.children.find((m) => m.type === 'COMPONENT' && m !== s.mainComponent)!; }],
      ["a header's component property toggled", (t) => { const h = bodyOf(t)!.children[0]; h.componentProperties![Object.keys(h.componentProperties!).find((k) => k.startsWith('Description'))!].value = 'mine'; }],
      ['a swatch past the last step shown, nothing else', (t) => { const c = strip(t).children[10]; if (c.visible !== false) throw new Error('it shows'); c.visible = true; }],
      ['a cell renamed in the layers panel', (t) => { const c = valueCell(t); c.name = `${c.name} (edited)`; }],
      ["the reviewer's example: a shadow, 8px corners and one cell made bold", (t) => { t.effects = [{ type: 'DROP_SHADOW', visible: true, color: { r: 0, g: 0, b: 0, a: 0.25 }, offset: { x: 0, y: 4 }, radius: 8 }]; t.cornerRadius = 8; valueText(t).fontName = { family: 'Inter', style: 'Bold' }; }],
    ];
    for (const [what, edit] of edits) {
      const { r, t } = await afterEdit(edit);
      ok(keptAs(r, 'edited') && t.parent !== null, `11: a replaced table with ${what} by hand is kept, reported as edited`);
    }
    const b = await afterEdit((t) => { valueText(t).characters = '6'; });
    ok(summaryOf(b.r).includes('1 table Prism3 no longer draws was left in place — edited: Style guide — Legacy'), '11: the summary names the edited table and its reason');

    // MOVED (#2801: a guide sits in its group, which places it): dragged out of its group onto the page, into a designer's
    // frame, onto another page at the same x and y. Moved to another cell of its own group, it is still where the
    // generator keeps it, and is deleted.
    const across = await afterEdit((t, sh) => { const [x, y] = [t.x, t.y]; sh.prim.appendChild(t); t.x = x + 400; t.y = y; });
    ok(keptAs(across.r, 'moved'), '11: a guide dragged out of its group onto the page is kept, reported as moved');
    ok(summaryOf(across.r).includes('1 table Prism3 no longer draws was left in place — moved: Style guide — Legacy'), '11: the summary says it was moved, not edited');
    const down = await afterEdit((t) => { const g = t.parent!, n = new N('FRAME'); n.name = 'note'; g.appendChild(n); g.appendChild(t); });
    ok(JSON.stringify(down.r.deleted) === JSON.stringify([LEGACY]) && down.t.removed, `11: a section moved down its own sheet is still the generator's: deleted (${JSON.stringify(down.r.kept)})`);
    const nested = await afterEdit((t, sh) => {
      const sel = new N('FRAME'); sel.name = 'Frame selection'; sh.prim.appendChild(sel);
      const [x, y] = [t.x, t.y];
      sel.appendChild(t); t.x = x; t.y = y;
    });
    ok(keptAs(nested.r, 'moved') && nested.t.parent?.name === 'Frame selection', "11: a table put inside a designer's frame, at the same x and y, is kept");
    const archived = await afterEdit((t, sh) => { const arc = page('Archive'); sh.pages.push(arc); arc.appendChild(t); });
    ok(keptAs(archived.r, 'moved') && archived.t.parent?.name === 'Archive', '11: a table moved to another page at the same x and y is kept');

    // STALE, with no fingerprint: a table from before this build.
    const d = await fullFile();
    await draw(d.api, contract, WITH_CORE);
    const legD = tableFrame(d.prim, 'Legacy')!;
    delete legD.pluginData['prism3-style-guide-print']; delete legD.pluginData['prism3-style-guide-mark'];
    dropLegacy(d);
    const rd = await draw(d.api, contract, WITH_CORE);
    ok(!legD.removed && JSON.stringify(rd.stale) === JSON.stringify([LEGACY]) && keptAs(rd, 'unrecorded'), '11: a table with no fingerprint is kept');
    ok(summaryOf(rd).includes('1 table Prism3 no longer draws was left in place — drawn before edits were tracked, so Prism3 never deletes it; delete it by hand if no longer needed: Style guide — Legacy'), '11: the summary says a table from before the fingerprint is never deleted, and to delete it by hand');

    // STALE and unedited, while the run still draws core: deleted.
    const st = await fullFile();
    await draw(st.api, contract, WITH_CORE);
    dropLegacy(st);
    const rst = await draw(st.api, contract, WITH_CORE);
    ok(JSON.stringify(rst.stale) === JSON.stringify([LEGACY]) && JSON.stringify(rst.deleted) === JSON.stringify([LEGACY]) && !tableFrame(st.prim, 'Legacy'), '11: an unedited stale table is deleted while the run still draws core');

    // A frame the generator did not make, named like its table, and a DUPLICATE of the table — which carries every
    // plugin-data key, sits where the original does and holds what it holds, but is not the frame the generator wrote.
    const e = await fullFile();
    await draw(e.api, contract, WITH_CORE);
    const legE = tableFrame(e.prim, 'Legacy')!;
    const foreign = new N('FRAME'); foreign.name = LEGACY; foreign.x = 3000; foreign.y = 0; e.prim.appendChild(foreign);
    const dup = (src: N): N => {
      const n = new N(src.type);
      for (const [k, v] of Object.entries(src)) {
        if (k === 'id' || k === 'parent' || k === 'children' || k === 'mainComponent' || k === 'byCol' || k === 'byRow') continue;
        (n as Record<string, unknown>)[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
      }
      n.mainComponent = src.mainComponent;
      for (const k of src.children) {
        if (k.gridRow !== undefined && k.gridCol !== undefined) n.appendChildAt(dup(k), k.gridRow, k.gridCol);
        else n.appendChild(dup(k));
      }
      return n;
    };
    const copy = dup(legE);
    e.prim.appendChild(copy);
    ok(copy.x === legE.x && copy.y === legE.y && copy.pluginData['prism3-style-guide-print'] === legE.pluginData['prism3-style-guide-print'], '11: the copy sits on the original and carries its fingerprint');
    dropLegacy(e);
    const re = await draw(e.api, contract, WITH_CORE);
    ok(!foreign.removed && foreign.parent === e.prim && foreign.x === 3000 && foreign.y === 0 && Object.keys(foreign.pluginData).length === 0, '11: a frame the generator did not make, named like its table, is never touched');
    ok(legE.removed && copy.parent === e.prim && JSON.stringify(re.deleted) === JSON.stringify([LEGACY]) && JSON.stringify(re.kept) === JSON.stringify([{ name: LEGACY, reason: 'copied' }]), '11: a duplicate of a generator table is never deleted; the table it copies is');
    ok(summaryOf(re).includes('1 table Prism3 no longer draws was left in place — a copy: Style guide — Legacy'), '11: the summary says it is a copy');

    // An unedited table the host will not remove is named as such, not as edited.
    const nr = await afterEdit((t) => { (t as unknown as { remove: undefined }).remove = undefined; });
    ok(keptAs(nr.r, 'not-removable') && summaryOf(nr.r).includes('left in place — could not be deleted: Style guide — Legacy'), '11: an unedited table that cannot be removed is reported as "could not be deleted"');

    // THE RUN'S OWN GUARDS. Every variable deleted, collections kept: the run draws nothing, so nothing is deleted.
    const g0 = await fullFile();
    await draw(g0.api, contract);
    g0.vars.splice(0);
    const r0 = await draw(g0.api, contract);
    ok(r0.deleted.length === 0 && r0.kept.length === 34 && r0.kept.every((k) => k.reason === 'nothing-drawn') && tablesOn(g0.prim).length + tablesOn(g0.sem).length === 34, `11: a run that draws nothing deletes nothing: 34 tables kept (${r0.deleted.length} deleted)`);
    ok(summaryOf(r0).includes('34 tables Prism3 no longer draws were left in place — nothing was drawn this run: ') && summaryOf(r0).includes(' and 31 more'), '11: the summary gives the reason and caps the list at three names');
    // The variables moved to a library: no local collection, no local variable. Every table's collection is gone.
    const lib = await fullFile();
    await draw(lib.api, contract);
    lib.cols.splice(0); lib.vars.splice(0);
    const rl = await draw(lib.api, contract);
    ok(rl.deleted.length === 0 && rl.kept.length === 34 && rl.kept.every((k) => k.reason === 'no-collection'), '11: variables moved to a library: every table kept, its collection not in this file');
    // One collection gone while the rest still draw: the plan is not empty, and only the collection check keeps it.
    const g1 = await fullFile();
    await draw(g1.api, contract);
    g1.cols.splice(g1.cols.findIndex((c) => c.name === 'legacy'), 1);
    dropLegacy(g1);
    const r1 = await draw(g1.api, contract);
    ok(!!tableFrame(g1.prim, 'Legacy') && keptAs(r1, 'no-collection'), "11: a table whose collection is no longer in the file is kept while the rest are drawn");
    ok(summaryOf(r1).includes('left in place — its collection is not in this file: Style guide — Legacy'), '11: the summary says its collection is not in this file');

    // More than three deleted: the list is capped and the headline counts them.
    const many = await fullFile();
    await draw(many.api, contract, { collections: ['color'] });
    for (let i = many.vars.length - 1; i >= 0; i--) if (/^pds3\/color\/(scrim|veil|field|disabled)\//.test(many.vars[i].name)) many.vars.splice(i, 1);
    const rm = await draw(many.api, contract, { collections: ['color'] });
    ok(rm.deleted.length === 4 && summaryOf(rm).includes('4 tables Prism3 no longer draws were deleted, unedited: ') && summaryOf(rm).includes(' and 1 more') && styleGuideSummary(rm).headline === '✓ 17 tables, 4 deleted', `11: four deleted: three named and "and 1 more"; headline "✓ 17 tables, 4 deleted" (got "${styleGuideSummary(rm).headline}", ${rm.deleted.length})`);
  }
  console.log("12. the owner's grid model: a table dragged wider");
  console.log('13. the tables filter: one table, or a few (#1778)');
  {
    const f13 = await fullFile(twoRootVariables());
    await draw(f13.api, contract);
    const PRIMARY = 'Primary — refds';
    const target = tableFrame(f13.prim, PRIMARY)!;
    const PRINT = 'prism3-style-guide-print';
    const AT = 'prism3-style-guide-at';
    const others = [...tablesOn(f13.prim), ...tablesOn(f13.sem)].filter((n) => n !== target);
    /** Where a section stands among its sheet's. */
    const placeIn = (n: N): number => n.parent!.children.indexOf(n);
    const targetGrid = bodyOf(target)!.id;
    const bodyId = (n: N): string | undefined => bodyOf(n)?.id;
    // THE DESIGNER'S HAND, before the filtered runs (#2801: guides sit in groups). On the primitive page, the page the
    // filter draws on: the fourth table, Accent, dragged out of its group onto the page, 600px below it; and Warning,
    // reordered by hand to the end of its group. On the semantic page, which the filter does not draw on, Text — refds
    // dragged out the same way. A filtered run must move none of them, and write no record for any.
    const palettes = groupFrame(f13.prim, 'Palettes')!;
    const accent = tableFrame(f13.prim, 'Accent — refds')!;
    f13.prim.appendChild(accent);
    accent.x = Number(palettes.x); accent.y = Number(palettes.y) + palettes.height + 600;
    const warning = tableFrame(f13.prim, 'Warning — refds')!;
    warning.parent!.appendChild(warning);
    const warningCell = placeIn(warning);
    const textNb = tableFrame(f13.sem, 'Text — refds')!;
    f13.sem.appendChild(textNb);
    textNb.x = -5000; textNb.y = 0;
    const snap = new Map(others.map((n) => [n, { page: n.parent, grid: bodyId(n), print: n.pluginData[PRINT], x: n.x, y: n.y, at: n.pluginData[AT], cell: placeIn(n) }]));
    const groupsAt = new Map([...pageFrames(f13.prim), ...pageFrames(f13.sem)].map((n) => [n, { x: n.x, y: n.y, w: n.width }]));
    const p500 = f13.vars.find((v) => v.name === 'refds/core/palette/primary/500')!;
    p500.valuesByMode['core:0'] = { r: 0.1, g: 0.2, b: 0.3, a: 1 };
    const r1 = await draw(f13.api, contract, { tables: [PRIMARY] });
    ok(others.length === 64 && r1.tables.length === 1 && r1.tables[0].title === PRIMARY && r1.tables[0].status === 'updated', `13: tables: ["${PRIMARY}"] draws that one table (${r1.tables.map((t) => `${t.title} ${t.status}`).join(', ')})`);
    const d1 = (r1.tables[0] as Extract<TableOutcome, { status: 'updated' }>).diff;
    ok(tableFrame(f13.prim, PRIMARY) === target && bodyOf(target)!.id !== targetGrid && JSON.stringify(d1.changed) === JSON.stringify(['refds/core/palette/primary/500']),
      '13: a filtered rerun updates its table in place: the same frame, a new grid, primary/500 reported changed');
    ok(r1.stale.length === 0 && r1.replaced.length === 0 && r1.deleted.length === 0 && r1.kept.length === 0,
      `13: the tables a filtered run skips are not stale, not replaced, not deleted and not reported (stale ${r1.stale.length}, deleted ${r1.deleted.length}, kept ${r1.kept.length})`);
    const touched = [...snap].filter(([n, x]) => n.parent !== x.page || bodyId(n) !== x.grid || n.pluginData[PRINT] !== x.print);
    ok(tablesOn(f13.prim).length + tablesOn(f13.sem).length === 65 && touched.length === 0, `13: every other table is untouched: all 65 still drawn, each with its own rows and fingerprint (${touched.length} touched)`);
    // THE REVIEW'S PROBE (S1): a run that does not change its table's height moves nothing and records nothing: no
    // guide changes its cell, no frame on either page moves, and the guides a designer dragged out stay where they are.
    const movedAt = (m: typeof snap): N[] => [...m].filter(([n, x]) => n.x !== x.x || n.y !== x.y || placeIn(n) !== x.cell).map(([n]) => n);
    const recorded = (m: typeof snap): N[] => [...m].filter(([n, x]) => (n.pluginData[AT] ?? '') !== (x.at ?? '')).map(([n]) => n);
    const pageMoved = (): N[] => [...groupsAt].filter(([n, x]) => n.x !== x.x || n.y !== x.y).map(([n]) => n);
    ok(movedAt(snap).length === 0 && recorded(snap).length === 0 && pageMoved().length === 0 && placeIn(warning) === warningCell,
      `13: a filtered run whose table keeps its height moves no table and writes no position record — Accent stays where it was dragged, Warning keeps its cell (${movedAt(snap).length} moved: ${movedAt(snap).slice(0, 3).map((n) => n.name).join(', ')}; ${recorded(snap).length} recorded; ${pageMoved().map((n) => n.name).join(', ')})`);
    ok(textNb.x === -5000 && textNb.y === 0 && !textNb.pluginData[AT], `13: the semantic page, which the filtered run did not draw on, is not touched (Text — refds at ${textNb.x},${textNb.y})`);
    ok(styleGuideSummary(r1).ok && styleGuideSummary(r1).headline === '✓ style guide: 1 table', `13: the verdict counts the one table (${styleGuideSummary(r1).headline})`);

    // TALLER, then BACK: thirty new steps take a second strip, so the table and its sheet grow by exactly that, and nothing
    // else on either page moves but what sat below. Accent, dragged out by hand, is a designer's and gains no record.
    const h0 = target.height, gh0 = palettes.height;
    const steps = Array.from({ length: 30 }, (_, i) => ({ id: `VariableID:ref-legacy-grow:${i}`, name: `refds/core/palette/primary/${1000 + i}`, variableCollectionId: 'VariableCollectionId:core', resolvedType: 'COLOR', description: '', valuesByMode: { 'core:0': { r: 0, g: 0, b: 0, a: 1 } } }));
    f13.vars.push(...steps);
    await draw(f13.api, contract, { tables: [PRIMARY] });
    ok(target.height > h0 && palettes.height - gh0 === target.height - h0 && stepsIn(target).length === 50, `13: a palette of 50 steps takes three strips, and its sheet grows by exactly that (+${target.height - h0}, sheet +${palettes.height - gh0}; ${stepsIn(target).length} steps)`);
    ok(!accent.pluginData[AT] && placeIn(warning) === warningCell && [...groupsAt].filter(([n]) => n.parent === f13.sem).every(([n, x]) => n.x === x.x && n.y === x.y), '13: a section dragged out gains no record, a reordered one keeps its place, and nothing on the other page moves');
    for (const st of steps) f13.vars.splice(f13.vars.indexOf(st), 1);
    await draw(f13.api, contract, { tables: [PRIMARY] });
    ok(target.height === h0 && palettes.height === gh0, `13: and shrinks back by it (${palettes.height}, was ${gh0})`);
    // A FIRST-TIME TABLE FROM A FILTERED RUN joins its sheet in the plan's order.
    f13.vars.push({ id: 'VariableID:ref-legacy-new:0', name: 'refds/core/palette/zest/100', variableCollectionId: 'VariableCollectionId:core', resolvedType: 'COLOR', description: '', valuesByMode: { 'core:0': { r: 0.9, g: 0.8, b: 0.1, a: 1 } } });
    const rz = await draw(f13.api, contract, { tables: ['Zest — refds'] });
    const zest = tableFrame(f13.prim, 'Zest — refds');
    ok(rz.tables[0]?.status === 'created' && zest?.parent === guidesOf(palettes), '13: a table a filtered run draws for the first time joins its sheet');
    f13.vars.pop();
    zest?.remove();

    // NAMED IN ANY CASE, OR BY KEY.
    const r3 = await draw(f13.api, contract, { tables: ['primary — REFDS', 'color|variablecollectionid:color|pds3/color/text'] });
    ok(JSON.stringify(r3.tables.map((t) => t.title)) === JSON.stringify([PRIMARY, 'Text — pds3']) && r3.unmatched.length === 0, `13: a table is named by its title in any case, or by its key (${r3.tables.map((t) => t.title).join(', ')})`);

    // A NAME THAT MATCHES NOTHING is reported by name, with the first 8 of the 65 titles this run can draw and a count
    // of the rest, and is not a pass.
    const r4 = await draw(f13.api, contract, { tables: [PRIMARY, 'Primry — refds'] });
    const s4 = styleGuideSummary(r4);
    const first8 = 'Overview, in use, Overview, palette, Core — refds base, Primary — refds, Neutral — refds, Accent — refds, Success — refds, Warning — refds';
    ok(JSON.stringify(r4.unmatched) === JSON.stringify(['Primry — refds']) && s4.summary.includes(`No table is titled or keyed "Primry — refds"; the tables this run can draw are ${first8} and 57 more`),
      `13: an unknown name is reported by name, with the first 8 titles this run can draw and "and 57 more" (${s4.summary.slice(0, 160)})`);
    ok(!s4.ok && s4.headline === '⚠ 1 drawn, 1 not found', `13: an unknown name is not a pass: "⚠ 1 drawn, 1 not found" (got "${s4.headline}")`);
    const r5 = await draw(f13.api, contract, { tables: ['Nope'] });
    const s5 = styleGuideSummary(r5);
    ok(r5.tables.length === 0 && !s5.ok && s5.headline === '✗ no table matched' && r5.deleted.length === 0 && tablesOn(f13.prim).length + tablesOn(f13.sem).length === 65,
      `13: a filter that matches nothing draws nothing, deletes nothing and says so: "✗ no table matched" (got "${s5.headline}")`);
    const p13 = planStyleGuide({ collections: f13.cols, variables: f13.vars }, contract, { types: ['dimension'], tables: [PRIMARY] });
    ok(JSON.stringify(p13.unmatched) === JSON.stringify([PRIMARY]) && p13.notes.includes(`No table is titled or keyed "${PRIMARY}"; this run draws no tables`), '13: a name asked for in a run that draws no color is still reported');

    // A RENAMED GROUP, drawn under its new title by a filtered run: the new table is created, and the old one, which
    // Prism3 no longer draws, stays until an unfiltered run judges it — and the report says so.
    for (const v of f13.vars) if (v.name.startsWith('refds/core/palette/info/')) v.name = v.name.replace('/info/', '/notice/');
    const r6 = await draw(f13.api, contract, { tables: ['Notice — refds'] });
    ok(r6.tables.length === 1 && r6.tables[0].status === 'created' && !!tableFrame(f13.prim, 'Info — refds')
      && styleGuideSummary(r6).summary.includes('Style guide — Info — refds stays in place: Prism3 no longer draws it, and a run filtered to named tables deletes nothing. The next run without a Tables filter decides whether to delete it'),
      `13: a filtered run that draws a renamed group's new table says the old one stays until a run without a Tables filter (${styleGuideSummary(r6).summary.slice(0, 200)})`);
  }
  console.log('14. one table at a time, yielding to the host (#1778)');
  {
    const y = await fullFile();
    const titles = planStyleGuide({ collections: y.cols, variables: y.vars }, contract).tables.map((t) => t.title);
    // The largest table since the Inverse table split per family (#2801): Interactive, 55 roles.
    const INV = titles.indexOf('Interactive');
    const readings: StyleGuideProgress[] = [];
    const perReading = new Map<number, number>();
    let reading = -1;
    // Inside the 55-row Interactive table: the rows placed at each yield, read off the shim's own grid.
    const rowsAt: number[] = [];
    const yieldTo = async (): Promise<void> => {
      perReading.set(reading, (perReading.get(reading) ?? 0) + 1);
      if (reading === INV) {
        const t = tableFrame(y.sem, 'Interactive');
        rowsAt.push(rowsIn(t).length);
      }
      await fastYield();
    };
    await draw(y.api, contract, {}, { yieldTo, onProgress: (p) => { readings.push(p); reading = p.done; } });
    ok(INV >= 0 && JSON.stringify(readings.map((p) => `${p.done}/${p.total}`)) === JSON.stringify(Array.from({ length: 35 }, (_, i) => `${i}/34`)),
      `14: progress reads 0 of 34, then after each table 1 of 34 … 34 of 34 (${readings.slice(0, 3).map((p) => `${p.done}/${p.total}`).join(', ')}…)`);
    ok(readings[INV + 1]?.title === 'Interactive' && readings.slice(1).every((p) => p.tableMs >= 0), '14: each reading names the table just drawn and what it cost');
    const silent = Array.from({ length: 32 }, (_, i) => i + 1).filter((k) => !perReading.get(k));
    ok(silent.length === 0, `14: the host gets control back after every table (none after table ${silent.join(', ')})`);
    const gaps = rowsAt.map((n, i) => n - (i ? rowsAt[i - 1] : 0));
    // 64 rows since #3346 (55 before), 54 since #4604 (Hover fill None dropped the nine overlay rows and the selected
    // subtle fill), 62 since #5185 slice E (the solid-tint wash's subtle fills), 64 since
    // #5185 slice C (the slider halo's 2): a yield falls every eighth
    // row, its headings' rows counted.
    ok(rowsAt.length >= 8 && rowsAt[rowsAt.length - 1] >= 56 && Math.max(...gaps) <= 10,
      `14: the 68-row Interactive table yields while its rows are placed, never more than 10 rows apart (${rowsAt.length} yields, the last after row ${rowsAt[rowsAt.length - 1]}, largest gap ${Math.max(0, ...gaps)} rows)`);
  }
  console.log('15. one run at a time, through the run guard (#1785, #1957)');
  {
    // The guard `main.ts` routes the panel and the agent link through, used the way its `guarded` uses it: `busy`
    // checked, then `run`, with no await between. A run draws the prism3 file; at its third yield, mid-table, a
    // second run is asked for through the same guard.
    const guard = createRunGuard();
    const request = <T>(fn: () => Promise<T>): Promise<{ ran: true; value: T } | { ran: false; message: string }> => {
      if (guard.busy()) return Promise.resolve({ ran: false, message: busyMessage('style-guide') });
      let value!: T;
      return guard.run('style-guide', async () => { value = await fn(); }).then(() => ({ ran: true as const, value }));
    };
    const f15 = await fullFile();
    const hold: { second?: ReturnType<typeof request<StyleGuideResult>> } = {};
    let yields = 0;
    const yieldTo = async (): Promise<void> => {
      if (++yields === 3) hold.second = request(() => draw(f15.api, contract));
      await fastYield();
    };
    const first = await request(() => draw(f15.api, contract, {}, { yieldTo }));
    const second = await hold.second;
    ok(first.ran && second?.ran === false && second.message === 'Style guides is already running. Try again when it finishes.',
      `15: a run asked for while another is mid-yield is refused, in the guard's words (${JSON.stringify(second && (second.ran ? 'ran' : second.message))})`);
    const wraps = [...tablesOn(f15.prim), ...tablesOn(f15.sem)];
    const keys = new Set(wraps.map((w) => w.pluginData['prism3-style-guide']));
    ok(wraps.length === 34 && keys.size === 34 && wraps.every((w) => w.parent?.type !== 'PAGE' && (w.name.endsWith('Interactive') || w.name.endsWith('Inverse interactive') || w.name.endsWith('every mode') || w.name.endsWith('Overview, in use') || w.children.filter((c) => c.pluginData['prism3-style-guide-part'] === 'table').length === 1))
      && first.ran && first.value.tables.length === 34 && first.value.tables.every((t) => t.status === 'created')
      && pageFrames(f15.prim).length === 1 && pageFrames(f15.sem).length === 7,
      `15: exactly one set of tables results: 34, each key once, the palettes on one sheet and the roles on five beside the Overview and one card, each with one set of rows (${wraps.length} tables, ${keys.size} keys)`);
    const third = await request(() => draw(f15.api, contract, { collections: ['legacy'] }));
    ok(third.ran && !guard.busy('style-guide'), '15: once that run reports, the next is let through');
  }
  console.log('16. phase 2: dimension tables (#259)');
  console.log('17. phase 2: font variables (#259)');
  console.log('18. phase 2: text styles (#259)');
  console.log('19. phase 2: rerun, the tables filter, the phase boundary, an unbound specimen (#259)');
  console.log('20. the title cell, on every table type (owner decision 15)');
  console.log('21. the review of 4faeb98a: variable kinds, a refused resize, fonts loaded, pinned before bound, superseded phase-2 tables');
  {
    // (1) A FLOAT IS A LENGTH ONLY WHEN ITS SCOPES OR NAME SAY SO. Literal fixtures, one per shape the review found on
    // the reference/ exports (Prism2, Ref Legacy), plus camelCase names and a FLOAT nothing places.
    const kindOf = (name: string, scopes: string[] = [], resolvedType = 'FLOAT'): string | null =>
      varKind({ id: name, name, variableCollectionId: 'c', resolvedType, valuesByMode: {}, scopes });
    const shapes: [string, string[], string, string][] = [
      ['pds/motion/duration/fast', [], 'FLOAT', 'duration'],
      ['pds/motion/transition/enter/delay', [], 'FLOAT', 'duration'],
      ['pds/motion/easing/ease-in', [], 'STRING', 'motion'],
      ['pds/shadow/md/top/offsetY', ['EFFECT_FLOAT'], 'FLOAT', 'effect'],
      ['pds/shadow/md/bottom/blur', [], 'FLOAT', 'effect'],
      ['pds/color/gradient/brand/primary/stops/0/position', [], 'FLOAT', 'gradient'],
      ['pds/color/gradient/brand/primary/angle', [], 'FLOAT', 'gradient'],
      ['refds/font/paragraph-spacing/16', ['PARAGRAPH_SPACING'], 'FLOAT', 'paragraphSpacing'],
      ['brand/text/paragraphSpacing/body', [], 'FLOAT', 'paragraphSpacing'],
      ['pds/font/lineHeight/body/default', [], 'FLOAT', 'lineHeight'],
      ['refds/font/lineheight/1p1', [], 'FLOAT', 'lineHeight'],
      ['pds/font/letterSpacing/tight', [], 'FLOAT', 'letterSpacing'],
      ['brand/fade/disabled', ['OPACITY'], 'FLOAT', 'opacity'],
      ['pds/dimension/4', [], 'FLOAT', 'scale'],
      ['pds3/core/dimension/4', ['WIDTH_HEIGHT', 'GAP', 'CORNER_RADIUS', 'STROKE_FLOAT'], 'FLOAT', 'scale'],
    ];
    // Figma's motion types (#2412) are motion by TYPE, under any name, and so named as a later phase rather than dropped.
    ok(kindOf('pds3/motion/stagger', ['ALL_SCOPES'], 'TIMING') === 'duration' && kindOf('pds3/motion/spring/snappy', ['ALL_SCOPES'], 'EASING') === 'motion',
      `21: a TIMING is a duration and an EASING is motion, whatever the name (${kindOf('pds3/motion/stagger', ['ALL_SCOPES'], 'TIMING')}, ${kindOf('pds3/motion/spring/snappy', ['ALL_SCOPES'], 'EASING')})`);
    const wrong = shapes.filter(([n, sc, t, k]) => kindOf(n, sc, t) !== k).map(([n, sc, t, k]) => `${n} → ${kindOf(n, sc, t)}, not ${k}`);
    ok(wrong.length === 0, `21: each reviewed shape takes its own kind: durations, a shadow by scope and by name, gradient stops, a paragraph spacing by scope and by name, camelCase line heights and letter spacing (${wrong.join('; ')})`);
    ok(kindOf('misc/ratio/golden') === 'other' && kindOf('misc/ratio/golden', ['ALL_SCOPES']) === 'other',
      `21: a FLOAT neither its scopes nor its name place is "other", never a length (misc/ratio/golden → ${kindOf('misc/ratio/golden')})`);
    // Planned: only the two scales draw as dimensions; the opacity draws as one (#2353), and every other shape is named as
    // a later phase, never a bracket.
    const legacy: SgCatalog = {
      collections: [{ id: 'L', name: 'legacy', modes: [{ modeId: 'L:0', name: 'Default' }], defaultModeId: 'L:0' }],
      variables: shapes.concat([['misc/ratio/golden', [], 'FLOAT', 'other']]).map(([name, scopes, resolvedType], i) =>
        ({ id: `V:${i}`, name, variableCollectionId: 'L', resolvedType, valuesByMode: { 'L:0': resolvedType === 'STRING' ? 'ease-in' : 200 }, scopes })),
    };
    const lp = planStyleGuide(legacy, null, { types: ['dimension'] });
    const lpOpen = planStyleGuide(legacy, null, {});
    const dimRows = lp.tables.flatMap((t) => t.rows.map((r) => r.name));
    ok(JSON.stringify(dimRows) === JSON.stringify(['pds/dimension/4', 'pds3/core/dimension/4']),
      `21: planned, only the two scales are drawn as dimensions: no duration, shadow, gradient or paragraph spacing is a "200px · 12.5rem" bracket (${dimRows.join(', ')})`);
    ok(lpOpen.notes.includes('Not drawn until a later phase: 2 duration, 1 motion, 2 shadow and effect, 2 gradient, 2 paragraph spacing, 1 other number or string variables'),
      `21: each is reported as not drawn until a later phase, by kind (${lpOpen.notes.join(' / ')})`);

    // (1b) A ROLE IS A ROLE OF ITS PROPERTY (#4488): a line height's and a letter spacing's roles were drawn as sizes.
    ok(kindOf('pds3/core/font/line-height-role/tight') === 'lineHeight' && kindOf('pds3/core/font/letter-spacing-role/wide') === 'letterSpacing' && kindOf('pds3/core/font/weight-role/strong') === 'fontWeight', '21: a font role takes the kind of what it is a role of');

    // (2) A BIND THE HOST REFUSES: the run completes, and each is counted and named by table and token.
    const rz = await phase2File();
    refuseBinding = true;
    let rr: StyleGuideResult;
    try { rr = await draw(rz.api, contract, { tables: ['Space'] }); } finally { refuseBinding = false; }
    const rs = styleGuideSummary(rr);
    // 18 of the 19: space/0 draws nothing, so it binds nothing (owner decision, live QA of 0.210.0).
    ok(rr.tables[0]?.status === 'created' && rr.unbound === 18 && rs.summary.includes('18 spacing specimens are not bound to their variable') && rs.headline === '⚠ 18 specimens unbound',
      `21: a padding bind the host refuses is counted and named, and the run completes: ${rr.unbound} — "${rs.headline}" (${rr.misses.join(' / ').slice(0, 300)})`);

    // (3) A BAR FOLLOWS ITS VARIABLE, twice over on each half, so it is four times the value; a 0 draws no bar.
    const sp3 = await phase2File();
    await draw(sp3.api, contract, { tables: ['Space'] });
    const rowOf3 = (end: string): N => rowsIn(tableFrame(sp3.sem, 'Space')).find((k) => k.name.endsWith(`/${end}`))!, bars = (end: string): N[] => rowOf3(end).findAll((k) => k.name === 'Mark');
    const four = (end: string): number => bars(end).filter((b) => b.visible !== false).reduce((n, b) => n + b.width, 0);
    ok(four('050') === 16 && four('1200') === 384 && bars('0').every((b) => b.visible === false), `21: space/050 is a bar 16 wide, 1200 one of 384, 0 none (${four('050')}, ${four('1200')})`);
    ok(JSON.stringify(wordsOf(rowOf3('050'))) === JSON.stringify(['050', '4px', '0.25rem']), `21: beside its value (${wordsOf(rowOf3('050')).join(' | ')})`);
    sp3.vars.find((v) => v.name === 'pds3/core/dimension/4')!.valuesByMode['core:0'] = 5;
    ok(four('050') === 20, `21: the bar follows its variable live, with no rerun: 4 set to 5 makes it 20 (${four('050')})`);

    // (4) FONTS, LOADED BEFORE THEY ARE BOUND, IN THE MODE PINNED FIRST. A family that varies by mode, whose default mode
    // (product) is the SECOND: the sample is in the first, the one its value is printed for. A weight at 800 (Inter Extra
    // Bold, which Set up file never loads); a text style in a font no other test uses. The shim throws on any unloaded.
    const fc21 = page(FC), prim21 = page(PRIM), sem21 = page(SEM);
    const cols21: ShimCol[] = [{ id: 'VariableCollectionId:bf', name: 'brand-fonts', modes: [{ modeId: 'bf:0', name: 'editorial' }, { modeId: 'bf:1', name: 'product' }], defaultModeId: 'bf:1' }];
    const vars21: ShimVar[] = [
      { id: 'VariableID:bf:0', name: 'brand/font/family/body', variableCollectionId: 'VariableCollectionId:bf', resolvedType: 'STRING', description: '', valuesByMode: { 'bf:0': 'Proof Serif', 'bf:1': 'Proof Sans' }, scopes: ['FONT_FAMILY'] },
      { id: 'VariableID:bf:1', name: 'brand/font/weight/heavy', variableCollectionId: 'VariableCollectionId:bf', resolvedType: 'FLOAT', description: '', valuesByMode: { 'bf:0': 800, 'bf:1': 800 }, scopes: ['FONT_WEIGHT'] },
    ];
    const styles21: ShimStyle[] = [{ id: 'S:proof:', name: 'proof/mono', description: '', fontName: { family: 'Proof Mono', style: 'Medium' }, fontSize: 14, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 }, paragraphSpacing: 0, textDecoration: 'NONE', boundVariables: {} } as unknown as ShimStyle];
    const s21 = makeShim([page('Cover'), prim21, sem21, fc21], cols21, vars21, styles21);
    const r21 = await draw(s21.api, contract);
    const sample = (w: N | undefined): N | undefined => w?.findOne((k) => k.name === 'Mark') ?? undefined;
    const fam = sample(tableFrame(prim21, 'Font family')), famRow = rowsIn(tableFrame(prim21, 'Font family'))[0];
    ok(s21.world.loads.includes('Proof Serif Regular') && fam?.boundVariables.fontFamily?.id === 'VariableID:bf:0' && fontId(fam?.fontName) === 'Proof Serif Regular' && fam?.explicitVariableModes['VariableCollectionId:bf'] === 'bf:0',
      `21: pinned before bound: the sample is in the first mode, not the collection's default, in a font loaded first (${fontId(fam?.fontName)}, bound ${fam?.boundVariables.fontFamily?.id})`);
    ok(wordsOf(famRow)[1] === 'Proof Serif, Proof Sans on product', `21: and its value names the other mode's (${wordsOf(famRow).join(' | ')})`);
    const heavy = sample(tableFrame(prim21, 'Font weight'));
    ok(heavy?.boundVariables.fontWeight?.id === 'VariableID:bf:1' && s21.world.loads.some((f) => f.endsWith('Extra Bold')), `21: a weight is bound after the sample's family at that weight is loaded (${fontId(heavy?.fontName)})`);
    const mono = sample(tableFrame(sem21, 'Text styles'));
    ok(s21.world.loads.includes('Proof Mono Medium') && mono?.textStyleId === 'S:proof:', `21: a text style is applied after its font, Proof Mono Medium, is loaded (style ${mono?.textStyleId || 'not applied'})`);
    ok(r21.unbound === 0, `21: every font sample bound: ${r21.unbound} unbound (${r21.misses.join(' / ')})`);

    // (5) SUPERSEDED TABLES. An unedited dimension table (density, regrouped) and text-style table (every style moved under
    // brand/, so its key moves) are deleted. A regrouping moves each table's key while its variables stay.
    const sp = await phase2File();
    await draw(sp.api, contract);
    for (const v of sp.vars) { if (/^density\//.test(v.name)) v.name = v.name.replace(/^density\//, 'dense/'); }
    for (const st of sp.styles) st.name = `brand/${st.name}`;
    const sup = await draw(sp.api, contract);
    ok(JSON.stringify([...sup.deleted].sort()) === JSON.stringify(['Style guide — Density', 'Style guide — Text styles']) && !tableFrame(sp.prim, 'Density') && !sup.kept.length,
      `21: an unedited superseded dimension table and text-style table are deleted (deleted ${JSON.stringify(sup.deleted)}; kept ${JSON.stringify(sup.kept)})`);
    const tsNow = tablesOn(sp.sem).filter((w) => w.name === 'Style guide — Text styles');
    ok(tsNow.length === 1 && tsNow[0].pluginData['prism3-style-guide'] === 'typography|text-styles|brand', `21: the text styles are drawn once, under their new key (${tsNow.map((w) => w.pluginData['prism3-style-guide']).join(', ')})`);
  }
  console.log("22. the owner's cell structure (the live run of 4faeb98a): every spacing specimen sized, the bracket's right edge carried");
  console.log('23. groups (#2801, Q378): titled groups down the page in the engine table\'s order, guides in their group\'s grid');
  console.log('24. the review of f3bb76cd: no silent spacing miss, one verdict per specimen, a new table that pushes its row down');
  console.log('25. REM on and REM off on every dimension and font-variable table (#2153)');
  {
    // A table of lengths (dimension, font size, a line height or a letter spacing in px) prints REM beside its value when REM
    // is on; a family, a weight or an opacity never does, nor does a line height or a letter spacing kept as a share of the
    // size (#4488). The lists are typed, one title each, read off the fixture's collections.
    const LENGTHS = ['Density', 'Dimension', 'Step', 'Control height', 'Space', 'Radius', 'Font size', 'Line height', 'Letter spacing'];
    const TITLES = JSON.stringify([...LENGTHS, 'Font family', 'Font weight', 'Font weight roles', 'Opacity'].sort());
    const REM_CELL = /^(-?\d+(\.\d+)?rem|—)$/;

    // THE PLAN: every cell's `rem`: set on a table of lengths with REM on, unset otherwise.
    const fx = phase2Variables();
    const catalog: SgCatalog = { collections: fx.cols, variables: fx.vars, textStyles: fx.styles };
    for (const [setting, rem, want] of [['on', undefined, LENGTHS], ['off', false, []]] as const) {
      const plan = planStyleGuide(catalog, contract, rem === false ? { rem } : {});
      const tables = plan.tables.filter((t) => t.type !== 'typography');
      ok(JSON.stringify(tables.map((t) => t.title).sort()) === TITLES, `25: REM ${setting}: the plan has the 13 dimension, opacity and font-variable tables (${tables.map((t) => t.title).join(', ')})`);
      const wrongCells = tables.flatMap((t) => {
        const hasRem = (want as readonly string[]).includes(t.title);
        return t.rows.flatMap((r) => r.cells.filter((c) => hasRem ? !(typeof c.rem === 'string' && REM_CELL.test(c.rem)) : c.rem !== undefined)
          .map((c) => `${t.title} ${r.token} ${c.modeName}: ${String(c.rem)}`));
      });
      const cellCount = tables.reduce((n, t) => n + t.rows.reduce((m, r) => m + r.cells.length, 0), 0);
      ok(cellCount > 0 && wrongCells.length === 0, `25: REM ${setting}: every planned cell ${setting === 'on' ? 'of a length table has its REM, and no family or weight cell has one' : 'has no REM'} (${cellCount} cells${wrongCells.length ? `; ${wrongCells.slice(0, 4).join(' / ')}` : ''})`);
    }
  }
  console.log('26. the Build style guides page: what the file holds, and whether Set up file has run (S11.2)');
  {
    // THE TABLES THE PAGE OFFERS, typed here: the prism3 file's 31, in draw order (section 14 counts the same run).
    const PRISM3_TITLES = ['Overview, in use', 'Overview, palette', 'Core — base', 'Primary', 'Neutral', 'Accent', 'Success', 'Warning', 'Info', 'Danger', 'Black alpha', 'White alpha',
      'Background', 'Foreground', 'Text', 'Border', 'Icon', 'Interactive', 'Disabled', 'Scrim', 'Glass', 'Veil', 'Field', 'Track', ...SEM_INVERSE, 'Colors in every mode', 'Legacy'];
    const f25 = await fullFile();
    const cat = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, isSetUp(f25.api.root));
    ok(JSON.stringify(cat.tables.map((t) => t.title)) === JSON.stringify(PRISM3_TITLES) && cat.tables.every((t) => t.kind === 'color')
      && cat.tables.filter((t) => t.page === 'Semantic tokens').length === 23 && cat.tables.filter((t) => t.page === 'Primitive tokens').length === 11,
      `26: the page is offered the 34 tables in draw order, all color, 23 semantic and 11 primitive, named without "↳" (${cat.tables.slice(0, 3).map((t) => `${t.title}@${t.page}`).join(', ')}…)`);
    ok(JSON.stringify(cat.collections.map((c) => `${c.name}:${c.modes.join('/')}:${c.items.length}`)) === JSON.stringify(['Overview::2', 'core:Default:164', 'color:light/dark/hc-light/hc-dark:278', 'legacy:Value:4', 'Modes::1']),   // 278 since #6693 (the tertiary text color and its inverse twin), 269 since #4604 (Hover fill None: 19 wash variables gone), 287 since #5185 slice E (solid-tint: 18 subtle fills), 289 with the 2 slider halos; 269 since #5185 slice B (the 20 subtle inks are opt-in); 270 since #5196 (the control track)
      `26: every collection, its modes and every variable in it (${cat.collections.map((c) => `${c.name} ${c.items.length}`).join(', ')})`);
    const item = (n: string) => cat.collections.flatMap((c) => c.items).find((i) => i.name === n);
    ok(cat.tables[item('pds3/color/text/primary')!.table]?.title === 'Text' && cat.tables[item('pds3/core/palette/primary/500')!.table]?.title === 'Primary'
      && item('pds3/core/palette/white')?.value === '#FFFFFF' && item('pds3/color/background/secondary')?.value === '#F0F1F1' && item('pds3/core/palette/transparent')?.value === '#000000 · 0%',
      `26: a variable names the table it is drawn in, and its value in the default mode (text/primary in ${cat.tables[item('pds3/color/text/primary')!.table]?.title}; white ${item('pds3/core/palette/white')?.value})`);
    // #4762 (owner decision B, 2026-12-02): before any draw, no table reads as drawn, so Update file offers no style guides.
    // (mutation: `drawnOf` answering `current` for a key the file does not hold → `26 #4762 undrawn`)
    const pages25 = f25.api.root.children as unknown as Parameters<typeof catalogFor>[3];
    const before = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, pages25);
    ok(before.tables.length === 34 && before.tables.every((t) => t.drawn === undefined),
      `26 #4762 undrawn: on a file that holds no style guide, no table reads as drawn (${before.tables.filter((t) => t.drawn).map((t) => t.title).join(', ')})`);
    // THE TREE AGREES WITH THE RUN: draw the file, then read each drawn table's rows back off the frame's own record
    // (the variable IDs the executor wrote), never off the plan. Every variable sits under the table that drew it.
    await draw(f25.api, contract);
    const byId = new Map(f25.vars.map((v) => [v.id, v.name]));
    const wrong: string[] = [];
    for (const w of [...tablesOn(f25.prim), ...tablesOn(f25.sem).filter((w) => !w.name.endsWith('every mode') && !w.name.startsWith('Style guide — Overview'))]) {
      const title = w.name.replace('Style guide — ', '');
      for (const id of Object.keys(JSON.parse(w.pluginData['prism3-style-guide-rows'] || '{}'))) {
        const it = item(byId.get(id) ?? '');
        if (!it || cat.tables[it.table]?.title !== title) wrong.push(`${byId.get(id)} in ${title}`);
      }
    }
    ok(wrong.length === 0 && cat.collections.flatMap((c) => c.items).every((i) => i.table >= 0),
      `26: every drawn row's variable is listed under the table that drew it (${wrong.length} not: ${wrong.slice(0, 3).join(', ')})`);
    // #4762: drawn just now, every table holds the rows a run would draw: all current. A table whose record no longer
    // matches (one row dropped from it, as a variable added since would) reads as changed, that table alone. Literals.
    // (mutation: `catalogFor` reading every drawn table as current → `26 #4762 changed`, alone)
    const after = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, pages25);
    ok(after.tables.length === 34 && after.tables.every((t) => t.drawn === 'current'),
      `26 #4762 current: just drawn, every table reads as current (${after.tables.filter((t) => t.drawn !== 'current').map((t) => `${t.title}:${t.drawn}`).join(', ')})`);
    const textTable = tablesOn(f25.sem).find((w) => w.name === 'Style guide — Text')!;
    const textRows = textTable.pluginData['prism3-style-guide-rows'];
    const rec = JSON.parse(textTable.pluginData['prism3-style-guide-rows']) as Record<string, unknown>;
    delete rec[Object.keys(rec)[0]];
    textTable.pluginData['prism3-style-guide-rows'] = JSON.stringify(rec);
    const stale = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, pages25);
    ok(JSON.stringify(stale.tables.filter((t) => t.drawn === 'changed').map((t) => t.title)) === JSON.stringify(['Text'])
      && stale.tables.filter((t) => t.drawn === 'current').length === 33,
      `26 #4762 changed: a table whose rows a run would redraw reads as changed, and only it (${stale.tables.filter((t) => t.drawn === 'changed').map((t) => t.title).join(', ')})`);
    // #4762 (review nit 2): a table stale only because a variable was renamed, its values the same, reads as changed too:
    // the record's name for one row differs from the plan's. The record the run wrote is put back first, so only the rename differs.
    // (mutation: `catalogFor`'s `drawn` ignoring `renamed` → `26 #4762 renamed`, alone)
    textTable.pluginData['prism3-style-guide-rows'] = textRows;
    const restored = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, pages25);
    const renamedRec = JSON.parse(textTable.pluginData['prism3-style-guide-rows']) as Record<string, { name: string; values: Record<string, string> }>;
    const firstId = Object.keys(renamedRec)[0];
    renamedRec[firstId] = { ...renamedRec[firstId], name: 'pds3/color/text/was-renamed' };
    textTable.pluginData['prism3-style-guide-rows'] = JSON.stringify(renamedRec);
    const renamed = catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, pages25);
    ok(restored.tables.every((t) => t.drawn === 'current')
      && JSON.stringify(renamed.tables.filter((t) => t.drawn === 'changed').map((t) => t.title)) === JSON.stringify(['Text']) && renamed.tables.filter((t) => t.drawn === 'current').length === 33,
      `26 #4762 renamed: a table whose only difference is a renamed variable reads as changed, and only it (${renamed.tables.filter((t) => t.drawn === 'changed').map((t) => t.title).join(', ')}; restored ${restored.tables.filter((t) => t.drawn !== 'current').length} not current)`);
    // A designer's copy on a token page carries the record, but its mark names the table it was copied from: not the
    // table. A frame marked as its own on a page no table is drawn on is not one either.
    const copyOn = (pageName: string, ownMark: boolean): readonly { name: string; drawn?: string }[] => {
      const pg = page(pageName);
      const copy = new N('FRAME');
      copy.pluginData = { ...textTable.pluginData };
      if (ownMark) copy.pluginData['prism3-style-guide-mark'] = `${pg.id}|${copy.id}`;
      pg.appendChild(copy);
      return catalogFor({ collections: f25.cols, variables: f25.vars }, contract, true, [pg] as unknown as Parameters<typeof catalogFor>[3]).tables.map((t) => ({ name: t.title, drawn: t.drawn }));
    };
    const copied = copyOn(SEM, false);
    const offPage = copyOn('Scratch', true);
    ok(copyOn(SEM, true).filter((t) => t.drawn).length === 1 && copied.every((t) => t.drawn === undefined) && offPage.every((t) => t.drawn === undefined),
      `26 #4762 copy: a copy that does not name itself, or a table on another page, is not the table (${copied.filter((t) => t.drawn).map((t) => t.name)}; ${offPage.filter((t) => t.drawn).map((t) => t.name)})`);
    ok(cat.setUp === true, '26: the file with both cell sets and both token pages is set up');
    const bare = makeShim([page('Cover'), page(PRIM), page(SEM)], [], []);
    const fc25 = page(FC);
    const noPages = makeShim([page('Cover'), fc25], [], []);
    ok(isSetUp(bare.api.root) === false && isSetUp(noPages.api.root) === false,
      `26: the token pages with nothing setup builds after them, or the cell sets without the pages, are not set up (${isSetUp(bare.api.root)}, ${isSetUp(noPages.api.root)})`);
    // PHASE 2'S FILE: a text style under the text-style table, and (#2353) an opacity under the Opacity table. Nothing in
    // it is left for a later phase now; table -1 is asserted in 35.
    const f25b = await phase2File();
    const cat2 = catalogFor({ collections: f25b.cols, variables: f25b.vars, textStyles: f25b.styles }, contract, true);
    const all2 = cat2.collections.flatMap((c) => c.items);
    const ts = cat2.collections.find((c) => c.textStyles);
    ok(ts?.name === 'Text styles' && ts.items.length === 68 && ts.items.every((i) => cat2.tables[i.table]?.title === 'Text styles' && cat2.tables[i.table]?.kind === 'text'),
      `26: the 68 text styles are listed last, as "Text styles", each under the text-style table (${ts?.items.length})`);
    const later = all2.filter((i) => i.table < 0).map((i) => i.name);
    const tableOf2 = (name: string): string | undefined => cat2.tables[all2.find((i) => i.name === name)?.table ?? -1]?.title;
    ok(later.length === 0 && tableOf2('pds3/opacity/50') === 'Opacity' && tableOf2('pds3/space/050') === 'Space',
      `26: an opacity is listed under the Opacity table and a space under Space, and nothing is left with no table (${tableOf2('pds3/opacity/50')}; ${later.length} with none: ${later.slice(0, 3).join(', ')})`);
    ok(cat2.tables.some((t) => t.kind === 'dimension' && t.title === 'Space') && cat2.tables.some((t) => t.kind === 'font' && /^Font size/.test(t.title)),
      `26: the page's four kinds: Space is spacing and size, Font size a font variable (${[...new Set(cat2.tables.map((t) => t.kind))].join(', ')})`);
  }
  console.log('27. a run table by table: its list, then each table drawing and done (S11.2, owner decision P1)');
  {
    const f26 = await fullFile();
    const events: string[] = [];
    let listed: string[] = [];
    await draw(f26.api, contract, {}, { onPlan: (ts) => { listed = ts.map((t) => t.title); }, onTable: (e) => events.push(`${e.index}:${e.status}`) });
    const want = Array.from({ length: 34 }, (_, i) => [`${i}:drawing`, `${i}:done`]).flat();
    ok(listed.length === 34 && listed[0] === 'Overview, in use' && listed[33] === 'Legacy' && JSON.stringify(events) === JSON.stringify(want),
      `27: the run lists its 34 tables first, then each one drawing and then done, in order (${events.slice(0, 4).join(', ')}… ${events.length} moves)`);
  }
  console.log('28. one failed table does not stop the run, and Draw it again redraws that table alone (S11.2, owner decision P6)');
  {
    const f27 = await fullFile();
    // THE HOST REFUSES ONE TABLE: binding any Accent step throws, as a host refusing a write would.
    const realBind = f27.api.variables.setBoundVariableForPaint;
    let refuse = true;
    f27.api.variables.setBoundVariableForPaint = (paint: unknown, field: 'color', v: unknown) => {
      if (refuse && /\/palette\/accent\//.test(String((v as { name?: string }).name))) throw new Error('Accent refused');
      return realBind(paint, field, v);
    };
    const events: string[] = [];
    const keys: string[] = [];
    // A run that rethrows the host's error is this section's defect, so it fails here by name rather than crashing the suite.
    let r: StyleGuideResult;
    try {
      r = await draw(f27.api, contract, {}, { onPlan: (ts) => { keys.push(...ts.map((t) => t.key)); }, onTable: (e) => events.push(`${e.index}:${e.status}${e.reason ? `(${e.reason})` : ''}`) });
    } catch (e) {
      ok(false, `28: the run survives a table the host refuses, and does not throw (it threw "${(e as Error)?.message}")`);
      r = { tables: [], stale: [], replaced: [], deleted: [], kept: [], unbound: 0, notes: [], misses: [], unmatched: [] };
    }
    // The Overview's palette draws the Accent ramp too, so the host refuses it as well.
    const accent = 5;
    const failedT = r.tables.filter((t) => t.status === 'failed');
    ok(failedT.map((t) => t.title).join('|') === 'Overview, palette|Accent' && (failedT[0] as Extract<TableOutcome, { status: 'failed' }>).reason === 'Error: Accent refused'
      && r.tables.filter((t) => t.status === 'created').length === 32,
      `28: the Accent table fails with the host's words, and the run goes on to draw the other 32 (${r.tables.map((t) => t.status).filter((x) => x !== 'created').join(', ')}; ${r.tables.filter((t) => t.status === 'created').length} created)`);
    ok(events[accent * 2] === '5:drawing' && events[accent * 2 + 1] === '5:failed(Error: Accent refused)' && events[accent * 2 + 2] === '6:drawing' && events.length === 68,
      `28: the Accent table's moves read drawing, then failed with its reason, and the next table starts (${events.slice(10, 13).join(', ')})`);
    const v = styleGuideSummary(r);
    ok(!v.ok && v.headline === '⚠ 32 drawn, 2 failed' && v.summary.startsWith('Overview, palette: Error: Accent refused. '),
      `28: the verdict is "⚠ 32 drawn, 2 failed", not a pass, and the summary opens on the failed table and its reason (${v.headline}; ${v.summary.slice(0, 40)}…)`);
    // DRAW IT AGAIN: the host now takes the binding, and the page redraws the one table by its key.
    refuse = false;
    const others = [...tablesOn(f27.prim), ...tablesOn(f27.sem)].filter((w) => w.pluginData['prism3-style-guide'] !== keys[accent]);
    const prints = new Map(others.map((w) => [w, w.pluginData['prism3-style-guide-print']]));
    const again: string[] = [];
    const r2 = await draw(f27.api, contract, { tables: [keys[accent]] }, { onTable: (e) => again.push(`${e.index}:${e.status}`) });
    const acc = tableFrame(f27.prim, 'Accent');
    ok(r2.tables.length === 1 && r2.tables[0].title === 'Accent' && r2.tables[0].status !== 'failed' && JSON.stringify(again) === JSON.stringify(['0:drawing', '0:done'])
      && styleGuideSummary(r2).headline === '✓ style guide: 1 table' && !!acc && stepsIn(acc).filter((x) => boundId(x.mark.fills) !== undefined).length === 20,
      `28: Draw it again draws Accent alone, its 20 swatches bound this time (${r2.tables.map((t) => `${t.title} ${t.status}`).join(', ')}; ${styleGuideSummary(r2).headline})`);
    ok(tablesOn(f27.prim).filter((w) => w.name === 'Style guide — Accent').length === 1 && [...prints].every(([w, p]) => w.pluginData['prism3-style-guide-print'] === p),
      `28: there is one Accent table, and no other table moved (${[...prints].filter(([w, p]) => w.pluginData['prism3-style-guide-print'] !== p).length} changed)`);
  }
  console.log('29. Cancel stops after the table being drawn, and deletes nothing (S11.2, owner decision P7)');
  {
    const f28 = await fullFile();
    await draw(f28.api, contract);
    // The Legacy group is emptied: an unfiltered run that finishes deletes its unedited table (section 6).
    const legacy = f28.vars.filter((v) => v.name.startsWith('legacy/'));
    for (const v of legacy) f28.vars.splice(f28.vars.indexOf(v), 1);
    let done = 0;
    const r = await draw(f28.api, contract, {}, { onTable: (e) => { if (e.status === 'done') done++; }, stop: () => done >= 3 });
    ok(r.tables.length === 3 && JSON.stringify(r.stopped) === JSON.stringify({ done: 3, total: 33 }) && done === 3,
      `29: a stop read after the third table ends the run there: 3 of 33 reached (${r.tables.length} outcomes; ${JSON.stringify(r.stopped)})`);
    ok(r.deleted.length === 0 && r.stale.length === 0 && !!tableFrame(f28.prim, 'Legacy'),
      `29: a stopped run judges no superseded table: the emptied Legacy table stays (deleted ${r.deleted.length}, stale ${r.stale.length})`);
    const v = styleGuideSummary(r);
    ok(v.ok && v.headline === '✓ style guide: 3 tables' && v.summary.includes('Stopped after table 3 of 33. The tables already drawn stay'),
      `29: the verdict counts the 3 tables and says where it stopped (${v.headline}; ${v.summary.slice(0, 120)})`);
    // The control: the same file, run to the end, deletes the Legacy table, so the stop is what kept it.
    const full = await draw(f28.api, contract);
    ok(!full.stopped && full.deleted.includes('Style guide — Legacy'), `29: run to the end, the same file deletes the Legacy table (${full.deleted.join(', ')})`);
    // A stop read after the LAST table is no stop.
    let n = 0;
    const last = await draw(f28.api, contract, {}, { onTable: (e) => { if (e.status === 'done') n++; }, stop: () => n >= 33 });
    ok(!last.stopped && last.tables.length === 33, `29: a stop that turns true only after the last table is not a stop (${JSON.stringify(last.stopped)})`);
  }
  console.log('30. the Ref Legacy master QA (2026-10-06): font-size rows, the palette swatch, the skip count, a filtered run (#2267, #2268, #2261, #2269)');
  console.log('31. inverse samples (#2331): only an inverse text, border or icon sample sits on the inverse background; every fill swatch fills its cell');
  {
    const inv = await fullFile();
    await draw(inv.api, contract, { tables: ['Inverse text', 'Inverse border', 'Inverse icon', 'Inverse background', 'Border', 'Text', 'Background'] });
    const idOf = (name: string): string | undefined => inv.vars.find((v) => v.name === name)?.id;
    const INV_GROUND = idOf('pds3/color/inverse/background/primary');
    const PAGE_GROUND = idOf('pds3/color/background/primary');
    const sample = (title: string): { mark?: N; ground?: N } => markOf(tableFrame(inv.sem, title), 'primary');
    const say = (x: { ground?: N }): string => (x.ground ? `on ${JSON.stringify(boundId(x.ground.fills) ?? null)}` : 'no such row');
    // The defect the owner reported: an inverse TEXT sample on white, where #F7F7F7 cannot be seen. Its path has an
    // `inverse` segment; the table's common prefix (`pds3/color/inverse`) does not count against that.
    for (const kind of ['text', 'border', 'icon']) {
      const c = sample(`Inverse ${kind}`);
      ok(!!INV_GROUND && boundId(c.ground?.fills) === INV_GROUND, `31: an inverse ${kind} sample (inverse/${kind}/primary) sits on the inverse background (${say(c)}; want ${INV_GROUND})`);
    }
    // THE OWNER'S FILE has no saved brand, so the run has no contract (the Ref Legacy copy, 2026-10-08): the ground then comes
    // from the path below the table's own prefix, `…/inverse`, which no longer says inverse. The detection reads the
    // whole name, so it still lands on the inverse background.
    const bare = await fullFile();
    await draw(bare.api, null, { tables: ['Inverse text'] });
    const bareText = markOf(tableFrame(bare.sem, 'Inverse text'), 'primary');
    ok(boundId(bareText.ground?.fills) === bare.vars.find((v) => v.name === 'pds3/color/inverse/background/primary')?.id,
      `31: with no saved brand (no contract), an inverse text sample still sits on the inverse background, detected from its whole path (${say(bareText)})`);
    const fill = sample('Inverse background');
    ok(boundId(fill.mark?.fills) === INV_GROUND && boundId(fill.ground?.fills) === PAGE_GROUND, `31: an inverse fill (inverse/background/primary) is its own swatch, on no backdrop (${say(fill)})`);
    // A non-inverse border (and text) sample is never on the inverse background: its page ground.
    for (const title of ['Border', 'Text']) {
      const c = sample(title);
      ok(!!PAGE_GROUND && boundId(c.ground?.fills) === PAGE_GROUND && boundId(c.ground?.fills) !== INV_GROUND, `31: a non-inverse ${title.toLowerCase()} sample sits on the page ground, not the inverse one (${say(c)})`);
    }
  }
  console.log('32. the chrome (#2336): every cell and the table are solid white, the row lines are drawn and run across every column, and a fill swatch fills its cell with no outline');
  console.log('33. the owner\'s QA of a real brand file (#2371): a mixed run never overlaps, no type-sets font-size table, font weight split, a family in a face it has');
  {
    /** Every pair of frames on a page whose boxes intersect: the groups and loose guides (#2801). */
    const overlapsOn = pageOverlaps;
    const GAP = 200;
    // (1) A MIXED RUN, filtered as the Style guides page sends it when not every table is picked: tables updated in place and
    // tables created in one run. The new one joins its sheet, in the plan's order; a new sheet starts beside the first.
    const mx = await phase2File();
    await draw(mx.api, contract, { tables: ['Dimension', 'Step'] });
    const mixed = await draw(mx.api, contract, { tables: ['Dimension', 'Density', 'Step'] });
    const sheet33 = guidesOf(groupFrame(mx.prim, 'Dimensions'))!;
    ok(JSON.stringify(mixed.tables.map((t) => `${t.title} ${t.status}`)) === JSON.stringify(['Dimension updated', 'Density created', 'Step updated']) && overlapsOn(mx.prim).length === 0
      && JSON.stringify(sheet33.children.map((k) => k.name.replace('Style guide — ', ''))) === JSON.stringify(['Dimension', 'Density', 'Step']),
      `33: a table created between two that are there takes its place in the plan's order (${sheet33.children.map((k) => k.name).join(', ')})`);
    await draw(mx.api, contract, { tables: ['Font family'] });
    const [vdims, vfonts] = [groupFrame(mx.prim, 'Dimensions')!, groupFrame(mx.prim, 'Fonts')!];
    ok(vfonts.x === vdims.x + vdims.width + GAP && vfonts.y === vdims.y && overlapsOn(mx.prim).length === 0, `33: a new sheet stands beside the first, ${GAP} from it (Fonts at ${vfonts.x},${vfonts.y})`);
    const mf = await phase2File();
    await draw(mf.api, contract, { tables: ['Dimension', 'Space', 'Font family'] });
    const all = await draw(mf.api, contract);
    ok(all.tables.some((t) => t.status === 'updated') && all.tables.some((t) => t.status === 'created') && overlapsOn(mf.prim).length === 0 && overlapsOn(mf.sem).length === 0,
      `33: an unfiltered mixed run overlaps nothing on either page (${[...overlapsOn(mf.prim), ...overlapsOn(mf.sem)].join('; ') || 'none'})`);

    // (2) NO FONT-SIZE TABLE FOR THE TEXT STYLES' RESPONSIVE COLLECTION (owner decision Q133 A): type-sets, desktop and
    // mobile, whose 11 sizes the Text styles table prints per mode (21 until #5205 decision 3 left display and title at one
    // weight). The count is the emission's own, read here.
    const tsNames = (JSON.parse(readFileSync(join(OUT, 'type-sets.desktop.json'), 'utf8')) as { variables: { name: string }[] }).variables.map((v) => v.name);
    const fx2 = phase2Variables();
    const cat2: SgCatalog = { collections: fx2.cols, variables: fx2.vars, textStyles: fx2.styles };
    const plan2 = planStyleGuide(cat2, contract);
    const tsTables = plan2.tables.filter((t) => t.type === 'fontSize' && t.collectionId === 'VariableCollectionId:ts');
    ok(tsNames.length === 11 && tsTables.length === 0 && plan2.tables.filter((t) => t.type === 'fontSize').map((t) => t.title).join() === 'Font size',
      `33: no font-size table for the type-sets collection; the one left is the primitives', titled "Font size" (${plan2.tables.filter((t) => t.type === 'fontSize').map((t) => `${t.title} ${t.collectionId}`).join(', ')})`);
    const page2 = catalogFor(cat2, contract, true);
    const tsItems = page2.collections.find((c) => c.name === 'type-sets')?.items ?? [];
    const inText = tsItems.filter((it) => page2.tables[it.table]?.title === 'Text styles');
    ok(tsItems.length === 11 && inText.length === 11,
      `33: the Build style guides page lists the 11 type-sets sizes under Text styles, not as a later phase (${inText.length} of ${tsItems.length}; ${tsItems.filter((it) => page2.tables[it.table]?.title !== 'Text styles').slice(0, 2).map((it) => `${it.name} → ${it.table}`).join(', ')})`);
    // An earlier run's type-sets table is superseded: drawn while the file had no text styles, deleted unedited once it does.
    const old2 = await phase2File();
    const kept2 = old2.styles.splice(0, old2.styles.length);
    await draw(old2.api, contract);
    const hadOld = !!tableFrame(old2.prim, 'Font size (type-sets)');
    old2.styles.push(...kept2);
    const re2 = await draw(old2.api, contract);
    ok(hadOld && !tableFrame(old2.prim, 'Font size (type-sets)') && re2.deleted.includes('Style guide — Font size (type-sets)') && !!tableFrame(old2.prim, 'Font size'),
      `33: a type-sets font-size table an earlier run drew is deleted, unedited, and the primitives' table is "Font size" (before: ${hadOld}; deleted: ${re2.deleted.join(', ') || 'none'})`);

    // (3) FONT WEIGHT SPLIT (owner decision Q133 A): the raw weights on Primitive tokens beside font family and size, the
    // weight roles on Semantic tokens. Which is which is read off the emission: a literal is a raw weight, an alias a role.
    const fontEm = (JSON.parse(readFileSync(join(OUT, 'core.font.json'), 'utf8')) as { variables: { name: string; resolvedType: string; alias: unknown; scopes?: string[] }[] }).variables
      .filter((v) => /\/core\/font\/weight(-role)?\//.test(v.name));
    const rawW = fontEm.filter((v) => !v.alias).map((v) => v.name);
    const roleW = fontEm.filter((v) => v.alias).map((v) => v.name);
    const tokensOf = (w: N | undefined): string[] => rowsIn(w).map((k) => k.name);
    const w3 = await phase2File();
    await draw(w3.api, contract, { types: ['fontWeight'] });
    const rawT = tableFrame(w3.prim, 'Font weight');
    const roleT = tableFrame(w3.sem, 'Font weight roles');
    ok(rawW.length === 6 && roleW.length === 5 && JSON.stringify(tokensOf(rawT)) === JSON.stringify(rawW) && JSON.stringify(tokensOf(roleT)) === JSON.stringify(roleW)
      && !tableFrame(w3.sem, 'Font weight') && !tableFrame(w3.prim, 'Font weight roles'),
      `33: the ${rawW.length} raw font weights are their own table on Primitive tokens and the ${roleW.length} weight roles theirs on Semantic tokens (primitive: ${tokensOf(rawT).join(', ')}; semantic: ${tokensOf(roleT).join(', ')})`);
    // (5) A FAMILY IN A FACE IT HAS: the owner's file has its display and title families in one face only, and the
    // specimen asked for the emission's cut. Here DM Sans (the display and title face since #5384; Instrument Serif since
    // #5185 slice E, Playfair Display before) has no Bold, the emission's `max` cut; the text styles set display and title
    // in its other cut, Medium, so the specimens take that face and stay bound to their variables, with no miss. (Before
    // #5384 the face was Instrument Serif without Regular, its styles moved to Italic.)
    const f5 = await phase2File();
    for (const st of f5.styles) if (st.fontName.family === 'DM Sans') st.fontName = { family: 'DM Sans', style: 'Medium' };
    f5.fontFails.add('DM Sans Bold');
    const r5 = await draw(f5.api, contract, { tables: ['Font family'] });
    const spec5 = (token: string): N | null => rowsIn(tableFrame(f5.prim, 'Font family')).find((k) => k.name.endsWith(`/${token}`))?.findOne((k) => k.name === 'Mark') ?? null;
    const say5 = (t: N | null): string => `${fontId(t?.fontName)}, bound ${t?.boundVariables.fontFamily?.id ?? 'nothing'}`;
    for (const role of ['display', 'title']) {
      const t = spec5(role);
      ok(fontId(t?.fontName) === 'DM Sans Medium' && t?.boundVariables.fontFamily?.id === f5.vars.find((v) => v.name === `pds3/core/font/family/${role}`)?.id,
        `33: the ${role} family, which has no Bold here, is set in its role's face and bound (${say5(t)})`);
    }
    ok(r5.unbound === 0 && !r5.misses.some((m) => /unavailable|not bound/.test(m)) && styleGuideSummary(r5).ok,
      `33: no family specimen unbound and no font named unavailable (${r5.unbound} unbound; ${r5.misses.join(' / ') || 'no misses'})`);
    // A family no text style uses, whose only face is Light Condensed: the first style the host lists for it.
    const f5b = await phase2File();
    f5b.vars.push({ id: 'VariableID:metrics:fam', name: 'metrics/font-family/condensed', variableCollectionId: 'VariableCollectionId:metrics', resolvedType: 'STRING', description: '', valuesByMode: { 'metrics:0': 'Proof Condensed' }, scopes: ['FONT_FAMILY'] });
    f5b.fontFails.add('Proof Condensed Regular');
    (f5b.api as unknown as { listAvailableFontsAsync: () => Promise<{ fontName: { family: string; style: string } }[]> }).listAvailableFontsAsync = async () =>
      [{ fontName: { family: 'Inter', style: 'Regular' } }, { fontName: { family: 'Proof Condensed', style: 'Light Condensed' } }];
    const r5b = await draw(f5b.api, contract, { tables: ['Font family (metrics)'] });
    const t5b = tableFrame(f5b.prim, 'Font family (metrics)')?.findOne((k) => k.name === 'Mark') ?? null;
    ok(fontId(t5b?.fontName) === 'Proof Condensed Light Condensed' && t5b?.boundVariables.fontFamily?.id === 'VariableID:metrics:fam' && r5b.unbound === 0 && !r5b.misses.some((m) => /unavailable/.test(m)),
      `33: #2371: a family with no text style and only a Light Condensed face is set in it and bound (${say5(t5b)}; ${r5b.misses.join(' / ') || 'no misses'})`);
  }
  console.log('35. batch 1 (#2353): border widths with the focus ring, icon size as a dimension, opacity with its swatch, font style as a Text styles column');
  {
    // THE FILE: phase 2's, plus the prism3 emission's border-width, focus, icon and layout collections (one mode each,
    // aliases pointed at the copies already in the file), and one font style no text style binds.
    const b1 = await phase2File();
    type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
    for (const [c, f] of [['border-width', 'border-width.json'], ['focus', 'focus.json'], ['icon', 'icon.json'], ['layout', 'layout.md.json']] as const) {
      b1.cols.push({ id: `VariableCollectionId:${c}`, name: c, modes: [{ modeId: `${c}:0`, name: 'Default' }], defaultModeId: `${c}:0` });
      (JSON.parse(readFileSync(join(OUT, f), 'utf8')) as { variables: Em[] }).variables.forEach((v, i) => b1.vars.push({
        id: `VariableID:${c}:${i}`, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes,
        valuesByMode: { [`${c}:0`]: v.alias ? { type: 'VARIABLE_ALIAS', id: b1.vars.find((x) => x.name === v.alias!.name)!.id } : v.value },
      }));
    }
    b1.vars.push({ id: 'VariableID:core:unbound-style', name: 'pds3/core/font/style/unused/default', variableCollectionId: 'VariableCollectionId:core', resolvedType: 'STRING', description: '', valuesByMode: { 'core:0': 'Bold' }, scopes: ['FONT_STYLE'] });
    const idOf = (name: string): string => b1.vars.find((v) => v.name === name)!.id;
    const cat35: SgCatalog = { collections: b1.cols, variables: b1.vars, textStyles: b1.styles };
    const plan35 = planStyleGuide(cat35, contract);
    const byTitle = (title: string): SgTable | undefined => plan35.tables.find((t) => t.title === title);

    // BORDER WIDTH: one table, the focus ring's three widths as its last rows, keyed to the border-width collection.
    const bw = byTitle('Border width');
    ok(!!bw && bw.key === 'borderWidth|VariableCollectionId:border-width|pds3' && bw.page === SEM,
      `35: border-width draws one Border width table on Semantic tokens (${bw?.key})`);
    ok(JSON.stringify(bw?.rows.map((r) => `${r.name}=${r.cells[0].value}/${r.cells[0].rem}`)) === JSON.stringify([
      'pds3/border-width/none=0px/0rem', 'pds3/border-width/hairline=1px/0.0625rem', 'pds3/border-width/thick=2px/0.125rem', 'pds3/border-width/heavy=4px/0.25rem', 'pds3/border-width/x-heavy=6px/0.375rem',
      'pds3/focus/ring/width=2px/0.125rem', 'pds3/focus/ring/offset=2px/0.125rem', 'pds3/focus/ring/offset-field=0px/0rem']),
      `35: the focus ring's width and offset are rows of the Border width table, not a table of their own (${bw?.rows.map((r) => r.name).join(', ')})`);
    ok(!plan35.tables.some((t) => t.collectionId === 'VariableCollectionId:focus' || /focus/i.test(t.title)),
      `35: no table is keyed to or titled for the focus collection (${plan35.tables.filter((t) => t.collectionId === 'VariableCollectionId:focus').map((t) => t.title).join(', ')})`);

    // ICON SIZE: a dimension table of its own collection, drawn as a size is: no type of its own.
    const icon = byTitle('Icon size');
    ok(!!icon && icon.type === 'dimension' && icon.key === 'dimension|VariableCollectionId:icon|pds3/icon/size' && icon.page === SEM
      && JSON.stringify(icon.rows.map((r) => `${r.token}=${r.cells[0].value}/${r.cells[0].rem}`)) === JSON.stringify(['2xs=16px/1rem', 'xs=18px/1.125rem', 'sm=20px/1.25rem', 'md=24px/1.5rem', 'lg=32px/2rem', 'xl=40px/2.5rem', '2xl=64px/4rem'])
      && icon.rows.every((r) => r.specimen?.kind === 'spacing'),
      `35: icon/size draws in a dimension table, 2xs 16px, xs 18px … 2xl 64px (Avatar's x-large, #4110), with the spacing specimen (${icon?.key}; ${icon?.rows.map((r) => r.cells[0].value).join(', ')})`);

    // OPACITY: a table of its own on Primitive tokens, each value a percentage with its swatch, no REM.
    const op = byTitle('Opacity');
    ok(!!op && op.key === 'opacity|VariableCollectionId:opacity|pds3/opacity' && op.page === PRIM
      && JSON.stringify(op.rows.map((r) => r.cells[0].value)) === JSON.stringify(['0%', '5%', '10%', '20%', '30%', '40%', '50%', '60%', '70%', '80%', '90%', '100%'])
      && op.rows.every((r) => r.specimen?.kind === 'opacity' && r.cells[0].rem === undefined),
      `35: opacity draws 0% … 100% in ramp order on Primitive tokens, each with the opacity swatch and no REM (${op?.rows.map((r) => r.cells[0].value).join(', ')})`);

    // FONT STYLE: a text style's cell holds its family, face, size and line height, which its row on the sheet prints.
    const d3e = byTitle('Text styles')?.rows.find((r) => r.token === 'display/3xl/max');
    ok(JSON.stringify(d3e?.cells.map((c) => [c.str, c.face, c.value])) === JSON.stringify([['DM Sans', 'Bold', '160px / 105%'], ['DM Sans', 'Bold', '48px / 105%']]),
      `35: display/3xl/max is DM Sans Bold, 160px on desktop and 48px on mobile (${JSON.stringify(d3e?.cells.map((c) => [c.str, c.face, c.value]))})`);

    // THE LATER-PHASE NOTE: none of the four groups, and still what is left: the unbound font style. The breakpoints and
    // grid variables are printed in the Grid styles table since #3171.
    ok(plan35.notes.includes('Not drawn until a later phase: 1 font style variable'),
      `35: the later-phase note no longer lists border width, icon size, opacity or a bound font style (${plan35.notes.join(' / ')})`);

    // THE PAGE'S CATALOG: each is listed under the table that draws it.
    const cat = catalogFor(cat35, contract, true);
    const tableOfItem = (name: string): string => { for (const c of cat.collections) for (const it of c.items) if (it.name === name) return it.table < 0 ? 'none' : cat.tables[it.table].title; return '?'; };
    const listed = ['pds3/border-width/thick', 'pds3/focus/ring/offset', 'pds3/icon/size/md', 'pds3/opacity/40', 'pds3/core/font/style/body/strong', 'pds3/core/font/style/unused/default', 'pds3/breakpoint/md'].map((n) => `${n}→${tableOfItem(n)}`);
    ok(JSON.stringify(listed) === JSON.stringify(['pds3/border-width/thick→Border width', 'pds3/focus/ring/offset→Border width', 'pds3/icon/size/md→Icon size', 'pds3/opacity/40→Opacity',
      'pds3/core/font/style/body/strong→Text styles', 'pds3/core/font/style/unused/default→none', 'pds3/breakpoint/md→Grid styles']),
      `35: the page lists each under the table that draws it, the unbound font style under none, and a breakpoint under Grid styles (#3171) (${listed.join(', ')})`);
    const opItem = cat.collections.find((c) => c.name === 'opacity')?.items.find((it) => it.name === 'pds3/opacity/40');
    ok(opItem?.value === '40%' && cat.tables.find((t) => t.title === 'Opacity')?.kind === 'dimension' && cat.tables.find((t) => t.title === 'Border width')?.kind === 'dimension',
      `35: the page prints opacity 40 as 40%, and groups Opacity and Border width with spacing and size (${opItem?.value})`);

    // DRAWN, on a file with the Grids & layouts page the layout collection's tables are drawn on (#3171).
    b1.pages.push(page('↳ Grids & layouts'));
    const r35 = await draw(b1.api, contract);
    ok(r35.unbound === 0 && !r35.tables.some((t) => t.status !== 'created'), `35: an open run draws every table, every specimen bound (unbound ${r35.unbound}; ${r35.misses.slice(0, 2).join(' / ')})`);
    // SHAPES ON A STAGE (#4488), each bound to its row's variable. The rows, their collections and the two 0 widths are typed.
    const by35 = (title: string, p = b1.sem): Map<string, N> => new Map(shapesIn(tableFrame(p, title)).map((x) => [x.caption, x.shape]));
    const WIDTHS = [['none · 0', 'pds3/border-width/none'], ['hairline · 1', 'pds3/border-width/hairline'], ['thick · 2', 'pds3/border-width/thick'], ['heavy · 4', 'pds3/border-width/heavy'], ['x-heavy · 6', 'pds3/border-width/x-heavy'],
      ['focus/ring/width · 2', 'pds3/focus/ring/width'], ['focus/ring/offset · 2', 'pds3/focus/ring/offset'], ['focus/ring/offset-field · 0', 'pds3/focus/ring/offset-field']];
    const bwS = by35('Border width');
    ok(JSON.stringify([...bwS.keys()]) === JSON.stringify(WIDTHS.map(([c]) => c)) && WIDTHS.every(([c, name]) => bwS.get(c)?.boundVariables.strokeWeight?.id === idOf(name) && !bwS.get(c)?.boundVariables.topLeftRadius),
      `35: every border width is a square with its line bound to it, its corners not (${[...bwS.keys()].join(', ')})`);
    const opS = by35('Opacity', b1.prim).get('40%');
    ok(opS?.boundVariables.opacity?.id === idOf('pds3/opacity/40'), `35: opacity 40 is a square with its opacity bound to it, "40%" under it (${JSON.stringify(opS?.boundVariables)})`);
    const icS = by35('Icon size').get('lg · 32');
    ok(icS?.boundVariables.width?.id === idOf('pds3/icon/size/lg') && icS.boundVariables.height?.id === idOf('pds3/icon/size/lg'), `35: icon/size/lg is a square bound to it both ways (${JSON.stringify(icS?.boundVariables)})`);
    const raS = by35('Radius').get('md · 4');
    ok(['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'].every((k) => raS?.boundVariables[k]?.id === idOf('pds3/radius/md')), `35: radius/md is a square with all four corners bound to it (${JSON.stringify(raS?.boundVariables)})`);
    const hs = by35('Control height');
    ok([...hs].every(([, n]) => !!n.boundVariables.height && !n.boundVariables.width) && [...hs.keys()][0] === 'xs · 28', `35: a control height is a block bound to it by its height (${[...hs.keys()].join(', ')})`);
  }
  console.log("35b. #2505: the focus ring rows read focus's DEFAULT mode when focus names its modes differently");
  {
    // THE FILE: §35's, except that focus names its modes apart from border-width's "Default": a first mode "Spare"
    // holding 9 for every ring value, and its default mode "Base" holding the emission's aliases (2, 2, 0). So no
    // column of the Border width table finds a focus mode by name, and each focus row falls back to focus's DEFAULT
    // mode, not its first mode and not the column's own ID. Every expected value is typed here.
    const f = await phase2File();
    type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
    for (const [c, file] of [['border-width', 'border-width.json'], ['focus', 'focus.json']] as const) {
      const modes = c === 'focus' ? [{ modeId: 'focus:spare', name: 'Spare' }, { modeId: 'focus:base', name: 'Base' }] : [{ modeId: `${c}:0`, name: 'Default' }];
      f.cols.push({ id: `VariableCollectionId:${c}`, name: c, modes, defaultModeId: c === 'focus' ? 'focus:base' : `${c}:0` });
      (JSON.parse(readFileSync(join(OUT, file), 'utf8')) as { variables: Em[] }).variables.forEach((v, i) => {
        const value = v.alias ? { type: 'VARIABLE_ALIAS', id: f.vars.find((x) => x.name === v.alias!.name)!.id } : v.value;
        f.vars.push({
          id: `VariableID:${c}:${i}`, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes,
          valuesByMode: c === 'focus' ? { 'focus:spare': 9, 'focus:base': value } : { [`${c}:0`]: value },
        });
      });
    }
    const plan = planStyleGuide({ collections: f.cols, variables: f.vars, textStyles: f.styles }, contract);
    const bw = plan.tables.find((t) => t.title === 'Border width');
    const ring = bw?.rows.filter((r) => r.name.startsWith('pds3/focus/')).map((r) => `${r.name}=${r.cells[0].value}@${r.cells[0].modeId}`);
    ok(JSON.stringify(ring) === JSON.stringify(['pds3/focus/ring/width=2px@focus:base', 'pds3/focus/ring/offset=2px@focus:base', 'pds3/focus/ring/offset-field=0px@focus:base']),
      `35b: with no focus mode named "Default", each focus ring row reads focus's default mode (Base), not its first (Spare, 9) (${JSON.stringify(ring)})`);
    // Base is drawn, as the fallback; Spare is read by no column, and the notes name it alone (#2505, Q247 A).
    const spare = plan.notes.filter((n) => n.includes('no column here'));
    ok(JSON.stringify(spare) === JSON.stringify(["Border width: focus's mode Spare has no column here, so its values aren't drawn"]),
      `35b: the notes name Spare, the one focus mode no column reads, and not Base, the fallback (${JSON.stringify(spare)})`);
  }
  console.log("35d. #2505: focus's modes that no Border width column reads are named in the notes (owner decisions Q247 A, Q261 A)");
  {
    // THE FILE: §35b's, with focus's modes "Default" (its default, matched by border-width's one column by name),
    // "Compact" and "Spacious" (matched by none). The note's wording is the owner's, typed here.
    const fileWith = async (focusModes: string[], strokeModes?: string[]) => {
      const f = await phase2File();
      type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
      for (const [c, file] of [['border-width', 'border-width.json'], ['focus', 'focus.json']] as const) {
        const names = c === 'focus' ? focusModes : ['Default'];
        f.cols.push({ id: `VariableCollectionId:${c}`, name: c, modes: names.map((n) => ({ modeId: `${c}:${n}`, name: n })), defaultModeId: `${c}:${names[0]}` });
        (JSON.parse(readFileSync(join(OUT, file), 'utf8')) as { variables: Em[] }).variables.forEach((v, i) => {
          const value = v.alias ? { type: 'VARIABLE_ALIAS', id: f.vars.find((x) => x.name === v.alias!.name)!.id } : v.value;
          f.vars.push({
            id: `VariableID:${c}:${i}`, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes,
            valuesByMode: Object.fromEntries(names.map((n) => [`${c}:${n}`, value])),
          });
        });
      }
      // A SECOND BORROWED COLLECTION (#2581): one stroke width of a client's own, in a collection that is neither
      // border-width's nor focus's. It joins the Border width table as focus's ring widths do, by its scope.
      if (strokeModes) {
        f.cols.push({ id: 'VariableCollectionId:stroke', name: 'stroke', modes: strokeModes.map((n) => ({ modeId: `stroke:${n}`, name: n })), defaultModeId: `stroke:${strokeModes[0]}` });
        f.vars.push({
          id: 'VariableID:stroke:0', name: 'client/stroke/heavy', variableCollectionId: 'VariableCollectionId:stroke', resolvedType: 'FLOAT', description: '', scopes: ['STROKE_FLOAT'],
          valuesByMode: Object.fromEntries(strokeModes.map((n, i) => [`stroke:${n}`, 3 + i])),
        });
      }
      return f;
    };
    const f = await fileWith(['Default', 'Compact', 'Spacious']);
    const plan = planStyleGuide({ collections: f.cols, variables: f.vars, textStyles: f.styles }, contract);
    const left = plan.notes.filter((n) => n.includes('no column here'));
    ok(JSON.stringify(left) === JSON.stringify(["Border width: focus's modes Compact, Spacious have no column here, so their values aren't drawn"]),
      `35d: the notes name Compact and Spacious, the focus modes no Border width column reads (${JSON.stringify(left)})`);
    const r = await draw(f.api, contract);
    ok(r.notes.includes("Border width: focus's modes Compact, Spacious have no column here, so their values aren't drawn"),
      `35d: the run's notes carry it too, as the page and the summary show them (${JSON.stringify(r.notes)})`);
    // The control: every focus mode read by a column, so the notes say nothing of focus.
    const one = await fileWith(['Default']);
    const quiet = planStyleGuide({ collections: one.cols, variables: one.vars, textStyles: one.styles }, contract).notes.filter((n) => n.includes('no column here'));
    ok(quiet.length === 0, `35d: with focus's one mode read by the Default column, the notes name no focus mode (${JSON.stringify(quiet)})`);
    // THE COLLECTION'S NAME (#2581): the note names the collection the unread modes belong to, the generic wording owner
    // decision Q261 1A chose for exactly this, a borrowed collection that is not focus. Every case above borrows only
    // focus, so a note hard-coding "focus's" passed them all. Here focus leaves Compact and stroke leaves Heavy: each
    // note names its own collection, and the note for stroke never says focus.
    const both = await fileWith(['Default', 'Compact'], ['Default', 'Heavy']);
    const named = planStyleGuide({ collections: both.cols, variables: both.vars, textStyles: both.styles }, contract).notes.filter((n) => n.includes('no column here')).sort();
    ok(JSON.stringify(named) === JSON.stringify([
      "Border width: focus's mode Compact has no column here, so its values aren't drawn",
      "Border width: stroke's mode Heavy has no column here, so its values aren't drawn",
    ]), `35d: with a second borrowed collection, each note names its own collection — focus's Compact and stroke's Heavy (${JSON.stringify(named)})`);
  }
  console.log("35c. #2549: a focus mode named like the column wins over focus's default mode");
  {
    // THE FILE: §35's, except that focus has two modes and the one named like the Border width column ("Default") is
    // NOT focus's default. Its default, "Base", holds 9 for every ring value; "Default" holds the emission's aliases
    // (2, 2, 0). `modeIn` reads the column's mode by its name first and falls back to the default only when no mode
    // matches (§35b), so each focus row must read focus's "Default", not "Base". In §35 the two rules pick the same mode
    // (focus's one mode is both), which is why this case exists. Every expected value is typed here.
    const f = await phase2File();
    type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
    for (const [c, file] of [['border-width', 'border-width.json'], ['focus', 'focus.json']] as const) {
      const modes = c === 'focus' ? [{ modeId: 'focus:base', name: 'Base' }, { modeId: 'focus:named', name: 'Default' }] : [{ modeId: `${c}:0`, name: 'Default' }];
      f.cols.push({ id: `VariableCollectionId:${c}`, name: c, modes, defaultModeId: c === 'focus' ? 'focus:base' : `${c}:0` });
      (JSON.parse(readFileSync(join(OUT, file), 'utf8')) as { variables: Em[] }).variables.forEach((v, i) => {
        const value = v.alias ? { type: 'VARIABLE_ALIAS', id: f.vars.find((x) => x.name === v.alias!.name)!.id } : v.value;
        f.vars.push({
          id: `VariableID:${c}:${i}`, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes,
          valuesByMode: c === 'focus' ? { 'focus:base': 9, 'focus:named': value } : { [`${c}:0`]: value },
        });
      });
    }
    const plan = planStyleGuide({ collections: f.cols, variables: f.vars, textStyles: f.styles }, contract);
    const bw = plan.tables.find((t) => t.title === 'Border width');
    const ring = bw?.rows.filter((r) => r.name.startsWith('pds3/focus/')).map((r) => `${r.name}=${r.cells[0].value}@${r.cells[0].modeId}`);
    ok(JSON.stringify(ring) === JSON.stringify(['pds3/focus/ring/width=2px@focus:named', 'pds3/focus/ring/offset=2px@focus:named', 'pds3/focus/ring/offset-field=0px@focus:named']),
      `35c: a focus mode named "Default", like the column, wins over focus's default mode (Base, 9) (${JSON.stringify(ring)})`);
  }
  console.log('35e. #2728: the icon-size table is titled "Icon size", and a rerun retitles an earlier "Icon" table in place (owner decision Q341 A)');
  {
    // THE FILE: phase 2's plus the prism3 emission's icon collection, as §35 adds it.
    const f = await phase2File();
    type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
    f.cols.push({ id: 'VariableCollectionId:icon', name: 'icon', modes: [{ modeId: 'icon:0', name: 'Default' }], defaultModeId: 'icon:0' });
    (JSON.parse(readFileSync(join(OUT, 'icon.json'), 'utf8')) as { variables: Em[] }).variables.forEach((v, i) => f.vars.push({
      id: `VariableID:icon:${i}`, name: v.name, variableCollectionId: 'VariableCollectionId:icon', resolvedType: v.resolvedType, description: v.description, scopes: v.scopes,
      valuesByMode: { 'icon:0': v.alias ? { type: 'VARIABLE_ALIAS', id: f.vars.find((x) => x.name === v.alias!.name)!.id } : v.value },
    }));
    const KEY = 'dimension|VariableCollectionId:icon|pds3/icon/size';
    const iconTable = planStyleGuide({ collections: f.cols, variables: f.vars, textStyles: f.styles }, contract).tables.find((t) => t.key === KEY);
    ok(iconTable?.title === 'Icon size' && iconTable.page === SEM, `35e: the icon collection's dimension table is titled "Icon size", on Semantic tokens (${iconTable?.title}, ${iconTable?.page})`);

    // WITH THE COLOR TABLES (the collision #2728 names): the prism3 color collections beside it, every title on
    // Semantic tokens is its own, and the icon colors keep "Icon".
    // Its `core` palette is moved to a collection of its own, so it is not merged with phase 2's `core`.
    const colors = prism3Variables();
    const apart = (id: string): string => id.replace(':core', ':palette');
    const palCols = colors.cols.map((c) => ({ ...c, id: apart(c.id), name: c.name === 'core' ? 'palette' : c.name }));
    const palVars = colors.vars.map((v) => ({ ...v, id: apart(v.id), variableCollectionId: apart(v.variableCollectionId),
      valuesByMode: Object.fromEntries(Object.entries(v.valuesByMode).map(([m, x]) => [m, x && typeof x === 'object' && 'id' in x ? { ...x, id: apart(String(x.id)) } : x])) }));
    const both = planStyleGuide({ collections: [...palCols, ...f.cols], variables: [...palVars, ...f.vars], textStyles: f.styles }, contract);
    const semTitles = both.tables.filter((t) => t.page === SEM).map((t) => t.title);
    const dupes = semTitles.filter((t, i) => semTitles.indexOf(t) !== i);
    ok(dupes.length === 0 && both.tables.find((t) => t.title === 'Icon')?.type === 'color' && both.tables.find((t) => t.title === 'Icon size')?.key === KEY,
      `35e: with the color tables, every Semantic tokens title is unique: "Icon" is the icon colors and "Icon size" the icon sizes (repeated: ${dupes.join(', ') || 'none'})`);

    // A RERUN OVER AN EARLIER BUILD: the table as a build before #2728 left it, titled "Icon" in its name, its header
    // and its record. The rerun retitles that same frame; it is neither deleted nor drawn again.
    await draw(f.api, contract);
    const was = tableFrame(f.sem, 'Icon size')!;
    const wasTitle = (): string => String(bodyOf(was)!.children[0].findOne((k) => k.name === 'Title')!.characters);
    was.name = 'Style guide — Icon'; was.pluginData['prism3-style-guide-title'] = 'Icon';
    const again = await draw(f.api, contract);
    const now = tablesOn(f.sem).filter((n) => n.pluginData['prism3-style-guide'] === KEY);
    ok(now.length === 1 && now[0] === was && was.name === 'Style guide — Icon size' && wasTitle() === 'Icon size' && was.pluginData['prism3-style-guide-title'] === 'Icon size'
      && again.tables.find((t) => t.key === KEY)?.status === 'updated' && again.deleted.length === 0 && again.stale.length === 0 && again.replaced.length === 0,
      `35e: a rerun retitles the earlier "Icon" table in place to "Icon size", same frame, same key, nothing deleted (${now.length} frame(s); "${was.name}"; "${wasTitle()}"; deleted ${again.deleted.join(', ') || 'none'})`);

    // #2729 (owner decision A): A DIMENSION COLLECTION NAMED LIKE A COLOR FAMILY. The semantic `space` collection renamed
    // `border`, beside the color tables: its table would be titled "Border", the border colors' title on the same page.
    // It takes its collection in parentheses, "Border (border)", the way two phase-2 tables that share a title do; the
    // color table keeps "Border". Expected titles typed here.
    const clashCols = f.cols.map((c) => c.id === 'VariableCollectionId:space' ? { ...c, name: 'border' } : c);
    const clash = planStyleGuide({ collections: [...palCols, ...clashCols], variables: [...palVars, ...f.vars], textStyles: f.styles }, contract);
    const spaceT = clash.tables.find((t) => t.collectionId === 'VariableCollectionId:space' && t.type === 'dimension');
    const borderColor = clash.tables.filter((t) => t.type === 'color' && t.page === SEM && t.title === 'Border');
    const clashTitles = clash.tables.filter((t) => t.page === SEM).map((t) => t.title);
    const clashDupes = clashTitles.filter((t, i) => clashTitles.indexOf(t) !== i);
    ok(spaceT?.title === 'Border (border)' && spaceT.page === SEM && borderColor.length === 1 && clashDupes.length === 0,
      `#2729: a semantic dimension collection named "border" is titled "Border (border)" beside the border colors' "Border", every Semantic tokens title unique (${spaceT?.title}; ${borderColor.length} color "Border"; repeated: ${clashDupes.join(', ') || 'none'})`);
    // The table filter matches a title: "Border" now draws only the colors, "Border (border)" only the dimensions.
    const onlyColor = planStyleGuide({ collections: [...palCols, ...clashCols], variables: [...palVars, ...f.vars], textStyles: f.styles }, contract, { tables: ['Border'] } as StyleGuideOptions);
    ok(onlyColor.tables.length > 0 && onlyColor.tables.every((t) => t.type === 'color'),
      `#2729: a tables filter for "Border" draws the border colors only, not the dimension table (${onlyColor.tables.map((t) => `${t.type}:${t.title}`).join(', ') || 'none'})`);
    // PER PAGE: the clash is a title a color table ON THE SAME PAGE has. A primitive dimension table titled "Border",
    // drawn on Primitive tokens, is not beside the border colors (Semantic tokens), so it keeps its plain title.
    const rawCol = { id: 'VariableCollectionId:rawborder', name: 'outline', modes: [{ modeId: 'rawborder:0', name: 'Default' }], defaultModeId: 'rawborder:0' };
    const rawVars = [['sm', 1], ['md', 2]].map(([s, n], i) => ({ id: `VariableID:rawborder:${i}`, name: `border/${s}`, variableCollectionId: rawCol.id,
      resolvedType: 'FLOAT', description: '', scopes: ['GAP'], valuesByMode: { 'rawborder:0': n } }));
    const apartPlan = planStyleGuide({ collections: [...palCols, ...f.cols, rawCol], variables: [...palVars, ...f.vars, ...rawVars], textStyles: f.styles } as Parameters<typeof planStyleGuide>[0], contract);
    const rawT = apartPlan.tables.find((t) => t.collectionId === rawCol.id && t.type === 'dimension');
    const semBorder = apartPlan.tables.filter((t) => t.type === 'color' && t.page === SEM && t.title === 'Border');
    ok(rawT?.title === 'Border' && rawT.page === PRIM && semBorder.length === 1,
      `#2729 per page: a primitive dimension table titled "Border" on Primitive tokens keeps its title beside the border colors on Semantic tokens (${rawT?.title}, ${rawT?.page}; ${semBorder.length} color "Border" on Semantic tokens)`);
  }
  console.log('36. batch 2a (#2353): the effect styles and the gradient paint styles, each a table with its specimen bound to the style');
  {
    // THE FILE: phase 2's, plus the prism3 emission's 14 effect styles and 2 gradient paint styles as a theme write leaves
    // them (each stop bound to the palette variable it was traced to), the palette those stops bind, and three styles
    // Prism3 did not make: an effect style with a blur and a shadow, a three-stop gradient bound to nothing, and a solid
    // paint style. Every expected value below is typed here, from the emission read by hand, never off the planner.
    const f = await phase2File();
    type Rgba = { r: number; g: number; b: number; a: number };
    const palette = (JSON.parse(readFileSync(join(OUT, 'core.palette.json'), 'utf8')) as { variables: { name: string; resolvedType: string; value: Rgba }[] }).variables;
    palette.forEach((v, i) => f.vars.push({ id: `VariableID:palette:${i}`, name: v.name, variableCollectionId: 'VariableCollectionId:core', resolvedType: v.resolvedType, description: '', valuesByMode: { 'core:0': v.value } }));
    const varId = (name: string): string => f.vars.find((v) => v.name === name)!.id;
    type EmEffect = ShimEffectStyle['effects'][number];
    const shadows = (JSON.parse(readFileSync(join(OUT, 'shadow-styles.json'), 'utf8')) as { styles: { name: string; description: string; effects: EmEffect[] }[] }).styles;
    shadows.forEach((st, i) => f.effectStyles.push({ id: `S:effect:${i},`, name: st.name, description: st.description, effects: st.effects }));
    f.effectStyles.push({ id: 'S:effect:frost,', name: 'Brand/Frost', description: '', effects: [
      { type: 'LAYER_BLUR', radius: 8, visible: true },
      { type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.25 }, offset: { x: 4, y: 6 }, radius: 10, spread: 2, visible: true },
    ] });
    const grads = (JSON.parse(readFileSync(join(OUT, 'gradient-styles.json'), 'utf8')) as { styles: { name: string; description: string; paintType: string; stops: { position: number; color: Rgba; alias: string | null }[] }[] }).styles;
    grads.forEach((st, i) => f.paintStyles.push({ id: `S:paint:${i},`, name: st.name, description: st.description, paints: [{
      type: st.paintType, gradientTransform: [[1, 0, 0], [0, 1, 0]],
      gradientStops: st.stops.map((x) => ({ position: x.position, color: x.color, ...(x.alias ? { boundVariables: { color: { type: 'VARIABLE_ALIAS', id: varId(x.alias) } } } : {}) })),
    }] }));
    f.paintStyles.push({ id: 'S:paint:ink,', name: 'Brand/Ink', description: '', paints: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }] });
    f.paintStyles.push({ id: 'S:paint:sunset,', name: 'Brand/Sunset', description: 'A sunset', paints: [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: [
      { position: 0, color: { r: 1, g: 0.5, b: 0, a: 1 } }, { position: 0.35, color: { r: 1, g: 0, b: 0.5, a: 0.5 } }, { position: 1, color: { r: 0.2, g: 0, b: 0.4, a: 1 } }] }] });

    const cat36: SgCatalog = { collections: f.cols, variables: f.vars, textStyles: f.styles, effectStyles: f.effectStyles, paintStyles: f.paintStyles };
    const plan = planStyleGuide(cat36, contract, { types: ['shadow', 'gradient'] });
    const fx = plan.tables.find((t) => t.type === 'shadow');
    const gr = plan.tables.find((t) => t.type === 'gradient');
    const EFFECT_ROWS = ['shadow/xs', 'shadow/sm', 'shadow/md', 'shadow/lg', 'shadow/xl', 'shadow/2xl', 'shadow/inset',
      'shadow-dark/xs', 'shadow-dark/sm', 'shadow-dark/md', 'shadow-dark/lg', 'shadow-dark/xl', 'shadow-dark/2xl', 'shadow-dark/inset',
      'shadow-hc-dark/xs', 'shadow-hc-dark/sm', 'shadow-hc-dark/md', 'shadow-hc-dark/lg', 'shadow-hc-dark/xl', 'shadow-hc-dark/2xl', 'shadow-hc-dark/inset', 'glass', 'Brand/Frost'];   // hc-dark's set: #4131
    ok(plan.tables.length === 2 && fx?.key === 'shadow|effect-styles|' && fx.title === 'Effect styles' && fx.page === SEM,
      `36: the effect styles draw one table, "Effect styles" on Semantic tokens (${fx?.key})`);
    ok(JSON.stringify(fx?.rows.map((r) => r.name)) === JSON.stringify(EFFECT_ROWS),
      `36: one row per effect style, in the file's order, the one Prism3 did not make included (${fx?.rows.map((r) => r.name).join(', ')})`);
    // ONE LINE A LAYER, every layer, in every value column: the cell's value, then the extras (X, Y, Blur, Spread, Color).
    const fxRow = (name: string): string[] => { const r = fx?.rows.find((x) => x.name === name); return r ? [r.cells[0].value, ...(r.extra ?? []).map((e) => e.value)] : []; };
    ok(JSON.stringify(fxRow('shadow/2xl')) === JSON.stringify(['Drop shadow\nDrop shadow', '0px\n0px', '6px\n22px', '12px\n52px', '-6px\n-12px', '#0C1420 · 14%\n#0C1420 · 12%']),
      `36: shadow/2xl prints both its layers, one line each: x 0 0, y 6 22, blur 12 52, spread -6 -12, #0C1420 at 14% and 12% (${JSON.stringify(fxRow('shadow/2xl'))})`);
    ok(JSON.stringify(fxRow('shadow-dark/inset')) === JSON.stringify(['Inner shadow', '0px', '2px', '4px', '0px', '#000000 · 20%']),
      `36: shadow-dark/inset prints its one inner shadow: 0, 2, 4, 0, black at 20%, 2.5 times light's 8% (#5792) (${JSON.stringify(fxRow('shadow-dark/inset'))})`);
    ok(JSON.stringify(fxRow('Brand/Frost')) === JSON.stringify(['Layer blur\nDrop shadow', '—\n4px', '—\n6px', '8px\n10px', '—\n2px', '—\n#000000 · 25%']),
      `36: a blur layer prints its type and blur, "—" for what it has not, beside the shadow layer (${JSON.stringify(fxRow('Brand/Frost'))})`);
    ok(JSON.stringify(planStyleGuide(cat36, contract, { types: ['shadow'], valueFormat: 'rgba' }).tables[0]?.rows.find((r) => r.name === 'shadow/xs')?.extra?.[4].value) === JSON.stringify('rgba(12, 20, 32, 0.1)\nrgba(12, 20, 32, 0.06)'),
      '36: a shadow color follows the Color value format: rgba(12, 20, 32, 0.1) and 0.06 for shadow/xs (#0C1420 since #5205 item 6; #0A1228 before)');
    // A HIDDEN LAYER is still listed, its Type line marked: planned off a copy, so the counts above stand.
    const veiled = planStyleGuide({ ...cat36, effectStyles: [...f.effectStyles, { id: 'S:effect:veil,', name: 'Brand/Veil', description: '', effects: [
      { type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.25 }, offset: { x: 0, y: 2 }, radius: 4, spread: 0, visible: false },
    ] }] }, contract, { types: ['shadow'] }).tables[0]?.rows.find((r) => r.name === 'Brand/Veil');
    ok(veiled?.cells[0].value === 'Drop shadow (hidden)',
      `36: a hidden layer's Type line reads "Drop shadow (hidden)" (${JSON.stringify(veiled?.cells[0].value)})`);

    const GRAD_ROWS = ['gradient/brand', 'gradient/glow', 'Brand/Sunset'];
    ok(gr?.key === 'gradient|gradient-styles|' && gr.title === 'Gradient styles' && gr.page === SEM
      && JSON.stringify(gr.rows.map((r) => r.name)) === JSON.stringify(GRAD_ROWS),
      `36: the gradient paint styles draw one table, "Gradient styles", a row per gradient in the file's order and none for the solid paint (${gr?.rows.map((r) => r.name).join(', ')})`);
    const grRow = (name: string, t = gr): string[] => { const r = t?.rows.find((x) => x.name === name); return r ? [r.cells[0].value, ...(r.extra ?? []).map((e) => e.value)] : []; };
    ok(JSON.stringify(grRow('gradient/brand')) === JSON.stringify(['Linear', '0%\n100%', '#0054C8\n#017EAC', 'pds3/core/palette/primary/600\npds3/core/palette/accent/500']),
      `36: gradient/brand prints its stops, one line each: 0% #0054C8 on primary/600, 100% #017EAC on accent/500 (#5185 slice E's #026DFD and #47C3FB) (${JSON.stringify(grRow('gradient/brand'))})`);
    ok(JSON.stringify(grRow('gradient/glow')) === JSON.stringify(['Radial', '0%\n100%', '#009ACD\n#003D97', 'pds3/core/palette/accent/400\npds3/core/palette/primary/700']),
      `36: gradient/glow is Radial, 0% #009ACD on accent/400, 100% #003D97 on primary/700 (${JSON.stringify(grRow('gradient/glow'))})`);
    ok(JSON.stringify(grRow('Brand/Sunset')) === JSON.stringify(['Linear', '0%\n35%\n100%', '#FF8000\n#FF0080 · 50%\n#330066', '—\n—\n—']),
      `36: Brand/Sunset prints its three stops at 0%, 35% and 100%, a stop bound to nothing as "—" (${JSON.stringify(grRow('Brand/Sunset'))})`);
    const noAlias = planStyleGuide(cat36, contract, { types: ['gradient'], aliases: false }).tables[0];
    ok(grRow('gradient/brand', noAlias).length === 3,
      '36: aliases off, no stop names its variable');

    const motion = planStyleGuide(cat36, contract, { types: ['shadow', 'gradient', 'motion'] }).notes;
    ok(motion.includes('motion: not in this phase — this phase draws color, dimension, borderWidth, opacity, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, typography, shadow, gradient, grid, animation, overview')
      && !motion.some((n) => n.startsWith('shadow:') || n.startsWith('gradient:')),
      `36: the note names shadow and gradient among the types this phase draws, and no longer either as outside it (${motion.join(' / ')})`);

    // THE PAGE'S CATALOG: each style under its table, after the text styles; the solid paint style not listed.
    const cat = catalogFor(cat36, contract, true);
    const names = cat.collections.map((c) => c.name);
    const fxCol = cat.collections.find((c) => c.name === 'Effect styles');
    const grCol = cat.collections.find((c) => c.name === 'Gradient styles');
    ok(JSON.stringify(names.slice(-3)) === JSON.stringify(['Text styles', 'Effect styles', 'Gradient styles']) && fxCol?.effectStyles === true && grCol?.gradientStyles === true
      && JSON.stringify(fxCol.items.map((it) => `${it.name}→${cat.tables[it.table]?.title}`)) === JSON.stringify(EFFECT_ROWS.map((n) => `${n}→Effect styles`))
      && JSON.stringify(grCol.items.map((it) => `${it.name}→${cat.tables[it.table]?.title}`)) === JSON.stringify(GRAD_ROWS.map((n) => `${n}→Gradient styles`)),
      `36: the page lists the effect styles and the gradient styles after the text styles, each under its table, Brand/Ink nowhere (${names.slice(-3).join(', ')}; ${grCol?.items.map((it) => it.name).join(', ')})`);
    ok(cat.tables.find((t) => t.title === 'Effect styles')?.kind === 'effect' && cat.tables.find((t) => t.title === 'Gradient styles')?.kind === 'gradient',
      '36: the page groups them as the effect and gradient kinds');

    // DRAWN.
    const r = await draw(f.api, contract, { types: ['shadow', 'gradient'] });
    ok(r.unbound === 0 && JSON.stringify(r.tables.map((t) => `${t.title}:${t.status}`)) === JSON.stringify(['Effect styles:created', 'Gradient styles:created']),
      `36: drawn, both tables are created and every specimen is bound (unbound ${r.unbound}; ${r.tables.map((t) => `${t.title}:${t.status}`).join(', ')}; ${r.misses.slice(0, 2).join(' / ')})`);
    // EACH SHAPE HOLDS THE STYLE ITSELF, not a copy of its layers; the values are in a row under the stage (#4488).
    const fxW = tableFrame(f.sem, 'Effect styles')!, grW = tableFrame(f.sem, 'Gradient styles')!;
    const cards = shapesIn(fxW).map((x) => x.shape), fills = shapesIn(grW).map((x) => x.shape);
    ok(JSON.stringify(cards.map((k) => f.effectStyles.find((x) => x.id === k.effectStyleId)?.name).sort()) === JSON.stringify([...EFFECT_ROWS].sort()), `36: every effect style is on a shape of its own (${cards.length})`);
    ok(JSON.stringify(fills.map((k) => f.paintStyles.find((x) => x.id === k.fillStyleId)?.name)) === JSON.stringify(GRAD_ROWS), `36: and every gradient (${fills.length})`);
    const said = (w: N, name: string): string => wordsOf(rowsIn(w).find((k) => k.name === name))[1];
    ok(said(fxW, 'shadow/2xl') === 'Drop shadow 0px 6px 12px -6px #0C1420 · 14%; Drop shadow 0px 22px 52px -12px #0C1420 · 12%', `36: a shadow's row says each layer: x, y, blur, spread, color (${said(fxW, 'shadow/2xl')})`);
    ok(said(fxW, 'Brand/Frost') === 'Layer blur 8px; Drop shadow 4px 6px 10px 2px #000000 · 25%', `36: a blur says its blur alone (${said(fxW, 'Brand/Frost')})`);
    ok(said(grW, 'Brand/Sunset') === 'Linear: #FF8000 at 0%, #FF0080 · 50% at 35%, #330066 at 100%' && said(grW, 'gradient/brand') === 'Linear: #0054C8 primary/600 at 0%, #017EAC accent/500 at 100%', `36: a gradient's says each stop, and the step it is bound to (${said(grW, 'Brand/Sunset')}; ${said(grW, 'gradient/brand')})`);

    // A RERUN updates both in place: no second table, no change.
    const again = await draw(f.api, contract, { types: ['shadow', 'gradient'] });
    ok(tablesOn(f.sem).length === 2 && again.tables.every((t) => t.status === 'updated' && t.diff.added.length + t.diff.removed.length + t.diff.changed.length === 0),
      `36: a rerun updates both tables in place, nothing added, removed or changed (${tablesOn(f.sem).length} tables; ${again.tables.map((t) => t.status).join(', ')})`);
    // A STYLE THE HOST WILL NOT APPLY is counted and named by table and token, and is not a pass.
    refuseStyle = true;
    const refused = await draw(f.api, contract, { types: ['shadow', 'gradient'] });
    refuseStyle = false;
    ok(refused.unbound === 26 && refused.misses.some((m) => m.startsWith('23 effect styles are not bound to their style ('))
      && refused.misses.some((m) => m.startsWith('3 gradient styles are not bound to their style ('))
      && !styleGuideSummary(refused).ok,
      `36: a style the host refuses to apply is counted (26), named by kind, and not a pass (${refused.unbound}; ${refused.misses.filter((m) => m.includes('style')).join(' / ')})`);
    // Q272 A: the miss names the style in plain words. No internal kind key reaches the user, in the misses or the summary.
    const keyLeaks = [...refused.misses, styleGuideSummary(refused).summary, ...styleGuideSummary(refused).lines].filter((m) => /\b(effect|gradient)-style\b/.test(m));
    ok(keyLeaks.length === 0, `36: the refused styles' miss says "effect styles" / "gradient styles", never a raw kind key (${keyLeaks.join(' / ') || 'none'})`);
  }
  console.log('37. groups (#2801, Q378): the engine table by type and tier, adoption, re-runs, empty groups, ungrouped guides');
  {
    // (1) THE TABLE, BY TYPE AND TIER, NEVER BY FAMILY NAME (decision 1). Typed from the issue's table: an icon COLOR family
    // is a semantic color and an icon SIZE family is Space & size; a border COLOR is a semantic color and a border WIDTH is
    // Borders; a guide of radii is Borders; another brand's ramp is a palette because it is a primitive color family.
    ok(styleGuideGroupOf({ type: 'color', tier: 'primitive' }) === 'palettes' && styleGuideGroupOf({ type: 'color', tier: 'semantic' }) === 'semantic-colors'
      && styleGuideGroupOf({ type: 'dimension', tier: 'primitive' }) === 'dimensions' && styleGuideGroupOf({ type: 'opacity', tier: 'primitive' }) === 'dimensions'
      && styleGuideGroupOf({ type: 'dimension', tier: 'semantic' }) === 'space-size' && styleGuideGroupOf({ type: 'dimension', tier: 'semantic', allRadius: true }) === 'shape-depth'
      && styleGuideGroupOf({ type: 'borderWidth', tier: 'semantic' }) === 'shape-depth' && styleGuideGroupOf({ type: 'fontSize', tier: 'primitive' }) === 'primitive-fonts'
      && styleGuideGroupOf({ type: 'fontWeight', tier: 'semantic' }) === 'semantic-fonts' && styleGuideGroupOf({ type: 'typography', tier: 'semantic' }) === 'semantic-fonts'
      && styleGuideGroupOf({ type: 'shadow', tier: 'semantic' }) === 'shape-depth' && styleGuideGroupOf({ type: 'gradient', tier: 'semantic' }) === 'semantic-colors'
      && styleGuideGroupOf({ type: 'color', tier: 'semantic', inverse: true }) === 'inverse-colors' && styleGuideGroupOf({ type: 'color', tier: 'semantic', interactive: true }) === 'interactive-colors'
      && styleGuideGroupOf({ type: 'color', tier: 'semantic', inverse: true, interactive: true }) === 'inverse-colors' && styleGuideGroupOf({ type: 'color', tier: 'semantic', overlay: true }) === 'overlays' && styleGuideGroupOf({ type: 'animation', tier: 'semantic' }) === 'motion' && styleGuideGroupOf({ type: 'later-type', tier: 'semantic' }) === null,
      '37: the engine table groups by type and tier (#2801, #4488): scrim and veil are Overlays (#2964), radii and shadows Shape and depth, gradients Color; a later type has none');
    ok(JSON.stringify(STYLE_GUIDE_GROUPS.map((g) => `${g.tier[0]}:${g.title}`)) === JSON.stringify(['s:Overview', 'p:Palettes', 'p:Dimensions', 'p:Fonts', 's:Color', 's:Interactive color', 's:Inverse color', 's:Overlays', 's:Modes', 's:Type',
      's:Space and size', 's:Shape and depth', 's:Motion', 'l:Grids and layouts', 's:Earlier docs']), `37: the sheets in the order they stand, Earlier docs last (${STYLE_GUIDE_GROUPS.map((g) => g.title).join(', ')})`);
    // Through the plan, on a file with another brand's families: an `accent` ramp under a foreign root, a semantic `link`
    // family, an icon-size collection and a border-width collection the prism3 emission does not have.
    const gf = await phase2File();
    const core = gf.vars.find((v) => v.name === 'pds3/core/dimension/100')!;
    gf.cols.push({ id: 'VariableCollectionId:bw', name: 'border-width', modes: [{ modeId: 'bw:0', name: 'Default' }], defaultModeId: 'bw:0' },
      { id: 'VariableCollectionId:ic', name: 'icon', modes: [{ modeId: 'ic:0', name: 'Default' }], defaultModeId: 'ic:0' },
      { id: 'VariableCollectionId:bx', name: 'brandx', modes: [{ modeId: 'bx:0', name: 'Default' }], defaultModeId: 'bx:0' },
      { id: 'VariableCollectionId:bxs', name: 'brandx roles', modes: [{ modeId: 'bxs:0', name: 'Default' }], defaultModeId: 'bxs:0' });
    const alias = (id: string): { type: string; id: string } => ({ type: 'VARIABLE_ALIAS', id });
    gf.vars.push({ id: 'VariableID:bw:0', name: 'pds3/border-width/thin', variableCollectionId: 'VariableCollectionId:bw', resolvedType: 'FLOAT', description: '', valuesByMode: { 'bw:0': alias(core.id) }, scopes: ['STROKE_FLOAT'] },
      { id: 'VariableID:ic:0', name: 'pds3/icon/sm', variableCollectionId: 'VariableCollectionId:ic', resolvedType: 'FLOAT', description: '', valuesByMode: { 'ic:0': alias(core.id) }, scopes: ['WIDTH_HEIGHT'] },
      { id: 'VariableID:bx:0', name: 'brandx/accent/100', variableCollectionId: 'VariableCollectionId:bx', resolvedType: 'COLOR', description: '', valuesByMode: { 'bx:0': { r: 0.9, g: 0.2, b: 0.4, a: 1 } } },
      { id: 'VariableID:bxs:0', name: 'brandx/link/default', variableCollectionId: 'VariableCollectionId:bxs', resolvedType: 'COLOR', description: '', valuesByMode: { 'bxs:0': alias('VariableID:bx:0') } });
    const plan37 = planStyleGuide({ collections: gf.cols, variables: gf.vars, textStyles: gf.styles }, contract);
    const groupsOfPlan = plan37.tables.map((t) => `${t.title}:${t.group}`).join(', ');
    // One-family collections are titled after their collection (`brandx`, `brandx roles`), as every collection is.
    ok(groupsOfPlan === ['Brandx:palettes', 'Brandx roles:semantic-colors', 'Dimension:dimensions', 'Font family:primitive-fonts', 'Font size:primitive-fonts', 'Font weight:primitive-fonts',
      'Font weight roles:semantic-fonts', 'Space:space-size', 'Radius:shape-depth', 'Control height:space-size', 'Opacity:dimensions', 'Density:dimensions', 'Step:dimensions',
      'Line height:primitive-fonts', 'Letter spacing:primitive-fonts', 'Border width:shape-depth', 'Icon size:space-size', 'Text styles:semantic-fonts'].join(', '),
      `37: the plan gives every table its group by type and tier: another brand's accent ramp a palette, its link family a semantic color, icon sizes Space & size, border widths and radii Borders (${groupsOfPlan})`);

    // (2) A FRESH FILE DRAWS EACH SHEET ONCE, side by side on its page, in the table's order, 200 apart.
    await draw(gf.api, contract);
    const titlesOn = (p: N): string[] => pageFrames(p).sort((a, b) => a.x - b.x).map((n) => n.name.replace(/^Style guides? — /, ''));
    ok(JSON.stringify(titlesOn(gf.prim)) === JSON.stringify(['Palettes', 'Dimensions', 'Fonts']) && JSON.stringify(titlesOn(gf.sem)) === JSON.stringify(['How to read these', 'Color', 'Type', 'Space and size', 'Shape and depth']),
      `37: a fresh file's sheets stand in the table's order (${titlesOn(gf.prim).join(', ')} | ${titlesOn(gf.sem).join(', ')})`);
    ok([gf.prim, gf.sem].every((p, k) => pageFrames(p).sort((a, b) => a.x - b.x).every((n, i) => n.x === (k && i ? i * 1920 - 1160 : i * 1920) && n.y === 0)), '37: side by side, 200 apart');
    const inGroup = (p: N, title: string): string[] => guidesOf(groupFrame(p, title))!.children.map((k) => k.name.replace('Style guide — ', ''));
    ok(JSON.stringify(inGroup(gf.sem, 'Shape and depth')) === JSON.stringify(['Radius', 'Border width']) && JSON.stringify(inGroup(gf.sem, 'Space and size')) === JSON.stringify(['Space', 'Control height', 'Icon size']) && JSON.stringify(inGroup(gf.sem, 'Type')) === JSON.stringify(['Text styles', 'Font weight roles']),
      `37: each sheet's sections in plan order, the text styles before the roles they are made of (${inGroup(gf.sem, 'Shape and depth').join(', ')} | ${inGroup(gf.sem, 'Space and size').join(', ')} | ${inGroup(gf.sem, 'Type').join(', ')})`);

    // (3) A SECTION MOVED BY HAND INTO ANOTHER SHEET STAYS THERE (decision 3); a note a designer put on a sheet is never
    // moved or deleted.
    const radius = tableFrame(gf.sem, 'Radius')!, shape = groupFrame(gf.sem, 'Shape and depth')!, spaceS = guidesOf(groupFrame(gf.sem, 'Space and size'))!;
    spaceS.appendChild(radius);
    const note = new N('FRAME'); note.name = 'sticky note'; note.w = 300; note.h = 200; shape.appendChild(note);
    await draw(gf.api, contract);
    ok(radius.parent === spaceS && tableFrame(gf.sem, 'Radius') === radius, `37: a section moved by hand into another sheet stays there on a rerun, redrawn in place (${radius.parent?.parent?.parent?.name})`);
    ok(note.parent === shape && !note.removed, `37: a designer's note on a sheet is left where it is (${note.parent?.name})`);

    // (4) AN EMPTY SHEET IS REMOVED by a full run, never by a filtered or a stopped one; one holding a designer's note is
    // not empty.
    gf.vars.splice(gf.vars.findIndex((v) => v.id === 'VariableID:bw:0'), 1);
    const rb = await draw(gf.api, contract);
    ok(!!groupFrame(gf.sem, 'Shape and depth') && !guidesOf(shape)!.children.length && !rb.groups?.removed.length, `37: a sheet left with only a designer's note is not empty, and stays (${JSON.stringify(rb.groups?.removed)})`);
    const drop = (re: RegExp): void => { for (let i = gf.vars.length - 1; i >= 0; i--) if (re.test(gf.vars[i].name)) gf.vars.splice(i, 1); };
    drop(/^pds3\/(space|size|radius|icon)\//);
    drop(/^density\//);
    // The designer deletes those sections by hand too, so the sheet is EMPTY before the partial runs: a filtered or a stopped
    // run judges no superseded table, so without this it would still hold them and the checks prove nothing.
    for (const t of ['Space', 'Control height', 'Icon size', 'Radius']) tableFrame(gf.sem, t)!.remove();
    const space = groupFrame(gf.sem, 'Space and size')!;
    ok(!guidesOf(space)!.children.length, '37: Space and size is empty before the partial runs (the precondition)');
    const filtered = await draw(gf.api, contract, { tables: ['Dimension'] });
    ok(!space.removed && !filtered.groups?.removed.length, '37: a filtered run removes no sheet, an empty one included');
    let n37 = 0;
    const stopped = await draw(gf.api, contract, {}, { onTable: (e) => { if (e.status === 'done') n37++; }, stop: () => n37 >= 1 });
    ok(!!stopped.stopped && !space.removed && !stopped.groups?.removed.length, '37: a stopped run removes no sheet, an empty one included');
    const full = await draw(gf.api, contract);
    ok(space.removed && JSON.stringify(full.groups?.removed) === JSON.stringify(['Style guide — Space and size']) && styleGuideSummary(full).summary.includes('1 sheet removed, empty: Style guide — Space and size'),
      `37: a full run removes a sheet it drew once it holds nothing, and says so (${JSON.stringify(full.groups?.removed)})`);
    ok(pageOverlaps(gf.sem).length === 0 && titlesOn(gf.sem).join(', ') === 'How to read these, Color, Type, Shape and depth', `37: the sheets beside it close up over it (${titlesOn(gf.sem).join(', ')}; ${pageOverlaps(gf.sem).join('; ') || 'no overlap'})`);
  }
  console.log('38. a table Prism3 no longer draws is offered, removed only on confirm (Q412 A, #2816)');
  {
    const KEY = 'prism3-style-guide';
    const keyOf = (k: N): string => k.pluginData[KEY] ?? '';
    // (5) THE CLEANUP OFFER: the owner's old single Inverse table, in their own "Inverse" frame, a copy of a table the
    // generator no longer draws (it now draws one per family). The run leaves it, says so, and lists it; it is removed
    // only when the designer confirms it, and only it.
    const c = await fullFile();
    await draw(c.api, contract);
    const invText = tableFrame(c.sem, 'Inverse text')!;
    const oldKey = keyOf(invText).replace(/\/text$/, '');
    const box = new N('FRAME'); box.name = 'Inverse'; box.x = -9000; box.y = -9000; c.sem.appendChild(box);
    const old = new N('FRAME'); old.name = 'Style guide — Inverse';
    old.pluginData[KEY] = oldKey; old.pluginData['prism3-style-guide-print'] = 'x'; old.pluginData['prism3-style-guide-mark'] = `${String(c.sem.id)}|not-this-frame`;
    box.appendChild(old);
    ok(oldKey.endsWith('/inverse') && !oldKey.endsWith('/inverse/text'), `38: the precondition: a table keyed as the old single Inverse table (${oldKey})`);
    const rc = await draw(c.api, contract);
    ok(!old.removed && old.parent === box && JSON.stringify(rc.retired) === JSON.stringify([{ id: String(old.id), name: 'Style guide — Inverse' }])
      && rc.kept.some((k) => k.name === 'Style guide — Inverse' && k.reason === 'copied'),
      `38: a run never removes a table Prism3 no longer draws by itself; it lists it as an offer (${JSON.stringify(rc.retired)})`);
    ok(styleGuideSummary(rc).summary.includes('1 table Prism3 no longer draws can be removed on the Style guides page, once you confirm'),
      '38: the run\'s result offers the cleanup');
    // Not confirmed: nothing. Confirmed with a table that is still drawn: that one is left, by id.
    const none = await removeRetiredTables(c.api, contract, []);
    ok(!old.removed && none.removed.length === 0, '38: with nothing confirmed, nothing is removed');
    const still = await removeRetiredTables(c.api, contract, [String(invText.id)]);
    ok(!invText.removed && still.removed.length === 0 && JSON.stringify(still.left) === JSON.stringify([String(invText.id)]),
      `38: a table the generator still draws is never removed, even when named (${JSON.stringify(still)})`);
    const done = await removeRetiredTables(c.api, contract, [String(old.id)]);
    ok(old.removed && JSON.stringify(done.removed) === JSON.stringify(['Style guide — Inverse']) && !box.removed && !invText.removed,
      `38: confirmed, the offered table is removed, and nothing else (${JSON.stringify(done)})`);

    // (6) THE CLEANUP'S GUARDS. The run offers only what the designer can decide (edited, moved, a copy, unrecorded): a
    // table kept by the run's own guards, or one the host refused to remove, is not offered. And the confirm re-reads
    // the file: a table whose collection has left the file, or a plan that draws nothing, removes nothing.
    const withOld = async (): Promise<{ c: Awaited<ReturnType<typeof fullFile>>; old: N; box: N }> => {
      const w = await fullFile();
      await draw(w.api, contract);
      const key = keyOf(tableFrame(w.sem, 'Inverse text')!).replace(/\/text$/, '');
      const bx = new N('FRAME'); bx.name = 'Inverse'; bx.x = -9000; bx.y = -9000; w.sem.appendChild(bx);
      const o = new N('FRAME'); o.name = 'Style guide — Inverse';
      o.pluginData[KEY] = key; o.pluginData['prism3-style-guide-print'] = 'x'; o.pluginData['prism3-style-guide-mark'] = `${String(w.sem.id)}|not-this-frame`;
      bx.appendChild(o);
      return { c: w, old: o, box: bx };
    };
    // The run side: a guard or a refusal is a kept table, never an offer.
    const gNone = await fullFile();
    await draw(gNone.api, contract);
    gNone.vars.splice(0);
    const rNone = await draw(gNone.api, contract);
    ok(rNone.kept.length > 0 && rNone.kept.every((k) => k.reason === 'nothing-drawn') && (rNone.retired ?? []).length === 0,
      `38: a table kept because nothing was drawn is never offered for removal (${rNone.kept.length} kept, ${JSON.stringify(rNone.retired)})`);
    const gLib = await fullFile();
    await draw(gLib.api, contract);
    gLib.cols.splice(0); gLib.vars.splice(0);
    const rLib = await draw(gLib.api, contract);
    ok(rLib.kept.length > 0 && rLib.kept.every((k) => k.reason === 'no-collection') && (rLib.retired ?? []).length === 0,
      `38: a table kept because its collection is not in this file is never offered for removal (${rLib.kept.length} kept, ${JSON.stringify(rLib.retired)})`);
    const gRef = await fullFile();
    await draw(gRef.api, contract, { collections: ['legacy'] });
    (tableFrame(gRef.prim, 'Legacy') as unknown as { remove: undefined }).remove = undefined;
    for (let i = gRef.vars.length - 1; i >= 0; i--) if (gRef.vars[i].name.startsWith('legacy/')) gRef.vars.splice(i, 1);
    const rRef = await draw(gRef.api, contract, { collections: ['core', 'legacy'] });
    ok(rRef.kept.length === 1 && rRef.kept[0].reason === 'not-removable' && (rRef.retired ?? []).length === 0,
      `38: a table the host refused to remove is never offered for removal (${JSON.stringify(rRef.kept)}, ${JSON.stringify(rRef.retired)})`);
    // The confirm side: the same id, re-read after the file changed.
    const lost = await withOld();
    lost.c.cols.splice(lost.c.cols.findIndex((k) => k.id === keyOf(lost.old).split('|')[1]), 1);
    const rLost = await removeRetiredTables(lost.c.api, contract, [String(lost.old.id)]);
    ok(!lost.old.removed && rLost.removed.length === 0 && JSON.stringify(rLost.left) === JSON.stringify([String(lost.old.id)]),
      `38: a confirmed table whose collection has left the file is left in place, by id (${JSON.stringify(rLost)})`);
    const empty = await withOld();
    empty.c.vars.splice(0);
    const rEmpty = await removeRetiredTables(empty.c.api, contract, [String(empty.old.id)]);
    ok(!empty.old.removed && rEmpty.removed.length === 0 && JSON.stringify(rEmpty.left) === JSON.stringify([String(empty.old.id)]),
      `38: a confirmed table is left in place when the plan draws nothing, by id (${JSON.stringify(rEmpty)})`);
  }
  console.log('38b. #5411: Docs\' style guides set to None, Clean up takes only the tables nobody changed');
  {
    // A word retyped, a section dragged out and a copy made. Each is a designer's. Mutations, each failing by name: the print
    // not compared → `38b edits`; `none` left false → `38b removed`; the group's title not read → `38b group`.
    const f = await fullFile();
    await draw(f.api, contract);
    const all = [...tablesOn(f.prim), ...tablesOn(f.sem)];
    const find = (t: string): N => all.find((w) => w.name === `Style guide — ${t}`)!;
    const edited = find('Neutral'), dragged = find('Accent'), source = find('Success');
    const pages = f.api.root.children as unknown as Parameters<typeof untouchedTables>[0];
    const before = await untouchedTables(pages);
    ok(before.length === all.length && all.length === 34, `38b fixture: just drawn, all 34 tables are untouched (${before.length} of ${all.length})`);
    const word = bodyOf(edited)!.children[1].findOne((k) => k.name === 'Step 3')!;
    word.characters = 'my own note';
    f.prim.appendChild(dragged); dragged.x = -4000;   // out of its sheet, onto the page
    const copy = new N('FRAME'); copy.name = 'Style guide — Success copy'; copy.pluginData = { ...source.pluginData };
    f.prim.appendChild(copy);
    const free = await untouchedTables(pages), names = free.map((t) => t.name);
    ok(!names.includes(edited.name) && !names.includes(dragged.name) && !free.some((t) => t.id === String(copy.id)) && free.length === 32,
      `38b edits: a table with an edited word, a dragged one and a copy are not offered (${free.length} of 35)`);
    Object.defineProperty(source.children[0], 'annotations', { configurable: true, writable: true, value: [{ label: 'ask legal' }] });
    ok(!(await untouchedTables(pages)).some((t) => t.name === source.name), '38b notes #6316: a table somebody annotated is not offered');
    Object.defineProperty(source.children[0], 'annotations', { configurable: true, writable: true, value: [] });
    // Asked for by id with the file not on None: a table Prism3 draws is never removed. Then on None, every id asked for.
    const ids = [...all, copy].map((w) => String(w.id));
    const refused = await removeRetiredTables(f.api, contract, ids);
    ok(refused.removed.length === 0 && all.every((w) => !w.removed), '38b not None: with style guides kept, no table Prism3 draws is removed, whatever is asked');
    const group = groupFrame(f.sem, 'Inverse color')!;
    group.name = 'Dark band';
    const done = await removeRetiredTables(f.api, contract, ids, ids);
    const left = [...all, copy].filter((w) => !w.removed).map((w) => w.name).sort();
    ok(done.removed.length === 32 && JSON.stringify(left) === JSON.stringify([edited.name, dragged.name, copy.name].sort()),
      `38b removed: on None, the 32 untouched tables go, and the three a designer changed stay, asked for or not (${JSON.stringify(left)})`);
    ok(word.characters === 'my own note' && !group.removed, '38b group: the words typed are still there, and so is a sheet a designer renamed');
    // None, then All again: the missing tables are drawn.
    await draw(f.api, contract);
    const back = [...tablesOn(f.prim), ...tablesOn(f.sem)].filter((w) => !w.removed);
    ok(back.length === 35 && !edited.removed, `38b back: drawn again after None, the file holds every table (${back.length})`);
    // #5413: the copy's original was removed above, so it is the only frame with that key. The table is drawn anew beside it.
    // (mutation: the run taking any frame with the key → `38b #5413 copy`)
    ok(!copy.removed && copy.name === 'Style guide — Success copy' && !!tableFrame(f.prim, 'Success') && copy.pluginData['prism3-style-guide-mark'].endsWith(`|${String(source.id)}`),
      `38b #5413 copy: a table that comes back is drawn anew, never over a designer's copy of it (${copy.name}, ${copy.pluginData['prism3-style-guide-mark']})`);
  }
  console.log('39. a frame you made around the guides (owner decision, 2026-10-19): never clipped; never overlapping');
  {
    const measured = async () => {
      const f = await fullFile();
      await draw(f.api, contract, { collections: ['core'] });
      // The owner's own frame around the guides: a horizontal auto layout FIXED at a width narrower than what it holds,
      // clipping, inset 161. Their "Borders" and "Fonts" frames sit just below its bottom edge, and one of their own beside it.
      const ours = groupFrame(f.prim, 'Palettes')!, grid = guidesOf(ours)!;
      const owner = new N('FRAME'); owner.name = 'My palettes'; owner.layoutMode = 'HORIZONTAL'; owner.primaryAxisSizingMode = 'FIXED'; owner.counterAxisSizingMode = 'AUTO';
      owner.clipsContent = true; owner.paddingLeft = 161; owner.paddingRight = 161; owner.paddingTop = 161; owner.paddingBottom = 161; owner.itemSpacing = 0;
      f.prim.appendChild(owner); owner.x = 0; owner.y = 0;
      owner.appendChild(grid);
      ours.remove();
      owner.w = grid.width + 322 - 516;
      const height = owner.height;
      const sibling = (name: string, x: number, y: number): N => { const n = new N('FRAME'); n.name = name; n.w = 2000; n.h = 1500; f.prim.appendChild(n); n.x = x; n.y = y; return n; };
      const clippedBy = (): number => owner.x + grid.x + grid.width - (owner.x + owner.width - 161);
      const snap = (): string => pageFrames(f.prim).map((n) => `${n.name} ${n.x},${n.y} ${n.width}×${n.height}`).join('; ');
      return { f, owner, grid, height, sibling, clippedBy, snap };
    };
    // NEVER CLIPPED: the fixed frame grows to fit its grid and stays fixed. A FRAME BESIDE, WITHIN THE GROWTH (owner question
    // on #2827, review of 4be045f4), 100px to its right: it moves right by the growth, keeping its gap, and is never pushed down.
    const m = await measured();
    const note = m.sibling('RightNote', m.owner.width + 100, 0), w0 = m.owner.width; m.sibling('Clear of it', 0, -9000);
    ok(m.clippedBy() > 0, `39: the precondition: the right column is clipped by ${m.clippedBy()}px`);
    const grew = await draw(m.f.api, contract, { collections: ['core'] });
    ok(m.clippedBy() <= 0 && m.owner.width > w0 && m.owner.primaryAxisSizingMode === 'FIXED' && m.owner.counterAxisSizingMode === 'AUTO' && m.owner.x === 0 && m.owner.y === 0 && m.owner.name === 'My palettes',
      `39: never clipped: a fixed frame you made grows to fit what it holds and stays fixed, its name and place kept (${w0} → ${m.owner.width} wide)`);
    ok(note.y === 0 && note.x === m.owner.width + 100 && pageOverlaps(m.f.prim).length === 0, `39: a frame beside that the growth reaches moves right by it, keeping its gap (${note.x},${note.y}, want ${m.owner.width + 100},0)`);
    // #7108. Mutation: `pushed` left out of the result, or of `styleGuideSummary` → this; `oursOnPage` not asked → `#7108 a header of Prism3's`.
    ok(JSON.stringify(grew.pushed) === '["RightNote"]' && styleGuideSummary(grew).lines.includes('Moved to make room for the sheets: RightNote'), `39: #7108 what it pushed is named, and what it left where it was isn't (${JSON.stringify(grew.pushed)})`);
    const was = m.snap();
    const same = await draw(m.f.api, contract, { collections: ['core'] });
    ok(same.pushed === undefined, `39: #7108 a run that pushes nothing says nothing of it (${JSON.stringify(same.pushed)})`);
    ok(m.snap() === was, `39: a rerun moves and resizes nothing (${m.snap() === was ? 'same' : `${was} → ${m.snap()}`})`);
    // NEVER OVERLAPPING: the frame FIXED in height too, shorter than its grid, with two frames of theirs below it. It grows,
    // and they move down clear of it, in order, their gap kept.
    const h = await measured(), hh = h.height - 1000;
    h.owner.counterAxisSizingMode = 'FIXED'; h.owner.h = hh;
    const cap = h.sibling('Caption', 0, hh + 100), fonts = h.sibling('Fonts', 0, hh + 100 + 1500 + 300), header = h.sibling('_Section-header', 0, hh + 100 + 2 * 1800), hy = header.y;
    const two = await draw(h.f.api, contract, { collections: ['core'] });
    ok(JSON.stringify(two.pushed) === '["Caption","Fonts"]', `39: #7108 each one, once (${JSON.stringify(two.pushed)})`);
    ok(header.y > hy && !two.pushed!.includes('_Section-header'), `39: #7108 a header of Prism3's moves with them, and isn't named as anybody's (${hy} → ${header.y})`);
    ok(h.owner.height > hh && cap.y === h.owner.height + 100 && fonts.y === cap.y + 1800 && pageOverlaps(h.f.prim).length === 0,
      `39: never overlapping: the frames below move down clear of a frame that grew, in order, their gaps kept (${hh} → ${h.owner.height} tall; Caption at ${cap.y}, Fonts at ${fonts.y}; ${pageOverlaps(h.f.prim).join('; ') || 'no overlap'})`);
  }
  console.log('40. a group you made that wraps (#2856): its width is its widest row, never the one-row sum; a frame the one-row sum widened is put back');
  {
    // AS THE OWNER'S PAGE IS BUILT (#2856): their frame around the guides is a HORIZONTAL auto layout with wrap on, FIXED
    // wide, hugging its height, padding 240, 48 between items and 96 between rows. Their own `_section-header` sits on
    // the first row and the `Guides` grid wraps below it; the grid is wider than the frame's inside, so it clipped.
    const PAD = 240, GAP = 48, ROWGAP = 96;
    const wrapped = async (width: (headerW: number, gridW: number) => number, fixedHeight?: number) => {
      const f = await fullFile();
      await draw(f.api, contract, { collections: ['core'] });
      const ours = groupFrame(f.prim, 'Palettes')!;
      const grid = guidesOf(ours)!;
      const owner = new N('FRAME'); owner.name = 'My palettes'; owner.layoutMode = 'HORIZONTAL'; owner.layoutWrap = 'WRAP';
      owner.primaryAxisSizingMode = 'FIXED'; owner.counterAxisSizingMode = 'AUTO'; owner.clipsContent = true;
      owner.paddingLeft = PAD; owner.paddingRight = PAD; owner.paddingTop = PAD; owner.paddingBottom = PAD; owner.itemSpacing = GAP; owner.counterAxisSpacing = ROWGAP;
      f.prim.appendChild(owner); owner.x = 0; owner.y = 0;
      const header = new N('FRAME'); header.name = '_section-header'; header.w = grid.width - 838; header.h = 300;
      owner.appendChild(header); owner.appendChild(grid);
      ours.remove();
      owner.w = width(header.width, grid.width);
      if (fixedHeight !== undefined) { owner.counterAxisSizingMode = 'FIXED'; owner.h = fixedHeight; }
      return { f, owner, header, grid };
    };
    // EXPECTED FROM THE LAYOUT RULE, never from `fitToContent`: a wrapped row needs its widest child and its padding;
    // the header and the grid cannot share a row (header + 48 + grid passes it), so the grid wraps to the left padding.
    const rule = (m: { header: N; grid: N }): number => PAD + Math.max(m.header.width, m.grid.width) + PAD;
    const oneRow = (m: { header: N; grid: N }): number => PAD + m.header.width + GAP + m.grid.width + PAD;
    const shape = (m: { owner: N; header: N; grid: N }): string => `${m.owner.width}×${m.owner.height} header ${m.header.x},row ${m.header.x === PAD ? 1 : '?'} grid x ${m.grid.x}`;

    // 1. The clipping frame, narrower than its grid, grows to its widest row and no further.
    const a = await wrapped((hw) => PAD + hw + 100 + PAD);
    const aw0 = a.owner.width;
    ok(aw0 - 2 * PAD < a.grid.width && a.grid.x === PAD && a.header.x === PAD,
      `40: the precondition: the grid (${a.grid.width}) is wider than the frame's inside (${aw0 - 2 * PAD}) and wraps below the header`);
    await draw(a.f.api, contract, { collections: ['core'] });
    const aWant = rule(a);
    ok(a.owner.width === aWant && a.owner.width < oneRow(a) && a.grid.x === PAD && a.header.x === PAD && a.owner.layoutWrap === 'WRAP' && a.owner.primaryAxisSizingMode === 'FIXED',
      `40: a wrapped frame you made grows to its widest row, the grid kept on its own row below the header (${a.owner.width} wide, want ${aWant}; the one-row sum would be ${oneRow(a)}; ${shape(a)})`);
    const aH = PAD + a.header.height + ROWGAP + a.grid.height + PAD;
    ok(a.owner.height === aH && pageOverlaps(a.f.prim).length === 0,
      `40: its height is its two rows, ${ROWGAP} apart, and nothing on the page overlaps (${a.owner.height} tall, want ${aH}; ${pageOverlaps(a.f.prim).join('; ') || 'no overlap'})`);
    const aSnap = pageFrames(a.f.prim).map((n) => `${n.name} ${n.x},${n.y} ${n.width}×${n.height}`).join('; ');
    await draw(a.f.api, contract, { collections: ['core'] });
    const aAgain = pageFrames(a.f.prim).map((n) => `${n.name} ${n.x},${n.y} ${n.width}×${n.height}`).join('; ');
    ok(aAgain === aSnap, `40: a wrapped frame: a rerun moves and resizes nothing (${aAgain === aSnap ? 'same' : `${aSnap} → ${aAgain}`})`);

    // 2. A frame #2827's run already widened to the one-row sum is put back to its widest row, the grid wrapping again.
    const b = await wrapped((hw, gw) => PAD + hw + GAP + gw + PAD);
    ok(b.grid.x === PAD + b.header.width + GAP, `40: the precondition: widened to the one-row sum, the grid sits beside the header (grid x ${b.grid.x})`);
    await draw(b.f.api, contract, { collections: ['core'] });
    ok(b.owner.width === rule(b) && b.grid.x === PAD && b.owner.primaryAxisSizingMode === 'FIXED',
      `40: a wrapped frame the one-row sum widened is put back to its widest row, the grid below the header again (${b.owner.width} wide, want ${rule(b)}; ${shape(b)})`);
    const bSnap = pageFrames(b.f.prim).map((n) => `${n.name} ${n.x},${n.y} ${n.width}×${n.height}`).join('; ');
    await draw(b.f.api, contract, { collections: ['core'] });
    const bAgain = pageFrames(b.f.prim).map((n) => `${n.name} ${n.x},${n.y} ${n.width}×${n.height}`).join('; ');
    ok(bAgain === bSnap, `40: once put back, a rerun moves and resizes nothing (${bAgain === bSnap ? 'same' : `${bSnap} → ${bAgain}`})`);

    // 3. A width of the owner's own, wider than its rows need but not the one-row sum, is kept: never made smaller.
    const c = await wrapped((hw, gw) => PAD + hw + GAP + gw + PAD + 1000);
    const cw0 = c.owner.width;
    await draw(c.f.api, contract, { collections: ['core'] });
    ok(c.owner.width === cw0, `40: a wrapped frame you made wider than its rows need is never made smaller (${cw0} → ${c.owner.width})`);

    // 4. A FIXED height shorter than the two rows clips the second: it grows to the rows' height (the only case the
    //    wrapped-height arithmetic decides; a hugging frame's height is the shim's own). Typed here, not read off the code.
    const d = await wrapped((hw) => PAD + hw + 100 + PAD, 500);
    const dH = PAD + d.header.height + ROWGAP + d.grid.height + PAD;
    ok(d.owner.height === 500 && d.owner.height < dH, `40: the precondition: a fixed height (${d.owner.height}) shorter than the two rows (${dH})`);
    await draw(d.f.api, contract, { collections: ['core'] });
    ok(d.owner.height === dH && d.owner.counterAxisSizingMode === 'FIXED',
      `40: a wrapped frame with a fixed height grows to its two rows, ${ROWGAP} apart, and stays fixed (${d.owner.height} tall, want ${dH})`);
    const e = await wrapped((hw) => PAD + hw + 100 + PAD, dH + 700);
    await draw(e.f.api, contract, { collections: ['core'] });
    ok(e.owner.height === dH + 700, `40: a wrapped frame taller than its rows is never made shorter (${dH + 700} → ${e.owner.height})`);
  }
  console.log('41. the named version (#2828): saved once, with the table count, before the first table is drawn');
  {
    const v = await fullFile();
    const seen: { tables: number; drawn: number }[] = [];
    const r = await draw(v.api, contract, {}, { beforeWrite: async (tables) => { seen.push({ tables, drawn: tablesOn(v.sem).length + tablesOn(v.prim).length }); } });
    ok(seen.length === 1 && seen[0].drawn === 0 && seen[0].tables === r.tables.length && r.tables.length > 0,
      `41: one call, with the plan's ${r.tables.length} tables, before any is drawn (${JSON.stringify(seen)})`);
    const refused = await fullFile();
    let threw = '';
    try { await draw(refused.api, contract, {}, { beforeWrite: async () => { throw new Error('no version'); } }); } catch (e) { threw = (e as Error).message; }
    ok(threw === 'no version' && tablesOn(refused.sem).length + tablesOn(refused.prim).length === 0, `41: a version that cannot be saved ends the run with nothing drawn (${threw})`);
  }
  console.log('42. group paints (#2953): every group Prism3 draws is filled and stroked by role, a guide inside one is not, a designer\'s paints are kept');
  console.log('43. grids & layouts (#3171): the Grid styles table, a row per breakpoint with its link and mismatch chips; the Container table on Grids & layouts; an earlier file\'s Container table moved there');
  {
    // THE FILES: the committed emission of the reference brand (5 breakpoint modes) and of the corpus brand aurora (6), as a
    // theme write leaves them: `core` (the core dimensions), `space` (aliasing them), `layout` (one mode per breakpoint,
    // gutters and margins aliasing space or core) and the grid styles. Every expectation below is read off this catalog
    // or typed here, never off the planner.
    const GRIDS = '↳ Grids & layouts';
    type Em = { name: string; resolvedType: string; description: string; value: unknown; alias: { name: string } | null; scopes?: string[] };
    type EmGrid = { name: string; description: string; layoutGrids: ShimGridStyle['layoutGrids'] };
    const layoutFile = async (dir: string, modes: readonly string[]) => {
      const at = join(here, '../../packages/engine/out/figma', dir);
      const em = (f: string): Em[] => (JSON.parse(readFileSync(join(at, f), 'utf8')) as { variables: Em[] }).variables;
      const one = (id: string): ShimCol => ({ id: `VariableCollectionId:${id}`, name: id, modes: [{ modeId: `${id}:0`, name: 'Default' }], defaultModeId: `${id}:0` });
      const cols: ShimCol[] = [one('core'), one('space'),
        { id: 'VariableCollectionId:layout', name: 'layout', modes: modes.map((m, i) => ({ modeId: `layout:${i}`, name: m })), defaultModeId: 'layout:0' }];
      const sources: [string, string[], Em[][]][] = [['core', ['core:0'], [em('core.dimension.json')]], ['space', ['space:0'], [em('space.json')]],
        ['layout', modes.map((_, i) => `layout:${i}`), modes.map((m) => em(`layout.${m}.json`))]];
      const idOf = new Map<string, string>();
      for (const [c, , files] of sources) files[0].forEach((v, i) => idOf.set(v.name, `VariableID:${c}:${i}`));
      const vars: ShimVar[] = [];
      for (const [c, ms, files] of sources) files[0].forEach((v) => {
        const valuesByMode: Record<string, unknown> = {};
        ms.forEach((m, k) => { const mv = files[k].find((x) => x.name === v.name)!; valuesByMode[m] = mv.alias ? { type: 'VARIABLE_ALIAS', id: idOf.get(mv.alias.name) } : mv.value; });
        vars.push({ id: idOf.get(v.name)!, name: v.name, variableCollectionId: `VariableCollectionId:${c}`, resolvedType: v.resolvedType, description: v.description, valuesByMode, scopes: v.scopes });
      });
      const fc = page(FC), prim = page(PRIM), sem = page(SEM), grids = page(GRIDS);
      fc.appendChild(headerSet());
      const s = makeShim([page('Cover'), prim, sem, grids, fc], cols, vars);
          (JSON.parse(readFileSync(join(at, 'grid-styles.json'), 'utf8')) as { styles: EmGrid[] }).styles
        .forEach((st, i) => s.gridStyles.push({ id: `S:grid:${i},`, name: st.name, description: st.description, layoutGrids: st.layoutGrids }));
      return { ...s, fc, prim, sem, grids, layoutId: 'VariableCollectionId:layout' };
    };
    type LayoutFile = Awaited<ReturnType<typeof layoutFile>>;
    // The directory the reference brand's emission is committed under, and the breakpoints each brand's layout files hold.
    const REF = ['ref-legacy', ['sm', 'md', 'lg', 'xl', '2xl']] as const;
    const CORPUS = ['aurora', ['xs', 'sm', 'md', 'lg', 'xl', '2xl']] as const;
    /** The chip a gutter or margin must carry in a mode, read off the catalog: the space step it aliases, else what it
     *  aliases marked off the space scale, else unlinked (#3052 / #3065). */
    const chipFromCatalog = (f: LayoutFile, tail: 'gutter' | 'margin', modeId: string): string => {
      const v = f.vars.find((x) => x.variableCollectionId === f.layoutId && x.name.endsWith(`/grid/${tail}`))!;
      const raw = v.valuesByMode[modeId] as { type?: string; id?: string } | number;
      const target = typeof raw === 'object' && raw?.type === 'VARIABLE_ALIAS' ? f.vars.find((x) => x.id === raw.id) : undefined;
      return !target ? '⚠ unlinked px' : target.name.split('/').includes('space') ? target.name : `${target.name} · off space scale`;
    };
    const literalOf = (f: LayoutFile, tail: string, modeId: string): number => {
      let raw = f.vars.find((x) => x.variableCollectionId === f.layoutId && x.name.endsWith(`/${tail}`))!.valuesByMode[modeId] as unknown;
      while ((raw as { type?: string })?.type === 'VARIABLE_ALIAS') raw = Object.values(f.vars.find((x) => x.id === (raw as { id: string }).id)!.valuesByMode)[0];
      return raw as number;
    };
    const catOf = (f: LayoutFile): SgCatalog => ({ collections: f.cols, variables: f.vars, gridStyles: f.gridStyles });

    for (const [dir, modes] of [REF, CORPUS]) {
      const who = dir === REF[0] ? 'the reference brand' : 'the corpus brand';
      const f = await layoutFile(dir, modes);
      const plan = planStyleGuide(catOf(f), null);
      const gt = plan.tables.find((t) => t.type === 'grid');
      // (a) ONE ROW PER BREAKPOINT, each its grid style, on Grids & layouts in the Grids group.
      ok(!!gt && gt.page === GRIDS && gt.group === 'grids' && gt.title === 'Grid styles'
        && JSON.stringify(gt.rows.map((r) => r.token)) === JSON.stringify(modes),
        `43a ${who}: one Grid styles row per breakpoint (${modes.join(', ')}) on Grids & layouts(${gt?.page}; ${gt?.group}; ${gt?.rows.map((r) => r.token).join(', ')}; "${gt?.description}")`);
      // (b) EACH LINK CLASS FROM THE CATALOG: the gutter and margin chips, mode by mode; and the values are the variables'.
      const wrong: string[] = [];
      const offScale: string[] = [];
      modes.forEach((m, i) => {
        const row = gt?.rows[i];
        const modeId = `layout:${i}`;
        for (const [k, tail] of [[1, 'gutter'], [2, 'margin']] as const) {
          const want = chipFromCatalog(f, tail, modeId);
          if (want.endsWith('off space scale')) offScale.push(`${m} ${tail}`);
          const x = row?.extra?.[k];
          const px = literalOf(f, `grid/${tail}`, modeId);
          if (x?.alias !== want || !x.value.startsWith(`${px}px · ${px / 16}rem`)) wrong.push(`${m} ${tail}: "${x?.value}" [${x?.alias}] (catalog: ${px}px [${want}])`);
        }
      });
      ok(wrong.length === 0, `43b ${who}: every gutter and margin prints the variable's value and the link its alias resolves through: a space step, a core dimension off the space scale, or unlinked (${wrong.slice(0, 3).join('; ') || 'all match'})`);
      // The off-scale arm had one witness, the reference brand's md margin, 44 (#3052). Since `space.550` (#3408 Q-HT1 A)
      // 44 is a spacing step, so no committed brand has an off-scale gutter or margin and the arm is unwitnessed.
      ok(JSON.stringify(offScale) === JSON.stringify([]), `43b ${who}: off the space scale exactly where the catalog says (${offScale.join(', ') || 'none'})`);
      // (c) NO MISMATCH CHIP where the emitted styles copy the variables (the engine's G1 holds).
      ok(!!gt && gt.rows.every((r) => !(r.extra ?? []).some((x) => (x.alias ?? '').includes('⚠ style'))), `43c ${who}: no mismatch chip where every grid style copies its variables`);
      // (d) THE CONTAINER TABLE on Grids & layouts, in Containers, its key unchanged; nothing of it on Primitive tokens; no
      // breakpoint or grid variable named as a later phase.
      const ct = plan.tables.find((t) => t.key.startsWith(`dimension|${f.layoutId}|`));
      ok(!!ct && ct.page === GRIDS && ct.group === 'grids' && ct.title === 'Container' && ct.key.endsWith('/container') && ct.rows.length === 3
        && !plan.tables.some((t) => t.page === PRIM && t.collectionId === f.layoutId) && !plan.notes.some((n) => /breakpoint|grid/.test(n)),
        `43d ${who}: the Container table is drawn on Grids & layouts, keyed as before (${ct?.key}; ${ct?.page}; ${ct?.group}; notes: ${plan.notes.join(' | ') || 'none'})`);
    }

    // (d2) A BREAKPOINT ALONE has no Grids row to sit in: no Grids table, and it stays in the later-phase note.
    {
      const lone: SgCatalog = { collections: [{ id: 'C:bp', name: 'bp', modes: [{ modeId: 'bp:0', name: 'Value' }], defaultModeId: 'bp:0' }],
        variables: [{ id: 'V:bp', name: 'bp/breakpoint/md', variableCollectionId: 'C:bp', resolvedType: 'FLOAT', valuesByMode: { 'bp:0': 768 }, scopes: ['WIDTH_HEIGHT'] }] };
      const p = planStyleGuide(lone, null);
      ok(!p.tables.some((t) => t.type === 'grid') && p.notes.includes('Not drawn until a later phase: 1 breakpoint variable'),
        `43d2: a breakpoint variable with no grid variable or grid style draws no Grids table and is named as a later phase (${p.notes.join(' | ')})`);
    }

    // (e) A PLAIN VALUE IS FLAGGED: the reference brand's md margin written as a literal 44 reads "⚠ unlinked px".
    {
      const f = await layoutFile(REF[0], REF[1]);
      const margin = f.vars.find((x) => x.variableCollectionId === f.layoutId && x.name.endsWith('/grid/margin'))!;
      margin.valuesByMode['layout:1'] = 44;
      const row = planStyleGuide(catOf(f), null).tables.find((t) => t.type === 'grid')?.rows[1];
      ok(chipFromCatalog(f, 'margin', 'layout:1') === '⚠ unlinked px' && row?.extra?.[2].alias === '⚠ unlinked px' && row.extra[2].value.startsWith('44px'),
        `43e: a margin with no alias reads "⚠ unlinked px" (${row?.extra?.[2].value} [${row?.extra?.[2].alias}])`);
    }

    // (f) THE MISMATCH CHIP: the lg grid style drifted to a 20px gutter while the variable holds 24. The Gutter cell prints the
    // variable's value and names the style's; no other cell carries a mismatch; with the Aliases toggle off, the mismatch
    // still shows and the links do not.
    {
      const f = await layoutFile(REF[0], REF[1]);
      const lg = f.gridStyles.find((st) => st.name === 'lg')!;
      lg.layoutGrids = [{ ...lg.layoutGrids[0], gutterSize: 20 }];
      const want = literalOf(f, 'grid/gutter', 'layout:2');
      const rows = planStyleGuide(catOf(f), null).tables.find((t) => t.type === 'grid')!.rows;
      const cell = rows[2].extra![1];
      const others = rows.flatMap((r, i) => (r.extra ?? []).filter((x, k) => (i !== 2 || k !== 1) && (x.alias ?? '').includes('⚠ style')).map((x) => `${r.token}: ${x.alias}`));
      ok(want === 24 && cell.value.startsWith('24px') && cell.alias === `${chipFromCatalog(f, 'gutter', 'layout:2')} · ⚠ style 20, variable 24` && others.length === 0,
        `43f: the mismatch arm — lg's gutter prints the variable's 24px and its chip names the style's 20 ("${cell.value}" [${cell.alias}]; elsewhere: ${others.join('; ') || 'none'})`);
      const bare = planStyleGuide(catOf(f), null, { aliases: false }).tables.find((t) => t.type === 'grid')!.rows;
      ok(bare[2].extra![1].alias === '⚠ style 20, variable 24' && bare[2].extra![1].always === true && bare[0].extra![1].alias === null,
        `43f: with aliases off, the mismatch chip stays and the link chips go (${bare[2].extra![1].alias}; ${bare[0].extra![1].alias})`);
    }

    // (g) DRAWN: both groups on Grids & layouts, Grids above Containers; each row's specimen the style at 1:8, its columns
    // laid out as the style lays them; the content cap only where the frame is wider than container/max; a rerun in place.
    for (const [dir, modes] of [REF, CORPUS]) {
      const who = dir === REF[0] ? 'the reference brand' : 'the corpus brand';
      const f = await layoutFile(dir, modes);
      const r = await draw(f.api, null);
      const sheet = groupFrame(f.grids, 'Grids and layouts'), gw = tableFrame(f.grids, 'Grid styles'), cw = tableFrame(f.grids, 'Container');
      ok(!!sheet && !!gw && !!cw && guidesOf(sheet)!.children[0] === gw && guidesOf(sheet)!.children[1] === cw && r.tables.every((t) => t.status === 'created'),
        `43g ${who}: one sheet on Grids & layouts, the grid styles above the container widths (${r.tables.map((t) => `${t.title}:${t.status}`).join(', ')})`);
      const bad: string[] = [];
      modes.forEach((m, i) => {
        const spec = shapesIn(gw).find((x) => x.caption.startsWith(`${m} · `))?.shape;
        const st = f.gridStyles.find((x) => x.name === m)!.layoutGrids[0];
        const bp = literalOf(f, `breakpoint/${m}`, `layout:${i}`), max = literalOf(f, 'container/max', `layout:${i}`), min = literalOf(f, 'container/min', `layout:${i}`);
        const W = bp || min;
        const colW = (W - 2 * st.offset! - (st.count! - 1) * st.gutterSize!) / st.count!;
        const cols = spec?.children.filter((k) => k.name.startsWith('Column ')) ?? [];
        const cap = spec?.children.find((k) => k.name === 'Content cap');
        const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;
        if (!spec || !near(spec.w, W / 8) || cols.length !== st.count || !near(Number(cols[1]?.x), (st.offset! + colW + st.gutterSize!) / 8) || !near(cols[0]?.w ?? 0, colW / 8)
          || !!cap !== W > max || (cap && !near(cap.w, max / 8))) bad.push(`${m}: ${spec?.w} wide, ${cols.length} columns, 2nd at ${cols[1]?.x}, cap ${cap?.w ?? 'none'}`);
        const words = wordsOf(rowsIn(gw).find((k) => k.name === m) ?? bodyOf(gw)!.children.find((k) => k.name === m))[1] ?? '';
        if (!words.includes(`each column ${Math.round(colW * 100) / 100}px at ${W}px`) || !words.startsWith(`From ${bp}px, ${st.count} columns, gutter ${st.gutterSize}px`)) bad.push(`${m}: ${words}`);
      });
      ok(bad.length === 0, `43g ${who}: every specimen is its style at 1:8, a content cap only past container/max, and its row says the numbers (${bad.join('; ') || 'all match'})`);
      const again = await draw(f.api, null);
      ok(again.tables.every((t) => t.status === 'updated') && tablesOn(f.grids).length === 2 && !again.relocated,
        `43g ${who}: a rerun updates both tables in place and moves nothing (${again.tables.map((t) => `${t.title}:${t.status}`).join(', ')})`);
    }

    // (h) AN EARLIER FILE'S CONTAINER TABLE MOVES (Q3171.7 A), and so does its Radius table (#4488), each a table of the look
    // before in a group on Primitive tokens. The move is Prism3's, so the run that follows takes neither for one moved by hand:
    // it replaces both, and keeps nothing.
    const earlier = async (): Promise<{ f: LayoutFile; tables: N[] }> => {
      const f = await layoutFile(REF[0], REF[1]);
      f.cols.push({ id: 'VariableCollectionId:radius', name: 'radius', modes: [{ modeId: 'radius:0', name: 'Default' }], defaultModeId: 'radius:0' });
      f.vars.push(...['sm', 'md'].map((s, i): ShimVar => ({ id: `VariableID:radius:${i}`, name: `refds/radius/${s}`, variableCollectionId: 'VariableCollectionId:radius', resolvedType: 'FLOAT', description: '', valuesByMode: { 'radius:0': 4 * (i + 1) }, scopes: ['CORNER_RADIUS'] })));
      const group = new N('FRAME'), grid = new N('FRAME');
      group.name = 'Style guides — Dimensions'; group.layoutMode = 'VERTICAL'; f.prim.appendChild(group);
      grid.name = 'Guides'; grid.layoutMode = 'GRID'; grid.gridRowCount = 1; grid.gridColumnCount = 2; group.appendChild(grid);
      Object.assign(group.pluginData, { 'prism3-style-guide-group': 'dimensions', 'prism3-style-guide-group-title': 'Dimensions', 'prism3-style-guide-group-mark': `${f.prim.id}|${group.id}`, 'prism3-style-guide-group-at': '0,0' });
      grid.pluginData['prism3-style-guide-part'] = 'guides';
      const tables = [];
      for (const [col, [title, key, names]] of ([['Container', `dimension|${f.layoutId}|refds/container`, ['refds/container/max', 'refds/container/min']], ['Radius', 'dimension|VariableCollectionId:radius|refds/radius', ['refds/radius/sm', 'refds/radius/md']]] as const).entries()) {
        const t = new N('FRAME'); t.name = `Style guide — ${title}`; t.w = 700; t.h = 300;
        grid.appendChildAt(t, 0, col);
        Object.assign(t.pluginData, { 'prism3-style-guide': key, 'prism3-style-guide-title': title, 'prism3-style-guide-mark': `${f.prim.id}|${t.id}`, 'prism3-style-guide-in-group': group.id,
          'prism3-style-guide-rows': JSON.stringify(Object.fromEntries(names.map((n) => [n, { name: n, values: {} }]))) });
        t.pluginData['prism3-style-guide-print'] = `2:${await fingerprintOf(t as unknown as SgNode, { bindings: true, overrides: true, measured: true })}`;
        tables.push(t);
      }
      return { f, tables };
    };
    {
      const { f, tables: [cont, rad] } = await earlier();
      const due = tableMovesDue(f.pages);
      ok(JSON.stringify(due.map((d) => [d.table, d.from, d.to])) === JSON.stringify([['Style guide — Container', PRIM, GRIDS], ['Style guide — Radius', PRIM, SEM]]),
        `43h: both moves are due, read off the pages (${JSON.stringify(due)})`);
      const pagesBefore = f.pages.map((p) => p.name).join();
      const r = await relocateTables(f.api);
      ok(r.moved.length === 2 && cont.parent === f.grids && rad.parent === f.sem && !cont.pluginData['prism3-style-guide-in-group'] && f.pages.map((p) => p.name).join() === pagesBefore, `43h: the same nodes move, their group records cleared, and no page is lost (${cont.parent?.name}, ${rad.parent?.name})`);
      ok(tableMovesDue(f.pages).length === 0 && (await relocateTables(f.api)).moved.length === 0, '43h: a second move finds nothing to move');
      const drawn = await draw(f.api, null);
      ok(cont.removed && rad.removed && drawn.swapped?.removed === 2 && !drawn.swapped.kept.length && !!tableFrame(f.grids, 'Container') && !!tableFrame(f.sem, 'Radius'),
        `43h: the next style-guide run replaces both, and takes neither for one a designer moved (${JSON.stringify(drawn.swapped)})`);
    }
    // (i) THE STYLE-GUIDE RUN MOVES THEM ITSELF: the same earlier file, drawn without an Update first.
    {
      const { f, tables } = await earlier();
      const r = await draw(f.api, null);
      ok(r.relocated?.length === 2 && tables.every((t) => t.removed) && styleGuideSummary(r).lines.includes('Moved to their pages: Style guide — Container (Primitive tokens to Grids & layouts), Style guide — Radius (Primitive tokens to Semantic tokens)'),
        `43i: a style-guide run before any Update moves the tables, then replaces them (${styleGuideSummary(r).lines.filter((l) => l.startsWith('Moved')).join(' | ')})`);
    }
    // (j) A COPY STAYS: a table whose mark names another node is a designer's copy, never moved; so is one a designer put in
    // a frame of their own.
    {
      const { f, tables: [cont, rad] } = await earlier();
      rad.remove();
      cont.pluginData['prism3-style-guide-mark'] = `${f.prim.id}|node:elsewhere`;
      const copy = tableMovesDue(f.pages);
      cont.pluginData['prism3-style-guide-mark'] = `${f.prim.id}|${cont.id}`;
      const mine = new N('FRAME'); mine.name = 'My layouts'; f.prim.appendChild(mine); mine.appendChild(cont);
      const framed = tableMovesDue(f.pages);
      ok(copy.length === 0 && framed.length === 0, `43j: a copy, and a table in a designer's own frame, are never due (${copy.length}, ${framed.length})`);
    }
    // (k) A CORNER NAMED FOR A CONTAINER IS A RADIUS: Prism 2's `pds/border/radius/container/{xs…2xl}` (CORNER_RADIUS-scoped,
    // reference/Prism2) are radii, drawn with Borders and a corner specimen, never a container width on Grids & layouts.
    // Aliased (a semantic table) and literal (a primitive one, drawn on Primitive tokens beside the reference brand's
    // layout): neither is a Container table, so neither is moved.
    {
      const SIZES = ['xs', 'sm', 'md', 'lg'];
      const corner = (i: number, value: unknown): ShimVar =>
        ({ id: `VariableID:rc:${i}`, name: `pds/border/radius/container/${SIZES[i]}`, variableCollectionId: 'VariableCollectionId:rc', resolvedType: 'FLOAT', description: '', valuesByMode: { 'rc:0': value }, scopes: ['CORNER_RADIUS'] });
      const rcCol: ShimCol = { id: 'VariableCollectionId:rc', name: 'brand-theme', modes: [{ modeId: 'rc:0', name: 'Default' }], defaultModeId: 'rc:0' };
      const kinds = SIZES.map((_, i) => varKind(corner(i, 4)));
      const f = await layoutFile(REF[0], REF[1]);
      const six = f.vars.find((v) => v.name.endsWith('/dimension/6'))!;
      const aliased = planStyleGuide({ collections: [...f.cols, rcCol], variables: [...f.vars, ...SIZES.map((_, i) => corner(i, { type: 'VARIABLE_ALIAS', id: six.id }))] }, null)
        .tables.find((t) => t.collectionId === rcCol.id);
      ok(kinds.every((k) => k === 'radius') && !!aliased && aliased.page === SEM && aliased.group === 'shape-depth' && aliased.rows.every((r) => r.specimen?.kind === 'radius'),
        `43k: pds/border/radius/container/* is a radius, its table on Semantic tokens with Shape and depth, a corner each (${kinds.join(', ')}; ${aliased?.page}; ${aliased?.group}; ${aliased?.rows.map((r) => r.specimen?.kind).join(', ')})`);
      f.cols.push(rcCol);
      SIZES.forEach((_, i) => f.vars.push(corner(i, 4 * (i + 1))));
      await draw(f.api, null);
      const rc = tablesOn(f.sem).find((t) => t.pluginData['prism3-style-guide'].startsWith(`dimension|${rcCol.id}|`));
      ok(!!rc && rc.pluginData['prism3-style-guide'].endsWith('/container') && tableMovesDue(f.pages).length === 0,
        `43k: the same corners as plain numbers are radii too, and never a container (${rc?.pluginData['prism3-style-guide']})`);
    }
    // (l) A BREAKPOINT WITH NO GRID STYLE: the reference brand's lg style deleted. The lg row is still drawn from the variables
    // and its Columns chip reads "⚠ no grid style"; no other row carries it.
    {
      const f = await layoutFile(REF[0], REF[1]);
      f.gridStyles.splice(f.gridStyles.findIndex((st) => st.name === 'lg'), 1);
      const rows = planStyleGuide(catOf(f), null).tables.find((t) => t.type === 'grid')!.rows;
      const lg = rows.find((r) => r.token === 'lg');
      const others = rows.filter((r) => r !== lg && (r.extra ?? []).some((x) => (x.alias ?? '').includes('⚠ no grid style'))).map((r) => r.token);
      ok(!!lg && (lg.extra?.[0].alias ?? '').endsWith('⚠ no grid style') && lg.extra![0].value === String(literalOf(f, 'grid/columns', 'layout:2')) && others.length === 0
        && JSON.stringify(rows.map((r) => r.token)) === JSON.stringify(REF[1]),
        `43l: a breakpoint with no grid style keeps its row, its Columns chip "⚠ no grid style", and no other row carries it (${lg?.extra?.[0].value} [${lg?.extra?.[0].alias}]; elsewhere: ${others.join(', ') || 'none'})`);
    }
  }
  console.log('44. a theme type family is not a hand edit on a table (#4482)');
  {
    // THE THEME'S FAMILY MOVES, as Apply Theme moves it: a font family variable takes a new value, and the host
    // re-resolves every text that follows it — a text in a style whose family is bound to it, and a text whose own family
    // is bound to it — each in the mode pinned on it. The shim's own re-resolve (docs/34): the plugin's reading is not used.
    const themeFamily = (sh: Shim, varName: string, family: string): number => {
      const v = sh.vars.find((x) => x.name === varName)!;
      for (const m of Object.keys(v.valuesByMode)) v.valuesByMode[m] = family;
      const follows = (id: string | undefined, node: N): string | null => {
        const bv = id ? sh.vars.find((x) => x.id === id) : undefined;
        const val = bv ? valueAt(sh.world, node, bv) : undefined;
        return typeof val === 'string' ? val : null;
      };
      const roots: N[] = [];
      for (const st of sh.styles) { const ff = st.boundVariables.fontFamily?.id; if (ff) { const val = follows(ff, new N('TEXT')); if (val) st.fontName = { ...st.fontName, family: val }; } }
      let moved = 0;
      for (const p of sh.pages) roots.push(...p.findAll((k) => k.type === 'TEXT'));
      for (const t of roots) {
        const st = t.textStyleId ? sh.styles.find((x) => x.id === t.textStyleId) : undefined;
        const fam = st ? follows(st.boundVariables.fontFamily?.id, t) : follows(t.boundVariables.fontFamily?.id, t);
        const cur = t.fontName as { family?: string; style?: string } | undefined;
        if (fam && cur && typeof cur === 'object' && cur.family !== fam) { t.fontName = { ...cur, family: fam }; moved++; }
      }
      return moved;
    };
    // A STALE TEXT-STYLES TABLE: every style moved under one folder, so the table is drawn under a new key and the one
    // drawn before is superseded. The style ids stay, so its specimens keep their styles.
    const regroupStyles = (sh: Shim): void => { for (const st of sh.styles) st.name = `brand/${st.name}`; };
    const TS = 'Style guide — Text styles';
    const FONT_VAR = 'pds3/core/font/family/body';
    const editedOf = (r: StyleGuideResult): string[] => r.kept.filter((k) => k.reason === 'edited').map((k) => k.name);
    const editedNames = (sh: Shim): string[] => sh.pages.flatMap((p) => p.findAll((k) => / \(edited\)$/.test(k.name)).map((k) => k.name));
    // THE HOST'S RE-MEASURE, on for this section (review B1 of #4568): a hugging text in Proof Sans is 1.15 times as wide
    // as in Inter, so a family change moves every specimen's width, its cell's, its column's and the grid's, as Figma does.
    // Without it the shim's text width ignored the font, and the print's widths could not see the family move.
    const specimen = (t: N): N => t.findAll((k) => k.type === 'TEXT' && !!k.textStyleId && k.name === 'Mark')[20];
    const WIDER = { width: { 'Proof Sans': 1.15 }, autoLine: {} };
    familyMetrics = WIDER;
    // The table's own size: it hugs its grid, which hugs its tracks, so it moves when any re-measured text does.
    const sizeOf = (t: N): string => `${Math.round(t.width)}x${Math.round(t.height)}`;
    /** A file with every table drawn, `edit` applied to the Text styles table by hand, the theme's body family moved to
     *  Proof Sans, and, when `stale`, the styles regrouped so that table is superseded; then Update file's style-guide run. */
    const scenario = async (o: { stale: boolean; font: boolean; edit?: (t: N, sh: Shim) => void; age?: boolean; autoLine?: boolean }): Promise<{ r: StyleGuideResult; t: N; sh: Shim; moved: number; size: [string, string] }> => {
      const sh = await phase2File();
      // AUTO LINE HEIGHT: every style whose family follows the body family takes the font's own line height.
      if (o.autoLine) for (const st of sh.styles) if (sh.vars.find((v) => v.id === st.boundVariables.fontFamily?.id)?.name === FONT_VAR) st.lineHeight = { unit: 'AUTO' };
      await draw(sh.api, contract);
      const t = tableFrame(sh.sem, 'Text styles')!;
      // AGED: the table's print rewritten as a run before #4482 recorded it, the default reading (no form prefix).
      if (o.age) t.pluginData['prism3-style-guide-print'] = await fingerprintOf(t as unknown as SgNode);
      o.edit?.(t, sh);
      const was = sizeOf(t);
      const moved = o.font ? themeFamily(sh, FONT_VAR, 'Proof Sans') : 0;
      const size: [string, string] = [was, sizeOf(t)];
      if (o.stale) regroupStyles(sh);
      return { r: await draw(sh.api, contract), t, sh, moved, size };
    };

    // UPDATE FILE AFTER A THEME FONT CHANGE, NOTHING ELSE: every table is drawn again under its own key, none is judged by
    // its print, none is kept aside.
    const plain = await scenario({ stale: false, font: true });
    ok(plain.moved > 0 && editedOf(plain.r).length === 0 && plain.r.kept.length === 0 && editedNames(plain.sh).length === 0 && !plain.t.removed,
      `44: theme font/redrawn: after the body family moves (${plain.moved} texts re-resolved), Update keeps no table aside and names nothing "(edited)" (kept ${JSON.stringify(plain.r.kept)})`);

    // THE CONTROL: superseded with no font change, the table is deleted, so every "kept" below is the font's or the edit's doing.
    const ctl = await scenario({ stale: true, font: false });
    ok(JSON.stringify(ctl.r.stale) === JSON.stringify([TS]) && JSON.stringify(ctl.r.deleted) === JSON.stringify([TS]) && ctl.t.removed,
      `44: theme font/control: a superseded Text styles table nobody touched is deleted (stale ${JSON.stringify(ctl.r.stale)}, deleted ${JSON.stringify(ctl.r.deleted)}, kept ${JSON.stringify(ctl.r.kept)})`);

    // #4482: the same table, superseded in the Update that follows a theme font change. Its specimens re-resolved to the new
    // family under the same style: no one edited it, so it is deleted, never kept aside as edited.
    const font = await scenario({ stale: true, font: true });
    ok(font.moved > 0 && JSON.stringify(font.r.deleted) === JSON.stringify([TS]) && editedOf(font.r).length === 0 && editedNames(font.sh).length === 0 && font.t.removed,
      `44: theme font/superseded: a theme family change is not a hand edit; the superseded Text styles table is deleted, not kept as edited (${font.moved} texts re-resolved; table ${font.size[0]} → ${font.size[1]}; deleted ${JSON.stringify(font.r.deleted)}, kept ${JSON.stringify(font.r.kept)})`);

    // A REAL HAND EDIT IS STILL ONE, after the same font change. Each edit made on a specimen, a sample line in
    // the body style.
    const edits: [string, (t: N, sh: Shim) => void][] = [
      // A font picked by hand detaches the style: the text reads by its values.
      ['font picked', (t) => { const x = specimen(t); x.textStyleId = ''; x.fontName = { family: 'Inter', style: 'Bold' }; }],
      ['another style', (t, sh) => { const x = specimen(t); x.textStyleId = sh.styles.find((st) => st.id !== x.textStyleId)!.id; }],
      // Cmd+B over the whole line keeps the style and lists the override (review B1 of #4486).
      ['semantic bold', (t) => { const x = specimen(t); x.fontName = { family: 'Inter', style: 'Bold' }; x.segments = [{ fontName: x.fontName, start: 0, end: 13, textStyleOverrides: textStyleOverrides('SEMANTIC_WEIGHT') }]; }],
      ['text retyped', (t) => { specimen(t).characters = 'Harbor lighta'; }],
      // A block's gap widened by hand: its height is left out of the print (it is measured from the samples' fonts), so what
      // it is measured from is read instead (review B1 of #4568).
      ['row gap', (t) => { bodyOf(t)!.itemSpacing = 8; }],
    ];
    for (const [what, edit] of edits) {
      const e = await scenario({ stale: true, font: true, edit });
      ok(JSON.stringify(editedOf(e.r)) === JSON.stringify([TS]) && e.r.deleted.length === 0 && !e.t.removed,
        `44: theme font/hand edit (${what}): a superseded Text styles table edited by hand is kept, reported as edited, after the theme font change too (kept ${JSON.stringify(e.r.kept)}, deleted ${JSON.stringify(e.r.deleted)})`);
    }

    // A PRINT RECORDED BEFORE #4482 is compared the way it was taken: untouched, it still matches and the table is deleted.
    // After a theme font change it cannot match (nothing recorded the old font): kept, the safe direction.
    const aged = await scenario({ stale: true, font: false, age: true });
    ok(JSON.stringify(aged.r.deleted) === JSON.stringify([TS]) && aged.t.removed,
      `44: theme font/aged print: a print taken before #4482 still matches an untouched table, which is deleted (deleted ${JSON.stringify(aged.r.deleted)}, kept ${JSON.stringify(aged.r.kept)})`);
    const agedFont = await scenario({ stale: true, font: true, age: true });
    ok(JSON.stringify(editedOf(agedFont.r)) === JSON.stringify([TS]) && !agedFont.t.removed,
      `44: theme font/aged print, font moved: a print taken before #4482 reads the resolved font, so it is kept as edited, the safe direction (kept ${JSON.stringify(agedFont.r.kept)})`);

    // HEIGHTS (review B1 of #4568): the body styles' line height AUTO, the font's own, which is taller in Proof Sans than in
    // Inter; the two families set a line at the same width. A family change moves every specimen's height, its row's and
    // the grid's and the table's, and no width. The superseded table nobody touched is still deleted.
    familyMetrics = { width: {}, autoLine: { Inter: 1.2, 'Proof Sans': 1.45 } };
    const tall = await scenario({ stale: true, font: true, autoLine: true });
    const [w0, h0] = tall.size[0].split('x'), [w1, h1] = tall.size[1].split('x');
    ok(tall.moved > 0 && h0 !== h1 && w0 === w1 && JSON.stringify(tall.r.deleted) === JSON.stringify([TS]) && editedOf(tall.r).length === 0 && tall.t.removed,
      `44: theme font/auto line height: a family change that moves an AUTO line height is not a hand edit; the superseded Text styles table is deleted (table ${tall.size[0]} → ${tall.size[1]}; deleted ${JSON.stringify(tall.r.deleted)}, kept ${JSON.stringify(tall.r.kept)})`);
    familyMetrics = null;
  }
  console.log('45. the Animation styles table (#4814, #4815, #4865): the shim refuses a cell past the grid as the host does; the table draws, one row per pattern, each playing its style on a light gray, bordered card; the page lists it');
  {
    // THE FILE: 61 animation styles, as Apply Theme writes the 22 starter patterns (Q-PT16 A) and `reveal` (#1756), typed by hand from the
    // pattern list, never read off the engine or the planner. A folder holds `default` and, where reduced motion keeps a
    // movement, `reduced`. The accordion's indicators, the tabs' underline, the switch's thumb and the segmented pill have
    // no reduced style. Hover, pressed and pressed/release have no style at all: they are style-guide only (Q-PT18 A).
    // The file is one an earlier build themed: it still holds the three travel styles (the tabs' underline, the switch's
    // thumb, the segmented pill), which Apply Theme leaves in place but no longer writes (Q-MF3 A, 2026-12-07). Their rows
    // are style-guide only too, drawn in those styles' place.
    const PAIRED = [
      ...['Dialog/enter', 'Dialog/exit', 'Dialog/bottom/enter', 'Dialog/bottom/exit'].flatMap((p) => ['scrim', 'panel', 'content'].map((e) => `${p}/${e}`)),
      ...['Dialog/end/enter', 'Dialog/end/exit'].flatMap((p) => ['scrim', 'panel'].map((e) => `${p}/${e}`)),
      'Toast/enter', 'Toast/exit', 'Tooltip/show', 'Tooltip/hide', 'Popover/open', 'Popover/close', 'Fade/in', 'Fade/out',
      'Accordion/expand/panel', 'Accordion/collapse/panel', 'Tabs/select/panel',
      'Reveal',   // #1756
    ];
    const DEFAULT_ONLY = ['Accordion/expand/indicator', 'Accordion/collapse/indicator', 'Tabs/select/underline', 'Switch/toggle/thumb', 'Segmented/select/pill'];
    const TRAVEL = ['Tabs/select/underline', 'Switch/toggle/thumb', 'Segmented/select/pill'];
    // #1756: the general patterns with no style: step and settle travel, and a draw isn't settled.
    const GUIDE_ONLY = ['State/hover', 'State/pressed', 'State/pressed/release', ...TRAVEL, 'Step', 'Draw/in', 'Draw/out', 'Settle'];
    /** The 30 folders whose row plays a style. */
    const STYLED = [...PAIRED, ...DEFAULT_ONLY].filter((f) => !TRAVEL.includes(f));
    // Each entry as a real host reads it back (the JOB 134 Mac probe on #4956): a node id for its styleId, a localization
    // key for its name, and its kind in props.type. The Plays cell prints each animation's plain name (#4717, owner A).
    const PLAYS = 'Opacity · Position';
    const af = await phase2File();
    let n45 = 0;
    const style = (name: string, description: string): ShimAnimationStyle =>
      ({ id: `S:animation:${n45++},`, name, description, animationEntries: [
        { styleId: 'CodeComponentId:408:54282', name: 'motion.preset_name.opacity', props: { type: 'fadeIn' } },
        { styleId: 'CodeComponentId:408:54314', name: 'motion.preset_name.position', props: { type: 'slide_in' } },
      ] });
    for (const folder of PAIRED) af.animationStyles.push(style(`${folder}/default`, `D:${folder}`), style(`${folder}/reduced`, `R:${folder}`));
    for (const folder of DEFAULT_ONLY) af.animationStyles.push(style(`${folder}/default`, `D:${folder}`));
    // 61 styles, 33 folders with a default style, 3 of them travels: 30 rows with a style and 10 style-guide-only rows, 40
    // rows, 41 grid rows with the header.
    ok(af.animationStyles.length === 61 && PAIRED.length + DEFAULT_ONLY.length === 33 && STYLED.length === 30 && GUIDE_ONLY.length === 10,
      `45: the fixture holds 61 animation styles in 33 folders (${af.animationStyles.length}; ${PAIRED.length + DEFAULT_ONLY.length})`);
    const idOf = (folder: string): string | undefined => af.animationStyles.find((s) => s.name === `${folder}/default`)?.id;

    // DRAWN (#4814, #4488): a card for each of the 30 patterns that has a style, playing its own, and a row for all 40.
    const r45 = await draw(af.api, contract, { types: ['animation'] }), w45 = tableFrame(af.sem, 'Animation styles')!;
    ok(JSON.stringify(r45.tables.map((t) => `${t.title}:${t.status}`)) === JSON.stringify(['Animation styles:created']) && r45.unbound === 0 && w45.parent === guidesOf(groupFrame(af.sem, 'Motion')), `45: the Animation styles table is a section of Motion, every card bound (unbound ${r45.unbound})`);
    const cards = new Map(shapesIn(w45).map((x) => [x.caption, x.shape])), row45 = (w: N, folder: string): N | undefined => w.findOne((k) => k.type === 'INSTANCE' && k.name === folder) ?? undefined;
    ok(cards.size === 30 && STYLED.every((f) => cards.get(f)?.animationStyleId === idOf(f)), `45 #4814 plays: each of the 30 styled patterns' card plays its default style (not: ${STYLED.filter((f) => cards.get(f)?.animationStyleId !== idOf(f)).join(', ') || 'none'})`);
    ok(GUIDE_ONLY.every((f) => !cards.has(f) && /Style guide only/.test(wordsOf(row45(w45, f))[1])), '45: the 6 style-guide-only patterns, the three travels among them (Q-MF3 A), have a row that says so and no card');
    ok(wordsOf(row45(w45, 'Toast/enter')).join('|') === `Toast/enter|D:Toast/enter Plays ${PLAYS}. Reduced motion: R:Toast/enter`, `45: a row says what a pattern does, what it plays, and what reduced motion does (${wordsOf(row45(w45, 'Toast/enter')).join('|')})`);

    // #1756: a team's own style under a general pattern's folder is theirs: no build of Prism3 wrote "Step" or "Settle",
    // so the style is drawn, and no style-guide row takes its place.
    const tf = await phase2File();
    tf.animationStyles.push(style('Step/default', 'D:our own step'), style('Settle/default', 'D:our own settle'));
    await draw(tf.api, contract, { types: ['animation'] });
    const theirs = ['Step', 'Settle'].map((f) => wordsOf(row45(tableFrame(tf.sem, 'Animation styles')!, f)).join('|'));
    ok(theirs[0]!.startsWith('Step|D:our own step Plays ') && theirs[1]!.startsWith('Settle|D:our own settle Plays ') && theirs.every((w) => !w.includes('Style guide only')),
      `45 #1756: a team's own Step or Settle style keeps its row and is not replaced by a style-guide row (${theirs.join(' / ')})`);

    // THE PAGE'S CATALOG (#4815): an Animation styles entry, one item per row the table draws, each under that table.
    // Each style's entries as `readCatalog` gives them, by plain name (#4717), typed.
    const cat45 = catalogFor({ collections: af.cols, variables: af.vars, textStyles: af.styles, animationStyles: af.animationStyles.map((s) => ({ id: s.id, name: s.name, description: s.description, entries: PLAYS.split(' · ') })) }, contract, true);
    const anCol = cat45.collections.find((c) => c.name === 'Animation styles');
    const anTable = cat45.tables.findIndex((t) => t.title === 'Animation styles');
    const ROWS = [...STYLED, ...GUIDE_ONLY].sort();
    ok(!!anCol && anCol.animationStyles === true && anCol.items.length === 40 && anTable >= 0 && cat45.tables[anTable].kind === 'animation' && cat45.tables[anTable].rows === 40
      && anCol.items.every((it) => it.table === anTable) && JSON.stringify(anCol.items.map((it) => it.name).sort()) === JSON.stringify(ROWS),
      `45 #4815 catalog: an Animation styles entry with 40 items, one per row, each under the Animation styles table of kind animation (${anCol ? `${anCol.items.length} items → ${[...new Set(anCol.items.map((it) => cat45.tables[it.table]?.title))].join(', ')}` : 'no entry'}; table ${anTable >= 0 ? `${cat45.tables[anTable].kind}, ${cat45.tables[anTable].rows} rows` : 'none'})`);
    // WITH #4782's ADD MODEL: Update file posts the queued table by key, with no type filter. Drawn so, the table is
    // redrawn whole, and the catalog then reads it as drawn and current, so it leaves Update file until it is stale.
    const byKey = await draw(af.api, contract, { tables: ['animation|animation-styles|'] });
    const cat45b = catalogFor({ collections: af.cols, variables: af.vars, textStyles: af.styles, animationStyles: af.animationStyles.map((s) => ({ id: s.id, name: s.name, description: s.description, entries: PLAYS.split(' · ') })) }, contract, true, af.pages as unknown as Parameters<typeof catalogFor>[3]);
    const anDrawn = cat45b.tables.find((t) => t.title === 'Animation styles')?.drawn;
    ok(JSON.stringify(byKey.tables.map((t) => `${t.key}:${t.status}:${t.rows}`)) === JSON.stringify(['animation|animation-styles|:updated:40']) && anDrawn === 'current',
      `45 #4815 by key: drawn by its key, as Update file posts it, the table is redrawn whole and then reads as drawn and current (${byKey.tables.map((t) => `${t.key}:${t.status}:${t.rows}`).join(', ')}; drawn ${String(anDrawn)})`);
    ok(cat45.collections[cat45.collections.length - 1]?.name === 'Animation styles',
      `45 #4815 catalog: the entry comes last, after the other style entries (${cat45.collections.map((c) => c.name).join(', ')})`);

    // EACH KIND'S PLAIN NAME (#4717, owner decision A, 2026-12-04), as a fresh add gives the entries: the seven add-time ids
    // a real host takes (the 2026-11-29 Mac check on #4694), each keyed. An unknown id and an entry with neither a known
    // id nor a key print the neutral word, never the id or the name (#4956). Typed.
    const kf = await phase2File();
    kf.animationStyles.push({ id: 'S:animation:kinds,', name: 'Toast/enter/default', description: 'D:Toast/enter', animationEntries: [...[
      ['Position', 'position'], ['Scale', 'scale'], ['Rotation', 'rotation'], ['Size', 'size'], ['Opacity', 'opacity'], ['Path', 'path'],
      ['TextStagger', 'text_stagger'], ['WobbleSpin', 'wobble_spin'],
    ].map(([styleId, k]) => ({ styleId, name: `motion.preset_name.${k}` })), { name: 'Bounce' }] });
    // The add-time id as the last resort: a name that is no key (another prefix, a localized label) and no props.type.
    kf.animationStyles.push({ id: 'S:animation:rekeyed,', name: 'Toast/exit/default', description: 'D:Toast/exit', animationEntries: [
      { styleId: 'Position', name: 'motion.animation.position' }, { styleId: 'Opacity', name: 'Opacidad' }, { styleId: 'TextStagger', name: 'Texto' },
    ] });
    await draw(kf.api, contract, { types: ['animation'] });
    /** What a row says its pattern plays. */
    const playsIn = (p: N, folder: string): string => { const said = wordsOf(row45(tableFrame(p, 'Animation styles')!, folder))[1] ?? ''; return /Plays (.*?)\. Reduced/.exec(said)?.[1] ?? (said.includes('Style guide only') ? 'Style guide only' : said); };
    const kinds = playsIn(kf.sem, 'Toast/enter');
    ok(kinds === 'Position · Scale · Rotation · Size · Opacity · Path · Text stagger · Unknown · Unknown',
      `45 #4717 kind names: the Plays cell names each of the seven animations plainly, and an unknown kind by the neutral word (${kinds})`);
    const rekeyed = playsIn(kf.sem, 'Toast/exit');
    ok(rekeyed === 'Position · Opacity · Text stagger',
      `45 #4956 by add-time id: with no props.type and no key, each cell names the add-time id's animation (${rekeyed})`);

    // THE REAL HOST'S READ-BACK SHAPE (#4956 reopened; the JOB 134 Mac probe, comment of 2026-12-07): each entry's styleId
    // is a node id per kind that names no kind and doesn't resolve, its name a localization key, its kind in props.type.
    // JOB 133 step 19 printed the ids. Every expectation typed by hand.
    const REAL = {
      opacity: { styleId: 'CodeComponentId:408:54282', name: 'motion.preset_name.opacity', props: { type: 'fadeIn' } },
      position: { styleId: 'CodeComponentId:408:54314', name: 'motion.preset_name.position', props: { type: 'slide_in' } },
      scale: { styleId: 'CodeComponentId:408:54288', name: 'motion.preset_name.scale', props: { type: 'scaleIn' } },
    };
    const rf = await phase2File();
    const real = (folder: string, animationEntries: ShimAnimationStyle['animationEntries'], notCarried?: string[]): ShimAnimationStyle => ({
      id: `S:animation:real:${folder},`, name: `${folder}/default`, description: `D:${folder}`, animationEntries,
      ...(notCarried ? { getSharedPluginData: (ns: string, key: string) => (ns === 'prism3' && key === 'animation-not-carried' ? JSON.stringify(notCarried) : '') } : {}),
    });
    rf.animationStyles.push(
      real('Toast/enter', [REAL.position]), real('Toast/exit', [REAL.scale]), real('Tooltip/show', [REAL.opacity]),
      real('Tabs/select/underline', [REAL.position], ['where it travels from and to']),
      real('Popover/open', [{ styleId: 'CodeComponentId:408:59999', name: 'motion.preset_name.wobble', props: { type: 'wobbleIn' } }, { styleId: 'CodeComponentId:408:60001', name: 'Rebote' }]),
      // props.type alone names the kind: names that are no key.
      real('Popover/close', [
        { styleId: 'CodeComponentId:408:54314', name: 'Desplazamiento', props: { type: 'slide_out' } },
        { styleId: 'CodeComponentId:408:54282', name: 'Opacidad', props: { type: 'fadeOut' } },
        { styleId: 'CodeComponentId:408:54288', name: 'motion.animation.scale', props: { type: 'scaleOut' } },
      ]),
      // The name's key alone names the kind: a props.type more than one kind has, or none, and a hyphenated tail.
      real('Fade/in', [
        { styleId: 'CodeComponentId:408:54282', name: 'motion.preset_name.opacity', props: { type: 'custom' } },
        { styleId: 'CodeComponentId:408:54400', name: 'motion.preset_name.text-stagger' },
      ]),
    );
    await draw(rf.api, contract, { types: ['animation'] });
    const playsOf = (folder: string): string => playsIn(rf.sem, folder);
    ok(playsOf('Toast/enter') === 'Position', `45 #4956 real host, Position: a read-back Position entry reads "Position" (${playsOf('Toast/enter')})`);
    ok(playsOf('Toast/exit') === 'Scale', `45 #4956 real host, Scale: a read-back Scale entry reads "Scale" (${playsOf('Toast/exit')})`);
    ok(playsOf('Tooltip/show') === 'Opacity', `45 #4956 real host, Opacity: a read-back Opacity entry reads "Opacity" (${playsOf('Tooltip/show')})`);
    // Q-MF3 A (2026-12-07): a travel style an earlier build wrote, still in the file, is drawn as its style-guide row.
    ok(playsOf('Tabs/select/underline') === 'Style guide only' && !shapesIn(tableFrame(rf.sem, 'Animation styles')).some((x) => x.caption === 'Tabs/select/underline'),
      `45 Q-MF3 real host, travel: a travel style still in the file is drawn as a style-guide-only row, its card playing nothing (${playsOf('Tabs/select/underline')})`);
    const unresolved = playsOf('Popover/open');
    ok(unresolved === 'Unknown · Unknown' && !unresolved.includes('CodeComponentId') && !unresolved.includes('motion.') && !unresolved.includes('Rebote'),
      `45 #4956 real host, unresolved: an entry no read names prints the neutral word, never "CodeComponentId", a key or its name (${unresolved})`);
    ok(playsOf('Popover/close') === 'Position · Opacity · Scale',
      `45 #4956 by type: with names that are no key, props.type names each kind, exits included (${playsOf('Popover/close')})`);
    ok(playsOf('Fade/in') === 'Opacity · Text stagger',
      `45 #4956 by name: with props.type custom or absent, the key's tail names the kind, a hyphen included (${playsOf('Fade/in')})`);
    const anyId = tableFrame(rf.sem, 'Animation styles')!.findAll((k) => k.type === 'TEXT').map((k) => String(k.characters)).filter((t) => t.includes('CodeComponentId'));
    ok(anyId.length === 0, `45 #4956 real host: no cell in the table prints "CodeComponentId" (${anyId.join(' | ') || 'none'})`);
  }
  console.log('46. a position the host refuses is never written (#5136): Update file\'s partial run draws a grouped table and the first loose one, and a NaN is skipped and named');
  {
    // THE SHIM REFUSES AS THE HOST DOES (#5136): the owner's words from the Update file run on the Prism3 template, typed.
    const bare = new N('FRAME');
    const refusal = (f: () => void): string => { try { f(); return 'accepted'; } catch (e) { return e instanceof Error ? e.message : String(e); } };
    ok(refusal(() => { bare.y = NaN; }) === 'in set_y: Property "y" failed validation: Expected number, received NaN'
      && refusal(() => { bare.x = Infinity; }) === 'in set_x: Property "x" failed validation: Expected number, received Infinity'
      && refusal(() => { bare.y = 12; }) === 'accepted',
      `46 #5136 shim: a NaN y and an Infinity x are refused in the host's words, a number is taken (${refusal(() => { bare.y = NaN; })})`);

    // THE REPRO: the template's state. Semantic tokens holds grouped tables an earlier run drew; the file then gains its
    // animation styles, the three travels among them, as an earlier build wrote them; and Update file draws only the
    // tables due or queued (`guidesRunOf`), so the run is partial: one grouped table and the new Animation styles table,
    // which is in no group and lands loose with its position recorded.
    const tf = await phase2File();
    await draw(tf.api, contract, {});
    const groupedKey = tablesOn(tf.sem).find((n) => n.pluginData['prism3-style-guide-in-group'])?.pluginData['prism3-style-guide'];
    let n46 = 0;
    for (const name of ['Toast/enter/default', 'Toast/enter/reduced', 'Tabs/select/underline/default', 'Switch/toggle/thumb/default', 'Segmented/select/pill/default']) {
      tf.animationStyles.push({ id: `S:animation:t${n46++},`, name, description: `D:${name}`, animationEntries: [
        { styleId: 'CodeComponentId:408:54282', name: 'motion.preset_name.opacity', props: { type: 'fadeIn' } },
      ] });
    }
    let thrown = '';
    let r46: StyleGuideResult | null = null;
    try { r46 = await draw(tf.api, contract, { tables: [groupedKey ?? '', 'animation|animation-styles|'] }); } catch (e) { thrown = e instanceof Error ? e.message : String(e); }
    ok(!!groupedKey && thrown === '' && r46?.tables.find((t) => t.title === 'Animation styles')?.status === 'created' && !!groupFrame(tf.sem, 'Motion') && !pageOverlaps(tf.sem).length,
      `46 #5136 repro: Update file's partial run over a table that is there and the new Animation styles table finishes, on a sheet of its own over nothing (threw "${thrown}"; ${r46?.tables.map((t) => `${t.title} ${t.status}`).join(', ')})`);
    const notPlaced = (r46?.misses ?? []).filter((m) => m.startsWith('Could not place'));
    ok(notPlaced.length === 0, `46 #5136 repro: nothing went unplaced, so the cause is fixed and not only caught (${notPlaced.join(' | ') || 'none'})`);

    // THE GUARD, FED A NaN DIRECTLY: nothing is written, the node keeps its place, and its name is kept once.
    const card = new N('FRAME');
    card.name = 'Card';
    card.x = 10; card.y = 20;
    const unplaced: string[] = [];
    let guardThrew = '';
    let placed: boolean | null = null;
    try { placed = placeAt(card as unknown as SgNode, 30, NaN, unplaced); placeAt(card as unknown as SgNode, Infinity, 40, unplaced); } catch (e) { guardThrew = e instanceof Error ? e.message : String(e); }
    ok(guardThrew === '' && placed === false && card.x === 10 && card.y === 20 && JSON.stringify(unplaced) === '["Card"]',
      `46 #5136 guard: a NaN y and an Infinity x write nothing, the node stays at 10,20, and "Card" is named once (threw "${guardThrew}"; placed ${String(placed)}; at ${card.x},${card.y}; ${JSON.stringify(unplaced)})`);
    ok(placeAt(card as unknown as SgNode, 30, 40, unplaced) && card.x === 30 && card.y === 40 && unplaced.length === 1,
      `46 #5136 guard: a finite position is written (${card.x},${card.y})`);
    ok(unplacedMiss(['Card']) === 'Could not place Card, so it stays where it was'
      && unplacedMiss(['Style guides — Borders', 'Style guides — Fonts']) === 'Could not place Style guides — Borders and Style guides — Fonts, so they stay where they were'
      && unplacedMiss([]) === null,
      `46 #5136 guard: the miss names each layer, one and two, and says nothing for none (${String(unplacedMiss(['Card']))})`);
    // AN UNNAMED LAYER (approved by the owner, 2026-12-07): the fallback reads mid-sentence, so it is lowercase.
    const nameless: string[] = [];
    placeAt(new N('FRAME') as unknown as SgNode, NaN, 0, nameless);
    ok(unplacedMiss(nameless) === 'Could not place a layer, so it stays where it was',
      `46 #5136 guard: an unnamed layer is "a layer" mid-sentence (${String(unplacedMiss(nameless))})`);
  }

  if (failures) { console.error(`\n${failures} style-guide check(s) failed`); process.exit(1); }
  console.log(`\nstyle guide: all checks pass — ${executed} assertions executed`);
};

void main();
