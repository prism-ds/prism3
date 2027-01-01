/**
 * THE MEASUREMENTS DRAWN OVER A COMPONENT on its specs sheet (#2830 phase 2): a dimension line and its label for each value, placed
 * from the layout the host gave the copy, and what reading that layout needs.
 */
import type { RedlineMark } from './component-sheet-model';
import type { PNode, PanelApi, PanelVariable } from './doc-panel';
import type { Box } from './part-markers';

export interface SpecApi extends PanelApi { createText(): PNode }
/** The fixed spec magenta of every redline: not a brand color, so it reads apart from the component it measures. */
export const REDLINE = { r: 216 / 255, g: 27 / 255, b: 96 / 255 } as const;
/** A redline's label size, in px, and the room a label row takes. */
export const REDLINE_TYPE = 10;
const LABEL_ROW = 14;
/** From the specimen to its first redline, and from a line to its label. */
const LINE_GAP = 8;
const TICK = 5;
export const rect = (n: PNode): Box => {
  const r = n.absoluteBoundingBox;
  if (r) return { x: r.x, y: r.y, width: r.width, height: r.height };
  let x = 0, y = 0;
  for (let q: PNode | undefined = n; q; q = q.parent as PNode | undefined) { x += q.x ?? 0; y += q.y ?? 0; }
  return { x, y, width: n.width ?? 0, height: n.height ?? 0 };
};
const find = (n: PNode | undefined, name: string): PNode | undefined => {
  for (const c of n?.children ?? []) { if (c.name === name) return c; const d = find(c, name); if (d) return d; }
  return undefined;
};
export const locate = (root: PNode, path: readonly string[]): PNode | undefined => { let at: PNode | undefined = root; for (const s of path) at = find(at, s); return at; };
export const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 100) / 100 : undefined);

/** The hex `v` resolves to for `node`, in the node's mode (Q2830.9 A): `#RRGGBB`, and its alpha as a percent when below
 *  1 (`#FFFFFF 10%`). Undefined when the host cannot resolve it. */
export const hexFor = (v: PanelVariable | undefined, node: PNode): string | undefined => {
  let c: { r?: unknown; g?: unknown; b?: unknown; a?: unknown } | undefined;
  try { c = (v as { resolveForConsumer?(n: unknown): { value?: unknown } } | undefined)?.resolveForConsumer?.(node)?.value as typeof c; } catch { return undefined; }
  if (!c || typeof c.r !== 'number' || typeof c.g !== 'number' || typeof c.b !== 'number') return undefined;
  const hex = `#${[c.r, c.g, c.b].map((x) => Math.round(Math.min(1, Math.max(0, x as number)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  const a = typeof c.a === 'number' ? Math.round(c.a * 100) : 100;
  return a < 100 ? `${hex} ${a}%` : hex;
};


/**
 * THE REDLINES, once the panel has its layout: for each mark, a dimension line over the part the host laid out, with
 * its label, in one frame per mark over the panel (`redline <n>`). Padding and gap are measured below the specimen,
 * height to its right, padding top to its left, a width above it; a line that would touch another on the same side
 * moves one row out, and the stage's padding grows to hold every row. The px is read off the part in the specimen.
 * Returns how many were drawn.
 */
export const drawRedlines = async (
  api: Pick<SpecApi, 'createText' | 'createFrame'>, panel: PNode, staged: { spec: PNode; stage?: PNode; marks: RedlineMark[] }[], magenta: unknown[],
  face: { family: string; style: string } | undefined, out: { misses: string[] },
): Promise<number> => {
  type Side = 'top' | 'bottom' | 'left' | 'right';
  type Laid = { mark: RedlineMark; part: PNode; side: Side; text: string; tier: number; lo: number; hi: number };
  const vertical = (n: PNode): boolean => (n as unknown as { layoutMode?: unknown }).layoutMode === 'VERTICAL';
  // A gap is measured along its part's own direction: across the top for a row, down the left for a column.
  const sideOf = (p: RedlineMark['prop'], n: PNode): Side => (p === 'gap' ? (vertical(n) ? 'left' : 'top') : p === 'paddingTop' ? 'left' : p === 'height' || p === 'minHeight' ? 'right' : p === 'minWidth' || p === 'buildWidth' ? 'top' : 'bottom');
  const pxOf = (m: RedlineMark, n: PNode): number | undefined => {
    if (m.px !== undefined) return m.px;
    const r = n as unknown as Record<string, unknown>;
    return num(m.prop === 'gap' ? r.itemSpacing : m.prop === 'height' ? rect(n).height : r[m.prop]);
  };
  const shown = (n: PNode): PNode[] => (n.children ?? []).filter((c) => c.visible !== false && c.layoutPositioning !== 'ABSOLUTE');
  /** The span a mark measures, along its side's axis, from the boxes as laid out. */
  const span = (m: RedlineMark, n: PNode, px: number): [number, number] | undefined => {
    const B = rect(n);
    switch (m.prop) {
      case 'paddingLeft': return [B.x, B.x + px];
      case 'paddingRight': return [B.x + B.width - px, B.x + B.width];
      case 'paddingTop': return [B.y, B.y + px];
      case 'height': return [B.y, B.y + B.height];
      case 'minHeight': return [B.y, B.y + px];
      case 'minWidth': case 'buildWidth': return [B.x, B.x + px];
      case 'gap': { const k = shown(n); if (k.length < 2) return undefined; const a = rect(k[0]); return vertical(n) ? [a.y + a.height, a.y + a.height + px] : [a.x + a.width, a.x + a.width + px]; }
    }
  };
  const all: { spec: PNode; stage?: PNode; laid: Laid[] }[] = [];
  for (const s of staged) {
    const laid: Laid[] = [];
    for (const mark of s.marks) {
      const part = locate(s.spec, mark.path);
      if (!part) { out.misses.push(`redline ${mark.prop}: no ${mark.path.join('/') || 'root'} in the specimen`); continue; }
      const px = pxOf(mark, part);
      if (px === undefined || px <= 0) continue;
      const sp = span(mark, part, px);
      if (!sp) continue;
      const text = mark.px !== undefined ? mark.label : `${mark.label} · ${px}`;
      laid.push({ mark, part, side: sideOf(mark.prop, part), text, tier: 0, lo: sp[0], hi: sp[1] });
    }
    all.push({ spec: s.spec, stage: s.stage, laid });
  }
  const every = all.flatMap((a) => a.laid);
  if (!every.length) return 0;
  // A label needs a loaded face: without the template's, Figma refuses the text, so the redlines are left out and named.
  if (!face) { out.misses.push('redlines: the template\'s text face could not be loaded'); return 0; }
  // Labels are measured once written, so a tier knows how wide each one is.
  const labels = new Map<Laid, PNode>();
  for (const l of every) {
    const t = api.createText();
    (t as { fontName?: unknown }).fontName = face;
    try { t.fontSize = REDLINE_TYPE; } catch { /* the default size */ }
    t.characters = l.text;
    t.fills = magenta;
    t.name = 'label';
    labels.set(l, t);
  }
  const widthOf = (l: Laid): number => labels.get(l)?.width ?? l.text.length * 6;
  for (const { spec, stage, laid } of all) {
    const rows: Record<Side, [number, number][][]> = { top: [], bottom: [], left: [], right: [] };
    const tier = (side: Side, lo: number, hi: number): number => {
      for (let t = 0; ; t++) {
        const row = (rows[side][t] ??= []);
        if (!row.some(([a, b]) => lo < b + 4 && a < hi + 4)) { row.push([lo, hi]); return t; }
      }
    };
    for (const l of laid) {
      const mid = (l.lo + l.hi) / 2, w = widthOf(l);
      // Along a top or bottom row a label takes its width centered on the line; down a side it takes one label row.
      l.tier = l.side === 'top' || l.side === 'bottom' ? tier(l.side, Math.min(l.lo, mid - w / 2), Math.max(l.hi, mid + w / 2)) : tier(l.side, l.lo, l.hi);
    }
    if (!stage) continue;
    const deepest = (side: Side) => Math.max(-1, ...laid.filter((l) => l.side === side).map((l) => l.tier));
    const sideW = (side: Side) => Math.max(0, ...laid.filter((l) => l.side === side).map((l) => widthOf(l)));
    const need: Record<Side, number> = {
      top: deepest('top') < 0 ? 0 : LINE_GAP + (deepest('top') + 1) * (LABEL_ROW + TICK),
      bottom: deepest('bottom') < 0 ? 0 : LINE_GAP + (deepest('bottom') + 1) * (LABEL_ROW + TICK),
      left: deepest('left') < 0 ? 0 : LINE_GAP + (deepest('left') + 1) * (TICK + 4 + sideW('left')),
      right: deepest('right') < 0 ? 0 : LINE_GAP + (deepest('right') + 1) * (TICK + 4 + sideW('right')),
    };
    for (const [k, side] of [['paddingTop', 'top'], ['paddingBottom', 'bottom'], ['paddingLeft', 'left'], ['paddingRight', 'right']] as const) {
      if (need[side] > Number(stage[k] ?? 0)) { try { stage[k] = Math.ceil(need[side]); } catch { out.misses.push(`the specimen's ${side} gutter could not grow`); } }
    }
    void spec;
  }
  // THE PLACES, from the boxes as now laid out, each relative to the panel.
  const at = rect(panel);
  let drawn = 0;
  for (const { spec, laid } of all) {
    const P = rect(spec);
    for (const l of laid) {
      const sp = span(l.mark, l.part, l.mark.px ?? pxOf(l.mark, l.part) ?? 0)!;
      const label = labels.get(l)!;
      const lw = widthOf(l), lh = label.height ?? LABEL_ROW;
      const lines: Box[] = [];
      let tx: number, ty: number;
      if (l.side === 'top' || l.side === 'bottom') {
        const y = l.side === 'bottom' ? P.y + P.height + LINE_GAP + l.tier * (LABEL_ROW + TICK) : P.y - LINE_GAP - l.tier * (LABEL_ROW + TICK);
        lines.push({ x: sp[0], y, width: Math.max(1, sp[1] - sp[0]), height: 1 }, { x: sp[0], y: y - TICK / 2, width: 1, height: TICK }, { x: sp[1] - 1, y: y - TICK / 2, width: 1, height: TICK });
        tx = (sp[0] + sp[1]) / 2 - lw / 2;
        ty = l.side === 'bottom' ? y + TICK / 2 + 1 : y - TICK / 2 - lh - 1;
      } else {
        // Each tier one label's width further out, so two lines on one side never sit on each other.
        const step = l.tier * (TICK + 4 + Math.max(0, ...laid.filter((o) => o.side === l.side).map((o) => widthOf(o))));
        const x = l.side === 'left' ? P.x - LINE_GAP - step : P.x + P.width + LINE_GAP + step;
        lines.push({ x, y: sp[0], width: 1, height: Math.max(1, sp[1] - sp[0]) }, { x: x - TICK / 2, y: sp[0], width: TICK, height: 1 }, { x: x - TICK / 2, y: sp[1] - 1, width: TICK, height: 1 });
        tx = l.side === 'left' ? x - TICK - lw : x + TICK;
        ty = (sp[0] + sp[1]) / 2 - lh / 2;
      }
      const boxes = [{ x: tx, y: ty, width: lw, height: lh }, ...lines];
      const u = { x: Math.min(...boxes.map((b) => b.x)), y: Math.min(...boxes.map((b) => b.y)) };
      const w = Math.max(...boxes.map((b) => b.x + b.width)) - u.x, h = Math.max(...boxes.map((b) => b.y + b.height)) - u.y;
      const group = api.createFrame();
      group.name = `redline ${l.mark.prop}`;
      group.fills = [];
      group.clipsContent = false;
      panel.appendChild?.(group);
      group.layoutPositioning = 'ABSOLUTE';
      group.x = u.x - at.x;
      group.y = u.y - at.y;
      group.resize?.(w, h);
      for (const b of lines) {
        const f = api.createFrame();
        f.name = 'line';
        f.fills = magenta;
        group.appendChild?.(f);
        f.x = b.x - u.x;
        f.y = b.y - u.y;
        f.resize?.(Math.max(1, b.width), Math.max(1, b.height));
      }
      group.appendChild?.(label);
      label.x = tx - u.x;
      label.y = ty - u.y;
      drawn++;
    }
  }
  return drawn;
};
