/**
 * THE STYLE GUIDE SHEETS (#4488, owner decision 2026-12-22): a 2200px sheet drawn from the shared Docs parts
 * (`docs-parts.ts`), in place of a page of side-by-side tables. Color, Interactive color and Inverse color are the first three. A sheet is
 * the group its tables sit in (`style-guide-groups.ts`), and each table is one SECTION of it, so choosing tables, stopping
 * a run, and telling a designer's edit from Prism3's own drawing all work as they did.
 *
 *   sheet (Style guide — Color) ── header, body ── column (the narrow text), sections ── section (Style guide — Text) ── block
 *
 * WHAT A ROW COSTS (#5189, the drawing's own risk): one instance, one append, one name, one `setProperties` for its seven
 * words, and one paint per swatch, two more where a role is measured on another ground. Where its marks are and what its
 * properties are called is read off the part once, not off each row, and the words go in last, so nothing is read back after
 * them. `spent` says where the time went. No grid, and no layer sized by its contents while it fills: a block is hidden and has no layout until its last row is in, so the sheet lays out once per section.
 *
 * WORDS PRISM3 WROTE, AND ONLY THOSE, ARE REFRESHED (`write`): each instance keeps what was last written into it, and a
 * word that no longer reads so is a designer's and stays.
 *
 * The words here are DRAFT.
 */
import { formatRatio } from '@prism3/engine';
import { COLUMN_W, SECTION_W, SHEET_PAD, SHEET_W, TAB_SLOTS, type DocsPartsResult, type RowType } from './docs-parts';
import { readRecord, writeRecord } from './file-record';
import type { SgContrast, SgMode, SgNode, SgRow, SgTable } from './style-guide';

/** On a sheet and on each section: this look, which tells one from a table of the look before it. */
export const LOOK_KEY = 'prism3-style-guide-look';
/** On an instance Prism3 writes words into: what it last wrote, by property. */
const WORDS_KEY = 'prism3-style-guide-words';
/** On a section's block: which of its table's groups it draws ('' for a table with one). */
const BLOCK_KEY = 'prism3-style-guide-block';
export const isSheetLook = (n: SgNode): boolean => !!readRecord(n, LOOK_KEY);

/** The gap between two sheets side by side, and between sections. */
export const SHEET_GAP = 200;
const SECTION_GAP = 80;
/** Rows between two yields to the host: about half a second at the rate measured for a table's cells. */
const ROWS_PER_YIELD = 8;

/** Each sheet by its group's id, in the order they sit side by side: its header's first sentence. */
export const SHEETS: Readonly<Record<string, string>> = {
  'semantic-colors': 'The color roles that surfaces, text, icons and borders use.',
  'interactive-colors': 'The colors of anything people click or tap, at rest and in each state.',
  'inverse-colors': 'The color roles for a dark area on a light page, or a light one on a dark page.',
};
export const isSheet = (t: { readonly group?: string | null }): boolean => !!t.group && t.group in SHEETS;
const COLUMN: readonly (readonly [string, string])[] = [
  ['How to read it', 'The swatch shows how the color is used: Aa for text, a diamond for icons, an outline for borders, and a filled swatch for the rest. Aa, diamonds and outlines sit on the background their contrast is measured against.'],
  ['Names', 'The full path is in each section’s first line. Rows show the end of it.'],
];
const titled = (m: SgMode): string => m.name.charAt(0).toUpperCase() + m.name.slice(1);
/** The narrow column's texts. `shown` is the modes a sheet draws where the file has more, else null. */
const columnOf = (shown: readonly SgMode[] | null): readonly (readonly [string, string])[] =>
  [...COLUMN, ...(shown ? [['Other modes', `This sheet shows ${shown.map(titled).join(' and ')}. A color’s values in every other mode are on its variable.`] as const] : [])];
const wordsIn = (n: SgNode): Record<string, unknown> => Object.fromEntries(Object.entries(n.componentProperties ?? {}).map(([k, p]) => [k.split('#')[0], p.value]));
/** What Prism3 last wrote into an instance; empty where it wrote nothing, or what it kept can't be read. */
const wroteIn = (n: SgNode): Record<string, string> => { try { return JSON.parse(readRecord(n, WORDS_KEY) || '{}') as Record<string, string>; } catch { return {}; } };
/** Whether every word Prism3 wrote into `n` still reads so. */
export const asWritten = (n: SgNode): boolean => { const now = wordsIn(n); return Object.entries(wroteIn(n)).every(([k, v]) => now[k] === v); };

/** The two modes a sheet shows (#4488, Q4488.4 A): Light and Dark by name, one alone where the file has one, and a file that
 *  names neither its first two. */
export const sheetModes = (modes: readonly SgMode[]): readonly SgMode[] => {
  const named = ['light', 'dark'].flatMap((n) => modes.filter((m) => m.name.toLowerCase() === n).slice(0, 1));
  return named.length ? named : modes.slice(0, 2);
};
/** The end of a primitive's path: the palette and its step. */
export const stepOf = (name: string): string => { const at = name.lastIndexOf('/palette/'); return at >= 0 ? name.slice(at + 9) : name.split('/').slice(-2).join('/'); };
/** A swatch's contrast line. `ruled` is false where the file has no saved brand, or a mode the brand doesn't contract. */
export const contrastLine = (c: SgContrast | null, ruled: boolean): string => (c ? `${formatRatio(c.ratio)}, ${c.pass ? 'needs' : 'below'} ${c.min}` : ruled ? 'No contrast rule' : '—');

interface Block { key: string; title: string; line: string; rows: { name: string; row: SgRow }[] }
/** A table's blocks: itself, or, for a table whose every token has a group of its own, one per group (Interactive's Primary,
 *  Neutral and Destructive). */
const blocksOf = (t: SgTable): Block[] => {
  const roles = (n: number): string => `${n} ${n === 1 ? 'role' : 'roles'}`;
  if (!t.path?.endsWith('/interactive')) return [{ key: '', title: t.title, line: `${t.path}/… · ${roles(t.rows.length)}`, rows: t.rows.map((row) => ({ name: row.token, row })) }];
  const by = new Map<string, Block['rows']>();
  for (const row of t.rows) {
    const [g, ...rest] = row.token.split('/'), k = rest.length ? g : '';
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push({ name: k ? rest.join('/') : g, row });
  }
  return [...by].map(([g, rows]) => ({ key: g, title: g ? `${t.title}, ${g}` : t.title, line: `${t.path}/${g ? `${g}/` : ''}… · ${roles(rows.length)}`, rows }));
};

export interface SheetHost {
  createFrame(): SgNode;
  /** Note an instance as this table's, so one Figma refuses partway takes it back (#5940). */
  made(n: SgNode): SgNode;
  /** What this table has made so far is whole, and stays whatever is refused next. */
  whole(): void;
  parts: DocsPartsResult['parts'];
  /** Load a layer's font; false, with the miss named, where the host won't. */
  ensureFont(f: unknown): Promise<boolean>;
  /** A paint bound to the variable; undefined where the file has none by that id. */
  paint(variableId: string): unknown;
  /** The variable a mark stands on, or null for the page's own color. */
  groundOf(row: SgRow, i: number): string | null;
  /** The sheet's own fill. */
  page: unknown[];
  record(n: SgNode, part: string): void;
  part(n: SgNode): string;
  yieldTo(): Promise<void>;
  miss(m: string): void;
  /** Milliseconds by step, for the console's line: `rows` to make them, `paint`, `words`, `wait` for Figma. */
  spent: Record<string, number>;
  /** A color with nothing to paint it on. */
  unbound(member: string): void;
}

export const sheetWriter = (h: SheetHost) => {
  const kids = (n: SgNode): SgNode[] => (n.children ?? []) as SgNode[];
  const lay = (f: SgNode, dir: 'HORIZONTAL' | 'VERTICAL', gap: number, width: number): void => {
    f.layoutMode = dir;
    f.itemSpacing = gap;
    f.layoutSizingHorizontal = 'FIXED';
    f.resize?.(width, 1);
    f.layoutSizingVertical = 'HUG';
  };
  const frame = (name: string, part: string): SgNode => { const f = h.createFrame(); f.name = name; f.fills = []; h.record(f, part); return f; };
  /** Fonts are read off the component once: every instance of it is set in the same. */
  const ready = new Map<unknown, Promise<boolean>>();
  const fontsOf = (main: SgNode): Promise<boolean> => {
    if (!ready.has(main)) ready.set(main, Promise.all(((main.findAll?.((n) => n.type === 'TEXT') ?? []) as SgNode[]).map((n) => h.ensureFont(n.fontName))).then((r) => r.every(Boolean)));
    return ready.get(main)!;
  };
  const timed = <T>(step: string, f: () => T): T => { const at = Date.now(), r = f(); h.spent[step] = (h.spent[step] ?? 0) + Date.now() - at; return r; };
  /** A fresh instance's words, in one call. `keys`: its properties' names, where they are known. */
  const fill = (inst: SgNode, words: Record<string, string | boolean>, keys = Object.keys(inst.componentProperties ?? {})): void => {
    const props: Record<string, string | boolean> = {};
    for (const [name, v] of Object.entries(words)) {
      const k = keys.find((x) => x === name || x.startsWith(`${name}#`));
      if (k) props[k] = v; else h.miss(`${String(inst.name)} has no ${name} property`);
    }
    inst.setProperties?.(props);
  };
  /** Words written into an instance that stays from run to run: only those that still read as Prism3 last wrote them. */
  const write = (inst: SgNode, words: Record<string, string>): void => {
    const was = wroteIn(inst), now = wordsIn(inst);
    const ours = Object.entries(words).filter(([k]) => !(k in was) || now[k] === was[k]), due = ours.filter(([k, v]) => now[k] !== v);
    if (due.length) fill(inst, Object.fromEntries(due));
    if (ours.some(([k, v]) => was[k] !== v)) writeRecord(inst, WORDS_KEY, JSON.stringify({ ...was, ...Object.fromEntries(ours) }));
  };
  const instance = async (part: 'header' | 'section' | 'text', kind: string): Promise<SgNode | null> => {
    const main = h.parts[part] as SgNode | undefined;
    if (!main?.createInstance || !await fontsOf(main)) return null;
    const i = h.made(main.createInstance() as SgNode);
    h.record(i, kind);
    return i;
  };

  /** The narrow column's texts: Prism3's refreshed, each found by the title it was given, and one the column never had added.
   *  The column records which it had, so a text a designer deleted stays deleted. */
  const texts = async (column: SgNode, shown: readonly SgMode[] | null): Promise<void> => {
    const had = readRecord(column, WORDS_KEY).split('|');
    for (const [Title, Description] of columnOf(shown)) {
      const mine = kids(column).filter((t) => wroteIn(t).Title === Title), t = mine.length || had.includes(Title) ? null : await instance('text', 'text');
      for (const k of t ? [t] : mine) write(k, { Title, Description });
      if (t) { column.appendChild?.(t); had.push(Title); writeRecord(column, WORDS_KEY, had.join('|')); }
    }
  };

  /** A new sheet's layers: the header, the narrow column and the empty sections. The caller names, marks and places it. */
  const build = async (shown: readonly SgMode[] | null): Promise<{ frame: SgNode; sections: SgNode }> => {
    const f = h.createFrame();
    f.fills = h.page;
    f.clipsContent = false;
    lay(f, 'VERTICAL', 0, SHEET_W);
    const header = await instance('header', 'group-header');
    if (header) f.appendChild?.(header);
    const body = frame('Body', 'body'), column = frame('Text', 'column'), sections = frame('Sections', 'guides');
    f.appendChild?.(body);
    for (const c of [column, sections]) body.appendChild?.(c);
    lay(column, 'VERTICAL', 48, COLUMN_W);
    lay(sections, 'VERTICAL', SECTION_GAP, SECTION_W);
    body.paddingTop = SHEET_PAD; body.paddingRight = SHEET_PAD; body.paddingBottom = SHEET_PAD; body.paddingLeft = SHEET_PAD;
    lay(body, 'HORIZONTAL', SHEET_PAD, SHEET_W);
    await texts(column, shown);
    return { frame: f, sections };
  };

  /** The header's words, and a tab for each sheet beside this one, its own marked; and the narrow column's texts. */
  const head = async (sheet: SgNode, title: string, id: string, brand: string, tabs: readonly string[], shown: readonly SgMode[] | null): Promise<void> => {
    const column = kids(sheet).flatMap(kids).find((n) => h.part(n) === 'column');
    if (column) await texts(column, shown);
    const header = kids(sheet).find((n) => h.part(n) === 'group-header');
    if (!header) return;
    const names = tabs.slice(0, TAB_SLOTS);
    write(header, { Path: `${brand ? `${brand} / ` : ''}Style guides /`, Here: title, Brand: brand, Title: title, Description: `${SHEETS[id]} Each swatch is bound to its variable, so a new brand repaints it.`, ...Object.fromEntries(names.map((t, i) => [`Tab ${i + 1} name`, t])) });
    const find = (name: string): SgNode | null => header.findOne?.((n) => n.name === name) as SgNode | null;
    for (let i = 0; i < TAB_SLOTS; i++) {
      const tab = find(`Tab ${i + 1}`), here = names[i] === title;
      if (!tab) continue;
      if (tab.visible !== (i < names.length)) tab.visible = i < names.length;
      for (const n of i < names.length ? kids(tab) : []) if (n.type === 'TEXT') n.fills = find(here ? 'Here' : 'Path')?.fills; else if (n.visible !== here) n.visible = here;
    }
  };

  /** Draw a table's blocks into its section, in place of the ones there. Each new block is filled hidden, and the old ones
   *  go only once every new one is done, so a draw that fails leaves the old rows. */
  const section = async (wrap: SgNode, t: SgTable): Promise<void> => {
    // A block marked `filling` is one an earlier run was stopped in.
    for (const k of kids(wrap)) if (h.part(k) === 'filling') k.remove?.();
    const old = kids(wrap).filter((k) => h.part(k) === 'table');
    const main = h.parts.row as SgNode | undefined;
    let names: string[] | undefined;
    const variants = new Map(kids(main ?? {}).map((m) => [String(m.name), m]));
    /** Where each mark is in a row of this type, as the places to go down through: found in the part once. */
    const marksAt = new Map<RowType, number[][]>();
    const placesOf = (type: RowType, v: SgNode): number[][] => {
      if (!marksAt.has(type)) {
        const out: number[][] = [], walk = (n: SgNode, at: number[]): void => { for (const [i, k] of kids(n).entries()) { if (k.name === 'Mark') out.push([...at, i]); walk(k, [...at, i]); } };
        walk(v, []);
        marksAt.set(type, out);
      }
      return marksAt.get(type)!;
    };
    if (!main || !await fontsOf(main)) throw new Error('the row part has no font this Figma can load');
    const planned = blocksOf(t), blocks: SgNode[] = [], moved: { heading: SgNode; from: SgNode; b: number }[] = [];
    const titles = (b: number): Record<string, string> => ({ Title: planned[b].title, Description: planned[b].line });
    let n = 0, swapped = false;
    try {
      for (const block of planned) {
        const f = frame(block.title, 'filling');
        writeRecord(f, BLOCK_KEY, block.key);
        f.visible = false;
        f.clipsContent = false;
        wrap.appendChild?.(f);
        blocks.push(f);
        const place = (type: RowType, words: Record<string, string>, name?: string, paint?: (marks: (SgNode | undefined)[]) => void): void => {
          const v = variants.get(`Type=${type}`);
          if (!v?.createInstance) { h.miss(`${String(main.name)} has no Type=${type} variant`); return; }
          const inst = timed('rows', () => { const i = h.made(v.createInstance!() as SgNode); f.appendChild?.(i); if (name) i.name = name; return i; });
          if (paint) timed('paint', () => paint(placesOf(type, v).map((at) => at.reduce<SgNode | undefined>((n, i) => (n ? kids(n)[i] : n), inst))));
          timed('words', () => fill(inst, t.modes.length < 2 ? { ...words, Second: false } : words, names ??= Object.keys(inst.componentProperties ?? {})));
        };
        place('head', { Name: '', 'Value 1': titled(t.modes[0]), 'Value 2': t.modes[1] ? titled(t.modes[1]) : '' });
        for (const { name, row } of block.rows) {
          const type: RowType = row.display === 'text' || row.display === 'icon' || row.display === 'border' ? row.display : 'fill';
          place(type, { Name: name, ...Object.fromEntries(row.cells.flatMap((c, i) => [[`Value ${i + 1}`, c.value], [`From ${i + 1}`, c.from ?? ''], [`Note ${i + 1}`, c.note ?? '']])) }, row.name, (marks) => {
            const paint = h.paint(row.variableId);
            for (const i of row.cells.keys()) {
              const mark = marks[i];
              if (!mark || !paint) { h.unbound(`Type=${type}`); continue; }
              if (type === 'border') mark.strokes = [paint]; else mark.fills = [paint];
              const on = row.display === 'default' ? null : h.groundOf(row, i), ground = on ? h.paint(on) : undefined;
              if (ground && mark.parent) mark.parent.fills = [ground];
            }
          });
          if (++n % ROWS_PER_YIELD === 0) { const at = Date.now(); await h.yieldTo(); h.spent.wait = (h.spent.wait ?? 0) + Date.now() - at; }
        }
      }
      for (const [b, f] of blocks.entries()) {
        // The heading stays from run to run, so its words can tell a designer's: it moves over once every row is in, to the
        // block of the same group, wherever that now stands.
        const headingOf = (o: SgNode): SgNode | undefined => kids(o).find((k) => h.part(k) === 'header');
        const from = old.find((o) => readRecord(o, BLOCK_KEY) === planned[b].key && headingOf(o)), was = from && headingOf(from);
        const heading = was ?? await instance('section', 'header');
        if (heading && !was) write(heading, titles(b));
        if (heading) { f.insertChild?.(0, heading); if (was) moved.push({ heading, from: from!, b }); }
        lay(f, 'VERTICAL', 0, SECTION_W);
      }
      for (const f of blocks) { f.visible = true; h.record(f, 'table'); }
      // THE SWAP: the new rows are whole and showing, so the old ones go. Once one has, the new ones are the section.
      for (const f of old) { f.remove?.(); swapped = true; h.whole(); }
      h.whole();
    } catch (e) {
      if (swapped) throw e;
      // Refused: the rows that were there get their headings back, and are all that is left.
      for (const { heading, from } of moved) try { from.insertChild?.(0, heading); } catch { /* the host's own refusal is the one reported */ }
      for (const f of blocks) try { f.remove?.(); } catch { /* as above */ }
      throw e;
    }
    for (const { heading, b } of moved) write(heading, titles(b));
  };
  /** A section's own frame, empty. */
  const wrapOf = (): SgNode => { const f = h.createFrame(); f.fills = []; f.clipsContent = false; lay(f, 'VERTICAL', SECTION_GAP, SECTION_W); return f; };
  return { build, head, section, wrapOf };
};
