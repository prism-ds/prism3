/**
 * A COMPONENT'S SHEET, PLANNED (#4365 PR 3): its status, its properties and its spec, from what was read off the canvas
 * (`component-read.ts`) and what its status is (`component-status.ts`). Pure, and run in the panel, so `main.js` carries
 * only the drawing. The layout is the approved Specs sheet's (#4488): a narrow column of notes, then sections, with
 * sizes and states as columns.
 *
 * NOTHING IS LEFT OUT SILENTLY. What the file can't say, what this component has no definition for, what a read leaves
 * out, and any row past the limit are each on the sheet in words. A value that couldn't be read says so in its own cell.
 *
 * WHAT PEOPLE WRITE (owner decisions Q4365.4 A and Q4365.5 A). A section nobody has written shows its heading, marked "Needs an
 * author", with a frame to write in that no redraw touches (`component-sheet.ts`). A file can leave the unwritten ones off,
 * and the sheet then says in one line how many. One somebody has written in is always on the sheet.
 *
 * DRAFT, FOR THE OWNER: every other word (`SHEET_WORDS`, `AUTHORED`), but the right-to-left section's (`RTL_WORDS`).
 */
import { RTL_SAMPLES } from './rtl-samples';
import type { ComponentSpec, RtlMove, RtlSide, RtlWhen } from '@prism3/engine/components';
import { BASES, CANNOT_KNOW, MISSING_NAMED, NOT_READ, ROOT, layerPath, type Followed, type ReadAxis, type ReadPaint, type ReadRow, type ReadSpec } from './component-read';
import { coordinate } from './component-facts-model';
import type { PairSide, RedlineMark, SheetCell, SheetPlan, SheetRead, SheetSection, SheetTable } from './component-sheet-model';
import { boxed, boxesOf, settled, type CellRow, type Odd } from './component-sheet-odd';
import { trimNum } from './format-px';
import { seeThrough, statusLines, type Status } from './component-status';

/** The most columns a table has room for, and the most cells a sheet draws; rows past that are counted on it. */
export const COLUMNS = 6;
export const CELL_LIMIT = 4000;
/** The most unreadable things listed one by one; the rest are counted. */
const UNREAD_LISTED = 200;

/** The most names in one cell of the variants unlike the rest: eighteen scattered ones make 1,989 characters. The count covers them all. */
const ODD_NAMED = 3;
/** The variants unlike the rest, and the line under a block that leaves their values out (#7202). The title is the owner's (2027-01-01); the rest is DRAFT. */
export const ODD_WORDS = {
  title: 'Other variants', line: 'What a few variants hold that the ones like them don’t. The tables below show what the rest hold.',
  head: ['This one', 'The rest', 'Variants'],
  who: (n: number, of: number, names: string, more: number): string => `${n} of ${of}: ${names}${more ? `; and ${more} more` : ''}`,
  apart: (n: number): string => `${n} variant${n === 1 ? ' is' : 's are'} unlike the rest, and listed above under “Other variants”.`,
} as const;
/** DRAFT wording. */
export const SHEET_WORDS = {
  lede: 'What this component is made of, read from the file.',
  whole: 'Whole component',
  every: 'Every variant',
  none: 'None',
  noVariant: 'No variant',
  unread: 'Not readable',
  raw: 'raw',
  first: 'A later table lists only what differs from the first.',
  clear: 'color/border/transparent holds the width of a border that isn’t shown, so the box keeps one size.',
  author: 'Needs an author',
  status: 'Status',
  names: (p: string): string => `Variable names leave off ${p}/, which every one here starts with.`,
  left: (n: number): string => `${n} section${n === 1 ? '' : 's'} nobody has written ${n === 1 ? 'is' : 'are'} left out.`,
  more: (n: number): string => `${n} more row${n === 1 ? '' : 's'} not drawn: this sheet is at its limit.`,
} as const;
/** The section for agents, at the end (#7135, Q7135.6 A). The title and the first sentence of the data's line are the owner's (#2996, Q2996.18); the rest is DRAFT. */
export const AGENT_WORDS = {
  title: 'For agents', line: 'The facts a tool needs, as text. Each name and value is spelled as the file has it.',
  component: 'Component', switches: 'Switches', swaps: 'Swaps', slots: 'Slots', codeOnly: 'States in code only', text: 'Text', built: 'Built from', used: 'Used in', rtl: 'On a right-to-left page',
  variants: (name: string, n?: number): string => `${name}${n === undefined ? '' : `, ${n} variant${n === 1 ? '' : 's'}`}`,
  turned: (set: string): string => `. Right to left: ${set}`,
  becomes: (a: string, b: string): string => `${a} becomes ${b}`,
  data: 'Spec data (JSON)',
  dataLine: (lines: number, shown: number): string => `This set’s spec as data, for developers and AI agents.${lines > shown ? ` ${String(lines).replace(/\B(?=(\d{3})+$)/g, ',')} lines; the first ${shown} show.` : ''}`,
} as const;
/** A component's sizes from small to large: its set starts with its default. */
const SIZES = ['x-small', 'small', 'medium', 'large', 'x-large'];
/** How much of the data shows on the sheet. */
export const DATA_LINES = 12;
/** The words of the right-to-left section (#5510), approved 2026-12-27 (Q-RC22 A). */
export const RTL_WORDS = {
  title: 'Right to left',
  /** `set`: the set to use in Figma, where the brand has one. */
  line: (set?: string): string => `${set ? `In Figma, use ${set}. ` : ''}In code, use the same component on a dir="rtl" page.`,
  ltr: 'Left to right', rtl: 'Right to left',
  moves: 'What moves', flips: 'What flips', typing: 'Typing',
  order: 'from the left',
  starts: { left: 'Starts at the left', right: 'Ends at the right' } satisfies Record<RtlSide, string>,
  turned: { left: 'Starts at the right', right: 'Ends at the left' } satisfies Record<RtlSide, string>,
  corner: ['Bottom right', 'Bottom left'],
  swap: ['Left and right differ', 'Left and right swap'],
  rest: ['Sizes, spacing and colors', 'As on the rest of the sheet', 'The same'],
  flip: { flips: 'Flips', 'per-glyph': 'An arrow or chevron flips. Any other icon stays as drawn', never: 'Never', reads: 'Never. It reads left to right' },
  cursor: 'Where the text cursor is', code: 'In code', same: 'The same',
  /** Where typing goes on, by how the text's direction is set. */
  after: { auto: [['Empty', 'Right edge'], ['After Arabic', 'Left end of the text'], ['After Latin or a number', 'Right end of the text']], ltr: [['Empty', 'Right edge'], ['After any digits', 'Right end of the number']] },
  /** Without the alignment, Chromium starts an empty field at the left: `auto` with nothing typed reads as left to right. */
  attributes: (dir: string): string => `dir="${dir}", and text-align: match-parent, with -webkit-match-parent before it`,
  /** Approved by the owner, 2027-01-01, these three (#5510): the caption over a drawing the text cursor is marked on, and the ends of a row's padding. */
  marked: 'Right to left. The line marks where typing continues', start: 'start', end: 'end',
} as const;
/** What a definition or a person writes, never a file. An `id` is kept on the frame somebody writes in, so never change one. DRAFT. */
export const AUTHORED = [
  { id: 'purpose', title: 'Purpose', line: 'What this component is for.' },
  { id: 'use', title: 'When to use it, and when not to', line: 'And what to use in its place.' },
  { id: 'accessibility', title: 'Accessibility', line: 'What it owes people who use a keyboard or a screen reader.' },
  { id: 'writing', title: 'Writing', line: 'The words inside it.' },
] as const;

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** `paddingLeft` → `padding left`. */
const words = (s: string): string => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
/** What a person can set on a layer inside a nested component, in plain words, and Figma's names for it: DRAFT (#7262). Figma's list
 *  of them is its `NodeChangeProperty`, which `test-component-sheet.ts` lays beside this one (`stokeTopWeight` is Figma's spelling). */
const SET_WORDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries({
  'color': 'fills backgrounds textRangeFills',
  'color style': 'fillStyleId backgroundStyleId',
  'stroke': 'strokes',
  'stroke style': 'strokeStyleId',
  'stroke width': 'strokeWeight strokeTopWeight stokeTopWeight strokeRightWeight strokeBottomWeight strokeLeftWeight',
  'stroke position': 'strokeAlign',
  'stroke ends': 'strokeCap',
  'stroke corners': 'strokeJoin strokeMiterLimit',
  'stroke dashes': 'dashPattern',
  'effects': 'effects',
  'effect style': 'effectStyleId',
  'opacity': 'opacity',
  'blend mode': 'blendMode',
  'mask': 'isMask maskType',
  'visibility': 'visible',
  'rotation': 'rotation relativeTransform',
  'shape': 'arcData booleanOperation handleMirroring innerRadius pointCount vectorNetwork',
  'radius': 'cornerRadius topLeftRadius topRightRadius bottomLeftRadius bottomRightRadius',
  'corner smoothing': 'cornerSmoothing',
  'width': 'width',
  'height': 'height',
  'min width': 'minWidth',
  'max width': 'maxWidth',
  'min height': 'minHeight',
  'max height': 'maxHeight',
  'padding top': 'paddingTop',
  'padding right': 'paddingRight',
  'padding bottom': 'paddingBottom',
  'padding left': 'paddingLeft',
  'gap': 'itemSpacing counterAxisSpacing gridRowGap gridColumnGap',
  'alignment': 'primaryAxisAlignItems counterAxisAlignItems counterAxisAlignContent layoutAlign gridItemsPositioning',
  'how it resizes': 'layoutGrow primaryAxisSizingMode counterAxisSizingMode layoutSizingHorizontal layoutSizingVertical textAutoResize constraints constrainProportions',
  'layout direction': 'layoutMode',
  'wrapping': 'layoutWrap textWrapStyle',
  'position': 'x y layoutPositioning',
  'stacking order': 'itemReverseZIndex',
  'clipping': 'clipsContent',
  'scrolling': 'overflowDirection',
  'grid': 'gridAutoTracks',
  'layout guides': 'layoutGrids gridStyleId guides',
  'words': 'characters styledTextSegments',
  'text style': 'textStyleId',
  'font': 'fontName fontFamily fontStyle openTypeFeatures',
  'font size': 'fontSize',
  'font weight': 'fontWeight',
  'line height': 'lineHeight leadingTrim',
  'letter spacing': 'letterSpacing',
  'paragraph spacing': 'paragraphSpacing paragraphIndent listSpacing hangingList hangingPunctuation',
  'letter case': 'textCase',
  'underline or strikethrough': 'textDecoration',
  'text alignment': 'textAlignHorizontal textAlignVertical',
  'truncation': 'textTruncation maxLines',
  'link': 'hyperlink',
  'properties': 'componentProperties componentPropertyDefinitions',
  'the properties it follows': 'componentPropertyReferences',
  'which component it is': 'mainComponent',
  'variable modes': 'explicitVariableModes',
  'prototype links': 'reactions',
  'prototype overlay': 'overlayBackground overlayBackgroundInteraction overlayPositionType',
  'motion': 'animations animationStyles manualKeyframeTracks',
  'notes': 'annotations',
  'export settings': 'exportSettings',
  'dev status': 'devStatus',
  'lock': 'locked',
}).flatMap(([say, fields]) => fields.split(' ').map((f) => [f, say])));
/** Nothing a reader of a sheet can use. */
const SET_UNSAID = new Set(['name', 'autoRename', 'expanded', 'parent', 'pluginData', 'sharedPluginData', 'type']);
/** `icon: fills variable, name` → `icon: color variable`, and '' where nothing is left to say. */
export const setInside = (x: string): string => {
  const i = x.lastIndexOf(': '), said = x.slice(i + 2).split(', ').flatMap((f) => { const k = f.replace(/ variable$/, ''); return SET_UNSAID.has(k) ? [] : [SET_WORDS[k] ? `${SET_WORDS[k]}${k === f ? '' : ' variable'}` : 'something else']; });
  return said.length ? `${x.slice(0, i)}: ${[...new Set(said)].filter((f) => !said.includes(`${f} variable`)).join(', ')}` : '';
};
const list = (o: Record<string, string>): string => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ');

type Words = { name: (variable: string) => string };
/** The first segment every variable here shares, if they all do: a brand's root, said once instead of on every line. */
const sharedRoot = (r: ReadSpec): string => {
  const seen: string[] = [];
  JSON.stringify([r.redlines, r.colors, r.effects], (k, v: unknown) => { if (k === 'variable') seen.push(String(v)); return v; });
  const root = seen[0]?.split('/')[0] ?? '';
  return new Set(seen).size > 1 && seen.every((n) => n.startsWith(`${root}/`) && n.split('/').length > 2) ? root : '';
};
const cellOf = (v: ReadPaint, w: Words, color: boolean): SheetCell => {
  if ('unread' in v) return { text: SHEET_WORDS.unread, note: v.unread };
  if ('gradient' in v) return { text: `${cap(v.gradient)} gradient${v.turn ? `, ${v.turn}` : ''}${seeThrough(v.opacity)}`, note: v.stops.map((s) => `${cellOf(s.color, w, false).text} (${Number(trimNum(s.at * 100, 0))}%)`).join(' → ') };
  if ('held' in v) return { text: v.held, note: Object.entries(v.variables).map(([k, x]) => `${words(k)} ${cellOf(x, w, false).text}`).join(', ') };
  if ('variable' in v) return { text: `${w.name(v.variable)}${seeThrough(v.opacity)}${v.px === undefined ? '' : ` · ${v.px}`}`, ...(color ? { paint: { var: v.id, ...(v.opacity === undefined ? {} : { opacity: v.opacity }) } } : {}) };
  if ('style' in v) return { text: v.style, ...(color ? { paint: { style: v.id } } : {}) };
  return { text: `${v.raw} · ${SHEET_WORDS.raw}`, ...(color && v.raw.startsWith('#') ? { paint: { hex: v.raw } } : {}) };
};

/** A raw color at 0% draws nothing: a stroke of ours made before #5637 is one, there to hold the border's space (#5434 B). The
 *  sheet says it leaves these out (`NOT_READ`). One bound to a variable is shown, since its variable is a choice. */
const unseen = (v: ReadPaint): boolean => 'raw' in v && v.raw.endsWith(' 0%');

/**
 * A block's rows as tables: one axis across the top, one table for each value of the others. The first table is whole and
 * each later one holds only the rows that differ from it, so a component with twelve combinations isn't twelve copies.
 * Later tables that hold the same rows are one, named for all of them (#7202).
 */
const tables = (r: ReadSpec, rows: CellRow[], key: string[], across: (a: ReadAxis) => boolean, same = false, shows?: (where: Record<string, string>, columns: string[]) => SheetTable['shows']): SheetTable[] => {
  const axes = r.axes.filter((a) => key.includes(a.name));
  const by = axes.find(across), top = by ?? [...axes].sort((a, b) => b.values.length - a.values.length)[0];
  if (!top) {
    const all = new Map(rows.flatMap((x) => [...x.cells]));
    return all.size ? [{ head: [], rows: [...all].map(([name, c]) => ({ name, cells: [c] })) }] : [];
  }
  const groups = new Map<string, { where: Record<string, string>; by: Map<string, Map<string, SheetCell>> }>();
  for (const row of rows) {
    const { [top.name]: at, ...rest } = row.where, k = list(rest);
    const g = groups.get(k) ?? { where: rest, by: new Map<string, Map<string, SheetCell>>() };
    groups.set(k, g);
    g.by.set(at ?? '', row.cells);
  }
  const columns = top.values.filter((v) => [...groups.values()].some((g) => g.by.has(v)));
  let first: Map<string, string> | null = null;
  const alike: Record<string, string>[] = [], drawn = new Map<string, { at: Record<string, string>[]; kept: [string, SheetCell[]][] }>();
  for (const g of groups.values()) {
    const names = [...new Set([...g.by.values()].flatMap((m) => [...m.keys()]))];
    const whole = new Map(names.map((name) => [name, columns.map((c): SheetCell => (g.by.has(c) ? g.by.get(c)!.get(name) ?? { text: SHEET_WORDS.none } : { text: SHEET_WORDS.noVariant }))]));
    const text = new Map([...whole].map(([n, cells]) => [n, JSON.stringify(cells)]));
    // A row the first table has and this one doesn't is a difference too.
    const gone: [string, SheetCell[]][] = first ? [...first.keys()].filter((n) => !whole.has(n)).map((n) => [n, columns.map((c) => ({ text: g.by.has(c) ? SHEET_WORDS.none : SHEET_WORDS.noVariant }))]) : [];
    const kept = [...[...whole].filter(([n]) => !first || first.get(n) !== text.get(n)), ...gone];
    if (first && !kept.length) { alike.push(g.where); continue; }
    // Two later tables that list the same differences are one table, which names both (#7202).
    const key = first ? JSON.stringify(kept) : '', twin = drawn.get(key);
    if (twin) twin.at.push(g.where); else drawn.set(key, { at: [g.where], kept });
    first ??= text;
  }
  const out: SheetTable[] = [];
  for (const { at, kept } of drawn.values()) {
    const title = boxed(at, axes).join('; ');
    // A cell that repeats the first column's says so, as the approved drawing's states do.
    const shown = kept.map(([name, cells]) => ({ name, cells: cells.map((c, i) => (same && i && c.paint && JSON.stringify(c) === JSON.stringify(cells[0]) ? { text: `Same as ${columns[0]}` } : c)) }));
    for (let i = 0; i < columns.length; i += COLUMNS) {
      const here = columns.slice(i, i + COLUMNS), more = columns.length > COLUMNS ? `${top.name} ${here[0]}${here.length > 1 ? ` to ${here.slice(-1)[0]}` : ''}` : '', on = by && shows?.(at[0], here);
      out.push({ ...(title || more ? { title: cap([title, more].filter(Boolean).join(', ')) } : {}), head: here.map(cap), rows: shown.map((x) => ({ name: x.name, cells: x.cells.slice(i, i + COLUMNS) })), ...(on ? { shows: on } : {}) });
    }
  }
  if (alike.length) out.push({ head: [], rows: boxed(alike, axes).map((a) => ({ name: cap(a), cells: [{ text: 'The same as the first table.' }] })) });
  return out;
};

export interface SheetContext {
  status: Status[];
  /** What it is drawn from (`printText`). */
  print: string;
  /** The component's definition for this file's brand, where it has one: what a file can't hold, and a number's rule. */
  spec?: ComponentSpec | null;
  /** What its definition says for an agent (`SheetRead`). */
  agents?: SheetRead['agents'];
  /** Prism3 built it: its guidance is written, though maybe not in this file. */
  ours: boolean;
  /** The sections somebody has written in on this page's sheets of it, by id. */
  written: readonly string[];
  /** The file leaves off the sections nobody has written (Q4365.4 A). */
  leaveOut?: boolean;
  /** What changes right to left (`SheetRead`). */
  rtl?: SheetRead['rtl'];
  /** The brand's name, for the path. */
  brand?: string;
}

export const planSheet = (r: ReadSpec, key: string | undefined, ctx: SheetContext): SheetPlan => {
  const root = sharedRoot(r), w: Words = { name: (v) => (root && v.startsWith(`${root}/`) ? v.slice(root.length + 1) : v) };
  const paths = new Map(r.anatomy.map((p) => [p.part, layerPath(p.path)]));
  const partName = (part: string): string => (part === ROOT ? SHEET_WORDS.whole : paths.get(part) ?? part.split('/').join(' / '));
  const sections: SheetSection[] = [];
  const add = (id: string, title: string, line: string, t: SheetTable[], example?: SheetSection['example'], pair?: PairSide[]): void => { if (t.length || example) sections.push({ id, title, line, tables: t, ...(example ? { example } : {}), ...(pair ? { pair } : {}) }); };
  /** The properties a layer follows, each with how many of its variants do where that isn't all of them. */
  const by = (f: readonly Followed[], of: number): string => f.map((x) => `${x.property}${x.members < of ? ` (${x.members} of ${of} variants)` : ''}`).join(' and ');
  const membersOf = new Map(r.anatomy.map((p) => [p.part, p.members]));
  const plain = (rows: [string, string][]): SheetTable[] => (rows.length ? [{ head: [], rows: rows.map(([name, text]) => ({ name, cells: [{ text }] })) }] : []);
  const several = (t: SheetTable[]): string => (t.filter((x) => x.head.length).length > 1 ? ` ${SHEET_WORDS.first}` : '');

  // WHAT DIFFERS, only where something does: the definition's value beside the file's.
  const differs = ctx.status.flatMap((s) => ('values' in s ? s.values : []));
  add('differs', 'What differs', 'The definition beside this file.', differs.length ? [{ head: ['Definition', 'This file', 'Variants'],
    rows: differs.map((d) => ({ name: `${partName(d.part)}, ${words(d.what)}`, cells: [{ text: d.want }, { text: (d.what === 'inside it' ? setInside(d.got) || `${d.got.slice(0, d.got.lastIndexOf(': '))}: its layer’s name` : d.got) || SHEET_WORDS.none }, { text: `${d.members} of ${r.members}` }] })) }] : []);

  // THE VARIANTS UNLIKE THE REST (#7202), filled in by the blocks below as each takes its own out.
  const odd: Odd[] = [], oddSection: SheetSection = { id: 'odd', title: ODD_WORDS.title, line: ODD_WORDS.line, tables: [] };
  sections.push(oddSection);
  /** A block's tables, and what its line says of the variants left out of them. */
  const block = <P extends { part: string }>(rows: ReadRow<P>[], key: string[], base: readonly ReadAxis['kind'][], across: (a: ReadAxis) => boolean, lines: (parts: P[]) => Map<string, SheetCell>, same?: boolean, shows?: Parameters<typeof tables>[5]): { t: SheetTable[]; apart: string } => {
    const s = settled(r, rows, key, base, lines, r.axes.find((a) => key.includes(a.name) && across(a))?.name), n = new Set(s.odd.flatMap((o) => o.at.map(list))).size;
    odd.push(...s.odd);
    return { t: tables(r, s.rows, s.key, across, same, shows), apart: n ? ` ${ODD_WORDS.apart(n)}` : '' };
  };

  // PROPERTIES.
  const dflt = (v: unknown): string => (v === undefined ? '' : `, default ${String(v)}`);
  const TYPE: Record<string, string> = { TEXT: 'Text', BOOLEAN: 'On or off', INSTANCE_SWAP: 'A component', SLOT: 'A slot' };
  add('properties', 'Properties', 'What an instance can change.', plain([
    ...r.axes.map((a): [string, string] => [a.name, `${a.values.join(' · ')}${dflt(a.default)}`]),
    ...r.properties.map((p): [string, string] => [p.name, `${TYPE[p.type] ?? words(p.type)}${p.unread ? ', default not readable' : dflt(p.type === 'BOOLEAN' ? (p.default ? 'on' : 'off') : p.default)}${p.preferred ? `, ${p.preferred} preferred` : ''}`]),
  ]));

  // ANATOMY.
  const KIND = { frame: 'Frame', text: 'Text', swap: 'Swappable component', instance: 'Component', glyph: 'Icon', slot: 'Slot', shape: 'Shape' } as const;
  add('anatomy', 'Parts', `${r.members} variant${r.members === 1 ? '' : 's'}. Each part is named by its layers.`, plain(r.anatomy.map((p) => [partName(p.part),
    [KIND[p.kind], p.members === r.members ? '' : p.when ? `when ${Object.entries(p.when).map(([a, v]) => `${a} is ${v.join(' or ')}`).join(', ')}` : `in ${p.members} of ${r.members} variants`,
      p.shownBy ? `shown by ${by(p.shownBy, p.members)}` : '', p.filledBy ? `words from ${by(p.filledBy, p.members)}` : '', p.hidden ? `hidden in ${p.hidden === p.members ? 'every variant' : `${p.hidden} variants`}` : '',
      p.unsure ? 'which layer this is in each variant can’t be told' : ''].filter(Boolean).join(', ')])));

  // MEASUREMENTS: the default variant, with today's redlines over it.
  const where = Object.fromEntries(r.axes.map((a) => [a.name, a.default ?? a.values[0]]));
  const rules = ruleTable(ctx.spec ?? null, ctx.status.every((s) => s.is === 'matches'));
  const partsAt = (at: Record<string, string | undefined>): readonly string[] => r.variants.find((v) => { const c = coordinate(v.name); return Object.entries(at).every(([a, x]) => c[a] === x); })?.parts ?? [];
  /** One variant's measurements. A row speaks for several variants, so it can name a layer this one doesn't have (#7220). */
  const marksAt = (at: Record<string, string | undefined>): RedlineMark[] => r.redlines.filter((x) => Object.entries(x.where).every(([a, v]) => at[a] === v)).flatMap((x) => x.parts).filter((p) => partsAt(at).includes(p.part)).flatMap((p): RedlineMark[] => {
    const path = r.anatomy.find((a) => a.part === p.part)!.path;
    // A second layer of one name can't be found by name on the drawn copy, so it is measured in the table only.
    if (path.some((s) => s.n > 1) || (path.length && !['paddingLeft', 'paddingRight', 'paddingTop'].some((k) => p.values[k]))) return [];
    return (['paddingLeft', 'paddingRight', 'paddingTop', 'gap', 'height', 'minHeight', 'minWidth', 'width'] as const).flatMap((k): RedlineMark[] => {
      const v = p.values[k];
      if (!v || 'unread' in v || 'style' in v || 'held' in v) return [];
      const prop = k === 'width' ? 'buildWidth' : k;
      return 'variable' in v ? [{ path: path.map((s) => s.name), prop, label: `${k.startsWith('min') ? `${words(k)} ` : ''}${w.name(v.variable)}` }]
        : v.px ? [{ path: path.map((s) => s.name), prop, label: `${words(k)} ${v.px} · ${rules(p.part, k, v.px) ? 'derived' : SHEET_WORDS.raw}`, px: v.px }] : [];
    });
  });
  const member = r.kind === 'set' ? Object.entries(where).map(([a, v]) => `${a}=${v}`).join(', ') : r.name;
  add('measure', 'Measurements', r.kind === 'set' ? `The default variant: ${list(where)}.` : 'As it is in the file.', [], { member, caption: r.kind === 'set' ? 'default' : r.name, marks: marksAt(where) });

  // SPACING, TYPE, COLOR, EFFECTS.
  const size = (a: ReadAxis): boolean => a.kind === 'size', state = (a: ReadAxis): boolean => a.kind === 'state';
  const spacing = block(r.redlines, r.redlineKey, BASES.redlines, size, (parts) => new Map(parts.flatMap((p) => Object.entries(p.values).map(([k, v]): [string, SheetCell] => {
    const c = cellOf(v, w, false), rule = 'raw' in v ? rules(p.part, k, v.px) : '';
    return [`${partName(p.part)}, ${words(k)}`, rule && 'raw' in v ? { text: `${v.raw} · derived`, note: rule } : c];
  }))));
  add('spacing', 'Spacing and size', `A number after a dot is the pixel value in this file.${several(spacing.t)}${spacing.apart}`, spacing.t);
  const type = block(r.type, r.typeKey, BASES.type, size, (parts) => new Map(parts.map((p) => [partName(p.part), cellOf(p.type, w, false)])));
  add('type', 'Type', `Text styles, or the font as it is set where there is none.${several(type.t)}${type.apart}`, type.t);
  /** The variant in each state, nearest the default in every property the table doesn't name. */
  const stateAxis = r.axes.find(state)?.name, all = r.variants.map((v) => ({ name: v.name, at: coordinate(v.name) }));
  const inStates = (at: Record<string, string>, columns: string[]): SheetTable['shows'] => {
    // A variant unlike the rest is no example of them, so it is drawn only where there is no other.
    const near = (x: Record<string, string>): number => Object.keys(where).filter((a) => x[a] === where[a]).length - (odd.some((o) => o.at.some((y) => list(y) === list(x))) ? r.axes.length + 1 : 0);
    const of = columns.flatMap((c) => {
      const fits = all.filter((v) => v.at[stateAxis!] === c && Object.entries(at).every(([a, x]) => v.at[a] === x));
      return fits.length ? [{ member: fits.reduce((a, b) => (near(b.at) > near(a.at) ? b : a)).name, caption: c }] : [];
    });
    return of.length ? { ...(ctx.ours && at.surface === 'inverse' ? { inverse: true as const } : {}), of } : undefined;
  };
  const colors = block(r.colors, r.colorKey, BASES.colors, state, (parts) => new Map(parts.flatMap((p) => Object.entries(p.roles).flatMap(([role, paints]) => paints.flatMap((v, i): [string, SheetCell][] => (unseen(v) ? [] : [[`${partName(p.part)}, ${role}${i ? ` ${i + 1}` : ''}`, cellOf(v, w, true)]]))))), true, inStates);
  // #5637 (owner decision 2026-12-22): said once in words, since a border nobody sees looks like a mistake in a table.
  const clear = colors.t.some((t) => t.rows.some((x) => x.cells.some((c) => c.text.endsWith('color/border/transparent'))));
  add('color', 'Color', `Each swatch is bound to the variable it names.${clear ? ` ${SHEET_WORDS.clear}` : ''}${several(colors.t)}${colors.apart}`, colors.t);
  const effects = block(r.effects, r.effectKey, BASES.effects, state, (parts) => new Map(parts.flatMap((p) => [...p.effect.map((v, i): [string, SheetCell] => [`${partName(p.part)}, effect${i ? ` ${i + 1}` : ''}`, cellOf(v, w, false)]), ...(p.opacity ? [[`${partName(p.part)}, opacity`, cellOf(p.opacity, w, false)] as [string, SheetCell]] : [])])));
  add('effects', 'Effects', `Shadows, blurs and opacity.${several(effects.t)}${effects.apart}`, effects.t);
  const whoOf = (at: Odd['at']): string => { const all = boxesOf(at, r.axes), named = all.slice(0, ODD_NAMED); return ODD_WORDS.who(at.length, r.members, named.map((b) => b.text).join('; '), at.length - named.reduce((n, b) => n + b.n, 0)); };
  oddSection.tables = odd.length ? [{ head: [...ODD_WORDS.head], rows: odd.map((o) => ({ name: o.name, cells: [o.got ?? { text: SHEET_WORDS.none }, o.rest ?? { text: SHEET_WORDS.none }, { text: whoOf(o.at) }] })) }] : [];
  if (!odd.length) sections.splice(sections.indexOf(oddSection), 1);

  // BUILT FROM.
  add('nesting', 'Built from', 'Components inside this one.', plain(r.nesting.map((n) => {
    if (n.kind === 'slot') return [partName(n.part), `A slot${n.properties.length ? `, property ${by(n.properties, membersOf.get(n.part)!)}` : ''}`];
    const names = n.components.map((c) => `${c.name}${c.remote && !r.remote ? ' (library)' : ''}`).join(' or ') || SHEET_WORDS.unread;
    const sets = [...new Set(n.inside.map(setInside).filter(Boolean))], inside = sets.length ? `. Sets inside it: ${sets.join('; ')}` : '';
    if (n.kind === 'swap') return [partName(n.part), `Swappable, property ${by(n.properties, membersOf.get(n.part)!)}${n.shownBy ? `, shown by ${by(n.shownBy, membersOf.get(n.part)!)}` : ''}. Holds ${names}${inside}`];
    const moves = n.rows.length > 1 ? `. Changes with ${n.key.join(', ')}` : '';
    return [partName(n.part), `${names}${Object.keys(n.variant).length ? ` at ${list(n.variant)}` : ''}${moves}${n.exposed ? '. Its properties show on this component' : ''}${inside}`];
  })));

  // RIGHT TO LEFT (#5510, Q-RC17 A): one section, only for a brand with a right-to-left script.
  if (ctx.rtl) add('rtl', RTL_WORDS.title, RTL_WORDS.line(ctx.rtl.set), rtlTables(ctx.rtl.spec, partName, (a) => ctx.spec?.axes.find((x) => x.name === a)?.figmaName ?? a), undefined, rtlPair(r, ctx.rtl, where, marksAt));

  // WHAT ISN'T HERE, in words.
  if (r.missing?.count) add('missing', 'Combinations with no variant', `${r.missing.count} of ${r.missing.count + r.members}.`, plain([
    ...r.missing.pairs.map((m): [string, string] => [list(m.where), `None of these ${m.count} combinations`]), ...r.missing.some.map((m): [string, string] => [list(m), SHEET_WORDS.noVariant]),
    ...(!r.missing.pairs.length && r.missing.count > r.missing.some.length ? [['And more', `${r.missing.count - r.missing.some.length} others`] as [string, string]] : r.missing.some.length >= MISSING_NAMED ? [['And more', 'The count above covers them all'] as [string, string]] : [])]));
  const spec = ctx.spec;
  if (spec) add('definition', 'From the definition', 'The design file can’t hold these.', plain([
    ...(spec.codeOnlyStates.length ? [['States in code only', spec.codeOnlyStates.join(', ')] as [string, string]] : []),
    ...Object.entries(spec.motion ?? {}).map(([k, v]): [string, string] => [`Motion, ${words(k.replace(/^motion\./, ''))}`, v]),
    ...(spec.focusRing ?? []).map((f): [string, string] => ['Focus ring, gap', f.offset]),
  ]));
  // WHAT PEOPLE WRITE. Ours is on its usage sheet, so nothing asks for it here; what somebody wrote on a sheet stays on it.
  const blank = AUTHORED.filter((a) => !ctx.written.includes(a.id));
  for (const a of AUTHORED) if (!blank.includes(a) || !(ctx.ours || ctx.leaveOut)) sections.push({ id: `author-${a.id}`, title: a.title, line: a.line, tables: [], author: { id: a.id, mark: SHEET_WORDS.author } });
  if (ctx.ours) add('absent', 'Not on this sheet', 'Where to find the rest.', plain(blank.map((a) => [a.title, 'On its usage sheet'])));
  else if (ctx.leaveOut && blank.length) sections.push({ id: 'absent', title: 'Not on this sheet', line: SHEET_WORDS.left(blank.length), tables: [] });
  const unread = [...r.unread, ...(r.missing ? [] : ['Which variants are missing: Figma gives only this one here, and not its set'])];
  add('unread', 'Couldn’t be read', 'Left blank rather than guessed.', plain([...unread.slice(0, UNREAD_LISTED).map((u, i): [string, string] => [String(i + 1), u]), ...(unread.length > UNREAD_LISTED ? [['And more', `${unread.length - UNREAD_LISTED} others like these`] as [string, string]] : [])]));
  add('limits', 'What a file can’t show', 'True of every sheet read from a design file.', plain([
    ...(spec ? [] : Object.values(CANNOT_KNOW).slice(0, 4).map((t): [string, string] => ['Not in a file', t])), ...NOT_READ.map((t): [string, string] => ['Not listed here', t])]));

  // FOR AGENTS, last of all.
  if (ctx.agents && spec) {
    const W = AGENT_WORDS, a = ctx.agents, many = (xs: readonly string[]): string => xs.join(' · ');
    /** The set's own properties of one kind, by the names they have in it, each with what there is to say of it. */
    const own = (type: string, says: (p: (typeof r.properties)[number]) => string | undefined): string => many(r.properties.filter((p) => p.type === type).map((p) => [p.name, says(p)].filter(Boolean).join(', ')));
    const turned = ctx.rtl?.set ? W.turned(W.variants(ctx.rtl.set, ctx.rtl.members?.length)) : '';
    add('agents', W.title, W.line, plain([
      [W.component, `${W.variants(r.name, r.members)}${turned}`] as [string, string],
      ...r.axes.map((x): [string, string] => [x.name, many(x.kind === 'size' ? [...x.values].sort((a, b) => SIZES.indexOf(a) - SIZES.indexOf(b)) : x.values)]),
      ...([[W.switches, own('BOOLEAN', (p) => (p.unread ? undefined : String(!!p.default)))], [W.swaps, own('INSTANCE_SWAP', (p) => (p.unread || p.default === undefined ? undefined : String(p.default)))], [W.slots, own('SLOT', () => undefined)], [W.codeOnly, many(a.states ?? spec.codeOnlyStates)], [W.text, own('TEXT', (p) => a.text[p.name])], [W.built, many(a.builtFrom)], [W.used, many(a.usedIn)],
        [W.rtl, many((ctx.rtl?.spec.moves ?? []).flatMap((m) => (m.how === 'order' ? [W.becomes(m.ltr.join(', '), m.rtl.join(', '))] : [])))]] as [string, string][]).filter(([, text]) => text),
    ]));
    const text = JSON.stringify(spec, null, 2);
    sections.push({ id: 'data', title: W.data, line: W.dataLine(text.split('\n').length, DATA_LINES), tables: [], code: { text, lines: DATA_LINES } });
  }

  // THE LIMIT, counted on the sheet.
  // What a sheet has to say about itself is never cut to make room: only the blocks read off the layers share the limit.
  const DATA = new Set(['odd', 'anatomy', 'spacing', 'type', 'color', 'effects', 'nesting', 'missing']);
  let cells = 0;
  for (const s of sections) for (const t of DATA.has(s.id) ? s.tables : []) {
    const room = Math.max(0, Math.floor((CELL_LIMIT - cells) / Math.max(1, t.head.length))), over = t.rows.length - room;
    if (over > 0) t.rows = [...t.rows.slice(0, room), { name: 'Not drawn', cells: [{ text: SHEET_WORDS.more(over) }] }];
    cells += t.rows.length * Math.max(1, t.head.length);
  }
  return {
    v: 1, component: { id: r.id, name: r.name, ...(key ? { key } : {}) },
    title: ctx.spec?.name ?? r.name, path: `${ctx.brand ? `${ctx.brand} / ` : ''}Components /`, lede: r.description?.split('\n')[0] || SHEET_WORDS.lede,
    column: [
      { title: SHEET_WORDS.status, text: ctx.status.map((s) => statusLines('values' in s ? { ...s, values: [] } : s, r.members).join('\n')).join('\n\n') },
      { title: 'How to read it', text: `A name is a variable or a style. “${SHEET_WORDS.raw}” is a value set on the layer with neither.${spec ? ' “Derived” is worked out from other values.' : ''}` },
      ...(root ? [{ title: 'Names', text: SHEET_WORDS.names(root) }] : []),
      ...(r.remote ? [{ title: 'Where it was read', text: 'From a library, through a copy placed in another file.' }] : []),
    ],
    sections, print: ctx.print,
  };
};

/**
 * The same variant in both directions, side by side (#5510, Q-RC18 A), where the file has the right-to-left set. The default
 * variant, holding a value where it can, so the words are there to read and to mark where typing goes on (Q-RC19 A). Every part that trades
 * places is switched on: hidden, it would be in the table and not on the drawing. A set with no variant in common has tables only.
 */
const rtlPair = (r: ReadSpec, { spec, members }: NonNullable<SheetRead['rtl']>, dflt: Record<string, string | undefined>, marksAt: (at: Record<string, string>) => RedlineMark[]): PairSide[] | undefined => {
  const W = RTL_WORDS, key = (c: Record<string, string | undefined>): string => JSON.stringify(Object.entries(c).sort());
  const state = r.axes.find((a) => a.kind === 'state'), filled = state && state.values.find((v) => /^filled$/i.test(v));
  const want = key({ ...dflt, ...(filled ? { [state.name]: filled } : {}) }), theirs = new Map((members ?? []).map((m) => [key(coordinate(m)), m]));
  // Its set may lack the default (a brand's own sizes, or a variant somebody deleted): then the first it shares.
  const both = r.variants.filter((v) => theirs.has(key(coordinate(v.name)))), at = both.find((v) => key(coordinate(v.name)) === want) ?? both[0];
  if (r.kind !== 'set' || !at) return undefined;
  const here = r.anatomy.filter((p) => at.parts.includes(p.part)), off = new Set(r.properties.filter((p) => p.type === 'BOOLEAN' && p.default === false).map((p) => p.name));
  const show = [...new Set(spec.moves.flatMap((m) => (m.how === 'order' ? here.filter((p) => m.ltr.includes(p.name) && (!m.part || p.part.startsWith(`${m.part}/`))) : []))
    .flatMap((p) => (p.shownBy ?? []).map((x) => x.property)).filter((x) => off.has(x)))];
  // A row's ends are named by the reading order, so the same number is at the other side.
  const marks = marksAt(coordinate(at.name)).flatMap((m): RedlineMark[] => (m.prop === 'paddingLeft' || m.prop === 'paddingRight' ? [{ ...m, label: `${m.prop === 'paddingLeft' ? W.start : W.end} ${m.label.replace(/^padding (left|right) /, '')}` }] : []));
  const value = spec.typing && here.find((p) => p.name === 'value' && p.kind === 'text');
  return [{ member: at.name, caption: W.ltr, marks, show }, {
    member: theirs.get(key(coordinate(at.name)))!, turned: true, caption: value ? W.marked : W.rtl, show, words: RTL_SAMPLES,
    marks: marks.map((m) => ({ ...m, prop: m.prop === 'paddingLeft' ? 'paddingRight' : 'paddingLeft' })),
    ...(value ? { typing: { path: value.path.map((s) => s.name), ...(spec.typing === 'ltr' ? { ltr: true as const } : {}), without: W.rtl } } : {}),
  }];
};

/** The right-to-left section's tables (#5510): what moves, what flips, and where typing goes on. Each only where there is any. */
const rtlTables = ({ moves, flips, typing }: NonNullable<SheetRead['rtl']>['spec'], partName: (part: string) => string, axisName: (axis: string) => string): SheetTable[] => {
  const W = RTL_WORDS, named = (part: string): string => partName(part || ROOT);
  const text = (name: string, ...cells: string[]): SheetTable['rows'][number] => ({ name, cells: cells.map((t) => ({ text: t })) });
  /** `, layout inline`, or `, leading icon true and trailing icon false, or leading icon false and trailing icon true`. */
  const only = (when?: RtlWhen): string => (when ? `, ${when.map((box) => Object.entries(box).map(([a, v]) => `${axisName(a)} ${v.join(', ').replace(/, (?=[^,]*$)/, ' or ')}`).join(' and ')).join(', or ')}` : '');
  // Parts beside each other that do the same are one row: `items / item1, item2, item3`.
  const beside = (m: RtlMove): string | null => (m.how === 'side' && m.part ? `${m.part.split('/').slice(0, -1).join('/')}|${m.ltr}|${JSON.stringify(m.when)}` : null);
  const rows = moves.flatMap((m, i): SheetTable['rows'] => {
    const of = named(m.part), key = beside(m);
    if (m.how === 'order') return [text(`${of}, ${W.order}${only(m.when)}`, m.ltr.join(', '), m.rtl.join(', '))];
    if (m.how === 'corner') return [text(`${of}${only(m.when)}`, ...W.corner)];
    if (m.how === 'swap') return [text(`${of}, ${m.what}${only(m.when)}`, ...W.swap)];
    const twins = key ? moves.filter((x) => beside(x) === key) : [m];
    return twins[0] === moves[i] ? [text([of, ...twins.slice(1).map((x) => x.part.split('/').pop()!)].join(', ') + only(m.when), W.starts[m.ltr], W.turned[m.ltr])] : [];
  });
  return [
    ...(rows.length ? [{ title: W.moves, head: [W.ltr, W.rtl], rows: [...rows, text(...W.rest)] }] : []),
    ...(flips.length ? [{ title: W.flips, head: [W.rtl], rows: flips.map((f) => text(named(f.part), W.flip[f.how])) }] : []),
    ...(typing ? [{ title: W.typing, head: [W.rtl, W.code], rows: W.after[typing].map(([at, where], i) => text(at, where, i ? W.same : W.attributes(typing))) }] : []),
  ];
};

/** The rule a definition gives a number, by part, property and the number: '' where it gives none. A number the file works
 *  out has no number in the definition to check against, so its rule is claimed only where the component matches. */
const ruleTable = (spec: ComponentSpec | null, matches: boolean): ((part: string, what: string, px: number | undefined) => string) => {
  const m = new Map<string, string>();
  for (const r of spec?.redlines ?? []) for (const p of r.parts) for (const [k, v] of Object.entries(p.values)) if ('rule' in v) m.set(`${p.part.split('/').slice(1).join('/') || ROOT}|${k}|${'px' in v ? v.px : ''}`, v.rule);
  return (part, what, px) => m.get(`${part}|${what}|${px}`) ?? (matches ? m.get(`${part}|${what}|`) : undefined) ?? '';
};
