/**
 * A COMPONENT'S SHEET, DRAWN (#4365 PR 3): the plan the panel made (`component-sheet-plan.ts`), as one frame built from the
 * shared Docs parts (`docs-parts.ts`), in the look approved on #4488. It decides nothing and adds no word: every one is the
 * plan's, but the hex under a swatch, which only the file can resolve.
 *
 * ANYWHERE. It's drawn clear of everything on the page that is open, in whichever file that is, and holds the component it
 * documents by key and id, never by place. So it stands in a specs file as it does in the library, and moving it, or the
 * component, breaks nothing.
 *
 * A SHEET ALREADY ON THE PAGE for the same component is replaced where it stands, once the new one is finished, and only if
 * nobody changed it (`printMatches`, the usage panel's own test). One somebody changed is left exactly as it is and named.
 *
 * WHAT SOMEBODY WROTE IS NEVER DRAWN OVER (Q4365.5 A). Each section people write holds one marked frame (`AUTHOR_KEY`), which
 * the sheet's own print leaves out, so writing there is not an edit of the sheet. A redraw MOVES each frame somebody has
 * written in to the new sheet as it is, and only then removes the old one. A frame with no place in the new sheet keeps its
 * whole sheet. From a sheet that stays because it was edited, the writing is copied, and the original isn't touched.
 *
 * A DRAW THAT FAILS LEAVES NOTHING: the sheet is taken back, and the old one was never touched. The parts stay, as any run
 * that builds them leaves them.
 */
import type { SheetCell, SheetPlan, SheetTable } from './component-sheet-model';
import { COLUMN_W, SECTION_W, SHEET_PAD, SHEET_W, ensureDocsParts, headerPart, kitOf, rowPart, sectionPart, stagePart, textPart, type DocsPartsApi, type DocsPartsPage, type Kit, type PartNode } from './docs-parts';
import { panelPrint, printMatches, type PNode, type PanelVariable } from './doc-panel';
import { placeClear } from './file-components';
import { facade } from './host-facade';
import { REDLINE, drawRedlines, hexFor, type SpecApi } from './spec-panel';

export const SHEET_NS = 'prism3';
/** On a sheet: the component it documents, what it was drawn from, and the sheet as drawn. */
export const SHEET_KEY = 'componentSheet';
export const SHEET_FROM = 'componentSheetFrom';
export const SHEET_PRINT = 'componentSheetPrint';
/** On a frame people write in: which section it is, and the frame as drawn. */
export const AUTHOR_KEY = 'componentSheetAuthor';
export const AUTHOR_PRINT = 'componentSheetAuthorPrint';

export interface SheetApi extends DocsPartsApi {
  getStyleByIdAsync?(id: string): Promise<unknown>;
}
export interface SheetResult { drawn: boolean; replaced: boolean; kept: number;
  /** Colors, styles and fonts of ours the file lacks, by name. */
  misses: string[];
  /** How many of THIS component's values or measurements could not be drawn: a count, because naming them would name its
   *  layers and variables, and a run's result can be copied into a report. */
  undrawn: number;
  /** Sections somebody wrote that this sheet carries on. */
  written: number; built: string[]; sheet?: PartNode }

type Tag = { id: string; name: string; key?: string };
const tagOf = (n: PNode): Tag | null => { try { return JSON.parse(n.getSharedPluginData?.(SHEET_NS, SHEET_KEY) || 'null') as Tag | null; } catch { return null; } };
/** One component from two files is one component: by its key where both have one, else by its id. */
const sameComponent = (a: Tag, b: Tag): boolean => (a.key && b.key ? a.key === b.key : a.id === b.id);

const authorOf = (n: PNode): string => n.getSharedPluginData?.(SHEET_NS, AUTHOR_KEY) ?? '';
/** A sheet without its author frames, as its print reads it. The proxy's target is a plain object, as `printView`'s is. */
const apartFromWriting = (n: PNode): PNode => new Proxy({}, { get: (_, k) => {
  if (k === 'children') return n.children?.filter((c) => !authorOf(c)).map((c) => (c.type === 'FRAME' ? apartFromWriting(c) : c));
  const v = Reflect.get(n, k, n) as unknown;
  return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(n) : v;
} }) as PNode;
/** The frames somebody has written in on one sheet. One with no print of its own is taken as written. */
const writingOn = async (sheet: PNode): Promise<{ id: string; frame: PNode }[]> => {
  const out: { id: string; frame: PNode }[] = [];
  const walk = async (n: PNode): Promise<void> => { for (const c of n.children ?? []) { const id = authorOf(c); if (!id) await walk(c); else if (!(await printMatches(c, c.getSharedPluginData?.(SHEET_NS, AUTHOR_PRINT) ?? ''))) out.push({ id, frame: c }); } };
  await walk(sheet);
  return out;
};
type SheetPage = DocsPartsPage & { readonly children: readonly unknown[] };
const sheetsOf = (page: SheetPage, of: Tag): PNode[] => (page.children as readonly PNode[]).filter((n) => { const t = n.removed ? null : tagOf(n); return !!t && sameComponent(t, of); });
/** The sections somebody has written in, on this page's sheets of one component. */
export const writtenFor = async (page: SheetPage, of: Tag): Promise<string[]> => [...new Set((await Promise.all(sheetsOf(page, of).map(writingOn))).flat().map((w) => w.id))];

const NAME_COL = 300;
const GAP = 16;
const plainPaint = (hex: string): unknown[] => {
  const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})(?: (\d+)%)?$/.exec(hex);
  if (!m) return [];
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255);
  return [{ type: 'SOLID', visible: true, opacity: m[4] ? Number(m[4]) / 100 : 1, blendMode: 'NORMAL', color: { r, g, b } }];
};

/** A name too long for its column, broken after a slash rather than in the middle of a word. */
export const breakName = (name: string, width: number): string => {
  const most = Math.max(8, Math.floor(width / 7.4));
  return name.split(' ').map((w) => {
    if (w.length <= most) return w;
    const lines = [''];
    for (const seg of w.split(/(?<=\/)/)) { if (lines[lines.length - 1] && (lines[lines.length - 1] + seg).length > most) lines.push(''); lines[lines.length - 1] += seg; }
    return lines.join('\n');
  }).join(' ');
};

/** `member`: the variant the measurements are drawn over, and `variable`: one by its id, a library's too. `pause` is offered
 *  after each row and before the measurements, when the host has laid the sheet out. */
export const drawSheet = async (host: SheetApi, page: SheetPage, parts: DocsPartsPage, plan: SheetPlan, on: {
  member: (name: string) => PartNode | undefined; variable: (id: string) => Promise<PanelVariable | null>; pause: () => Promise<void>;
}): Promise<SheetResult> => {
  const out: SheetResult = { drawn: false, replaced: false, kept: 0, misses: [], undrawn: 0, written: 0, built: [] };
  const miss = (m: string): void => { if (!out.misses.includes(m)) out.misses.push(m); };
  const theirs = new Set<string>(), undrawn = (m: string): void => { theirs.add(m); out.undrawn = theirs.size; };
  const got = await ensureDocsParts(host, parts, [headerPart, sectionPart, stagePart, rowPart, textPart]);
  out.built = got.built;
  // Every layer made from here is listed, so a draw that fails takes back the ones it had not placed yet too (#5821).
  const made: PartNode[] = [], add = <T extends object>(n: T): T => { made.push(n as unknown as PartNode); return n; };
  const api = facade(host, { createFrame: () => add(host.createFrame()), createText: () => add(host.createText()) });
  const k = await kitOf(api, page, miss);
  const earlier = sheetsOf(page, plan.component);
  /** Each section people write: the section it's in, and its frame as drawn, until somebody's takes its place. */
  const homes = new Map<string, { into: PartNode; fresh: PartNode; filled: boolean }>();

  const sheet = k.frame(`${plan.title} specs`, 'VERTICAL') as PartNode;
  try {
    page.appendChild(sheet);
    k.wide(sheet, SHEET_W);
    sheet.fills = plainPaint('#FFFFFF');
    k.paint(sheet, 'page');

    /** An instance of a part, its words set by layer name. A property the part no longer has is named, never thrown. */
    const place = (of: PartNode | undefined, into: PartNode, set: Record<string, string>): PartNode | undefined => {
      const i = of?.createInstance?.();
      if (!i) return undefined;
      add(i);
      into.appendChild?.(i);
      const own = (i as { componentProperties?: Record<string, unknown> }).componentProperties ?? {}, props: Record<string, string> = {};
      for (const [name, text] of Object.entries(set)) { const key = Object.keys(own).find((x) => x.replace(/#[^#]*$/, '') === name); if (key) props[key] = text; else miss(`${of!.name} has no ${name}`); }
      (i as { setProperties?(p: Record<string, string>): void }).setProperties?.(props);
      return i;
    };
    const header = place(got.parts.header, sheet, { Path: plan.path, Here: plan.title, Brand: plan.path.includes(' / ') ? plan.path.split(' / ')[0] : ' ', Title: plan.title, Description: plan.lede });
    // One sheet, so no tabs: a header part that is an instance can hide its row and not lose it.
    const tabs = header?.findAll?.((n) => n.name === 'Tabs')[0];
    if (tabs) tabs.visible = false;

    const body = k.frame('Body', 'HORIZONTAL', { itemSpacing: SHEET_PAD, padding: { t: SHEET_PAD, r: SHEET_PAD, b: SHEET_PAD, l: SHEET_PAD } });
    const column = k.frame('Notes', 'VERTICAL', { itemSpacing: 40 }), main = k.frame('Sections', 'VERTICAL', { itemSpacing: SHEET_PAD });
    body.appendChild?.(column); body.appendChild?.(main);
    sheet.appendChild?.(body);
    k.wide(body, SHEET_W); k.wide(column, COLUMN_W); k.wide(main, SECTION_W);
    for (const c of plan.column) place(got.parts.text, column, { Title: c.title, Description: c.text });

    const plainRow = got.parts.row?.children?.find((v) => v.name === 'Type=plain');
    const staged: Parameters<typeof drawRedlines>[2] = [];
    for (const s of plan.sections) {
      const sec = k.frame(s.title, 'VERTICAL');
      main.appendChild?.(sec);
      k.wide(sec, SECTION_W);
      place(got.parts.section, sec, { Title: s.title, Description: s.line });
      if (s.example) {
        const m = on.member(s.example.member), stage = got.parts.stage?.children?.find((v) => v.name === 'Surface=default')?.createInstance?.();
        const ground = (stage as { detachInstance?(): PartNode } | undefined)?.detachInstance?.();
        if (ground) sec.appendChild?.(ground);
        const copy = m?.createInstance?.();
        for (const x of [ground, copy]) if (x) add(x);
        if (ground && copy) { ground.appendChild?.(copy); staged.push({ spec: copy as unknown as PNode, stage: ground as unknown as PNode, marks: s.example.marks }); }
        else undrawn('copy');
      }
      if (s.author) {
        const f = k.ruled(k.frame(`Write here: ${s.title}`, 'VERTICAL', { itemSpacing: 12, padding: { t: 24, r: 0, b: 24, l: 0 } }));
        sec.appendChild?.(f);
        k.wide(f, SECTION_W);
        const x = await k.text('Text', s.author.mark, 'body', 'quiet');
        f.appendChild?.(x);
        k.wide(x, SECTION_W);
        homes.set(s.author.id, { into: sec, fresh: f, filled: false });
      }
      for (const t of s.tables) await table(t, sec);
    }

    async function table(t: SheetTable, into: PartNode): Promise<void> {
      if (t.title) {
        const h = await k.text('Table title', t.title, 'section', 'ink'), pad = k.frame('Title', 'VERTICAL', { padding: { t: 32, r: 0, b: 8, l: 0 } }, [h]);
        into.appendChild?.(pad);
        k.wide(pad, SECTION_W); k.wide(h, SECTION_W);
      }
      const n = Math.max(1, t.head.length), w = (SECTION_W - NAME_COL - GAP * n) / n;
      if (t.head.length) await line('Head', [{ text: '' }, ...t.head.map((text) => ({ text }))], w, into, true);
      for (const r of t.rows) {
        const only = r.cells[0];
        // A name and one value is the shared row, one instance; a table's row is built, because no part has its columns.
        if (!t.head.length && plainRow && !only.paint) place(plainRow, into, { Name: r.name, 'Value 1': only.note ? `${only.text}\n${only.note}` : only.text });
        else await line(r.name, [{ text: r.name }, ...r.cells], w, into);
        await on.pause();
      }
    }
    async function line(name: string, cells: SheetCell[], w: number, into: PartNode, head = false): Promise<void> {
      const row = k.frame(name, 'HORIZONTAL', { itemSpacing: GAP, padding: { t: 12, r: 0, b: 12, l: 0 } });
      into.appendChild?.(row);
      k.wide(row, SECTION_W);
      k.ruled(row);
      for (const [i, c] of cells.entries()) {
        const width = i ? w : NAME_COL, cell = k.frame(i ? 'Value' : 'Name', 'HORIZONTAL', { itemSpacing: 10 });
        row.appendChild?.(cell);
        k.wide(cell, width);
        const variable = c.paint && 'var' in c.paint ? await on.variable(c.paint.var) : null;
        const sw = c.paint ? await swatch(c.paint, variable, cell) : undefined, room = width - (sw ? 38 : 0);
        const text = k.frame('Words', 'VERTICAL', { itemSpacing: 2 });
        cell.appendChild?.(text);
        k.wide(text, room);
        const note = c.note ?? (variable && sw ? hexFor(variable, sw as unknown as PNode) : undefined);
        if (c.paint && 'var' in c.paint && !note) undrawn(c.text);
        for (const [words, face, ink] of [[c.text, head ? 'note' : 'small', head || !i ? 'quiet' : 'ink'], [note, 'note', 'quiet']] as const) {
          if (!words) continue;
          const x = await k.text(face === 'note' ? 'Note' : 'Text', breakName(words, room), face, ink);
          text.appendChild?.(x);
          k.wide(x, room);
        }
      }
    }
    /** A 28px square of the color itself: bound to its variable or style, so it repaints with the file, or the raw color. */
    async function swatch(p: NonNullable<SheetCell['paint']>, variable: PanelVariable | null, into: PartNode): Promise<PartNode | undefined> {
      if ('var' in p && !variable) return undefined;
      const f = k.frame('Swatch');
      into.appendChild?.(f);
      f.resize?.(28, 28);
      f.cornerRadius = 4;
      k.paint(f, 'line', 'strokes');
      f.strokeWeight = 1; f.strokeAlign = 'INSIDE';
      if ('hex' in p) f.fills = plainPaint(p.hex);
      else if ('var' in p) {
        f.fills = api.variables ? [api.variables.setBoundVariableForPaint(plainPaint('#000000')[0] as never, 'color', variable as never)] : [];
        // Figma puts a newly bound paint back to 100%, so the layer's own opacity goes on in a second write.
        if (p.opacity !== undefined) f.fills = (f.fills as object[]).map((x) => ({ ...x, opacity: p.opacity }));
      }
      else try { await (f as { setFillStyleIdAsync?(id: string): Promise<void> }).setFillStyleIdAsync?.(p.style); } catch { undrawn(p.style); }
      return f;
    }

    // THE MEASUREMENTS, once the host has laid the sheet out: today's redlines, over a real copy (`spec-panel.ts`).
    await on.pause();
    const face = { family: 'Inter', style: 'Regular' };
    let loaded = true;
    try { await api.loadFontAsync(face); } catch { loaded = false; }
    await drawRedlines(api as unknown as SpecApi, sheet as unknown as PNode, staged, [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { ...REDLINE } }], loaded ? face : undefined, { misses: { push: (...m: string[]) => { m.forEach(undrawn); return 0; } } as unknown as string[] });
  } catch (e) {
    for (const n of made as unknown as PNode[]) try { if (!n.removed) n.remove?.(); } catch { /* gone with the layer that held it */ }
    throw e;
  }

  // THE EARLIER SHEET, only now that this one stands.
  const n = sheet as unknown as PNode;
  let at: { x: number; y: number } | null = null;
  for (const [id, h] of homes) { const f = h.fresh as unknown as PNode; f.setSharedPluginData?.(SHEET_NS, AUTHOR_KEY, id); f.setSharedPluginData?.(SHEET_NS, AUTHOR_PRINT, await panelPrint(f)); }
  const settle = (id: string, frame: PNode): void => {
    const h = homes.get(id)!;
    h.into.appendChild?.(frame as unknown as PartNode);
    if (!h.filled) { (h.fresh as unknown as PNode).remove?.(); h.filled = true; out.written++; }
  };
  const stay: { id: string; frame: PNode }[] = [];
  for (const e of earlier) {
    const theirs = await writingOn(e);
    if (theirs.every((t) => homes.has(t.id)) && await printMatches(apartFromWriting(e), e.getSharedPluginData?.(SHEET_NS, SHEET_PRINT) ?? '')) {
      for (const t of theirs) settle(t.id, t.frame);
      at ??= { x: e.x ?? 0, y: e.y ?? 0 }; e.remove?.(); out.replaced = true;
    } else { out.kept++; stay.push(...theirs); }
  }
  // Copied from a sheet that stays, and only where nothing written has the place already: a copy at each redraw would pile up.
  const open = new Set([...homes].filter(([, h]) => !h.filled).map(([id]) => id));
  for (const t of stay) if (open.has(t.id)) { const c = (t.frame as unknown as { clone?(): PNode }).clone?.(); if (c) settle(t.id, c); }
  if (at) { n.x = at.x; n.y = at.y; } else placeClear(page, [sheet]);
  n.setSharedPluginData?.(SHEET_NS, SHEET_KEY, JSON.stringify(plan.component));
  n.setSharedPluginData?.(SHEET_NS, SHEET_FROM, plan.print);
  n.setSharedPluginData?.(SHEET_NS, SHEET_PRINT, await panelPrint(apartFromWriting(n)));
  return { ...out, drawn: true, sheet };
};
