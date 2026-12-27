/**
 * THE "ABOUT THIS LIBRARY" FRAME (#2858, owner decisions Q443 A and Q479) — the library's versions, on the Cover page.
 *
 * WHERE. On the Cover page, BESIDE the file's thumbnail frame (Q479.1 A): `ABOUT_GAP` to its right, top-aligned. The
 * thumbnail stays the brand's, and the tool's text never shows in the file browser. A Cover page with no thumbnail
 * frame gets the frame `ABOUT_GAP` right of whatever is on the page, or at the origin of an empty one. A redraw takes
 * the place of the frame it replaces, so a frame a designer moved stays where they put it.
 *
 * WHAT. `library-about.ts`'s `aboutContent`: the engine, the token contract, the date of the Update that drew it, and
 * what changed in the latest release. The executor revision is not shown (Q479.5 A).
 *
 * CANVAS FURNITURE, redrawn on every Update that writes (`update-apply.ts`), and the dry run says when it is due:
 * missing, or drawn for another engine or contract (`aboutDue`). The frame carries shared plugin data `prism3`/`about`:
 * the engine and contract it was drawn for, its date, and its fingerprint as drawn (`aboutPrint`). A redraw removes the old frame only while it still matches that fingerprint. An edited one is kept: renamed
 * "About this library (edited)", moved below the new frame, its tag cleared so no later Update touches it, and named
 * in the run's result. The engine it was drawn for is the "from" the publish description names.
 *
 * NEVER THROWS FOR A MISSING PAGE. A file where Set up file never ran has no Cover page: nothing is drawn, and the
 * outcome says why. A font the host will not load falls back as `file-components.ts`'s `makeText` does, and is named.
 *
 * THE TYPE IS THE BRAND'S TEXT STYLES (#6684): the title and the values in the title styles nearest 32 and 20 px, the rest
 * in the body styles nearest 16, 14 and 13, else the group's font by its variables, else Inter (`brand-type.ts`).
 *
 * HELD FOR THE OWNER, every number here, and the frame's look: the wireframe drew it at 720 × 960.
 */
import { ENGINE_VERSION, CONTRACT_VERSION } from '@prism3/engine';
import { TAXONOMY } from './file-taxonomy';
import { BOLD, REGULAR, SEMIBOLD, autoLayout, fontKey, makeText, solid, type FNode, type FileComponentsApi } from './file-components';
import { attach, brandType, layerKey, loadLooks, looksFor, stylesOf, wear, type Look, type Styles, type TypeApi } from './brand-type';
import { fingerprintOf, fnv, type SgNode } from './style-guide';
import { aboutContent, type ReleaseIndex } from './library-about';

export const ABOUT_NS = 'prism3';
export const ABOUT_KEY = 'about';
export const ABOUT_NAME = 'About this library';
export const ABOUT_EDITED = `${ABOUT_NAME} (edited)`;
export const ABOUT_WIDTH = 720;
export const ABOUT_HEIGHT = 960;
/** Space between the thumbnail and the frame, and between the frame and an edited copy kept below it, in px. */
export const ABOUT_GAP = 40;

/** What the frame records about itself. */
export type AboutRecord = { engine: string; contract: string; updated: string; print: string };

/** The node surface read and written here: optional-everything, so real `SceneNode`s and the shims satisfy it. */
export type ANode = FNode & {
  readonly id?: string;
  readonly type?: string;
  x?: number;
  y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly parent?: unknown;
  readonly textStyleId?: unknown;
  readonly children?: readonly ANode[];
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
  remove?(): void;
  clipsContent?: unknown;
  textAutoResize?: unknown;
};
export type AboutPage = { readonly id?: string; readonly name?: string; readonly children: readonly ANode[]; appendChild(child: unknown): void };
export type AboutRoot = { readonly children?: readonly unknown[] };
export type AboutApi = Pick<FileComponentsApi, 'createFrame' | 'createText' | 'loadFontAsync'> & TypeApi & {
  getFileThumbnailNodeAsync?(): Promise<unknown>;
};

/**
 * THE FRAME'S PRINT, SECOND FORM (#5899). The first is the style guide's `fingerprintOf`, which doesn't read a link, an
 * underline, letter case, spacing, an alignment, an annotation or a prototype link, so a frame with one read as untouched
 * and was removed. The second adds `ABOUT_FIELDS`. A frame recorded in the first form is still compared in it, and then
 * with what Prism3 has drawn since the frame's first version (`AS_DRAWN`): one field off, and it's a person's.
 *
 * A field Figma won't give reads as empty. The place of a layer isn't read: auto layout sets it, and a layer taken out of
 * auto layout shows in `layoutPositioning`.
 *
 * THE THIRD FORM (#6684) is the second with a text in a text style read by the style, as a style-guide table's print is: the
 * fields the style sets (`OF_STYLE`) and the sizes measured from its font are left out, so a new theme isn't an edit. Setting
 * one by hand takes the style off in Figma, which the print reads; an underline doesn't (#1567), so it is still read.
 */
const PRINT_V2 = '2:', PRINT_V3 = '3:';
/** The third form's stand-in while the styles go on: the second, with every text read by its face, in a style or not. */
const PRINT_FACES = 'f:';
const OF_STYLE: ReadonlySet<string> = new Set(['textCase', 'letterSpacing', 'lineHeight', 'paragraphSpacing', 'paragraphIndent', 'listSpacing',
  'hangingPunctuation', 'hangingList', 'leadingTrim', 'openTypeFeatures', 'fontFamily', 'fontStyle', 'fontSize', 'fontWeight']);
const ABOUT_FIELDS = [
  // text
  'hyperlink', 'textDecoration', 'textCase', 'letterSpacing', 'lineHeight', 'textAlignHorizontal', 'textAlignVertical', 'textAutoResize',
  'textTruncation', 'maxLines', 'paragraphSpacing', 'paragraphIndent', 'listSpacing', 'hangingPunctuation', 'hangingList', 'leadingTrim', 'openTypeFeatures',
  // place and shape
  'rotation', 'layoutPositioning', 'layoutAlign', 'layoutGrow', 'layoutWrap', 'counterAxisSpacing', 'primaryAxisAlignItems', 'counterAxisAlignItems',
  'counterAxisAlignContent', 'layoutSizingHorizontal', 'layoutSizingVertical', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'constraints',
  'itemReverseZIndex', 'strokesIncludedInLayout', 'clipsContent', 'overflowDirection', 'cornerSmoothing', 'targetAspectRatio',
  // strokes
  'dashPattern', 'strokeCap', 'strokeJoin', 'strokeMiterLimit', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight',
  // what a person attaches
  'annotations', 'reactions', 'boundVariables', 'layoutGrids', 'gridStyleId', 'exportSettings', 'isMask', 'devStatus',
] as const;
const read = (n: ANode, k: string): unknown => { try { return (n as Record<string, unknown>)[k]; } catch { return undefined; } };
/** A value as text: `figma.mixed` by that word, numbers to 4 places, keys sorted. */
const plain = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (typeof x === 'symbol' ? 'mixed' : typeof x === 'number' ? Math.round(x * 1e4) / 1e4
  : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '';
const listsOf = (n: ANode): { listOptions?: { type?: unknown }; indentation?: unknown }[] => {
  try { return (n as { getStyledTextSegments?(f: string[]): [] }).getStyledTextSegments?.(['listOptions', 'indentation']) ?? []; } catch { return []; }
};
const everyLayer = (n: ANode, root = true): { n: ANode; root: boolean }[] => [{ n, root }, ...(n.children ?? []).flatMap((c) => everyLayer(c, false))];

/** The frame with its texts in other styles than they are: `style` answers for each layer. */
const viewOf = (frame: ANode, style: (n: ANode) => string | undefined): ANode => {
  const seen = new Map<unknown, ANode>();
  const view = (n: ANode): ANode => {
    const had = seen.get(layerKey(n));
    if (had) return had;
    const v = new Proxy({} as ANode, { get: (_t, k) => {
      if (k === 'textStyleId') return style(n) ?? n.textStyleId;
      if (k === 'children') return n.children?.map(view);
      if (k === 'parent') return n.parent && n !== frame ? view(n.parent as ANode) : n.parent;
      const x = (n as Record<PropertyKey, unknown>)[k];
      if (k === 'boundVariables' && style(n) === '') return Object.fromEntries(Object.entries(x ?? {}).filter(([f]) => !OF_STYLE.has(f)));
      return typeof x === 'function' ? x.bind(n) : x;
    } });
    seen.set(layerKey(n), v);
    return v;
  };
  return view(frame);
};
const aboutPrint = async (layer: ANode, form = PRINT_V3, as?: Styles): Promise<string> => {
  const frame = form === PRINT_FACES ? viewOf(layer, (n) => (n.type === 'TEXT' ? '' : undefined)) : as?.size ? viewOf(layer, (n) => as.get(layerKey(n))) : layer;
  const third = form === PRINT_V3;
  const field = (n: ANode, k: string): unknown => {
    const v = read(n, k), style = third && read(n, 'textStyleId');
    if (typeof style !== 'string' || !style) return v;
    return OF_STYLE.has(k) ? null : k === 'boundVariables' ? Object.fromEntries(Object.entries(v ?? {}).filter(([f]) => !OF_STYLE.has(f))) : v;
  };
  const s = everyLayer(frame).map(({ n, root }) => plain([ABOUT_FIELDS.map((k) => field(n, k)), root ? null : read(n, 'locked'),
    listsOf(n).map((x) => [x.listOptions, x.indentation])])).join('\n');
  return `${form}${await fingerprintOf(frame as unknown as SgNode, third ? { bindings: true, overrides: true, measured: true } : {})}${fnv(s, false)}${fnv(s, true)}`;
};

const none = (v: unknown): boolean => v === null || v === '' || v === false || v === 0 || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Object.keys(v as object).length);
const is = (want: unknown) => (v: unknown): boolean => v === want;
/** What each field reads on a frame Prism3 drew, for a print that didn't record it. `drawAbout` has set the same ones
 *  since the frame's first version, and the rest are Figma's own for a new layer. */
const AS_DRAWN: Partial<Record<(typeof ABOUT_FIELDS)[number], (v: unknown, n: ANode, root: boolean) => boolean>> = {
  hyperlink: none, textDecoration: is('NONE'), textCase: is('ORIGINAL'), textAlignHorizontal: is('LEFT'), textAlignVertical: is('TOP'), textTruncation: is('DISABLED'),
  paragraphSpacing: none, paragraphIndent: none, listSpacing: none, rotation: none, dashPattern: none, annotations: none, reactions: none, boundVariables: none,
  layoutGrids: none, exportSettings: none, isMask: none, devStatus: none, layoutPositioning: is('AUTO'), primaryAxisAlignItems: is('MIN'), counterAxisAlignItems: is('MIN'),
  letterSpacing: (v) => (v as { value?: unknown }).value === 0,
  lineHeight: (v, n) => (v as { unit?: unknown }).unit === 'PIXELS' && (v as { value?: unknown }).value === Math.round(Number(n.fontSize) * 1.4),
  clipsContent: (v, _n, root) => !root || v === true,
};
const asDrawn = (frame: ANode): boolean => everyLayer(frame).every(({ n, root }) =>
  Object.entries(AS_DRAWN).every(([k, holds]) => { const v = read(n, k); return v === undefined || (typeof v !== 'symbol' && holds(v, n, root)); })
  && listsOf(n).every((x) => (x.listOptions?.type ?? 'NONE') === 'NONE' && !x.indentation) && (root || !read(n, 'locked')));

/** Whether a person changed the frame since Prism3 drew it. */
const editedBy = async (frame: ANode, print: string): Promise<boolean> =>
  [PRINT_V3, PRINT_V2, PRINT_FACES].some((f) => print.startsWith(f)) ? (await aboutPrint(frame, print.slice(0, 2))) !== print : (await fingerprintOf(frame as unknown as SgNode)) !== print || !asDrawn(frame);

/** The Cover page, by the taxonomy's name: a page whose children can be read. */
export const coverPage = (root: AboutRoot): AboutPage | null =>
  ((root.children ?? []) as AboutPage[]).find((p) => typeof p.name === 'string' && p.name.trim() === TAXONOMY.cover && Array.isArray(p.children)) ?? null;

const recordOf = (n: ANode): AboutRecord | null => {
  const raw = n.getSharedPluginData?.(ABOUT_NS, ABOUT_KEY) ?? '';
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Partial<AboutRecord>;
    return { engine: String(r.engine ?? ''), contract: String(r.contract ?? ''), updated: String(r.updated ?? ''), print: String(r.print ?? '') };
  } catch { return { engine: '', contract: '', updated: '', print: '' }; }
};

/** The frame Prism3 drew on the page, and its record. */
const ownFrame = (page: AboutPage): { frame: ANode; record: AboutRecord } | null => {
  for (const n of page.children) {
    const record = recordOf(n);
    if (record) return { frame: n, record };
  }
  return null;
};

/**
 * WHAT AN UPDATE OWES THE FRAME, read without writing: `no-cover` (nothing can be drawn), `missing`, `stale` (drawn
 * for another engine or contract, which `from` names), or `current`. Only `missing` and `stale` are work on their own;
 * any Update that writes redraws a `current` frame too, for its date.
 */
export type AboutDue =
  | { state: 'no-cover' }
  | { state: 'missing' }
  | { state: 'stale'; from: { engine: string; contract: string }; edited?: true }
  | { state: 'current'; edited?: true };

/** `edited`: the frame no longer matches the fingerprint it was drawn with, so a redraw keeps it aside (#2858 review). */
export const aboutDue = async (root: AboutRoot, engine: string = ENGINE_VERSION, contract: string = CONTRACT_VERSION): Promise<AboutDue | undefined> => {
  if (!root.children) return undefined;
  const page = coverPage(root);
  if (!page) return { state: 'no-cover' };
  const own = ownFrame(page);
  if (!own) return { state: 'missing' };
  const edited = await editedBy(own.frame, own.record.print) ? { edited: true as const } : {};
  if (own.record.engine !== engine || own.record.contract !== contract) return { state: 'stale', from: { engine: own.record.engine, contract: own.record.contract }, ...edited };
  return { state: 'current', ...edited };
};

/** Whether the frame is work for an Update on its own. */
export const aboutIsWork = (d: AboutDue | undefined): boolean => d?.state === 'missing' || d?.state === 'stale';

/** WHEN THE FRAME IS THE ONLY WORK (owner decision Q498 B): the run saves no named version, since no set changes and Q7's
 *  version is the way back for a set. The dry run's line and the run log's, each said plainly. DRAFT wording. */
export const ABOUT_ONLY_CHECK = `No version is saved first — only ${ABOUT_NAME} changes, no set.`;
export const ABOUT_ONLY_DONE = `No version saved first — only ${ABOUT_NAME} changed, no set.`;

/** The dry run's line for the frame, or ''. DRAFT wording. */
export const aboutDueLine = (d: AboutDue | undefined): string =>
  d?.state === 'missing' ? `${ABOUT_NAME}: to draw on the Cover page.`
    : d?.state === 'stale' ? `${ABOUT_NAME}: to redraw for engine ${ENGINE_VERSION} (drawn for ${d.from.engine || 'an unknown engine'}).${d.edited ? ` Your edited copy will be kept aside, named "${ABOUT_EDITED}".` : ''}`
      : d?.state === 'current' && d.edited ? `${ABOUT_NAME}: edited by hand. An Update that writes keeps your copy aside, named "${ABOUT_EDITED}", and draws a new one.`
        : '';

export type AboutOutcome = {
  /** True when the frame was drawn. */
  drawn: boolean;
  /** Why it was not, when it was not. */
  skipped?: string;
  /** #6016: Figma refused the write, so the run is a warning. */
  refused?: true;
  /** The engine the previous frame was drawn for, when there was one. */
  from?: string;
  /** True when an earlier frame was replaced rather than a first one drawn. */
  replaced?: boolean;
  /** The name of an edited frame kept aside. */
  kept?: string;
  fontMisses: string[];
};

/** The result's line for the frame. DRAFT wording. */
export const aboutLine = (o: AboutOutcome | undefined): string => {
  if (!o) return '';
  if (!o.drawn) return `${ABOUT_NAME}: not drawn, ${o.skipped}.`;
  const kept = o.kept ? ` Your edited copy is kept below it, named "${o.kept}".` : '';
  const fonts = o.fontMisses.length ? ` ${o.fontMisses.join('; ')}.` : '';
  return `${ABOUT_NAME}: ${o.replaced ? 'redrawn' : 'drawn'} on the Cover page.${kept}${fonts}`;
};

const INK = '#1B1F24';
const INK_2 = '#56606B';
const LINE = '#D8DDE2';
const PAPER = '#FFFFFF';

const fillWidth = (n: ANode): void => {
  n.layoutAlign = 'STRETCH';
  n.textAutoResize = 'HEIGHT';
};

/** Every font and size the frame sets, which the brand's looks are read for before the draw. */
const TYPE = [[BOLD, 32], [SEMIBOLD, 20], [REGULAR, 16], [REGULAR, 14], [REGULAR, 13]] as const;
/** What the brand gives a text drawn in `font` at `size`: a title style where it's bold, else a body one. */
type LooksAt = (font: { style: string }, size: number) => Look[];

/** Build the frame's nodes, unplaced. `worn`: the brand look each text took, for `attach`. */
const buildFrame = (api: AboutApi, words: ReturnType<typeof aboutContent>, looksAt: LooksAt, loaded: Set<string>, misses: string[], worn: Map<ANode, Look>): ANode => {
  const text = (font: { family: string; style: string }, size: number, color: string, s: string): ANode => {
    const brand = looksAt(font, size), look = brand.find((l) => loaded.has(fontKey(l.font)));
    if (brand.length && look !== brand[0]) misses.push(`${fontKey(brand[0].font)} unavailable`);
    // The brand's look goes over the plain text, whose own font is no miss then.
    const t = makeText(api as FileComponentsApi, { font, size, lineHeight: Math.round(size * 1.4), letterSpacing: 0, color, text: s }, loaded, look ? [] : misses) as ANode;
    if (look) { wear(t, look); t.characters = s; worn.set(t, look); }
    t.name = s.split('\n')[0].slice(0, 40);
    fillWidth(t);
    return t;
  };
  const frame = api.createFrame() as ANode;
  frame.name = ABOUT_NAME;
  autoLayout(frame, { dir: 'VERTICAL', itemSpacing: 32, padding: 48 });
  frame.primaryAxisSizingMode = 'FIXED';
  frame.counterAxisSizingMode = 'FIXED';
  frame.resize?.(ABOUT_WIDTH, ABOUT_HEIGHT);
  frame.fills = solid(PAPER);
  frame.strokes = solid(LINE);
  frame.clipsContent = true;
  frame.appendChild?.(text(BOLD, 32, INK, words.title));
  const rows = api.createFrame() as ANode;
  rows.name = 'Versions';
  autoLayout(rows, { dir: 'VERTICAL', itemSpacing: 16 });
  rows.layoutAlign = 'STRETCH';
  rows.fills = [];
  for (const r of words.rows) {
    const row = api.createFrame() as ANode;
    row.name = r.label;
    autoLayout(row, { dir: 'VERTICAL', itemSpacing: 4 });
    row.layoutAlign = 'STRETCH';
    row.fills = [];
    row.appendChild?.(text(REGULAR, 14, INK_2, r.label));
    row.appendChild?.(text(SEMIBOLD, 20, INK, r.value));
    if (r.note) row.appendChild?.(text(REGULAR, 14, INK_2, r.note));
    rows.appendChild?.(row);
  }
  frame.appendChild?.(rows);
  const rule = api.createFrame() as ANode;
  rule.name = 'Rule';
  rule.resize?.(ABOUT_WIDTH - 96, 1);
  rule.layoutAlign = 'STRETCH';
  rule.fills = solid(LINE);
  frame.appendChild?.(rule);
  if (words.heading) {
    const changed = api.createFrame() as ANode;
    changed.name = 'What changed';
    autoLayout(changed, { dir: 'VERTICAL', itemSpacing: 12 });
    changed.layoutAlign = 'STRETCH';
    changed.fills = [];
    changed.appendChild?.(text(SEMIBOLD, 20, INK, words.heading));
    if (words.counts) changed.appendChild?.(text(REGULAR, 16, INK_2, words.counts));
    if (words.changes.length) changed.appendChild?.(text(REGULAR, 16, INK, words.changes.map((l) => `• ${l}`).join('\n')));
    frame.appendChild?.(changed);
  }
  frame.appendChild?.(text(REGULAR, 13, INK_2, words.footer));
  return frame;
};

/** The box of what is on a page, or null for an empty one. */
const contentBox = (page: AboutPage): { right: number; top: number } | null => {
  const ns = page.children.filter((n) => typeof n.x === 'number' && typeof n.y === 'number');
  if (!ns.length) return null;
  return { right: Math.max(...ns.map((n) => (n.x as number) + (n.width ?? 0))), top: Math.min(...ns.map((n) => n.y as number)) };
};

/**
 * DRAW (or redraw) THE FRAME on the Cover page. `updated` is the run's date, `YYYY-MM-DD`. Never throws for a missing
 * page or font; a refused host write is the caller's to catch.
 */
export const drawAbout = async (
  api: AboutApi, root: AboutRoot,
  o: { updated: string; engine?: string; contract?: string; ix?: ReleaseIndex },
): Promise<AboutOutcome> => {
  const page = coverPage(root);
  if (!page) return { drawn: false, skipped: 'the file has no Cover page. Run Update file — its first run sets the file up', fontMisses: [] };
  const engine = o.engine ?? ENGINE_VERSION;
  const contract = o.contract ?? CONTRACT_VERSION;
  const thumb = ownFrame(page) ? null : (await api.getFileThumbnailNodeAsync?.().catch(() => null)) as ANode | null | undefined;
  const type = await brandType(api);
  // One look for each, the nearest style or the font by its variables. A variable is read on a layer already on the page, for its modes.
  const looksAt: LooksAt = (font, px) => {
    const all = looksFor(type, ownFrame(page)?.frame ?? page.children[0], { group: font.style === REGULAR.style ? 'body' : 'title', px, weight: font.style === REGULAR.style ? 'regular' : 'bold' });
    return all.filter((l, i) => !i || l.bind);
  };
  const loaded = await loadLooks(api, [REGULAR, SEMIBOLD, BOLD, ...TYPE.flatMap(([f, px]) => looksAt(f, px).map((l) => l.font))]);
  // Read once the fonts are here, so an edit made while they loaded is kept aside too.
  const own = ownFrame(page);
  const edited = own ? await editedBy(own.frame, own.record.print) : false;
  // Where it goes: where the old one was, else beside the thumbnail frame on this page, else past the page's content.
  let at = { x: 0, y: 0 };
  if (own) at = { x: own.frame.x ?? 0, y: own.frame.y ?? 0 };
  else {
    const box = thumb && page.children.includes(thumb) ? { right: (thumb.x ?? 0) + (thumb.width ?? 0), top: thumb.y ?? 0 } : contentBox(page);
    if (box) at = { x: box.right + ABOUT_GAP, y: box.top };
  }
  const misses: string[] = [], worn = new Map<ANode, Look>();
  const frame = buildFrame(api, aboutContent({ updated: o.updated, engine, contract, ix: o.ix }), looksAt, loaded, misses, worn);
  page.appendChild(frame);
  frame.x = at.x;
  frame.y = at.y;
  // Locking the frame is no edit to keep a copy for, so the new one is locked too (#5899).
  if (own && read(own.frame, 'locked') === true) (frame as { locked?: boolean }).locked = true;
  const out: AboutOutcome = { drawn: true, fontMisses: [...new Set(misses.map((m) => m.split(' — ')[0]))], ...(own ? { from: own.record.engine, replaced: true } : {}) };
  if (own && edited) {
    own.frame.name = ABOUT_EDITED;
    own.frame.setSharedPluginData?.(ABOUT_NS, ABOUT_KEY, '');
    // Below the new frame, and below any copy kept aside before, so two edited copies never sit on each other.
    const kept = page.children.filter((n) => n !== own.frame && n.name === ABOUT_EDITED).map((n) => (n.y ?? 0) + (n.height ?? 0));
    own.frame.y = Math.max(at.y + (frame.height ?? ABOUT_HEIGHT), ...kept) + ABOUT_GAP;
    out.kept = ABOUT_EDITED;
  } else if (own) own.frame.remove?.();
  const keep = (print: string): void => frame.setSharedPluginData?.(ABOUT_NS, ABOUT_KEY, JSON.stringify({ engine, contract, updated: o.updated, print } satisfies AboutRecord));
  // Recorded by faces before the styles go on, a wait each: closed in between, the next run finds this frame, unedited, and
  // replaces it. Then as it stands, only if it reads as it did before the waits: a change made meanwhile is somebody's.
  const whole = await aboutPrint(frame, PRINT_V3, stylesOf(worn));
  keep(await aboutPrint(frame, PRINT_FACES));
  const refused = await attach(worn);
  try { if ((await aboutPrint(frame, PRINT_V3, refused)) === whole) keep(await aboutPrint(frame)); } catch { /* the one by faces stays */ }
  return out;
};
