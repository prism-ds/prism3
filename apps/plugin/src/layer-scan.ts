/**
 * THE LAYER SCAN (#5563, #5631): which layers hold each value, and what each one uses it for. Remap reads it; nothing
 * draws it yet.
 *
 * WHY IT IS NOT THE FACTS SCAN. Start's report (`file-facts.ts`) is counts by design: it says how often a value is used
 * and forgets where. A remap has to come back to the layer, so this walk keeps, per value and use, each layer's id and
 * the fields on it that hold the value. It also reads what the report leaves out: stroke width, shadows, and the layers
 * a remap would leave alone. The two share their readers (`colorHex`, `boundIn`, `nameRole`, …), and
 * `test-layer-scan.ts` holds their counts equal over one file, so they can't come to disagree about what a layer holds.
 *
 * WHAT IT READS. A list of page and layer ids, the selection (the current page when nothing is selected), the current
 * page, or every page.
 * A layer inside another chosen one, or on a chosen page, is read once.
 *
 * NOTHING IS LEFT OUT WITHOUT A WORD. Every layer is walked. One that a remap may have to leave alone carries its marks:
 *   · `instance`  an instance, or anything inside one;
 *   · `hidden`    a hidden layer, or anything inside one;
 *   · `locked`    a locked layer, or anything inside one;
 *   · `original`  an `Original · …` copy, or anything inside one;
 *   · `final`     anything on a page whose name contains FINAL.
 * The names and rules of the last three are the agent link's (`PROTECTED_DEFAULTS`). A chosen layer takes the marks of
 * the layers around it. What to do with a marked layer is the caller's: this only says which they are. A layer that
 * can't be read is listed in `unreadable`, a page that can't be loaded in `unreadPages`, and an image, video, pattern
 * or gradient paint is a row of its own (`paint`), its value the paint's type.
 *
 * WHICH MODE. Each layer names its `place`: its page, its marks, and the variable modes in force on it, so a value is
 * compared in the light, dark or brand the layer is drawn in. Modes are read whole at each root and then followed down
 * through each layer's own explicit ones, which is one cheap read per layer instead of a full table.
 *
 * PAUSES AND STOP. The walk is one loop over a stack, not one call per top-level layer, so it hands the thread back after
 * `PACE_MS` of work wherever it is, inside a frame of any size. Stopped, it returns what it has, with `partial: true`.
 *
 * READ-ONLY. It loads pages and reads. It never changes the selection, the current page or a layer.
 */
import { ScopeError, boundIn, colorHex, effectOf, letterSpacingOf, lineHeightOf, nameRole, type Binding } from '@prism3/engine/figma';
import { PROTECTED_DEFAULTS } from './agent-reads';
import type { ScopeChoice } from './file-facts-figma';
import { scanTick, type ScanWait } from './pace';

export const MARKS = ['instance', 'hidden', 'locked', 'original', 'final'] as const;
export type Mark = (typeof MARKS)[number];
/** What a value is, and what a layer uses it for. A color's use is the kind of layer it paints, or `stroke`. */
export type ValueCategory = 'color' | 'paint' | 'space' | 'radius' | 'stroke-width' | 'text' | 'effect';
export type ValueUse = 'text' | 'icon' | 'button' | 'frame' | 'shape' | 'stroke' | 'gap' | 'wrap-gap' | 'padding' | 'corner' | 'type' | 'shadow' | 'blur';
export type TextValue = { family: string; style: string; size: number; lineHeight: string | null; letterSpacing: string | null };
export type EffectValue = { type: string; color: string | null; offsetX: number | null; offsetY: number | null; radius: number | null; spread: number | null; visible: boolean };
/** One layer's hold on a value: its index in `layers`, the fields that hold it, and for part of a text layer, which part. */
export type LayerRef = { layer: number; fields: string[]; at?: [number, number] };
export type ValueRow = {
  category: ValueCategory; use: ValueUse;
  /** A color as `#rrggbb` or `#rrggbbaa`, a length in px, a paint's type, a whole text setting, or the visible effects. */
  value: string | number | TextValue | EffectValue[];
  binding: Binding;
  /** How many layers hold it. A layer counts once however many of its fields do. */
  layers: number;
  refs: LayerRef[];
};
/** Where a layer is: its page, the modes in force on it (collection id to mode id), and its marks, in `MARKS` order. */
export type LayerPlace = { page: string; modes: Record<string, string>; marks: Mark[] };
export type LayerScan = {
  /** What was read: the whole file, the selection, the current page, or chosen ids; `ids` are the roots. */
  scope: { from: 'whole-file' | 'selection' | 'current-page' | 'ids'; ids: string[] };
  /** True when it was stopped before the end: everything below is what had been read by then. */
  partial: boolean;
  /** `layers` were read. `marks` counts the layers with each mark (a layer may have two), `open` those with none. */
  coverage: { pages: number; pagesRead: number; layers: number; open: number; marks: Record<Mark, number> };
  unreadable: string[];
  unreadPages: string[];
  places: LayerPlace[];
  layers: { id: string; place: number }[];
  /** Most layers first. */
  values: ValueRow[];
};
export type LayerScanProgress = { pages: number; page: number; layers: number };

type Node = {
  readonly id: string; readonly type: string; readonly name: string; readonly parent?: Node | null;
  readonly children?: readonly Node[]; readonly [field: string]: unknown;
};
export type LayerScanHost = {
  root: { children: readonly { readonly id: string }[] };
  currentPage: { readonly id: string; readonly selection: readonly { readonly id: string }[] };
  getNodeByIdAsync(id: string): Promise<{ readonly id: string } | null>;
  getStyleByIdAsync(id: string): Promise<{ name: string; remote?: boolean } | null>;
  variables: {
    getVariableByIdAsync(id: string): Promise<{ name: string; remote?: boolean; variableCollectionId: string } | null>;
    getVariableCollectionByIdAsync(id: string): Promise<{ name: string } | null>;
  };
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);
const FRAME_TYPES = new Set(['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE', 'SECTION']);
const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'];
const SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];
const PADDING = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
const RUN_FIELDS = ['fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'fills', 'fillStyleId', 'textStyleId', 'boundVariables'];

/** What a layer hands down to its children. */
type Ctx = { page: string; modes: Record<string, string>; marks: number; icon: boolean; buttonParent: boolean };
type Found = { category: ValueCategory; use: ValueUse; value: ValueRow['value']; style: string | null; variable: string | null; field: string; at?: [number, number] };
type Row = Omit<ValueRow, 'binding'> & { key: string; style: string | null; variable: string | null };

const bit = (m: Mark): number => 1 << MARKS.indexOf(m);
/** The marks a layer earns itself; its parents' are already in the context. */
const ownMarks = (n: Node): number =>
  (n.type === 'INSTANCE' ? bit('instance') : 0) | (n.visible === false ? bit('hidden') : 0) | (n.locked === true ? bit('locked') : 0)
  | (String(n.name).startsWith(PROTECTED_DEFAULTS.originalPrefix) ? bit('original') : 0);
const pageMarks = (p: Node): number => (String(p.name).includes(PROTECTED_DEFAULTS.finalPageContains) ? bit('final') : 0);
const withModes = (modes: Record<string, string>, more: unknown): Record<string, string> =>
  (isObj(more) && Object.keys(more).length ? { ...modes, ...(more as Record<string, string>) } : modes);

/** The names that decide whether a layer is an icon or a button: an instance's component and its set count too. */
const namesOf = async (n: Node): Promise<string[]> => {
  const names = [String(n.name)];
  if (n.type !== 'INSTANCE' || typeof n.getMainComponentAsync !== 'function') return names;
  const main = await (n.getMainComponentAsync as () => Promise<Node | null>)().catch(() => null);
  if (main) names.push(main.name, main.parent?.type === 'COMPONENT_SET' ? main.parent.name : '');
  return names;
};

/** Every value one layer holds. Throws when the layer can't be read, and then nothing of it is kept. */
const valuesOf = (n: Node, role: { icon: boolean; button: boolean }): Found[] => {
  const out: Found[] = [];
  const isText = n.type === 'TEXT';
  const paints = (field: 'fills' | 'strokes', list: unknown, styleId: unknown, at?: [number, number]): void => {
    if (!Array.isArray(list)) return;
    const use: ValueUse = field === 'strokes' ? 'stroke' : isText ? 'text' : role.icon ? 'icon' : role.button ? 'button' : FRAME_TYPES.has(n.type) ? 'frame' : 'shape';
    for (const p of list) {
      if (!isObj(p) || p.visible === false) continue;
      const solid = p.type === 'SOLID' && isObj(p.color);
      out.push({
        category: solid ? 'color' : 'paint', use, value: solid ? colorHex(p.color as Parameters<typeof colorHex>[0], num(p.opacity) ?? 1) : String(p.type),
        style: str(styleId), variable: boundIn(p.boundVariables, 'color'), field, ...(at ? { at } : {}),
      });
    }
  };
  const length = (category: ValueCategory, use: ValueUse, field: string, value: number | null, skipZero = false): void => {
    if (value === null) return;
    const variable = boundIn(n.boundVariables, field);
    if (skipZero && value === 0 && !variable) return;      // a square corner or no stroke, which nobody set
    out.push({ category, use, value, style: null, variable, field });
  };
  const type = (t: Record<string, unknown>, at?: [number, number]): void => {
    const f = isObj(t.fontName) ? t.fontName : null;
    const size = num(t.fontSize);
    if (!f || size === null) return;
    const bound = ['fontFamily', 'fontStyle', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing'].map((k) => boundIn(t.boundVariables, k)).find((v) => v) ?? null;
    out.push({
      category: 'text', use: 'type', style: str(t.textStyleId), variable: bound, field: 'textStyleId', ...(at ? { at } : {}),
      value: { family: String(f.family), style: String(f.style), size, lineHeight: lineHeightOf(t.lineHeight), letterSpacing: letterSpacingOf(t.letterSpacing) },
    });
  };

  const mixed = isText && [n.fills, n.fillStyleId, n.fontName, n.fontSize, n.lineHeight, n.letterSpacing, n.textStyleId].some((v) => typeof v === 'symbol');
  if (mixed && typeof n.getStyledTextSegments === 'function') {
    for (const r of (n.getStyledTextSegments as (f: string[]) => Record<string, unknown>[])(RUN_FIELDS)) {
      const at: [number, number] = [num(r.start) ?? 0, num(r.end) ?? 0];
      paints('fills', r.fills, r.fillStyleId, at);
      type(r, at);
    }
  } else {
    paints('fills', n.fills, n.fillStyleId);
    if (isText) type(n);
  }
  paints('strokes', n.strokes, n.strokeStyleId);
  if (Array.isArray(n.strokes) && n.strokes.some((p) => isObj(p) && p.visible !== false)) {
    if (num(n.strokeTopWeight) !== null) for (const s of SIDES) length('stroke-width', 'stroke', s, num(n[s]), true);
    else length('stroke-width', 'stroke', 'strokeWeight', num(n.strokeWeight), true);
  }
  if (n.cornerRadius !== undefined) {
    if (num(n.topLeftRadius) !== null) for (const c of CORNERS) length('radius', 'corner', c, num(n[c]) ?? num(n.cornerRadius), true);
    else length('radius', 'corner', 'cornerRadius', num(n.cornerRadius), true);
  }
  if (n.layoutMode === 'HORIZONTAL' || n.layoutMode === 'VERTICAL') {
    if (n.primaryAxisAlignItems !== 'SPACE_BETWEEN') length('space', 'gap', 'itemSpacing', num(n.itemSpacing));   // an auto gap has no value
    if (n.layoutWrap === 'WRAP') length('space', 'wrap-gap', 'counterAxisSpacing', num(n.counterAxisSpacing));
    for (const p of PADDING) length('space', 'padding', p, num(n[p]));
  }
  const effects = Array.isArray(n.effects) ? n.effects.filter((e): e is Record<string, unknown> => isObj(e) && e.visible !== false) : [];
  if (effects.length) {
    const shown = effects.map((e) => effectOf(e) as EffectValue);
    out.push({
      category: 'effect', use: shown.some((e) => e.type.endsWith('SHADOW')) ? 'shadow' : 'blur', value: shown, style: str(n.effectStyleId), field: 'effects',
      variable: effects.flatMap((e) => ['color', 'radius', 'spread', 'offsetX', 'offsetY'].map((k) => boundIn(e.boundVariables, k))).find((v) => v) ?? null,
    });
  }
  return out;
};

/** The roots to walk, a page or some layers of one, with what each inherits from the layers around it. */
type Job = { page: Node; roots: { n: Node; ctx: Ctx }[] | null };
const jobsOf = async (host: LayerScanHost, choice: ScopeChoice): Promise<{ jobs: Job[]; scope: LayerScan['scope'] }> => {
  const picked = choice.from === 'selection' ? host.currentPage.selection.map((n) => n.id) : choice.from === 'current-page' ? [] : null;
  if (choice.from === 'whole-file') return { jobs: host.root.children.map((page) => ({ page: page as Node, roots: null })), scope: { from: 'whole-file', ids: [] } };
  const from = picked ? (picked.length ? 'selection' : 'current-page') : 'ids';
  const ids = [...new Set(choice.from === 'ids' ? choice.ids : picked!.length ? picked! : [host.currentPage.id])];
  if (!ids.length) throw new ScopeError('scope: an explicit scope names no ids');
  const chosen = new Set(ids);
  const jobs = new Map<string, Job>();
  const kept: string[] = [];
  for (const id of ids) {
    const node = (await host.getNodeByIdAsync(id)) as Node | null;
    if (!node || node.type === 'DOCUMENT') throw new ScopeError(`scope: this file has no page or layer ${id}`);
    const around: Node[] = [];
    for (let p: Node | null | undefined = node.type === 'PAGE' ? null : node.parent; p && p.type !== 'DOCUMENT'; p = p.parent) around.push(p);
    if (around.some((p) => chosen.has(p.id))) continue;          // read with the layer or page it is in
    kept.push(id);
    if (node.type === 'PAGE') { jobs.set(id, { page: node, roots: null }); continue; }
    const page = around[around.length - 1];
    let ctx: Ctx = pageCtx(page);
    for (const p of around.slice(0, -1).reverse()) ctx = childCtx(p, ctx, nameRole(p.type, await namesOf(p)));
    const job = jobs.get(page.id) ?? { page, roots: [] };
    job.roots!.push({ n: node, ctx });
    jobs.set(page.id, job);
  }
  return { jobs: [...jobs.values()], scope: { from, ids: kept } };
};
const pageCtx = (page: Node): Ctx => ({ page: page.id, modes: withModes({}, page.explicitVariableModes), marks: pageMarks(page), icon: false, buttonParent: false });
/** The context inside `n`, from the one around it. */
const childCtx = (n: Node, ctx: Ctx, named: { icon: boolean; button: boolean }): Ctx =>
  ({ page: ctx.page, modes: withModes(ctx.modes, n.explicitVariableModes), marks: ctx.marks | ownMarks(n), icon: ctx.icon || named.icon, buttonParent: named.button });

export async function scanLayers(
  host: LayerScanHost, choice: ScopeChoice,
  opts: { progress?: (p: LayerScanProgress) => void; stopped?: () => boolean } & ScanWait = {},
): Promise<LayerScan> {
  const { jobs, scope } = await jobsOf(host, choice);
  const layers: LayerScan['layers'] = [];
  const unreadable: string[] = [];
  const unreadPages: string[] = [];
  const places = new Map<string, number>();
  const placeList: LayerPlace[] = [];
  const rows = new Map<string, Row>();
  const marks = Object.fromEntries(MARKS.map((m) => [m, 0])) as Record<Mark, number>;
  let open = 0;
  let pagesRead = 0;
  let partial = false;
  const report = (): void => opts.progress?.({ pages: jobs.length, page: Math.min(pagesRead + unreadPages.length + 1, jobs.length), layers: layers.length });
  const tick = scanTick(() => !!opts.stopped?.(), opts, report);

  const placeOf = (ctx: Ctx): number => {
    const key = `${ctx.page}|${ctx.marks}|${Object.keys(ctx.modes).sort().map((c) => `${c}=${ctx.modes[c]}`).join(',')}`;
    let i = places.get(key);
    if (i === undefined) {
      i = placeList.push({ page: ctx.page, modes: ctx.modes, marks: MARKS.filter((m) => ctx.marks & bit(m)) }) - 1;
      places.set(key, i);
    }
    return i;
  };
  const keep = (layer: number, f: Found): void => {
    const key = JSON.stringify([f.category, f.use, f.value, f.style ? `s:${f.style}` : f.variable ? `v:${f.variable}` : '']);
    let row = rows.get(key);
    if (!row) rows.set(key, row = { key, category: f.category, use: f.use, value: f.value, style: f.style, variable: f.style ? null : f.variable, layers: 0, refs: [] });
    const last = row.refs[row.refs.length - 1];
    if (last?.layer !== layer) row.layers++;
    if (last?.layer === layer && last.at?.[0] === f.at?.[0]) { if (!last.fields.includes(f.field)) last.fields.push(f.field); } else row.refs.push({ layer, fields: [f.field], ...(f.at ? { at: f.at } : {}) });
  };

  for (const job of jobs) {
    if (opts.stopped?.()) { partial = true; break; }
    report();
    const load = job.page.loadAsync as (() => Promise<void>) | undefined;
    try { await load?.call(job.page); } catch { unreadPages.push(job.page.id); continue; }
    const stack: { n: Node; ctx: Ctx; root: boolean }[] = (job.roots ?? (job.page.children ?? []).map((n) => ({ n, ctx: pageCtx(job.page) }))).map((r) => ({ ...r, root: true })).reverse();
    while (stack.length) {
      const wait = tick();
      if (wait && await wait) { partial = true; break; }
      const { n: node, ctx: around, root } = stack.pop()!;
      let ctx = around;
      try {
        // A root's modes are read whole: they include a team's or workspace's default, which no explicit mode shows.
        if (root) ctx = { ...ctx, modes: withModes(ctx.modes, node.resolvedVariableModes) };
        const named = nameRole(node.type, await namesOf(node));
        const inside = childCtx(node, ctx, named);
        ctx = inside;
        const found = valuesOf(node, { icon: inside.icon, button: named.button || around.buttonParent });
        // Every read succeeded: the layer and what it holds join the scan together.
        const place = placeOf({ ...inside, icon: false });
        const i = layers.push({ id: node.id, place }) - 1;
        for (const m of placeList[place].marks) marks[m]++;
        if (!inside.marks) open++;
        for (const f of found) keep(i, f);
      } catch { unreadable.push(node.id); }      // its children may still be readable, and are walked with what is known
      let kids: readonly Node[] = [];
      try { kids = node.children ?? []; } catch { /* no list to walk */ }
      for (let k = kids.length - 1; k >= 0; k--) stack.push({ n: kids[k], ctx, root: false });
    }
    if (partial) break;
    pagesRead++;
  }

  // The names behind the bindings, each looked up once.
  const bindings = new Map<string, Binding>([['', { kind: 'raw' }]]);
  const values: ValueRow[] = [];
  for (const { key: _key, style, variable, ...row } of [...rows.values()].sort((a, b) => b.layers - a.layers || (a.key < b.key ? -1 : 1))) {
    const id = style ?? variable ?? '';
    if (!bindings.has(id)) {
      if (style) { const s = await host.getStyleByIdAsync(style).catch(() => null); bindings.set(id, { kind: 'style', id, name: s?.name ?? null, remote: !!s?.remote }); }
      else {
        const v = await host.variables.getVariableByIdAsync(id).catch(() => null);
        const c = v ? await host.variables.getVariableCollectionByIdAsync(v.variableCollectionId).catch(() => null) : null;
        bindings.set(id, { kind: 'variable', id, name: v?.name ?? null, collection: c?.name ?? null, remote: !!v?.remote });
      }
    }
    values.push({ ...row, binding: bindings.get(id)! });
  }
  report();
  return { scope, partial, coverage: { pages: jobs.length, pagesRead, layers: layers.length, open, marks }, unreadable, unreadPages, places: placeList, layers, values };
}

/** Compile-time proof that the global `figma` is a `LayerScanHost` with no cast; never called. */
export const scanFigmaLayers = (): Promise<LayerScan> => scanLayers(figma, { from: 'selection' });
