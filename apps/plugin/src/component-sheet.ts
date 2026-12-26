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
 * SOMEBODY CAN WORK ON THE SHEET WHILE IT IS DRAWN, since a draw hands the thread back. So a frame to write in is marked and
 * printed as soon as it's made, and each piece is printed when it's finished and read again at the end (`changed`). Where
 * anything differs, the sheet gets no print of its own, so the next draw reads it as edited and keeps it.
 *
 * A DRAW THAT FAILS LEAVES NOTHING OF ITS OWN: the sheet is taken back, and the old one was never touched. Two things stay.
 * A sheet somebody has already changed or moved, and the failure says so. And any layer somebody took out of the sheet, with
 * all it holds, whether the sheet is still there or not (`put`): it is theirs. The parts stay, as any run leaves them.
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
export interface SheetResult { drawn: boolean; /** How many earlier sheets this one took the place of. */ replaced: number; kept: number;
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
const apartFromWriting = (n: PNode): PNode => withChildren(n, () => n.children?.filter((c) => !authorOf(c)).map((c) => (c.type === 'FRAME' ? apartFromWriting(c) : c)));
/** A layer read as holding `kids` and nothing else. */
const withChildren = (n: PNode, kids: () => readonly PNode[] | undefined): PNode => new Proxy({}, { get: (_, k) => {
  if (k === 'children') return kids();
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
/** The gray `file-components.ts` draws a section's edge with. */
const PLAIN_LINE = '#DCDBDB';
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
 *  after each row and before the measurements, when the host has laid the sheet out. `left` is told, before the failure is
 *  thrown, where a failed draw leaves a sheet somebody changed. */
export const drawSheet = async (host: SheetApi, page: SheetPage, parts: DocsPartsPage, plan: SheetPlan, on: {
  member: (name: string) => PartNode | undefined; variable: (id: string) => Promise<PanelVariable | null>; pause: () => Promise<void>; left?: () => void;
}): Promise<SheetResult> => {
  const out: SheetResult = { drawn: false, replaced: 0, kept: 0, misses: [], undrawn: 0, written: 0, built: [] };
  const miss = (m: string): void => { if (!out.misses.includes(m)) out.misses.push(m); };
  const theirs = new Set<string>(), undrawn = (m: string): void => { theirs.add(m); out.undrawn = theirs.size; };
  const got = await ensureDocsParts(host, parts, [headerPart, sectionPart, stagePart, rowPart, textPart]);
  out.built = got.built;
  // Every layer made from here is listed, so a draw that fails takes back the ones it had not placed yet too (#5821).
  const made: PartNode[] = [], add = <T extends object>(n: T): T => { made.push(n as unknown as PartNode); return n; };
  // And each one put in the sheet, by id. One of these that is no longer in it was taken out by somebody, so it's theirs.
  const placed = new Set<string>(), put = (into: { appendChild?(c: PartNode): void }, x: PartNode): void => { into.appendChild?.(x); placed.add(String(x.id)); };
  const api = facade(host, { createFrame: () => add(host.createFrame()), createText: () => add(host.createText()) });
  const k = await kitOf(api, page, miss);
  const earlier = sheetsOf(page, plan.component);
  /** Each section people write: the section it's in, and its frame as drawn, until somebody's takes its place. */
  const homes = new Map<string, { into: PartNode; fresh: PartNode; filled: boolean }>();

  const sheet = k.frame(`${plan.title} specs`, 'VERTICAL') as PartNode, n = sheet as unknown as PNode;
  /** Each finished piece as it was printed, and what each holder should hold, in order. A holder's print leaves its layers out. */
  const pieces: { of: PNode; view: PNode; print: string }[] = [], holds = new Map<PNode, string[]>();
  const within = (x: PNode | null | undefined): boolean => !!x && (String(x.id) === String(n.id) || within(x.parent as PNode | null));
  const listed = (x: PNode): void => { holds.get(x.parent as PNode)?.push(String(x.id)); };
  const seal = async (x: PartNode | undefined, holder = false): Promise<void> => {
    if (!x) return;
    const of = x as unknown as PNode, view = holder ? withChildren(of, () => []) : of;
    listed(of);
    if (holder) holds.set(of, []);
    pieces.push({ of, view, print: await panelPrint(view) });
  };
  /** Whether anybody has changed what is drawn so far. A layer of ours that isn't finished yet is not a change. */
  const changed = async (): Promise<boolean> => {
    for (const { of, view, print } of pieces) if (of.removed || (await panelPrint(view)) !== print) return true;
    const ids = new Set((made as unknown as PNode[]).filter((x) => !x.removed).map((x) => String(x.id)));
    // A layer that isn't ours, however deep, and in a piece that isn't finished too. A stage's own layers come from its part.
    const stages = new Set(staged.map((s) => String(s.stage?.id)));
    const foreign = (x: PNode): boolean => (x.children ?? []).some((c) => !ids.has(String(c.id)) || (c.type === 'FRAME' && !authorOf(c) && !stages.has(String(c.id)) && foreign(c)));
    if (foreign(n)) return true;
    for (const [h, want] of holds) if ((h.children ?? []).map((c) => String(c.id)).filter((id) => want.includes(id) || !ids.has(id)).join() !== want.join()) return true;
    return false;
  };
  const staged: Parameters<typeof drawRedlines>[2] = [];
  /** Whether somebody has written in a frame drawn here. */
  const writtenIn = async (f: PartNode): Promise<boolean> => { const p = f as unknown as PNode; return !p.removed && !(await printMatches(p, p.getSharedPluginData?.(SHEET_NS, AUTHOR_PRINT) ?? '')); };
  let start = { x: 0, y: 0 }, touched: boolean | null = null;
  const onPage = (x: PNode): boolean => !x.removed && String((x.parent as PNode | null)?.id) === String((page as unknown as PNode).id);
  /** Whether somebody has put the sheet somewhere else: on this page, on another, or in a group. */
  const moved = (): boolean => n.x !== start.x || n.y !== start.y || !onPage(n);
  try {
    put(page as { appendChild(c: PartNode): void }, sheet);
    start = { x: n.x ?? 0, y: n.y ?? 0 };
    // Known as this component's from the start: with no print yet, a sheet left half drawn is kept, and its writing carried on.
    n.setSharedPluginData?.(SHEET_NS, SHEET_KEY, JSON.stringify(plan.component));
    k.wide(sheet, SHEET_W);
    sheet.fills = plainPaint('#FFFFFF');
    k.paint(sheet, 'page');
    await seal(sheet, true);

    /** An instance of a part, its words set by layer name. A property the part no longer has is named, never thrown. */
    const place = (of: PartNode | undefined, into: PartNode, set: Record<string, string>): PartNode | undefined => {
      const i = of?.createInstance?.();
      if (!i) return undefined;
      add(i);
      put(into, i);
      const own = (i as { componentProperties?: Record<string, unknown> }).componentProperties ?? {}, props: Record<string, string> = {};
      for (const [name, text] of Object.entries(set)) { const key = Object.keys(own).find((x) => x.replace(/#[^#]*$/, '') === name); if (key) props[key] = text; else miss(`${of!.name} has no ${name}`); }
      (i as { setProperties?(p: Record<string, string>): void }).setProperties?.(props);
      return i;
    };
    const header = place(got.parts.header, sheet, { Path: plan.path, Here: plan.title, Brand: plan.path.includes(' / ') ? plan.path.split(' / ')[0] : ' ', Title: plan.title, Description: plan.lede });
    // One sheet, so no tabs: a header part that is an instance can hide its row and not lose it.
    const tabs = header?.findAll?.((n) => n.name === 'Tabs')[0];
    if (tabs) tabs.visible = false;
    await seal(header);

    const body = k.frame('Body', 'HORIZONTAL', { itemSpacing: SHEET_PAD, padding: { t: SHEET_PAD, r: SHEET_PAD, b: SHEET_PAD, l: SHEET_PAD } });
    const column = k.frame('Notes', 'VERTICAL', { itemSpacing: 40 }), main = k.frame('Sections', 'VERTICAL', { itemSpacing: SHEET_PAD });
    put(sheet, body); put(body, column); put(body, main);
    k.wide(body, SHEET_W); k.wide(column, COLUMN_W); k.wide(main, SECTION_W);
    for (const h of [body, column, main]) await seal(h, true);
    for (const c of plan.column) await seal(place(got.parts.text, column, { Title: c.title, Description: c.text }));

    const plainRow = got.parts.row?.children?.find((v) => v.name === 'Type=plain');
    for (const s of plan.sections) {
      const sec = k.frame(s.title, 'VERTICAL');
      put(main, sec);
      k.wide(sec, SECTION_W);
      await seal(sec, true);
      await seal(place(got.parts.section, sec, { Title: s.title, Description: s.line }));
      if (s.example) {
        const m = on.member(s.example.member), stage = got.parts.stage?.children?.find((v) => v.name === 'Surface=default')?.createInstance?.();
        const ground = (stage as { detachInstance?(): PartNode } | undefined)?.detachInstance?.();
        if (ground) put(sec, add(ground));
        const copy = m?.createInstance?.();
        if (copy) add(copy);
        if (ground && copy) { put(ground, copy); staged.push({ spec: copy as unknown as PNode, stage: ground as unknown as PNode, marks: s.example.marks }); }
        else undrawn('copy');
        await seal(ground);
      }
      if (s.author) {
        const f = k.ruled(k.frame(`Write here: ${s.title}`, 'VERTICAL', { itemSpacing: 12, padding: { t: 24, r: 0, b: 24, l: 0 } })), fp = f as unknown as PNode;
        fp.setSharedPluginData?.(SHEET_NS, AUTHOR_KEY, s.author.id);
        put(sec, f);
        k.wide(f, SECTION_W);
        const x = await k.text('Text', s.author.mark, 'body', 'quiet');
        put(f, x);
        k.wide(x, SECTION_W);
        // Its print, now and not at the end: words typed while the rest is drawn are then read as written.
        const print = await panelPrint(fp);
        if (x.characters === s.author.mark && f.children?.length === 1) fp.setSharedPluginData?.(SHEET_NS, AUTHOR_PRINT, print);
        listed(fp);
        homes.set(s.author.id, { into: sec, fresh: f, filled: false });
      }
      for (const t of s.tables) await table(t, sec);
    }

    async function table(t: SheetTable, into: PartNode): Promise<void> {
      if (t.title) {
        const h = await k.text('Table title', t.title, 'section', 'ink'), pad = k.frame('Title', 'VERTICAL', { padding: { t: 32, r: 0, b: 8, l: 0 } });
        put(into, pad); put(pad, h);
        k.wide(pad, SECTION_W); k.wide(h, SECTION_W);
        await seal(pad);
      }
      const n = Math.max(1, t.head.length), w = (SECTION_W - NAME_COL - GAP * n) / n;
      if (t.head.length) await line('Head', [{ text: '' }, ...t.head.map((text) => ({ text }))], w, into, true);
      for (const r of t.rows) {
        const only = r.cells[0];
        // A name and one value is the shared row, one instance; a table's row is built, because no part has its columns.
        if (!t.head.length && plainRow && !only.paint) await seal(place(plainRow, into, { Name: r.name, 'Value 1': only.note ? `${only.text}\n${only.note}` : only.text }));
        else await line(r.name, [{ text: r.name }, ...r.cells], w, into);
        await on.pause();
      }
    }
    async function line(name: string, cells: SheetCell[], w: number, into: PartNode, head = false): Promise<void> {
      const row = k.frame(name, 'HORIZONTAL', { itemSpacing: GAP, padding: { t: 12, r: 0, b: 12, l: 0 } });
      put(into, row);
      k.wide(row, SECTION_W);
      k.ruled(row);
      for (const [i, c] of cells.entries()) {
        const width = i ? w : NAME_COL, cell = k.frame(i ? 'Value' : 'Name', 'HORIZONTAL', { itemSpacing: 10 });
        put(row, cell);
        k.wide(cell, width);
        const variable = c.paint && 'var' in c.paint ? await on.variable(c.paint.var) : null;
        const sw = c.paint ? await swatch(c.paint, variable, cell) : undefined, room = width - (sw ? 38 : 0);
        const text = k.frame('Words', 'VERTICAL', { itemSpacing: 2 });
        put(cell, text);
        k.wide(text, room);
        const note = c.note ?? (variable && sw ? hexFor(variable, sw as unknown as PNode) : undefined);
        if (c.paint && 'var' in c.paint && !note) undrawn(c.text);
        for (const [words, face, ink] of [[c.text, head ? 'note' : 'small', head || !i ? 'quiet' : 'ink'], [note, 'note', 'quiet']] as const) {
          if (!words) continue;
          const x = await k.text(face === 'note' ? 'Note' : 'Text', breakName(words, room), face, ink);
          put(text, x);
          k.wide(x, room);
        }
      }
      await seal(row);
    }
    /** A 28px square of the color itself: bound to its variable or style, so it repaints with the file, or the raw color. */
    async function swatch(p: NonNullable<SheetCell['paint']>, variable: PanelVariable | null, into: PartNode): Promise<PartNode | undefined> {
      if ('var' in p && !variable) return undefined;
      const f = k.frame('Swatch');
      put(into, f);
      f.resize?.(28, 28);
      f.cornerRadius = 4;
      // A file with no brand has no line color, and a white swatch on the white sheet still needs its edge.
      f.strokes = plainPaint(PLAIN_LINE);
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
    // Before the measurements, which move what is on a stage: whether anybody changed the sheet meanwhile.
    touched = await changed();
    await drawRedlines(api as unknown as SpecApi, sheet as unknown as PNode, staged, [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { ...REDLINE } }], loaded ? face : undefined, { misses: { push: (...m: string[]) => { m.forEach(undrawn); return 0; } } as unknown as string[] });
  } catch (e) {
    let keep = false;
    if (!n.removed) { try { keep = moved() || (touched ?? await changed()); for (const h of homes.values()) keep ||= await writtenIn(h.fresh); } catch { keep = true; } }
    for (const x of made as unknown as PNode[]) try { if (!x.removed && !(placed.has(String(x.id)) && (keep || !within(x)))) x.remove?.(); } catch { /* gone with the layer that held it */ }
    if (!keep) throw e;
    if (!moved()) placeClear(page, [sheet]);
    on.left?.();
    throw e;
  }
  // The sheet as drawn. Where somebody changed it, it gets no print, so the next draw keeps it as an edited one.
  if (!touched) n.setSharedPluginData?.(SHEET_NS, SHEET_PRINT, await panelPrint(apartFromWriting(n)));

  // THE EARLIER SHEET, only now that this one stands.
  let at: { x: number; y: number } | null = null;
  /** Where a section's writing goes, while that section is still in the new sheet. */
  const home = (id: string): { into: PartNode; fresh: PartNode; filled: boolean } | undefined => { const h = homes.get(id), into = h?.into as unknown as PNode | undefined; return into && !into.removed && within(into) ? h : undefined; };
  const settle = async (id: string, frame: PNode): Promise<void> => {
    const h = homes.get(id)!;
    // Somebody may have written in the new frame already, or taken it somewhere else: then both stay.
    if (!h.filled) { h.filled = true; out.written++; const f = h.fresh as unknown as PNode; if (!(await writtenIn(h.fresh)) && !f.removed && String((f.parent as PNode | null)?.id) === String(h.into.id)) f.remove?.(); }
    h.into.appendChild?.(frame as unknown as PartNode);
  };
  const stay: { id: string; frame: PNode }[] = [];
  for (const e of earlier) {
    // One somebody deleted, or took off this page or into a group, while this one was drawn is no longer this draw's to replace.
    if (!onPage(e)) continue;
    // The writing last, so words typed while the rest is read are found too.
    const same = await printMatches(apartFromWriting(e), e.getSharedPluginData?.(SHEET_NS, SHEET_PRINT) ?? ''), theirs = await writingOn(e);
    if (same && !n.removed && theirs.every((t) => home(t.id))) {
      for (const t of theirs) await settle(t.id, t.frame);
      at ??= { x: e.x ?? 0, y: e.y ?? 0 }; e.remove?.(); out.replaced++;
    } else { out.kept++; stay.push(...theirs); }
  }
  // Copied from a sheet that stays, and only where nothing written has the place already: a copy at each redraw would pile up.
  const open = new Set<string>();
  if (stay.length) for (const [id, h] of homes) if (!h.filled && home(id) && !(await writtenIn(h.fresh))) open.add(id);
  for (const t of stay) if (open.has(t.id)) { const c = (t.frame as unknown as { clone?(): PNode }).clone?.(); if (c) await settle(t.id, c); }
  // One somebody has moved already stays where they put it.
  if (!moved()) { if (at) { n.x = at.x; n.y = at.y; } else placeClear(page, [sheet]); }
  n.setSharedPluginData?.(SHEET_NS, SHEET_FROM, plan.print);
  return { ...out, drawn: true, sheet };
};
