/**
 * REMAP, WITH NO DOM (#5563, owner decisions 2026-12-23): what a layer scan found, as the found list shows it. The page is
 * `shell/remap.ts`; every count it shows is worked out here, so a Node test holds them (`test-remap-found.ts`).
 *
 * LAYERS ARE COUNTED ONCE. A layer holds several values (a fill, a stroke, four paddings), so adding up each value's layers
 * gives more layers than the frame has: the drawing's "355 layers" of 212. Here "layers" is always a number of different
 * layers, never more than were read, and the sum over values is called "uses": one value on one layer, however many ways the layer uses it.
 *
 * WHAT IS LEFT OUT, and always said: layers in instances, in an "Original ·" copy and on a FINAL page; hidden and locked
 * ones too, unless somebody ticks them in.
 *
 * Every word is a DRAFT for the owner (#5563), but what is marked approved.
 */
import type { LayerScan, Mark, ValueCategory, ValueRow } from '../../../plugin/src/layer-scan-types';
import type { Scope } from './scan-scope';
export type { LayerScan };

/** The categories of the list, in the order they are drawn (Start's overview order, then what it doesn't read). */
export const FOUND_KEYS = ['color', 'text', 'space', 'radius', 'stroke-width', 'effect'] as const satisfies readonly ValueCategory[];
export type FoundKey = (typeof FOUND_KEYS)[number];
/** The marks somebody can let in. The other three always stay out. */
export type Include = { readonly hidden: boolean; readonly locked: boolean };

export type FoundGroup = { key: FoundKey; values: number; uses: number };
export type Found = {
  /** Layers read, of which `open` are not left out, and `toMatch` hold at least one value that isn't this brand's, in a
   *  category that is ticked. */
  read: number; open: number; toMatch: number;
  /** Different values: not this brand's, this brand's already, and, of the first, the ones another library holds. */
  other: number; own: number; libraries: number;
  /** This brand's share of every use, as a whole percent: 100 only when every use is, 0 only when none is, and null when
   *  there is no use to take a share of. */
  ownShare: number | null;
  /** The values that aren't this brand's, by category; one with none is left out. */
  groups: FoundGroup[];
  /** Images, gradients, video and patterns, which a remap can't match. */
  paints: number;
  left: Record<Mark, number>;
  /** The layers each tick can bring in: not the hidden or locked ones that stay out for another reason, as in an instance. */
  canJoin: Record<'hidden' | 'locked', number>;
  /** The marks that keep out the layers holding values: why a list can be empty when the layers aren't. */
  shutBy: Mark[];
};

/** A value as one thing whatever holds it: `#ffffff` as a fill and as text is one value. */
const same = (r: ValueRow): string => `${r.category}|${JSON.stringify(r.value)}`;

export const foundIn = (scan: LayerScan, own: ReadonlySet<string>, include: Include, off: ReadonlySet<FoundKey> = new Set()): Found => {
  const out = (m: Mark): boolean => !(m === 'hidden' && include.hidden) && !(m === 'locked' && include.locked);
  const shut = scan.places.map((p) => p.marks.some(out));
  const isOpen = (layer: number): boolean => !shut[scan.layers[layer]!.place];
  const [values, mine, libraries, holding, paints] = [new Map<FoundKey, Set<string>>(), new Set<string>(), new Set<string>(), new Set<number>(), new Set<number>()];
  const uses = new Map<FoundKey, number>();
  const shutBy = new Set<Mark>();
  let ownUses = 0, allUses = 0;
  /** The layers on which this value is new: a layer whose fill and border are one color holds it once. */
  const held = new Set<string>();
  const fresh = (r: ValueRow, on: ReadonlySet<number>, mineToo: boolean): number =>
    [...on].filter((l) => { const k = `${mineToo}|${l}|${same(r)}`; return !held.has(k) && !!held.add(k); }).length;
  for (const r of scan.values) {
    const on = new Set(r.refs.map((x) => x.layer).filter(isOpen));
    if (r.category !== 'paint') for (const x of r.refs) for (const m of scan.places[scan.layers[x.layer]!.place]!.marks) if (out(m)) shutBy.add(m);
    if (!on.size) continue;
    if (r.category === 'paint') { for (const l of on) paints.add(l); continue; }
    const isOwn = r.binding.kind !== 'raw' && own.has(r.binding.id);
    const count = fresh(r, on, isOwn);
    allUses += count;
    if (isOwn) { ownUses += count; mine.add(same(r)); continue; }
    const key = r.category;
    if (!values.has(key)) values.set(key, new Set());
    values.get(key)!.add(same(r));
    uses.set(key, (uses.get(key) ?? 0) + count);
    if (!off.has(key)) for (const l of on) holding.add(l);
    if (!off.has(key) && r.binding.kind !== 'raw' && r.binding.remote) libraries.add(same(r));
  }
  const groups = FOUND_KEYS.flatMap((key) => (values.has(key) ? [{ key, values: values.get(key)!.size, uses: uses.get(key)! }] : []));
  const joins = (mark: Mark): number => scan.layers.filter((l) => { const { marks } = scan.places[l.place]!; return marks.includes(mark) && marks.every((m) => m === 'hidden' || m === 'locked'); }).length;
  const share = Math.round((100 * ownUses) / allUses);
  return {
    read: scan.coverage.layers, open: scan.layers.filter((_, i) => isOpen(i)).length, toMatch: holding.size,
    other: groups.reduce((n, g) => n + g.values, 0), own: mine.size, libraries: libraries.size,
    ownShare: !allUses ? null : ownUses === 0 || ownUses === allUses ? share : Math.min(99, Math.max(1, share)),
    groups, paints: paints.size, left: scan.coverage.marks, canJoin: { hidden: joins('hidden'), locked: joins('locked') }, shutBy: (Object.keys(SHUT) as Mark[]).filter((m) => shutBy.has(m)),
  };
};

const n = (x: number): string => x.toLocaleString('en-US');
const plural = (x: number, one: string, many: string): string => `${n(x)} ${x === 1 ? one : many}`;
const layers = (x: number): string => plural(x, 'layer', 'layers');

/** Why a layer is left out, in the order the reasons are said. */
const SHUT = { instance: 'inside an instance', hidden: 'hidden', locked: 'locked', original: 'in an Original copy', final: 'on a FINAL page' } satisfies Record<Mark, string>;
const orList = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** DRAFT (#5563): every word the page shows. */
export const REMAP_COPY = {
  title: 'Remap',
  // Approved (S4 C, 2026-12-23): what Remap does.
  about: "Swaps colors, sizes and text styles for your brand's. Nothing changes until you press Apply.",
  choose: 'What to read',
  found: 'Found',
  change: 'Change',
  again: 'Scan again',
  startOver: 'Start over',
  reading: 'Reading this file',
  noTheme: 'This file has no Prism3 variables yet',
  noThemeWhy: "Remap puts layers on this brand's variables and styles, so they have to be in the file first. Updates adds them.",
  openUpdates: 'Open Updates',
  other: 'To match',
  own: 'This brand',
  libraries: 'Other libraries',
  bar: 'Values to match, by category',
  none: 'Nothing to match: every value here is on this brand.',
  empty: 'No values here: these layers hold no color, text, size or shadow.',
  // The second round's drawing; the owner keeps it (2026-12-23).
  use: 'A use is one value on one layer, so a layer can count more than once.',
  hidden: 'Include hidden layers',
  locked: 'Include locked layers',
  partial: 'You stopped this scan, so only what it had read is here.',
  failed: (why: string): string => (why ? `The scan stopped: ${why}` : 'The scan stopped'),
  group: { color: 'Colors', text: 'Text styles', space: 'Spacing', radius: 'Corner radius', 'stroke-width': 'Stroke width', effect: 'Shadows and blurs' } satisfies Record<FoundKey, string>,
  meta: (g: FoundGroup): string => `${plural(g.values, 'value', 'values')} · ${plural(g.uses, 'use', 'uses')}`,
  read: (f: Found): string => `${layers(f.read)} read${f.ownShare === null ? '' : ` · ${f.ownShare}% already on this brand`}`,
  /** Every value is on a layer that is left out, so the line says why. */
  allLeft: (why: readonly Mark[]): string => `Nothing here can be remapped: every value is ${orList(why.map((m) => SHUT[m]))}.`,
  toMatch: (f: Found): string => `${layers(f.toMatch)} ${f.toMatch === 1 ? 'holds' : 'hold'} a value to match`,
  layers,
} as const;

/** What the list says when it has nothing to match. */
export const nothingLine = (f: Found): string => (f.own ? REMAP_COPY.none : f.shutBy.length ? REMAP_COPY.allLeft(f.shutBy) : REMAP_COPY.empty);
/** What a scan left out, in words, or null when it left nothing out. Hidden and locked have ticks of their own. */
export const leftOutLine = (f: Found): string | null => {
  const parts = [
    f.left.instance ? `${layers(f.left.instance)} inside instances` : '',
    f.left.original ? `${layers(f.left.original)} in Original copies` : '',
    f.left.final ? `${layers(f.left.final)} on FINAL pages` : '',
    f.paints ? `images and gradients on ${layers(f.paints)}` : '',
  ].filter(Boolean);
  return parts.length ? `Left out: ${parts.join(', ')}.` : null;
};
/** What could not be read, or null. */
export const unreadLine = (scan: LayerScan): string | null => {
  const parts = [scan.unreadable.length ? layers(scan.unreadable.length) : '', scan.unreadPages.length ? plural(scan.unreadPages.length, 'page', 'pages') : ''].filter(Boolean);
  return parts.length ? `Figma couldn't open ${parts.join(' and ')}.` : null;
};

/** The line while a scan runs. A whole file is read a page at a time, so it names the page. */
export const readingLine = (scope: Scope, at: { pages: number; page: number; layers: number } | null): string => {
  const what = { selection: 'Reading the selection', page: 'Reading this page', file: 'Reading the whole file' }[scope];
  return !at ? what : `${what}: ${at.pages > 1 ? `page ${n(at.page)} of ${n(at.pages)}, ` : ''}${layers(at.layers)}`;
};
