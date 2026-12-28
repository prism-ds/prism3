/**
 * #5198 slice 2 (owner decisions 2026-12-10, Q5198.1–.7) — WHAT THEME LAST WROTE, VALUE BY VALUE.
 *
 * The print (`theme-emission.ts`) says only whether Theme would change the file. The Updates drawer's Theme slide-over
 * says what: each collection, then its changed values, old → new. So Apply Theme also stamps a record of every value it
 * wrote, per collection and per mode, and a print of every style. "Old" is what this record says Prism3 last wrote
 * (Q5198.4 A): a variable edited by hand since then shows Prism3's value, not the file's. "New" is the record of the plans
 * this plugin would write for the panel's brand now. Neither side is read from the file's variables.
 *
 * WHAT IS COMPARED. A variable's resolved value in each mode (an alias is written as the value it resolves to, so the
 * swatch is the color the designer sees); a style's whole written form less its description. A description, a scope or an
 * alias that moves under the same value is not a changed value, so it is not listed. A value the new emission adds
 * (a variable or style the record lacks) is listed as Added (Q5198.3 A). A value Prism3 no longer writes is Clean up's
 * Stale, and is not listed here.
 *
 * WHERE IT LIVES. Shared plugin data on the root, beside the input and the print, in parts: an entry is capped at 100 kB
 * (Figma's `setSharedPluginData`), and the agent paste writes each part from its own script, under its 45,000-character
 * ceiling (`mcp-paste.ts`). The index, written last, names the part count and the print the record was taken with. A
 * record whose print is not the file's stamped print is not this file's record and reads as none: a write that stopped
 * part-way clears the index with the print (#3697 M3), so a file with no whole record shows no chevron (Q5198.5 A).
 *
 * Both the plugin's Apply Theme (`apply-theme.ts`) and the paste's persist step (`mcp-steps.ts`) stamp it; the paste works
 * the parts out in Node (`mcp-paste.ts`), as it does the print. The diff runs on the main thread, as the recount does
 * (`main.ts`, `file-due`'s `themeDetail`).
 */
import type { ThemePlans } from './apply-theme';
import type { SharedDataPort } from './persist-figma';
import { NS } from './persist-figma';
import { COLOR_NAMES } from './preflight';
import { EMISSION_KEY, fnv } from './theme-emission';
import { STYLE_KINDS, type DetailRow, type DetailStyle, type StyleKind, type ThemeDetail, type ValueKind } from './theme-detail';

export { STYLE_KINDS, type DetailRow, type DetailStyle, type StyleKind, type ThemeDetail, type ValueKind };

export const RECORD_KEY = 'themeRecord';
export const recordPartKey = (i: number): string => `${RECORD_KEY}.${i}`;
/** The characters in one part. Well under Figma's 100 kB entry cap, and small enough that one part, escaped into a paste
 *  script with its bundle, fits the paste's ceiling (`test-mcp-paste.ts` measures every script). */
export const RECORD_PART = 28_000;

/** One collection: its mode lists, and each variable's kind, mode list (an index into them) and values in that order. */
type CollectionRecord = { readonly m: string[][]; readonly r: Record<string, [ValueKind, number, ...string[]]> };
export type ThemeRecord = {
  readonly v: 1;
  /** The collections, in the order Apply Theme writes their plans: name, then its record. */
  readonly c: [string, CollectionRecord][];
  /** Each style's print, by kind and name. */
  readonly s: Record<StyleKind, Record<string, string>>;
};

const hex2 = (x: number): string => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0');
type Rgba = { r: number; g: number; b: number; a?: number };
const isRgba = (v: unknown): v is Rgba => !!v && typeof v === 'object' && typeof (v as Rgba).r === 'number' && typeof (v as Rgba).g === 'number' && typeof (v as Rgba).b === 'number';
/** A color as `#rrggbb`, with its alpha as a fourth pair when it is not opaque. */
export const hexOf = (c: Rgba): string => `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${c.a === undefined || hex2(c.a) === 'ff' ? '' : hex2(c.a)}`;
/** A value as written, in one string, and its kind. */
export const valueOf = (v: unknown): [ValueKind, string] => {
  if (isRgba(v)) return ['c', hexOf(v)];
  if (typeof v === 'number') return ['n', String(+v.toFixed(4))];
  if (typeof v === 'string') return ['s', v];
  const b = (v as { easingFunctionCubicBezier?: { x1: number; y1: number; x2: number; y2: number } } | null)?.easingFunctionCubicBezier;
  if (b) return ['s', `cubic-bezier(${[b.x1, b.y1, b.x2, b.y2].map((n) => +n.toFixed(4)).join(', ')})`];
  return ['s', JSON.stringify(v ?? null)];
};

/** A style's print: everything it writes but its description. */
export const stylePrint = (row: object): string => { const { description: _d, ...rest } = row as { description?: unknown }; return fnv(JSON.stringify(rest)); };

type RecordPlans = Pick<ThemePlans, 'colorPlan' | 'floatPlan' | 'fontPlan' | 'motionPlan' | 'stylesPlan' | 'gridPlan' | 'textPlan' | 'animationPlan'> & Partial<Pick<ThemePlans, 'brandPlan'>>;
/** The record of what Apply Theme writes from these plans, every collection named as `preflightPlanOf` names it. */
export const recordOf = (p: RecordPlans): ThemeRecord => {
  const cols = new Map<string, CollectionRecord>();
  const add = (collection: string, modes: readonly string[], name: string, values: readonly unknown[]): void => {
    let c = cols.get(collection);
    if (!c) { c = { m: [], r: {} }; cols.set(collection, c); }
    let mi = c.m.findIndex((m) => m.length === modes.length && m.every((x, i) => x === modes[i]));
    if (mi < 0) { c.m.push([...modes]); mi = c.m.length - 1; }
    const vs = values.map(valueOf);
    c.r[name] = [vs[0]?.[0] ?? 's', mi, ...vs.map((x) => x[1])];
  };
  const coreModes = p.floatPlan.find((c) => c.name === COLOR_NAMES.core)?.modes ?? ['Default'];
  if (COLOR_NAMES.core !== null) for (const r of p.colorPlan.palette) add(COLOR_NAMES.core, coreModes.slice(0, 1), r.name, [r.value]);
  if (COLOR_NAMES.color !== null) for (const r of p.colorPlan.color.create) add(COLOR_NAMES.color, p.colorPlan.color.modes, r.name, r.valuesByMode);
  for (const c of p.floatPlan) for (const r of c.create) add(c.name, c.modes, r.name, r.valuesByMode);
  // The `brand` collection (#4472) last, as Apply Theme binds it last: absent for one brand, so that record is unchanged.
  for (const c of [...p.fontPlan, ...p.motionPlan, ...(p.brandPlan ?? [])]) for (const r of c.rows) add(c.name, c.modes, r.name, r.valuesByMode);
  const by = (rows: readonly { name: string }[]): Record<string, string> => Object.fromEntries(rows.map((r) => [r.name, stylePrint(r)]));
  return {
    v: 1,
    c: [...cols],
    s: { text: by(p.textPlan), paint: by(p.stylesPlan.paints), effect: by(p.stylesPlan.effects), grid: by(p.gridPlan), animation: by(p.animationPlan.styles) },
  };
};

/** The record cut into the parts it is stored in. */
export const recordParts = (rec: ThemeRecord): string[] => {
  const s = JSON.stringify(rec);
  const out: string[] = [];
  for (let i = 0; i < s.length; i += RECORD_PART) out.push(s.slice(i, i + RECORD_PART));
  return out;
};
/** The index written after every part: how many, and the print they were taken with. */
export const recordIndexOf = (parts: number, print: string): string => JSON.stringify({ v: 1, parts, print });

/** Take the record away (the in-progress mark, beside the print's): a write that stops part-way leaves no record. */
export const clearRecord = (root: SharedDataPort): void => root.setSharedPluginData(NS, RECORD_KEY, '');
/** Write the record's parts, then its index, after a whole write (as the print is stamped). */
export const stampRecord = (root: SharedDataPort, rec: ThemeRecord, print: string): void => {
  clearRecord(root);
  const parts = recordParts(rec);
  parts.forEach((part, i) => root.setSharedPluginData(NS, recordPartKey(i), part));
  root.setSharedPluginData(NS, RECORD_KEY, recordIndexOf(parts.length, print));
};

/** The file's record, or null: none stamped, one taken with another print than the file's, or one that does not read. */
export const readRecord = (root: SharedDataPort): ThemeRecord | null => {
  try {
    const raw = root.getSharedPluginData(NS, RECORD_KEY);
    if (!raw) return null;
    const ix = JSON.parse(raw) as { v?: unknown; parts?: unknown; print?: unknown };
    if (ix.v !== 1 || typeof ix.parts !== 'number' || !(ix.parts >= 1) || typeof ix.print !== 'string' || !ix.print) return null;
    if (root.getSharedPluginData(NS, EMISSION_KEY) !== ix.print) return null;
    let s = '';
    for (let i = 0; i < ix.parts; i++) s += root.getSharedPluginData(NS, recordPartKey(i));
    const rec = JSON.parse(s) as ThemeRecord;
    return rec && rec.v === 1 && Array.isArray(rec.c) && rec.s && typeof rec.s === 'object' ? rec : null;
  } catch { return null; }
};

/** What moved from the record `was` to the record `now`, in `now`'s order. */
export const detailOf = (was: ThemeRecord, now: ThemeRecord): ThemeDetail => {
  const before = new Map(was.c);
  const collections = now.c.map(([name, c]) => {
    const old = before.get(name);
    const rows: DetailRow[] = [];
    for (const [v, [kind, mi, ...vals]] of Object.entries(c.r)) {
      const modes = c.m[mi] ?? [];
      const o = old?.r[v];
      if (!o) { rows.push({ name: v, status: 'added', kind, mode: modes[0] ?? '', others: [], from: null, to: vals[0] ?? '' }); continue; }
      const [, omi, ...ovals] = o;
      const om = old!.m[omi] ?? [];
      const oldIn = (mode: string): string | undefined => { const j = om.indexOf(mode); return j < 0 ? undefined : ovals[j]; };
      const moved = modes.map((m, i) => [m, vals[i], oldIn(m)] as const).filter(([, n, b]) => n !== b);
      if (!moved.length) continue;
      // The pair shown is the first mode that changed and had a value before; a value new in every mode it moved in reads
      // as Added in the first of them.
      const shown = moved.find(([, , b]) => b !== undefined);
      if (!shown) { rows.push({ name: v, status: 'added', kind, mode: moved[0][0], others: moved.slice(1).map((x) => x[0]), from: null, to: moved[0][1] ?? '' }); continue; }
      rows.push({ name: v, status: 'changed', kind, mode: shown[0], others: moved.filter((x) => x !== shown).map((x) => x[0]), from: shown[2]!, to: shown[1] ?? '' });
    }
    return { name, total: Object.keys(c.r).length, rows };
  }).filter((c) => c.rows.length);
  const styles = STYLE_KINDS.map((kind) => {
    const o = was.s?.[kind] ?? {}, n = now.s[kind] ?? {};
    const rows: DetailStyle[] = Object.entries(n).flatMap(([name, print]): DetailStyle[] => (o[name] === undefined ? [{ name, status: 'added' }] : o[name] !== print ? [{ name, status: 'changed' }] : []));
    return { kind, total: Object.keys(n).length, rows };
  }).filter((s) => s.rows.length);
  return { collections, styles };
};
