/**
 * A COMPONENT'S SHEET, DRAWN (#4365 PR 3): the plan the panel made (`component-sheet-plan.ts`), as one frame built from the
 * shared Docs parts (`docs-parts.ts`), in the look approved on #4488. It decides nothing and adds no word: every one is the
 * plan's, but the hex under a swatch, which only the file can resolve.
 *
 * ANYWHERE. It's drawn clear of everything on the page that is open, from its first layer on, in whichever file that is, and
 * holds the component it documents by key and id, never by place. So it stands in a specs file as it does in the library, and
 * moving it, or the component, breaks nothing. Until it's finished its name says so (`UNFINISHED`).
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
 * A PIECE GOES IN WHOLE (#7202). Figma lays the sheet out again for each layer added to it and each size set in it, and a section
 * grows to a hundred rows. So what has to wait, a text's style or a variable, is done first. Then a row is put together off the
 * sheet and placed in one step, so no sheet ever holds half a row. Until then its texts are in the row's own frame: a plugin closed
 * at that moment leaves one loose layer on the page and not one for each text, and the next draw of the component takes it away
 * (`strayRow`). What somebody puts in a waiting row, or takes out of it, is theirs, as in the sheet.
 *
 * TAKEN APART WHILE IT IS DRAWN. Nothing is put in a sheet, a section or a row that somebody has deleted or taken out (`put`).
 * The sheet deleted ends the draw (`SheetStopped`). A row or a section gone ends only what was going in it: the rest is drawn, but
 * a sheet that lacks any of its pieces at the end is never called drawn, and takes no earlier sheet's place (`cut`).
 *
 * A SHEET LEFT UNFINISHED, because the plugin was closed or somebody brought back one they had deleted, is known by `SHEET_OPEN`.
 * Each piece keeps its own print (`SHEET_PIECE`), so the next draw can tell one nobody touched, which it replaces, from one that
 * holds anything of somebody's, which it keeps (`readUnfinished`).
 *
 * RIGHT TO LEFT (#5510). Where the plan has a pair, its section draws the same variant in both directions, on one stage. Each is a
 * copy, and everything set on it (a switch, the sample words, the script's mode) is set on the copy. Which end typing goes on at is
 * read off the words the copy holds, so a set somebody has reworded is still marked at the right end.
 *
 * A DRAW THAT FAILS LEAVES NOTHING OF ITS OWN: the sheet is taken back, and the old one was never touched. Two things stay.
 * A sheet somebody has already changed or moved, and the failure says so. And any layer somebody took out of the sheet, with
 * all it holds, whether the sheet is still there or not (`put`): it is theirs. The parts stay, as any run leaves them.
 */
import type { PairSide, SheetCell, SheetPlan, SheetSection, SheetTable } from './component-sheet-model';
import { SECTION_W, SHEET_PAD, ensureDocsParts, followWidth, headerPart, kitOf, rowPart, sectionPart, stagePart, textPart, type DocsPartsApi, type DocsPartsPage, type Kit, type PartNode } from './docs-parts';
import { byTail } from './brand-type';
import { CODE_STYLE, TOOL_MONO } from './doc-block';
import { panelPrint, printMatches, printRead, type PNode, type PanelVariable } from './doc-panel';
import { placeClear } from './file-components';
import { facade } from './host-facade';
import type { Box } from './part-markers';
import { examplesRead, mainsOf, recordExamples, showSame, type Mains, type Reading } from './shown-words';
import { fnv, type SgNode } from './style-guide';
import { coversMore, takeOrder } from './sheet-place';
import { REDLINE, drawRedlines, hexFor, locate, rect, type SpecApi } from './spec-redlines';
import { SPEC_PANEL_KEY, removeOwn } from './spec-tag';
import { withFaces } from './stand-in-faces';

export const SHEET_NS = 'prism3';
/** On a sheet: the component it documents, what it was drawn from, and the sheet as drawn. */
export const SHEET_KEY = 'componentSheet';
export const SHEET_FROM = 'componentSheetFrom';
export const SHEET_PRINT = 'componentSheetPrint';
/** On a sheet that isn't finished, and on each finished piece of one: the piece as drawn. A holder's print, after `=`, leaves its
 *  layers out. A row still waiting off the sheet holds, after `?`, its component and what is in it (`Waiting`). */
export const SHEET_OPEN = 'componentSheetOpen';
export const SHEET_PIECE = 'componentSheetPiece';
/** Ends the name of a sheet that isn't finished. DRAFT wording. */
export const UNFINISHED = ' (unfinished)';
/** Somebody deleted the sheet while it was drawn, or took out the part everything else goes in. */
export class SheetStopped extends Error { constructor(readonly how: 'deleted' | 'apart') { super(`the sheet was ${how === 'deleted' ? 'deleted' : 'taken apart'} while it was drawn`); this.name = 'SheetStopped'; } }
/** On a frame people write in: which section it is, and the frame as drawn. */
export const AUTHOR_KEY = 'componentSheetAuthor';
export const AUTHOR_PRINT = 'componentSheetAuthorPrint';

export interface SheetApi extends DocsPartsApi {
  getStyleByIdAsync?(id: string): Promise<unknown>;
}
export interface SheetResult { drawn: boolean; /** Not drawn whole: part of it was deleted or taken out meanwhile. It stays, and so does any earlier sheet. */ cut?: true; /** How many earlier sheets this one took the place of. */ replaced: number; kept: number; /** Of `kept`, how many can't be told from an edited one (#6881). */ unsure: number;
  /** Colors, styles and fonts of ours the file lacks, by name. */
  misses: string[];
  /** How many of THIS component's values or measurements could not be drawn: a count, because naming them would name its
   *  layers and variables, and a run's result can be copied into a report. */
  undrawn: number;
  /** Sections somebody wrote that this sheet carries on. */
  written: number; built: string[]; sheet?: PartNode }

/** `at`: the sheet's own layer. Figma copies a layer's data with it, so one that names another layer is a copy somebody made: theirs. */
type Tag = { id: string; name: string; key?: string; at?: string };
const tagOf = (n: PNode): Tag | null => { try { const t = JSON.parse(n.getSharedPluginData?.(SHEET_NS, SHEET_KEY) || 'null') as Tag | null; return t?.at === undefined || t.at === String(n.id) ? t : null; } catch { return null; } };
/** Everything a person can set on a layer that the host lists, but its place and its size, which follow its words in a row. A size set by
 *  hand turns `layoutSizing…` or `textAutoResize` to fixed. The row's own place and width are kept beside these (`Waiting`). */
const LOOK = ['visible', 'locked', 'opacity', 'blendMode', 'rotation', 'isMask', 'fills', 'strokes', 'effects', 'fillStyleId', 'strokeStyleId', 'effectStyleId', 'strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight', 'strokeAlign', 'dashPattern', 'strokeCap', 'strokeJoin', 'strokesIncludedInLayout', 'cornerRadius', 'cornerSmoothing', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
  'layoutMode', 'layoutWrap', 'layoutPositioning', 'layoutAlign', 'layoutGrow', 'layoutSizingHorizontal', 'layoutSizingVertical', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'itemReverseZIndex', 'constrainProportions', 'overflowDirection', 'clipsContent', 'constraints', 'layoutGrids', 'gridStyleId', 'guides',
  'textStyleId', 'fontName', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'paragraphSpacing', 'paragraphIndent', 'listSpacing', 'textCase', 'textDecoration', 'textAlignHorizontal', 'textAlignVertical', 'textAutoResize', 'textTruncation', 'maxLines', 'leadingTrim', 'hyperlink',
  'annotations', 'reactions', 'exportSettings', 'devStatus', 'boundVariables', 'explicitVariableModes'] as const;
/** A layer's look, its name and its words apart. A text set two ways gives a symbol for the field, which is a difference too. */
const lookOf = (n: PNode): string => {
  const s = JSON.stringify(LOOK.map((k) => { try { const v = (n as unknown as Record<string, unknown>)[k]; return typeof v === 'symbol' ? 'mixed' : v; } catch { return 'refused'; } }));
  return fnv(s, false) + fnv(s, true);
};
const placeOf = (n: PNode): number[] => [n.x, n.y, n.width].map(Number);
/** A row that isn't in its sheet yet: the component, and the row and each layer in it as the draw leaves them. `bare`: its look before its
 *  style is set, and `done`: after. A copy's layers have ids of their own. */
type Waiting = Tag & { row: string; look: string; place: number[]; has: { id: string; name: string; words?: string; bare: string; done?: string }[] };
/** Whether `n` is a row a closed plugin left waiting for a sheet of this component, and nothing about it has changed since. In doubt it stays:
 *  a bare row left behind costs little, and a note on it is somebody's. */
const strayRow = (n: PNode, of: Tag): boolean => {
  const was = n.type === 'FRAME' && !n.removed ? dataOf(n, SHEET_PIECE) : '';
  if (was[0] !== '?') return false;
  try {
    const w = JSON.parse(was.slice(1)) as Waiting, kids = n.children ?? [];
    return sameComponent(w, of) && n.name === w.row && lookOf(n) === w.look && JSON.stringify(placeOf(n)) === JSON.stringify(w.place) && kids.length === w.has.length && kids.every((c, i) => {
      const h = w.has[i], look = lookOf(c), words = c.type === 'TEXT' ? c.characters : undefined;
      return String(c.id) === h.id && c.name === h.name && !c.children?.length && ((look === h.bare && !words) || (look === h.done && words === h.words));
    });
  } catch { return false; }
};
/** One component from two files is one component: by its key where both have one, else by its id. */
export const sameComponent = (a: Tag, b: Tag): boolean => (a.key && b.key ? a.key === b.key : a.id === b.id);

const boxOf = (n: PNode): Box => ({ x: Number(n.x ?? 0), y: Number(n.y ?? 0), width: Number(n.width ?? 0), height: Number(n.height ?? 0) });
const dataOf = (n: PNode, k: string): string => n.getSharedPluginData?.(SHEET_NS, k) ?? '';
const authorOf = (n: PNode): string => dataOf(n, AUTHOR_KEY);
/** A sheet without its author frames, as its print reads it. The proxy's target is a plain object, as `printView`'s is. */
const apartFromWriting = (n: PNode): PNode => withChildren(n, () => n.children?.filter((c) => !authorOf(c)).map((c) => (c.type === 'FRAME' ? apartFromWriting(c) : c)));
/** A layer read as holding `kids` and nothing else. */
const withChildren = (n: PNode, kids: () => readonly PNode[] | undefined): PNode => new Proxy({}, { get: (_, k) => {
  if (k === 'children') return kids();
  const v = Reflect.get(n, k, n) as unknown;
  return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(n) : v;
} }) as PNode;
/** Whether an unfinished sheet holds only what the draw put there. Anything it can't tell is somebody's, but for words an earlier
 *  build's print never read (`printRead`). */
const readUnfinished = async (n: PNode, mains: Mains): Promise<Reading> => {
  // A frame to write in gets its print with its first words, so an empty one with none is as the draw left it.
  if (authorOf(n)) return dataOf(n, AUTHOR_PRINT) ? printRead(n, dataOf(n, AUTHOR_PRINT), mains) : n.children?.length ? 'edited' : 'same';
  const was = dataOf(n, SHEET_PIECE);
  if (was[0] !== '=') return printRead(n, was, mains);
  // The holder's own print, its layers left out: it holds no copy, so it can always be told.
  let out = await printRead(withChildren(n, () => []), was.slice(1), mains);
  for (const c of out === 'edited' ? [] : n.children ?? []) { const r = await readUnfinished(c, mains); if (r === 'edited') return r; if (r === 'unsure') out = r; }
  return out;
};
/** The frames somebody has written in on one sheet. One with no print of its own is taken as written, unless
 *  it's still empty. */
const writingOn = async (sheet: PNode): Promise<{ id: string; frame: PNode }[]> => {
  const out: { id: string; frame: PNode }[] = [];
  const walk = async (n: PNode): Promise<void> => { for (const c of n.children ?? []) { const id = authorOf(c); if (!id) await walk(c); else if ((c.children?.length || dataOf(c, AUTHOR_PRINT)) && !(await printMatches(c, c.getSharedPluginData?.(SHEET_NS, AUTHOR_PRINT) ?? ''))) out.push({ id, frame: c }); } };
  await walk(sheet);
  return out;
};
type Home = { into: PartNode; fresh: PartNode; mark: string; filled: boolean };
type SheetPage = DocsPartsPage & { readonly children: readonly unknown[] };
/** Prism3's sheets of one component among `nodes`. One from before a sheet named its own layer may be a copy somebody made, so it is taken
 *  for Prism3's only where it is the only one. */
export const sheetsOf = (nodes: readonly unknown[], of: Tag): PNode[] => {
  const all = (nodes as readonly PNode[]).flatMap((n) => { const t = n.removed ? null : tagOf(n); return t && sameComponent(t, of) ? [{ n, t }] : []; });
  return all.filter((x) => x.t.at !== undefined || all.length < 2).map((x) => x.n);
};
/** A sheet by itself, as a panel's tag is read: Prism3's own, drawn from a selection and with no panel's tag. One from before a sheet
 *  named its own layer may be somebody's copy, so it is no one's here. */
export const readLooseSheet = (n: PNode): { def: string; state: 'live' } | null => { const t = tagOf(n); return t?.at === undefined ? null : { def: t.name, state: 'live' }; };
/** The components with a finished sheet on this page, each once. */
export const sheetsHere = (page: { readonly children: readonly unknown[] }): Tag[] => (page.children as readonly PNode[]).reduce<Tag[]>((all, n) => {
  const t = n.removed || !dataOf(n, SHEET_FROM) ? null : tagOf(n);   // written last, so only on a whole one
  return !t || all.some((x) => sameComponent(x, t)) ? all : [...all, t];
}, []);
/** The sections somebody has written in, on these sheets. */
export const writtenOn = async (sheets: readonly PNode[]): Promise<string[]> => [...new Set((await Promise.all(sheets.map(writingOn))).flat().map((w) => w.id))];
/** On a spec of the look before (#2830): what it held when it was drawn. A sheet has its own, `SHEET_PRINT`. */
export const SPEC_PANEL_PRINT = 'specPanelPrint';
/** Whether a sheet, or a spec of the look before it, is as it was drawn. What somebody wrote in its frames is no edit of it: a redraw carries that on, and a
 *  removal has to ask `writtenOn` too. `unsure`: it can't be told from an edited one (#6881). */
export const sheetRead = async (n: PNode, mains?: Mains): Promise<Reading> => {
  mains ??= await mainsOf(n);
  return dataOf(n, SHEET_OPEN) ? readUnfinished(n, mains) : dataOf(n, SHEET_KEY) ? printRead(apartFromWriting(n), dataOf(n, SHEET_PRINT), mains) : printRead(n, dataOf(n, SPEC_PANEL_PRINT), mains);
};
/** The sheets of the component with this id among `nodes`, found by the id alone. */
export const looseSheets = (nodes: readonly unknown[], of: { id: string }): PNode[] => sheetsOf(nodes, { ...of, name: '' });

/** Whether a text's first letter reads right to left, which is what `dir="auto"` goes by. A digit is no letter, an Arabic one either. */
const readsRightToLeft = (s: string): boolean => (/[A-Za-z\u00C0-\u065F\u066A-\u06EF\u06FA-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.exec(s)?.[0].charCodeAt(0) ?? 0) >= 0x590;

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

/** This sheet keeps its side column (#4488's Specs sheet), so it's wider than a style guide's (#3928). */
const COLUMN_W = 400;
const SHEET_W = SECTION_W + COLUMN_W + 3 * SHEET_PAD;

/** What a sheet for a set of this file does beside the drawing (`spec-panel.ts` `homeOf`). Without it, a sheet stands on the page it's drawn on. */
export interface SheetPlace {
  /** The sheets it takes the place of, wherever they are. Without it, the ones on this page. */
  earlier?: readonly PNode[];
  /** Its own place, asked once the sheet is whole, with the ones that were there. Without it: where the one it replaced stood, or clear of the page. */
  place?: (sheet: PNode, gone: readonly PNode[]) => { x: number; y: number };
  /** The sheet is whole, and the earlier ones are about to go. */
  claim?: (sheet: PNode) => void;
  /** Where an earlier sheet somebody changed goes. Without it, it stays. */
  aside?: (sheet: PNode, unsure: boolean) => Promise<void>;
  /** The component's sheets, this one last: its header's tabs. */
  tabs?: readonly string[];
}

/** `member`: the variant the measurements are drawn over, and `variable`: one by its id, a library's too. `pause` is offered
 *  after each row and before the measurements, when the host has laid the sheet out. `left` is told, before the failure is
 *  thrown, where a failed draw leaves a sheet somebody changed. */
// `turned`: the variants of its right-to-left set, and the mode that set is shown in, which a copy outside it doesn't inherit.
export const drawSheet = async (host: SheetApi, page: SheetPage, parts: DocsPartsPage, plan: SheetPlan, on: {
  member: (name: string) => PartNode | undefined; variable: (id: string) => Promise<PanelVariable | null>; pause: () => Promise<void>; left?: () => void;
  turned?: { member: (name: string) => PartNode | undefined; pin?: { collection: { readonly id: string }; modeId: string } };
} & SheetPlace): Promise<SheetResult> => {
  const out: SheetResult = { drawn: false, replaced: 0, kept: 0, unsure: 0, misses: [], undrawn: 0, written: 0, built: [] };
  const miss = (m: string): void => { if (!out.misses.includes(m)) out.misses.push(m); };
  const theirs = new Set<string>(), undrawn = (m: string): void => { theirs.add(m); out.undrawn = theirs.size; };
  const got = await ensureDocsParts(host, parts, [headerPart, sectionPart, stagePart, rowPart, textPart]);
  out.built = got.built;
  // Every layer made from here is listed, so a draw that fails takes back the ones it had not placed yet too (#5821).
  const made: PartNode[] = [], add = <T extends object>(n: T): T => { made.push(n as unknown as PartNode); return n; };
  // The component of each copy made here, so printing a piece asks Figma nothing and nobody can change it meanwhile (`mainsOf`).
  const mains: Mains = new Map(), addCopy = <T extends { readonly id?: unknown }>(n: T, of: PartNode): T => { mains.set(String(n.id), of as unknown as SgNode); return add(n); };
  // And each one put in the sheet, by id. One of these that is no longer in it was taken out by somebody, so it's theirs.
  // Nothing goes in a sheet that was deleted, or in a part no longer in it. Where the sheet itself is gone, the catch says so.
  const placed = new Set<string>(), put = (into: { appendChild?(c: PartNode): void }, x: PartNode): void => {
    if (into !== page && !within(into as unknown as PNode)) { held.length = 0; throw new SheetStopped('apart'); }
    into.appendChild?.(x); placed.add(String(x.id));
    for (const id of held.splice(0)) placed.add(id);
  };
  /** Put `x` in a piece that isn't in the sheet yet. What the piece holds is in the sheet once the piece is (`put`), so nothing may wait in between. */
  const held: string[] = [], hold = (into: PartNode, x: PartNode): void => { into.appendChild?.(x); held.push(String(x.id)); };
  const api = facade(host, { createFrame: () => add(host.createFrame()), createText: () => { const t = add(host.createText()); if (nest) wait(t as unknown as PartNode); return t; } });
  /** The row whose texts are being made, and each layer that waits in it. Each is put in it at once. */
  let nest: PartNode | null = null;
  const waiting = new Map<PNode, PartNode>(), wait = (x: PartNode): void => { nest!.appendChild?.(x); waiting.set(x as unknown as PNode, nest!); last = x; };
  let last: PartNode | null = null;
  /** Each kind of layer's look as the draw leaves it, read off the first of its kind. */
  const looks = new Map<string, string>(), lookAs = (kind: string, x: PartNode): string => { const look = looks.get(kind) ?? lookOf(x as unknown as PNode); looks.set(kind, look); return look; };
  /** Whether somebody has taken a layer out of the row it waited in. */
  const strayed = (x: PNode): boolean => { const row = waiting.get(x); return !!row && !x.removed && String((x.parent as PNode | null)?.id) !== String(row.id); };
  const k = await kitOf(api, page, miss);
  // The header and Text parts are a style guide's too, and narrower or wider there: each follows the width it's put at.
  // Their fonts are loaded first, and one whose fonts won't load is left as built.
  for (const part of [got.parts.header, got.parts.text]) {
    if (!part) continue;
    try { for (const t of part.findAll?.((x) => x.type === 'TEXT') ?? []) await host.loadFontAsync(t.fontName as never); } catch { continue; }
    followWidth(part);
  }
  const earlier = (on.earlier ?? sheetsOf(page.children, plan.component)).map((e) => ({ e, home: String((e.parent as PNode | null)?.id) }));
  /** Each section people write: the section it's in, and its frame as drawn, until somebody's takes its place. */
  const homes = new Map<string, Home>();

  // What a closed plugin left of a sheet of this component, on this page or the one that is open.
  for (const at of new Set<unknown>([page, (host as { currentPage?: unknown }).currentPage ?? page])) for (const x of [...(at as SheetPage).children as readonly PNode[]]) if (strayRow(x, plan.component)) x.remove?.();
  const sheet = k.frame(`${plan.title} specs${UNFINISHED}`, 'VERTICAL') as PartNode, n = sheet as unknown as PNode;
  /** Each finished piece as it was printed, and what each holder should hold, in order. A holder's print leaves its layers out. */
  const pieces: { of: PNode; view: PNode; print: string }[] = [], holds = new Map<PNode, string[]>();
  const within = (x: PNode | null | undefined): boolean => !!x && !x.removed && (String(x.id) === String(n.id) || within(x.parent as PNode | null));
  const listed = (x: PNode): void => { holds.get(x.parent as PNode)?.push(String(x.id)); };
  const seal = async (x: PartNode | undefined, holder = false): Promise<void> => {
    if (!x) return;
    const of = x as unknown as PNode, view = holder ? withChildren(of, () => []) : of;
    listed(of);
    if (holder) holds.set(of, []);
    const print = await panelPrint(view, false, mains);
    if (!of.removed) of.setSharedPluginData?.(SHEET_NS, SHEET_PIECE, `${holder ? '=' : ''}${print}`);
    pieces.push({ of, view, print });
  };
  const madeIds = (): Set<string> => new Set((made as unknown as PNode[]).filter((x) => !x.removed).map((x) => String(x.id)));
  /** Whether `x` holds a layer that isn't ours, however deep. A stage's own layers come from its part. */
  const foreign = (x: PNode, ids: Set<string>): boolean => (x.children ?? []).some((c) => !ids.has(String(c.id)) || (c.type === 'FRAME' && !authorOf(c) && !grounds.some((g) => String(g.id) === String(c.id)) && foreign(c, ids)));
  /** Whether anybody has changed what is drawn so far. A layer of ours that isn't finished yet is not a change. */
  const changed = async (): Promise<boolean> => {
    for (const { of, view, print } of pieces) if (of.removed || (await panelPrint(view, false, mains)) !== print) return true;
    const ids = madeIds();
    if (foreign(n, ids) || examplesRead(n as unknown as SgNode, mains) !== 'same') return true;
    for (const [h, want] of holds) if ((h.children ?? []).map((c) => String(c.id)).filter((id) => want.includes(id) || !ids.has(id)).join() !== want.join()) return true;
    return false;
  };
  const staged: Parameters<typeof drawRedlines>[2] = [], grounds: PartNode[] = [];
  /** Each text to mark where typing goes on, once the sheet is laid out. */
  const typed: { copy: PNode; at: NonNullable<PairSide['typing']>; caption: PartNode }[] = [];
  /** Whether somebody has written in a frame drawn here. */
  const writtenIn = async (f: PartNode): Promise<boolean> => { const p = f as unknown as PNode; return !p.removed && !(await printMatches(p, p.getSharedPluginData?.(SHEET_NS, AUTHOR_PRINT) ?? '')); };
  let start = { x: 0, y: 0 }, touched: boolean | null = null;
  const onPage = (x: PNode): boolean => !x.removed && String((x.parent as PNode | null)?.id) === String((page as unknown as PNode).id);
  /** Whether somebody has put the sheet somewhere else: on this page, on another, or in a group. */
  const moved = (): boolean => !onPage(n) || n.x !== start.x || n.y !== start.y;
  /** Take back what this draw made: what it never put in the sheet, and unless `keep`, what is in it. The rest somebody took out. A
   *  row that waited and holds something of theirs stays, with all that is in it. */
  const takeBack = (keep: boolean): void => {
    const ids = madeIds(), theirs = new Set<string>();
    for (const x of made as unknown as PNode[]) try {
      if (x.removed || (placed.has(String(x.id)) && (keep || !within(x)))) continue;
      if (!placed.has(String(x.id)) && (strayed(x) || theirs.has(String((x.parent as PNode | null)?.id)) || (x.type === 'FRAME' && foreign(x, ids)))) { theirs.add(String(x.id)); continue; }
      x.remove?.();
    } catch { /* gone with the layer that held it */ }
  };
  /** Draw one thing into `into`. Where somebody has deleted or taken out what it was going in, the draw goes on without it. */
  let cut = false;
  const go = async (into: PartNode, draw: () => Promise<void>): Promise<void> => {
    try { await draw(); } catch (e) { if (!(e instanceof SheetStopped) || n.removed || !within(into as unknown as PNode)) throw e; cut = true; takeBack(true); }
  };
  try {
    put(page as { appendChild(c: PartNode): void }, sheet);
    // Clear of everything from its first layer, so nobody takes it for the component or for an earlier sheet.
    placeClear(page, [sheet]);
    start = { x: n.x ?? 0, y: n.y ?? 0 };
    // Known as this component's, and as unfinished, from the start.
    n.setSharedPluginData?.(SHEET_NS, SHEET_OPEN, '1');
    n.setSharedPluginData?.(SHEET_NS, SHEET_KEY, JSON.stringify({ ...plan.component, at: String(n.id) }));
    k.wide(sheet, SHEET_W);
    sheet.fills = plainPaint('#FFFFFF');
    k.paint(sheet, 'page');
    await seal(sheet, true);

    /** An instance of a part, its words set by layer name. A property the part no longer has is named, never thrown. */
    const place = (of: PartNode | undefined, into: PartNode, set: Record<string, string>): PartNode | undefined => {
      const i = of?.createInstance?.();
      if (!i) return undefined;
      addCopy(i, of!);
      const own = (i as { componentProperties?: Record<string, unknown> }).componentProperties ?? {}, props: Record<string, string> = {};
      for (const [name, text] of Object.entries(set)) { const key = Object.keys(own).find((x) => x.replace(/#[^#]*$/, '') === name); if (key) props[key] = text; else miss(`${of!.name} has no ${name}`); }
      (i as { setProperties?(p: Record<string, string>): void }).setProperties?.(props);
      put(into, i);
      return i;
    };
    const tabs = (on.tabs?.length ?? 0) > 1 ? on.tabs! : [];
    const header = place(got.parts.header, sheet, { ...Object.fromEntries(tabs.map((t, i) => [`Tab ${i + 1} name`, t])), Path: plan.path, Here: plan.title, Brand: plan.path.includes(' / ') ? plan.path.split(' / ')[0] : ' ', Title: plan.title, Description: plan.lede });
    if (header) header.layoutSizingHorizontal = 'FILL';
    // One sheet, so no tabs: a header part that is an instance can hide its row and not lose it.
    const tabRow = header?.findAll?.((n) => n.name === 'Tabs')[0];
    if (tabRow && !tabs.length) tabRow.visible = false;
    else for (const t of header?.findAll?.((x) => /^Tab \d+$/.test(String(x.name))) ?? []) {
      const i = Number(String(t.name).slice(4));
      if (i > tabs.length) t.visible = false;
      else if (i === tabs.length) for (const c of t.children ?? []) if (c.type === 'TEXT') k.paint(c, 'ink'); else c.visible = true;
    }
    await seal(header);

    const body = k.frame('Body', 'HORIZONTAL', { itemSpacing: SHEET_PAD, padding: { t: SHEET_PAD, r: SHEET_PAD, b: SHEET_PAD, l: SHEET_PAD } });
    const column = k.frame('Notes', 'VERTICAL', { itemSpacing: 40 }), main = k.frame('Sections', 'VERTICAL', { itemSpacing: SHEET_PAD });
    put(sheet, body); put(body, column); put(body, main);
    k.wide(body, SHEET_W); k.wide(column, COLUMN_W); k.wide(main, SECTION_W);
    for (const h of [body, column, main]) await seal(h, true);
    for (const c of plan.column) {
      const note = place(got.parts.text, column, { Title: c.title, Description: c.text });
      if (note) note.layoutSizingHorizontal = 'FILL';
      await seal(note);
    }

    /** A copy of the stage part, whose layers are then the sheet's own. It isn't in the sheet yet. */
    const groundOf = (inverse = false): PartNode | undefined => {
      const stage = got.parts.stage?.children?.find((v) => v.name === `Surface=${inverse ? 'inverse' : 'default'}`)?.createInstance?.();
      if (stage) add(stage);
      const ground = (stage as { detachInstance?(): PartNode } | undefined)?.detachInstance?.();
      if (ground) grounds.push(add(ground));
      return ground;
    };
    const plainRow = got.parts.row?.children?.find((v) => v.name === 'Type=plain');
    for (const s of plan.sections) await go(main, async () => {
      const sec = k.frame(s.title, 'VERTICAL');
      put(main, sec);
      k.wide(sec, SECTION_W);
      await seal(sec, true);
      await seal(place(got.parts.section, sec, { Title: s.title, Description: s.line }));
      if (s.example) {
        const m = on.member(s.example.member), ground = groundOf();
        const copy = m?.createInstance?.();
        if (copy) addCopy(copy, m!);
        if (ground && copy) hold(ground, copy);
        if (ground) put(sec, ground);
        if (ground && copy) { staged.push({ spec: copy as unknown as PNode, stage: ground as unknown as PNode, marks: s.example.marks }); }
        else undrawn('copy');
        await seal(ground);
      }
      if (s.pair) await pair(s.pair, sec);
      if (s.author) {
        const x = await k.text('Text', s.author.mark, 'body', 'quiet'), f = k.ruled(k.frame(`Write here: ${s.title}`, 'VERTICAL', { itemSpacing: 12, padding: { t: 24, r: 0, b: 24, l: 0 } })), fp = f as unknown as PNode;
        fp.setSharedPluginData?.(SHEET_NS, AUTHOR_KEY, s.author.id);
        hold(f, x);
        k.wide(f, SECTION_W); k.wide(x, SECTION_W);
        put(sec, f);
        // Its print, now and not at the end: words typed while the rest is drawn are then read as written.
        const print = await panelPrint(fp, false, mains);
        if (x.characters === s.author.mark && f.children?.length === 1) fp.setSharedPluginData?.(SHEET_NS, AUTHOR_PRINT, print);
        listed(fp);
        homes.set(s.author.id, { into: sec, fresh: f, mark: s.author.mark, filled: false });
      }
      for (const t of s.tables) await table(t, sec);
      if (s.code) await code(s.code, sec);
    });

    async function pair(sides: readonly PairSide[], into: PartNode): Promise<void> {
      const ready: { s: PairSide; of: PartNode; caption: PartNode }[] = [];
      // Everything that waits comes first, so nobody can change a copy that is only half set.
      for (const s of sides) {
        const of = s.turned ? on.turned?.member(s.member) : on.member(s.member);
        if (!of?.createInstance) { undrawn('copy'); continue; }
        if (s.words) for (const t of of.findAll?.((x) => x.type === 'TEXT' && String(x.characters) in s.words!) ?? []) try { await api.loadFontAsync(t.fontName as never); } catch { /* its words stay, and are counted below */ }
        ready.push({ s, of, caption: await k.text('Caption', s.caption, 'note', 'quiet') });
      }
      const ground = ready.length ? groundOf() : undefined;
      if (!ground) return;
      ground.counterAxisAlignItems = 'MIN';
      put(into, ground);
      for (const { s, of, caption } of ready) {
        const side = k.frame(s.turned ? 'Right to left' : 'Left to right', 'VERTICAL', { itemSpacing: 12, padding: { t: 0, r: 64, b: 0, l: 64 } }), copy = addCopy(of.createInstance!(), of);
        put(ground, side); put(side, caption); put(side, copy);
        if (s.turned && on.turned?.pin) { const { collection, modeId } = on.turned.pin; await withFaces((f) => api.loadFontAsync(f), () => copy.setExplicitVariableModeForCollection?.(collection, modeId)); }
        const own = (copy as { componentProperties?: Record<string, unknown> }).componentProperties ?? {}, keys = s.show.map((name) => Object.keys(own).find((x) => x.replace(/#[^#]*$/, '') === name));
        keys.forEach((key, i) => { if (!key) undrawn(s.show[i]); });
        (copy as { setProperties?(p: Record<string, boolean>): void }).setProperties?.(Object.fromEntries(keys.flatMap((key) => (key ? [[key, true]] : []))));
        for (const t of copy.findAll?.((x) => x.type === 'TEXT') ?? []) { const w = s.words?.[String(t.characters)]; if (w) try { t.characters = w; } catch { undrawn('words'); } }
        staged.push({ spec: copy as unknown as PNode, stage: side as unknown as PNode, marks: s.marks });
        if (s.typing) typed.push({ copy: copy as unknown as PNode, at: s.typing, caption });
      }
      await seal(ground);
    }
    /** A line in the measurements' color where typing goes on (Q-RC19 A), on the sheet and never in the component. */
    function markTyping({ copy, at, caption }: (typeof typed)[number]): void {
      const t = locate(copy, at.path), box = t && rect(t), ink = (t as { absoluteRenderBounds?: { x: number; width: number; height: number } | null } | undefined)?.absoluteRenderBounds ?? (t?.textAutoResize === 'WIDTH_AND_HEIGHT' ? box : undefined);
      // Text on more than one line ends at a place its box doesn't give, and so do words in a wider box where Figma won't say
      // where they are drawn. Those get no line rather than a wrong one. Lines are counted by what is drawn, not by the box:
      // Textarea's reserves several whatever it holds (#6877).
      const fs = Number(t?.fontSize), lh = (t as { lineHeight?: { unit?: string; value?: number } } | undefined)?.lineHeight;
      const tall = lh?.unit === 'PIXELS' ? lh.value : lh?.unit === 'PERCENT' ? (Number(lh.value) / 100) * fs : undefined;
      if (!t || !box || !ink || !(box.width > 0) || t.visible === false || (tall ? ink.height > 1.25 * tall : box.height > 2.5 * fs)) { undrawn('typing'); try { caption.characters = at.without; } catch { /* no face */ } return; }
      const f = k.frame('Typing goes on here'), from = rect(n);
      put(sheet, f);
      f.fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { ...REDLINE } }];
      f.layoutPositioning = 'ABSOLUTE';
      f.resize?.(2, Math.min(box.height, tall || box.height) + 4);
      f.x = (!at.ltr && readsRightToLeft(String(t.characters)) ? ink.x - 3 : ink.x + ink.width + 1) - from.x;
      f.y = box.y - 2 - from.y;
    }

    /** Text in the brand's code style, or the tool's own mono where it has none (#4806), cut to its first lines on the sheet: the layer
     *  holds all of it, for a tool to read and for a person who takes the cut off. */
    async function code({ text, lines }: NonNullable<SheetSection['code']>, into: PartNode): Promise<void> {
      const style = byTail(((await host.getLocalTextStylesAsync?.()) ?? []) as readonly { id: string; name: string; fontName?: { family: string; style: string } }[], CODE_STYLE);
      const x = await k.text('JSON', '', 'small', 'ink'), loads = (f: { family: string; style: string }): Promise<boolean> => host.loadFontAsync(f).then(() => true, () => false);
      if (style?.fontName && await loads(style.fontName)) await x.setTextStyleIdAsync?.(style.id);
      else for (const f of TOOL_MONO) if (await loads(f)) { x.fontName = f; break; }
      x.characters = text;
      const f = k.paint(k.rounded(k.frame('Data', 'VERTICAL', { padding: { t: 24, r: 32, b: 24, l: 32 } })), 'stage');
      hold(f, x);
      k.wide(f, SECTION_W); k.wide(x, SECTION_W - 64);
      Object.assign(x, { textTruncation: 'ENDING', maxLines: lines });
      put(into, f);
      await seal(f);
    }
    async function table(t: SheetTable, into: PartNode): Promise<void> {
      if (t.title) {
        const h = await k.text('Table title', t.title, 'section', 'ink'), pad = k.frame('Title', 'VERTICAL', { padding: { t: 32, r: 0, b: 8, l: 0 } });
        hold(pad, h);
        k.wide(pad, SECTION_W); k.wide(h, SECTION_W);
        put(into, pad);
        await seal(pad);
      }
      if (t.shows) await go(into, () => states(t.shows!, into));
      const n = Math.max(1, t.head.length), w = (SECTION_W - NAME_COL - GAP * n) / n;
      if (t.head.length) await go(into, () => line('Head', [{ text: '' }, ...t.head.map((text) => ({ text }))], w, into, true));
      for (const r of t.rows) {
        const only = r.cells[0];
        // A name and one value is the shared row, one instance; a table's row is built, because no part has its columns.
        await go(into, async () => { if (!t.head.length && plainRow && !only.paint) await seal(place(plainRow, into, { Name: r.name, 'Value 1': only.note ? `${only.text}\n${only.note}` : only.text }));
        else await line(r.name, [{ text: r.name }, ...r.cells], w, into); });
        await on.pause();
      }
    }
    /** The component in each state a color table has a column for. */
    async function states({ of, inverse }: NonNullable<SheetTable['shows']>, into: PartNode): Promise<void> {
      const ready: { m: PartNode; caption: PartNode }[] = [];
      for (const x of of) { const m = on.member(x.member); if (m?.createInstance) ready.push({ m, caption: await k.text('Caption', x.caption, 'note', inverse ? 'inverseQuiet' : 'quiet') }); else undrawn('copy'); }
      const ground = ready.length ? groundOf(inverse) : undefined;
      if (!ground) return;
      for (const { m, caption } of ready) {
        const f = k.frame('Example', 'VERTICAL', { itemSpacing: 12 }), copy = addCopy(m.createInstance!(), m);
        // The name a hand-edit check knows an example by: what is in it is the set's (`printView`).
        copy.name = 'specimen';
        f.clipsContent = false;
        hold(f, copy); hold(f, caption); hold(ground, f);
      }
      put(into, ground);
      await seal(ground);
    }
    async function line(name: string, cells: SheetCell[], w: number, into: PartNode, head = false): Promise<void> {
      const variables = await Promise.all(cells.map((c) => (c.paint && 'var' in c.paint ? on.variable(c.paint.var) : null)));
      const row = k.wide(k.frame(name, 'HORIZONTAL', { itemSpacing: GAP, padding: { t: 12, r: 0, b: 12, l: 0 } }), SECTION_W), own = row as unknown as PNode;
      /** What waits in the row, and the kind of each, whose look when it's ready the first one of the kind gives. */
      const has: { h: Waiting['has'][number]; kind: string }[] = [];
      const place = placeOf(own), left = (): void => own.setSharedPluginData?.(SHEET_NS, SHEET_PIECE, `?${JSON.stringify({ ...plan.component, row: name, look: lookAs('row', row), place, has: has.map(({ h, kind }) => ({ ...h, ...(looks.has(kind) ? { done: looks.get(kind) } : {}) })) } satisfies Waiting)}`);
      const waits = <T extends PartNode>(x: PartNode, kind: string, words: string | undefined, ready: Promise<T | void>): Promise<T | void> => {
        has.push({ h: { id: String(x.id), name: String(x.name), ...(words === undefined ? {} : { words }), bare: lookAs(words === undefined ? `bare ${kind}` : 'bare text', x) }, kind });
        return ready.then((t) => { if (!looks.has(kind) && !own.removed && !(x as unknown as PNode).removed) { lookAs(kind, x); left(); } return t; });
      };
      // Everything that waits, made in one go and waited for together: the texts in their styles, and a swatch in its own.
      nest = row;
      const parts = cells.map((c, i) => {
        const width = i ? w : NAME_COL, p = c.paint, variable = variables[i], drawn = !!p && (!('var' in p) || !!variable), room = width - (drawn ? 38 : 0);
        // Asked of the section, which shows the modes the swatch will have in it: a row that isn't in the sheet yet may show others.
        const note = c.note ?? (variable ? hexFor(variable, into as unknown as PNode) : undefined);
        if (p && 'var' in p && !note) undrawn(c.text);
        const sw = drawn ? swatch(p!, variable) : undefined;
        if (sw) wait(sw);
        const styled = sw && waits(sw, `swatch ${JSON.stringify(p)}`, undefined, 'style' in p! ? inStyle(sw, p.style) : Promise.resolve());
        const texts = ([[c.text, head ? 'note' : 'small', head || !i ? 'quiet' : 'ink'], [note, 'note', 'quiet']] as const).flatMap(([said, face, ink]) => {
          if (!said) return [];
          const words = breakName(said, room), as = face === 'note' ? 'Note' : 'Text', ready = k.text(as, words, face, ink);
          return [waits(last!, `${as} ${face} ${ink}`, words, ready) as Promise<PartNode>];
        });
        return { width, room, sw, texts, styled };
      });
      nest = null;
      left();
      /** Whether somebody has deleted the row or a layer that waits in it, or taken one out. */
      const apart = (): boolean => own.removed === true || [...waiting].some(([x, r]) => r === row && (x.removed || strayed(x)));
      let ready: PartNode[][];
      try { ready = await Promise.all(parts.map((c) => Promise.all(c.texts))); await Promise.all(parts.map((c) => c.styled)); }
      catch (e) { if (apart()) throw new SheetStopped('apart'); throw e; }
      if (apart()) throw new SheetStopped('apart');
      waiting.clear();
      // From here to `put`, nothing waits.
      for (const [i, { width, room, sw }] of parts.entries()) {
        const cell = k.frame(i ? 'Value' : 'Name', 'HORIZONTAL', { itemSpacing: 10 }), text = k.frame('Words', 'VERTICAL', { itemSpacing: 2 });
        for (const x of ready[i]) { hold(text, x); k.wide(x, room); }
        k.wide(text, room);
        if (sw) hold(cell, sw);
        hold(cell, text);
        k.wide(cell, width);
        hold(row, cell);
      }
      k.ruled(row);
      put(into, row);
      await seal(row);
    }
    /** A 28px square of the color itself: bound to its variable, so it repaints with the file, or the raw color. */
    function swatch(p: NonNullable<SheetCell['paint']>, variable: PanelVariable | null): PartNode {
      const f = k.frame('Swatch');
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
      return f;
    }
    /** A color style, which Figma sets in its own time. */
    async function inStyle(f: PartNode, id: string): Promise<void> {
      try { await (f as { setFillStyleIdAsync?(id: string): Promise<void> }).setFillStyleIdAsync?.(id); } catch { undrawn(id); }
    }

    // THE MEASUREMENTS, once the host has laid the sheet out: today's redlines, over a real copy (`spec-panel.ts`).
    await on.pause();
    const face = { family: 'Inter', style: 'Regular' };
    let loaded = true;
    try { await api.loadFontAsync(face); } catch { loaded = false; }
    // The earlier sheets' components, asked for while this one can still be told from an edited one: at the end each is read, and goes,
    // with nothing in between. A copy put on one since has none here, and reads as somebody's.
    for (const [id, m] of await mainsOf(...earlier.map((x) => x.e).filter((e) => !e.removed))) mains.set(id, m);
    if (n.removed) throw new SheetStopped('deleted');
    // Before the measurements, which move what is on a stage: whether anybody changed the sheet meanwhile.
    touched = await changed();
    // Their words as drawn, while they are known to be.
    if (!touched) recordExamples(n);
    const whole = staged.filter((s) => within(s.spec) && within(s.stage));
    cut ||= whole.length < staged.length || pieces.some((p) => !within(p.of));
    await drawRedlines(api as unknown as SpecApi, sheet as unknown as PNode, whole, [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { ...REDLINE } }], loaded ? face : undefined, { misses: { push: (...m: string[]) => { m.forEach(undrawn); return 0; } } as unknown as string[] });
    for (const t of typed) if (within(t.copy)) markTyping(t);
  } catch (e) {
    if (n.removed) { takeBack(false); throw new SheetStopped('deleted'); }
    let theirs = false, keep = false;
    { try { theirs = cut || (touched ?? await changed()); for (const h of homes.values()) theirs ||= await writtenIn(h.fresh); keep = theirs || moved(); } catch { theirs = keep = true; } }
    takeBack(keep);
    if (!keep) throw e;
    // One that was only moved is still the draw's own unfinished sheet, for the next draw to replace.
    if (theirs) n.setSharedPluginData?.(SHEET_NS, SHEET_OPEN, '');
    on.left?.();
    throw e;
  }
  if (n.removed) throw new SheetStopped('deleted');
  // One that isn't whole keeps the name that says so, and is somebody's edit from here on. No earlier sheet makes way for it.
  if (cut) { n.setSharedPluginData?.(SHEET_NS, SHEET_OPEN, ''); return { ...out, cut, sheet }; }
  if (n.name === `${plan.title} specs${UNFINISHED}`) n.name = `${plan.title} specs`;
  // The sheet as drawn. Where somebody changed it, it gets no print, so the next draw keeps it as an edited one.
  if (!touched) n.setSharedPluginData?.(SHEET_NS, SHEET_PRINT, await panelPrint(apartFromWriting(n), false, mains));
  n.setSharedPluginData?.(SHEET_NS, SHEET_OPEN, '');

  // THE EARLIER SHEET, only now that this one stands. Everything the host is asked comes first. Then the writing moves and the
  // earlier sheets go in one step, so nobody can delete the new sheet between the two.
  let at: { x: number; y: number } | null = null;
  const written = new Set<string>(), read: { e: PNode; same: boolean; unsure: boolean; theirs: { id: string; frame: PNode }[] }[] = [];
  for (const [id, h] of homes) if (await writtenIn(h.fresh)) written.add(id);
  /** Whether an earlier one is where it was when this draw began. */
  const stands = (e: PNode): boolean => !e.removed && earlier.some((x) => x.e === e && x.home === String((e.parent as PNode | null)?.id));
  // A finished one first: the new sheet takes its place before an unfinished one's.
  for (const { e } of [...earlier].sort((a, b) => (a.e.removed || b.e.removed ? 0 : dataOf(a.e, SHEET_OPEN).length - dataOf(b.e, SHEET_OPEN).length))) {
    // One somebody deleted, or took off its page or into a group, while this one was drawn is no longer this draw's to replace.
    if (!stands(e)) continue;
    // The writing last, so words typed while the rest is read are found too. An unfinished sheet with writing is kept whole.
    const unfinished = !!dataOf(e, SHEET_OPEN), was = await sheetRead(e, mains);
    // Words an earlier build's print never read: where they are the new sheet's too, nothing on it is anybody's.
    const same = was === 'same' || (was === 'unsure' && showSame(apartFromWriting(e) as unknown as SgNode, apartFromWriting(n) as unknown as SgNode, mains));
    if (!stands(e)) continue;
    const theirs = await writingOn(e);
    read.push({ e, same: same && !(unfinished && theirs.length), unsure: was === 'unsure' && !same, theirs });
  }
  if (n.removed) throw new SheetStopped('deleted');
  /** Where a section's writing goes, while that section is still in the new sheet. */
  const home = (id: string): Home | undefined => { const h = homes.get(id); return h && within(h.into as unknown as PNode) ? h : undefined; };
  /** Whether a new frame still says only its mark, asked at the moment it would go. */
  const blank = (h: Home): boolean => { const f = h.fresh as unknown as PNode, kids = f.children ?? []; return kids.length === 1 && kids[0].characters === h.mark; };
  const settle = (id: string, frame: PNode): void => {
    const h = homes.get(id)!;
    // Somebody may have written in the new frame already, or taken it somewhere else: then both stay.
    if (!h.filled) { h.filled = true; out.written++; const f = h.fresh as unknown as PNode; if (!f.removed && String((f.parent as PNode | null)?.id) === String(h.into.id) && !written.has(id) && blank(h)) f.remove?.(); }
    h.into.appendChild?.(frame as unknown as PartNode);
  };
  const stay: { id: string; frame: PNode }[] = [], edited: { e: PNode; unsure: boolean }[] = [];
  // Refused here, the set keeps the sheet it had, and this one goes unless somebody has changed or moved it.
  try { on.claim?.(n); if (!moved()) takeOrder(page, n, read.map((x) => x.e).filter(stands)); } catch (e) { if (!touched && !written.size && !moved()) takeBack(false); throw e; }
  // Its own place, asked while the ones it replaces still say where they were.
  const own = on.place && !moved() ? on.place(n, read.map((x) => x.e)) : null;
  const were: Box[] = [];
  for (const { e, same, unsure, theirs } of read) {
    if (!stands(e)) continue;
    if (same && theirs.every((t) => home(t.id))) {
      for (const t of theirs) settle(t.id, t.frame);
      if (onPage(e)) { at ??= { x: e.x ?? 0, y: e.y ?? 0 }; were.push(boxOf(e)); } removeOwn(e, SPEC_PANEL_KEY); out.replaced++;
    } else { out.kept++; if (unsure) out.unsure++; edited.push({ e, unsure }); stay.push(...theirs); }
  }
  // Copied from a sheet that stays, and only where nothing written has the place already: a copy at each redraw would pile up.
  const free = new Set([...homes].filter(([id, h]) => !h.filled && home(id) && !written.has(id)).map(([id]) => id));
  for (const t of stay) if (free.has(t.id) && !t.frame.removed) { const c = (t.frame as unknown as { clone?(): PNode }).clone?.(); if (c) settle(t.id, c); }
  // In the place of the sheet it replaced, unless it would cover more there of what is on the page: then it stays where it was drawn,
  // clear of everything. One somebody has moved already stays where they put it.
  const there = at && { ...boxOf(n), ...at }, clear = there && !(page.children as readonly PNode[]).some((c) => c !== n && !c.removed && c.visible !== false && coversMore([there], were, boxOf(c)));
  const to = own ?? (clear ? at : null);
  if (to && !moved()) { n.x = to.x; n.y = to.y; }
  if (on.aside) for (const { e, unsure } of edited) if (stands(e)) await on.aside(e, unsure);
  n.setSharedPluginData?.(SHEET_NS, SHEET_FROM, plan.print);
  return { ...out, drawn: true, sheet };
};
