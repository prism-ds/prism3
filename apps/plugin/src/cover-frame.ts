/**
 * THE LIBRARY COVER (#2859; redesigned #2915, owner decision Q1–Q5 A) — the library's name and the engine version,
 * 1920 × 1080, as the file thumbnail.
 *
 * WHAT (Q1 A, the reference as it is: simple, a good-looking start a team will change). A plain page ground; the
 * library's name centered in the brand's display face and color at a moderate size; a small subtitle under it
 * ("Design system", Q2 A, DRAFT wording); the version small at bottom-left (`v0.237.0`, Q3 A); and an empty logo slot
 * top-right (Q4 A). The name is `BrandInput.name`, else the brand's id made readable (`prism3` → "Prism3", Q5 A), and
 * then the dry run and the result say no display name is set. The contract, the date and what changed are the About
 * frame's (#2858), which sits beside it.
 *
 * BOUND, SO A THEME MOVES IT LIVE (Q?3 A). The frame's fill binds `<root>/color/background/primary`; the name's ink
 * `<root>/color/text/brand`, the subtitle's and the version's `<root>/color/text/secondary`. Every one holds 4.5:1 on
 * that ground in every example brand and mode (`test-cover-frame.ts` measures it), though the name, at 120 px, would
 * need only 3:1. A file with no such variable yet gets placeholders,
 * bound by the first Update that finds the variable, and only while the placeholder is still there
 * (`furniture-templates.ts`'s `bindBackdrop` rule): a fill or font a designer changed is theirs.
 *
 * THE TYPE IS THE BRAND'S TEXT STYLES (#6684, owner decision 2026-12-26): the name in the display style nearest 128 px, the
 * subtitle in the title style nearest 40 px, the version in the body style nearest 28 px. A file without one takes the
 * group's font by its variables, then Inter (`brand-type.ts`), and the next Update gives it the style once there is one. A
 * name too long for the cover takes the next smaller display size, until it fits (`dress`).
 *
 * THE LOGO SLOT (Q4 A, #2891). An empty frame named "Logo", top-right, tagged `cover-part` = `logo`. Update never reads
 * or writes inside it, and `coverPrint` leaves it out, so a logo pasted into it is not a hand edit: the name and the
 * version keep updating, and the name stays visible beside the logo.
 *
 * CANVAS FURNITURE, drawn by Set up file (Q?5 A) and kept current by every Update, unless Documentation has the cover
 * off (#2977, read by the callers). The frame carries shared plugin data `prism3`/`cover`: the engine, name and design
 * it was drawn for and its fingerprint (`coverPrint`); its parts carry `prism3`/`cover-part` = `brand` (the name),
 * `subtitle`, `version` or `logo`. AN UPDATE NEVER REPLACES THE FRAME, so the thumbnail pointer, the place a designer
 * moved it to and anything they added stay. An unedited cover is refreshed in place: the version, the name, and any
 * placeholder bound. An unedited cover drawn in the first design (#2859, a brand-color ground; its record has no
 * `design`) is redrawn in this one inside the same frame. A cover EDITED BY HAND is never redrawn (#2956): it keeps
 * every edit, the dry run and the result call it "(edited)", and only its tagged version text is set (Q?4 B). If that
 * text is gone, nothing is written and the result says so.
 *
 * WHY ITS OWN FINGERPRINT, not the style guide's `fingerprintOf`: that one reads each text's font and size, and a bound
 * display face moves both whenever Apply Theme changes the family, so every theme change would read as a hand edit.
 * `coverPrint` reads a text in a style by the style, a bound font by its variable, and leaves text geometry out; the version's characters are left out
 * too, since the Update writes them, and so is the logo slot, whatever it holds.
 *
 * A COVER IS DRAWN WHOLE OR NOT AT ALL (#5815). Every font it takes is loaded before the first layer is made (`loadFaces`),
 * so the draw never waits, and closing the plugin can't leave half of one. A write Figma refuses takes back every layer
 * the draw made, and a first-design cover being redrawn stays as it was. A text style can be given only with a wait, so the
 * texts are drawn in their styles' values, recorded by those (`byFace`), and given the styles after: closed in between, the
 * cover is whole, reads as unedited, and the next run finishes it.
 *
 * THE THUMBNAIL. Set only while `getFileThumbnailNodeAsync()` is Figma's default (`null`). A frame the designer chose
 * is never replaced, and the result names it.
 *
 * HELD FOR THE OWNER: every number here is the approved wireframe's (#2915, direction A), but for the two sizes #6684 set:
 * the name at 128 px, wrapping inside a 240 px inset; the subtitle 28 px under it at 40 px; the pair centered on the frame;
 * the version at 28 px and the 200 × 72 logo slot, each 96 px in from its corner. The leading and tracking below are for a
 * text in no style.
 */
import { ENGINE_VERSION } from '@prism3/engine';
import { attach, brandType, byTail, layerKey, loadLooks, looksFor, stylesOf, wear, type BrandType, type Face, type Look, type Styles, type TypeApi, type Want } from './brand-type';
import { REGULAR, SEMIBOLD, fontKey, solid, type FNode, type FileComponentsApi } from './file-components';
import { fnv } from './style-guide';
import { ABOUT_NAME, ABOUT_ONLY_CHECK, ABOUT_ONLY_DONE, coverPage as aboutCoverPage, plain } from './about-frame';
import { restoreInput, type SharedDataPort } from './persist-figma';
import { wholeDraw } from './doc-panel';

export const COVER_NS = 'prism3';
export const COVER_KEY = 'cover';
export const COVER_PART_KEY = 'cover-part';
export const COVER_NAME = 'Cover';
export const COVER_EDITED = `${COVER_NAME} (edited)`;
/** The design a cover was drawn in: 2 is #2915's. A record without one was drawn in #2859's first design. */
export const COVER_DESIGN = 2;
export const COVER_WIDTH = 1920;
export const COVER_HEIGHT = 1080;
/** The name and the subtitle wrap inside this inset, left and right. */
export const TEXT_INSET = 240;
/** The version and the logo slot sit this far in from their corners. */
export const EDGE_INSET = 96;
export const NAME_SIZE = 128;
/** Space between the name and the subtitle, in px. */
export const NAME_GAP = 28;
export const SUBTITLE_SIZE = 40;
export const VERSION_SIZE = 28;
export const LOGO_WIDTH = 200;
export const LOGO_HEIGHT = 72;
export const LOGO_NAME = 'Logo';
/** The name's smaller sizes where the file has no display style to step down to. */
const NAME_STEPS = [96, 72, 56, 40] as const;
/** The tallest the name stands: clear of the logo slot's band and the same below, its subtitle under it. */
const NAME_TALLEST = COVER_HEIGHT - 2 * (EDGE_INSET + LOGO_HEIGHT) - NAME_GAP - 1.3 * SUBTITLE_SIZE;
/** What the subtitle reads when drawn (Q2 A). DRAFT wording: it joins the wording pass. */
export const COVER_SUBTITLE = 'Design system';
/** Space between the cover and what a non-empty Cover page already holds, in px (the About frame's gap). */
export const COVER_GAP = 40;

/** The variables the cover binds, by the tail every brand's name ends in (`<root>/…`). */
export const GROUND_VARIABLE = 'color/background/primary';
export const NAME_INK_VARIABLE = 'color/text/brand';
export const TEXT_INK_VARIABLE = 'color/text/secondary';
/** The placeholders until the theme's variables exist. */
export const GROUND_PLACEHOLDER = '#FFFFFF';
export const NAME_INK_PLACEHOLDER = '#3D3A4D';
export const TEXT_INK_PLACEHOLDER = '#67696B';

/** What the version text reads (Q3 A). */
export const coverVersion = (engine: string = ENGINE_VERSION): string => `v${engine}`;
/** An id made readable (Q5 A): each word's first letter raised, hyphens and underscores to spaces (`prism3` →
 *  "Prism3", `harbor-fleet` → "Harbor Fleet"). */
export const readableId = (id: string): string =>
  id.split(/[-_\s]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || id;
/** The brand's name as the cover shows it: `name`, else the id made readable (Q5 A). */
export const brandNameOf = (brand: { id: string; name?: string } | null | undefined): string | null =>
  brand ? (brand.name?.trim() || readableId(brand.id)) : null;
/** The brand the file holds (`persist-figma.ts`), or null for none, an unreadable one, or a root that keeps no
 *  plugin data. */
export const savedBrand = (root: unknown): { id: string; name?: string } | null => {
  const r = root as Partial<SharedDataPort> | null;
  if (typeof r?.getSharedPluginData !== 'function') return null;
  try { return restoreInput(r as SharedDataPort); } catch { return null; }
};

/**
 * THE NAME TO SHOW, and, when it is the readable id because no display name is set, that name again (`unnamed`).
 * `brand` given: that name, and `unnamed` as the caller says. Not given: the brand the file holds.
 */
const nameFor = (root: unknown, o: { brand?: string | null; unnamed?: boolean }): { brand: string | null; unnamed?: string } => {
  if (o.brand !== undefined) return o.brand !== null && o.unnamed ? { brand: o.brand, unnamed: o.brand } : { brand: o.brand };
  const b = savedBrand(root);
  const brand = brandNameOf(b);
  return brand !== null && !b?.name?.trim() ? { brand, unnamed: brand } : { brand };
};

export type CoverPart = 'brand' | 'subtitle' | 'version';
/** What the frame records about itself. */
export type CoverRecord = { engine: string; name: string; print: string; design?: number };

/** The node surface read and written here: optional-everything, so real `SceneNode`s and the shims satisfy it. */
export type CNode = FNode & {
  readonly id?: string;
  readonly type?: string;
  x?: number;
  y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly children?: readonly CNode[];
  readonly boundVariables?: Record<string, unknown>;
  textAutoResize?: unknown;
  textAlignHorizontal?: unknown;
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
  readonly textStyleId?: unknown;
  setBoundVariable?(field: string, variable: unknown): void;
  setTextStyleIdAsync?(id: string): Promise<void>;
  remove?(): void;
};
export type CoverPage = { readonly name?: string; readonly children: readonly CNode[]; appendChild(child: unknown): void };
export type CoverRoot = { readonly children?: readonly unknown[] };
export type CoverVariable = { id: string; name: string; resolveForConsumer?(node: unknown): { value: unknown } };
export interface CoverVariables {
  getLocalVariablesAsync(): Promise<readonly CoverVariable[]>;
  setBoundVariableForPaint(paint: never, field: 'color', variable: never): unknown;
}
export type CoverApi = Pick<FileComponentsApi, 'createFrame' | 'createText' | 'loadFontAsync'> & {
  variables?: CoverVariables;
  getLocalTextStylesAsync?(): Promise<readonly unknown[]>;
  getFileThumbnailNodeAsync?(): Promise<unknown>;
  setFileThumbnailNodeAsync?(node: unknown): Promise<void>;
};

/** Each text part's look: its layer name, ink, the brand type it wants, and its face, leading and tracking (in %) in no style. */
const TEXT_PARTS: Record<CoverPart, { layer: string; ink: string; placeholder: string; want: Want; fallback: Face; leading: number; tracking: number }> = {
  brand: { layer: 'Name', ink: NAME_INK_VARIABLE, placeholder: NAME_INK_PLACEHOLDER, want: { group: 'display', px: NAME_SIZE, weight: 'bold' }, fallback: SEMIBOLD, leading: 110, tracking: -1 },
  subtitle: { layer: 'Subtitle', ink: TEXT_INK_VARIABLE, placeholder: TEXT_INK_PLACEHOLDER, want: { group: 'title', px: SUBTITLE_SIZE, weight: 'bold' }, fallback: REGULAR, leading: 130, tracking: 2 },
  version: { layer: 'Version', ink: TEXT_INK_VARIABLE, placeholder: TEXT_INK_PLACEHOLDER, want: { group: 'body', px: VERSION_SIZE, weight: 'regular' }, fallback: REGULAR, leading: 120, tracking: 2 },
};
const PART_ORDER: readonly CoverPart[] = ['brand', 'subtitle', 'version'];

/** The Cover page, found as the About frame finds it (one lookup for both). */
const coverPage = (root: CoverRoot): CoverPage | null => aboutCoverPage(root) as CoverPage | null;

const recordOf = (n: CNode): CoverRecord | null => {
  const raw = n.getSharedPluginData?.(COVER_NS, COVER_KEY) ?? '';
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Partial<CoverRecord>;
    return { engine: String(r.engine ?? ''), name: String(r.name ?? ''), print: String(r.print ?? ''), ...(typeof r.design === 'number' ? { design: r.design } : {}) };
  } catch { return { engine: '', name: '', print: '' }; }
};

/** The cover Prism3 drew on the page, and its record. */
const ownCover = (page: CoverPage): { frame: CNode; record: CoverRecord } | null => {
  for (const n of page.children) {
    const record = recordOf(n);
    if (record) return { frame: n, record };
  }
  return null;
};

const partOf = (n: CNode): string => n.getSharedPluginData?.(COVER_NS, COVER_PART_KEY) ?? '';
/** The logo slot is never read inside: its own tag stops every walk here. */
const isSlot = (n: CNode): boolean => partOf(n) === 'logo';
/** The tagged text inside the cover, at any depth (a designer may wrap it), never inside the logo slot. */
const findPart = (n: CNode, part: CoverPart): CNode | null => {
  if (n.type === 'TEXT' && partOf(n) === part) return n;
  if (isSlot(n)) return null;
  for (const c of n.children ?? []) {
    const hit = findPart(c, part);
    if (hit) return hit;
  }
  return null;
};

const paintKey = (ps: unknown): string => {
  if (!Array.isArray(ps)) return ps === undefined ? '' : 'mixed';
  return ps.map((p) => {
    const q = (p ?? {}) as { type?: unknown; visible?: unknown; opacity?: unknown; color?: { r?: unknown; g?: unknown; b?: unknown }; boundVariables?: { color?: { id?: unknown } } };
    const bound = q.boundVariables?.color?.id;
    const body = typeof bound === 'string' ? `@${bound}`
      : q.color ? [q.color.r, q.color.g, q.color.b].map((x) => Math.round(Number(x) * 1e4)).join(',') : '';
    return `${String(q.type)}:${body}:${q.visible === false ? 0 : 1}:${Math.round(Number(q.opacity ?? 1) * 1e4)}`;
  }).join('|');
};
/** The variable a text's field is bound to, or ''. Figma lists a text field's bindings as an ARRAY of aliases, never the
 *  single alias a frame's field reads back as (#6185). */
const boundId = (n: CNode, field: string): string => {
  const b = n.boundVariables?.[field];
  return (Array.isArray(b) ? b : [b]).map((a) => (a as { id?: unknown } | undefined)?.id).filter((id) => typeof id === 'string').join();
};
/** The text style a text is in, or ''. */
const styleId = (n: CNode): string => (typeof n.textStyleId === 'string' && typeof n.fontName !== 'symbol' ? n.textStyleId : '');
const font = (n: CNode): string => {
  const f = n.fontName as { family?: unknown; style?: unknown } | symbol | undefined;
  return f && typeof f === 'object' ? `${String(f.family)} ${String(f.style)}` : typeof f === 'symbol' ? 'mixed' : '';
};

/**
 * THE COVER'S FINGERPRINT: what a designer would change, read off the frame. Every node in order, with its type, name,
 * visibility, tag, place, fills and strokes (a bound paint by its variable's id), and for a text its characters and its
 * text style, or in none its size and font (a bound family or style by its variable's id). Not in it: the frame's own place (a designer may move it),
 * a text's size on the canvas (a new display face moves it), the version's characters (the Update writes them), and
 * the logo slot, itself or anything in it (Q4 A: a logo pasted there is not an edit). `byFace` reads every font by its
 * face, as each cover drawn before #6185 was recorded, and one whose styles aren't on yet. `going` are layers about to be removed, left out. `as`: texts read as in these styles. A text of mixed fonts reads as mixed, whatever its runs still bind.
 */
export const coverPrint = (frame: CNode, byFace = false, going: readonly CNode[] = [], as?: Styles): string => {
  const parts: string[] = [];
  const walk = (n: CNode, depth: number): void => {
    if (depth > 0 && isSlot(n)) return;
    const text = n.type === 'TEXT';
    const at = depth === 0 ? `${Math.round(n.width ?? 0)}x${Math.round(n.height ?? 0)}`
      : text ? `${Math.round(n.x ?? 0)},${Math.round(n.y ?? 0)}` : `${Math.round(n.x ?? 0)},${Math.round(n.y ?? 0)},${Math.round(n.width ?? 0)}x${Math.round(n.height ?? 0)}`;
    const by = (field: string, face: string): string => { const id = byFace || typeof n.fontName === 'symbol' ? '' : boundId(n, field); return id ? `@${id}` : face; };
    const style = as?.get(layerKey(n)) ?? styleId(n), typeface = !text ? '' : style && !byFace ? `style:${style}` : [by('fontFamily', font(n).split(' ')[0]), by('fontStyle', font(n)), String(n.fontSize ?? '')].join('/');
    const chars = text && partOf(n) !== 'version' ? String(n.characters ?? '') : '';
    parts.push(JSON.stringify([depth, n.type, n.name, n.visible === false ? 'hidden' : '', partOf(n), at, chars, typeface, paintKey(n.fills), paintKey(n.strokes)]));
    for (const c of n.children ?? []) if (!going.includes(c)) walk(c, depth + 1);
  };
  walk(frame, 0);
  const s = parts.join('\n');
  return `${fnv(s, false)}${fnv(s, true)}`;
};

/** Whether a cover was edited by hand: it matches its record neither as read now nor by its texts' faces (`byFace`). */
const isEdited = (frame: CNode, record: CoverRecord): boolean => coverPrint(frame) !== record.print && coverPrint(frame, true) !== record.print;

const isPlaceholder = (fills: unknown, hex: string): boolean => paintKey(fills) === paintKey(solid(hex));
const percent = (value: number): { value: number; unit: 'PERCENT' } => ({ value, unit: 'PERCENT' });
/** What the brand gives a part, best first, resolved on `at`. */
const looksOf = (type: BrandType, at: CNode, part: CoverPart): Look[] => looksFor(type, at, TEXT_PARTS[part].want)
  .map((l) => (l.style ? l : { ...l, lineHeight: percent(TEXT_PARTS[part].leading), letterSpacing: percent(TEXT_PARTS[part].tracking) }));
/** Whether `look` is better than what the text has: a style where it's in none, or variables where nothing is bound. */
const betters = (t: CNode, look: Look | undefined): boolean => !!look && !styleId(t) && (!!look.style || (!!look.bind && !boundId(t, 'fontFamily')));
/** Placeholder fills, and texts in no style, that the theme can now set. A font counts only when its face loads, since the
 *  write keeps what's there otherwise and the cover would be due on every check. */
const bindable = async (api: DueApi, frame: CNode, type: BrandType, typed: boolean): Promise<boolean> => {
  if (isPlaceholder(frame.fills, GROUND_PLACEHOLDER) && byTail(type.vars, GROUND_VARIABLE)) return true;
  for (const part of PART_ORDER) {
    const t = findPart(frame, part);
    if (!t) continue;
    if (isPlaceholder(t.fills, TEXT_PARTS[part].placeholder) && byTail(type.vars, TEXT_PARTS[part].ink)) return true;
    const looks = typed ? looksOf(type, frame, part).filter((l) => betters(t, l)) : [];
    if (looks.length && (await loadLooks(api, looks.map((l) => l.font))).size) return true;
  }
  return false;
};

/**
 * WHAT AN UPDATE OWES THE COVER, read without writing.
 *   `no-cover`   the file has no Cover page;
 *   `missing`    no cover on it;
 *   `stale`      its version text shows another engine (`shows`), or, unedited, it was drawn in the first design
 *                (`redraw`), its name is another (`name`) or a placeholder can now bind (`bind`). An edited cover is
 *                stale only for its version;
 *   `no-version` the tagged version text is gone, a hand edit whatever the fingerprint reads: nothing can be written;
 *   `current`.
 * `brand` is the name the cover should show, or null when the file holds no brand: then the name is not compared.
 * `unnamed` is that name when no display name is set (the id made readable, Q5 A), on a state that writes the name.
 */
export type CoverDue =
  | { state: 'no-cover' }
  | { state: 'missing'; noBrand?: true; unnamed?: string }
  | { state: 'stale'; shows?: string; redraw?: true; name?: { from: string; to: string }; bind?: true; edited?: true; unnamed?: string }
  | { state: 'no-version'; edited: true }
  | { state: 'current'; edited?: true };

/** What the read uses: the file's variables, and whether a face loads. */
type DueApi = TypeApi & { loadFontAsync?(font: Face): Promise<unknown> };

/** The engine a version text shows: the number after "v" or the first design's "Prism3 ", else the text as it is. */
const shownVersion = (s: string): string => s.replace(/^(?:Prism3\s+|v(?=\d))/, '');

export const coverDue = async (
  root: CoverRoot, o: { brand?: string | null; unnamed?: boolean; engine?: string; api?: DueApi } = {},
): Promise<CoverDue | undefined> => {
  if (!root.children) return undefined;
  const page = coverPage(root);
  if (!page) return { state: 'no-cover' };
  const { brand, unnamed } = nameFor(root, o);
  const named = unnamed !== undefined ? { unnamed } : {};
  const own = ownCover(page);
  // Nothing to draw without a brand: missing, and not work.
  if (!own) return brand === null ? { state: 'missing', noBrand: true } : { state: 'missing', ...named };
  const engine = o.engine ?? ENGINE_VERSION;
  const edited = isEdited(own.frame, own.record);
  const version = findPart(own.frame, 'version');
  // A gone version text is a hand edit whatever the fingerprint says: redrawing would put a second cover on the page.
  if (!version) return { state: 'no-version', edited: true };
  if (!edited && own.record.design !== COVER_DESIGN && brand !== null) return { state: 'stale', redraw: true, ...named };
  const out: { shows?: string; name?: { from: string; to: string }; bind?: true } = {};
  if (version.characters !== coverVersion(engine)) out.shows = shownVersion(String(version.characters ?? ''));
  if (!edited) {
    const wordmark = findPart(own.frame, 'brand');
    if (brand !== null && wordmark && wordmark.characters !== brand) out.name = { from: String(wordmark.characters ?? ''), to: brand };
    if (await bindable(o.api ?? {}, own.frame, await brandType(o.api ?? {}), own.record.design === COVER_DESIGN)) out.bind = true;
  }
  const flag = edited ? { edited: true as const } : {};
  if (!Object.keys(out).length) return { state: 'current', ...flag };
  return { state: 'stale', ...out, ...flag, ...(out.name ? named : {}) };
};

/** #5414: whether the file holds a cover Prism3 drew, edited or not: what a Docs record from before the add is read by. */
export const holdsCover = (root: CoverRoot): boolean => { const page = root.children ? coverPage(root) : null; return !!page && !!ownCover(page); };

/**
 * WHAT CLEAN UP MAY REMOVE (#4882, Q-DX9 A): the cover Prism3 drew, only while EVERYTHING on it reads as Prism3 draws it.
 * The fingerprint (`coverPrint`) answers what an Update must not redraw, so it leaves out what a redraw keeps or writes: the
 * version's words, the logo slot, and what a redraw never touches (an effect, a lock, a link). A removal takes all of that,
 * so it is read here field by field, against what Prism3 sets or what Figma gives a new layer. A value that can't be read,
 * or a text style that can't be, keeps the cover. None while two frames carry the record, since one is somebody's copy. A
 * cover in the first design reads as unlike this one and stays.
 */
export const removableCover = async (root: CoverRoot, api: { getStyleByIdAsync?(id: string): Promise<unknown> }): Promise<CNode | null> => {
  const page = root.children ? coverPage(root) : null, ours = (page?.children ?? []).filter((n) => recordOf(n));
  if (ours.length !== 1) return null;
  const frame = ours[0], record = recordOf(frame)!;
  if (record.design !== COVER_DESIGN || isEdited(frame, record)) return null;
  const parts = ['brand', 'subtitle', 'version', 'logo'].map((p) => (frame.children ?? []).filter((c) => partOf(c) === p));
  if ((frame.children ?? []).length !== parts.length || parts.some((p) => p.length !== 1)) return null;
  // The words Prism3 wrote there, and no others: the fingerprint leaves them out, since an Update writes them.
  if (parts[2][0].characters !== coverVersion(record.engine)) return null;
  if (!reads(frame, { ...LAYER_AS_DRAWN, clipsContent: true, layoutMode: 'NONE', guides: [], explicitVariableModes: {} }, BOUND_PAINT)) return null;
  const slot = parts[3][0];
  if (!reads(slot, { ...LAYER_AS_DRAWN, name: LOGO_NAME, visible: true, clipsContent: false, layoutMode: 'NONE', fills: [], strokes: [], children: [], explicitVariableModes: {},
    x: COVER_WIDTH - EDGE_INSET - LOGO_WIDTH, y: EDGE_INSET, width: LOGO_WIDTH, height: LOGO_HEIGHT }, BOUND_PAINT)) return null;
  for (const [i, part] of PART_ORDER.entries()) if (!(await textAsDrawn(parts[i][0], part, api))) return null;
  return frame;
};

/** What every layer of a new cover reads: Figma's own for a new layer, since Prism3 sets none of these. */
const LAYER_AS_DRAWN: Record<string, unknown> = {
  opacity: 1, effects: [], effectStyleId: '', fillStyleId: '', strokeStyleId: '', gridStyleId: '', locked: false, exportSettings: [], isMask: false,
  reactions: [], annotations: [], devStatus: null, rotation: 0, cornerRadius: 0, cornerSmoothing: 0, layoutPositioning: 'AUTO', layoutGrids: [],
  dashPattern: [], constraints: { horizontal: 'MIN', vertical: 'MIN' }, minWidth: null, maxWidth: null, minHeight: null, maxHeight: null, targetAspectRatio: null,
};
/** The fields a layer may hold bound: its paints, and a text's face. Any other binding is somebody's. */
const BOUND_PAINT: readonly string[] = ['fills', 'textRangeFills'];
/** What a text style sets. In a style these are the style's; setting one by hand takes the style off, which the print reads. */
const STYLE_SETS: readonly string[] = ['fontFamily', 'fontStyle', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textCase', 'paragraphSpacing', 'paragraphIndent', 'listSpacing', 'leadingTrim'];
/** Whether each field of `want` reads so on `n`, and nothing but `bound` is bound. A field this layer doesn't have passes; one
 *  Figma won't give does not. */
const reads = (n: CNode, want: Record<string, unknown>, bound: readonly string[]): boolean => {
  const at = n as unknown as Record<string, unknown>;
  try {
    return Object.entries(want).every(([k, v]) => { const got = at[k]; return got === undefined || (got === null && k === 'constraints') || plain(got) === plain(v); })
      && ['blendMode'].every((k) => at[k] === undefined || at[k] === 'PASS_THROUGH' || at[k] === 'NORMAL')
      && Object.keys((at.boundVariables ?? {}) as object).every((k) => bound.includes(k));
  } catch { return false; }
};
/** One of the three texts: aligned, sized and set as `addText` and `place` leave it, with its style's own case and spacing. */
const textAsDrawn = async (t: CNode, part: CoverPart, api: { getStyleByIdAsync?(id: string): Promise<unknown> }): Promise<boolean> => {
  const id = styleId(t), spec = TEXT_PARTS[part];
  let style: Record<string, unknown> | null = null;
  if (id) try { style = (await api.getStyleByIdAsync?.(id) ?? null) as Record<string, unknown> | null; } catch { return false; }
  if (id && !style) return false;
  const type = style ? { textCase: style.textCase, letterSpacing: style.letterSpacing, lineHeight: style.lineHeight }
    : { textCase: 'ORIGINAL', letterSpacing: percent(spec.tracking), lineHeight: percent(spec.leading),
      paragraphSpacing: 0, paragraphIndent: 0, listSpacing: 0, leadingTrim: 'NONE', hangingPunctuation: false, hangingList: false };
  const listed = (): boolean => {
    try { return ((t as { getStyledTextSegments?(f: string[]): { listOptions?: { type?: unknown }; indentation?: unknown }[] }).getStyledTextSegments?.(['listOptions', 'indentation']) ?? []).some((s) => (s.listOptions?.type ?? 'NONE') !== 'NONE' || !!s.indentation); }
    catch { return true; }
  };
  return !listed() && reads(t, {
    ...LAYER_AS_DRAWN, ...type, textDecoration: 'NONE', textAlignHorizontal: part === 'version' ? 'LEFT' : 'CENTER', textAlignVertical: 'TOP',
    textAutoResize: part === 'version' ? 'WIDTH_AND_HEIGHT' : 'HEIGHT', textTruncation: 'DISABLED', maxLines: null, hyperlink: null,
    ...(part === 'version' ? {} : { width: COVER_WIDTH - 2 * TEXT_INSET }),
  }, [...BOUND_PAINT, ...(style ? STYLE_SETS : ['fontFamily', 'fontStyle'])]);
};

/** #4882: the cover's own layer, when somebody edited it. */
export const editedCover = (root: CoverRoot): { layer: string; name: string } | null => {
  const page = root.children ? coverPage(root) : null, own = page && ownCover(page);
  return own && isEdited(own.frame, own.record) ? { layer: String((own.frame as { id?: unknown }).id ?? ''), name: String((own.frame as { name?: unknown }).name ?? '') } : null;
};

/** Whether the cover is work for an Update on its own: one to draw (with a brand to draw it for) or to bring current. */
export const coverIsWork = (d: CoverDue | undefined): boolean => (d?.state === 'missing' && !d.noBrand) || d?.state === 'stale';

/**
 * WHEN THE COVER PAGE'S FURNITURE IS AN UPDATE'S ONLY WORK (owner decision Q498 B, which the approved wireframe extends to
 * the cover): no named version is saved, and the dry run (`done` false) and the run log say so. With the About frame
 * alone, its approved lines, unchanged. DRAFT wording where the cover is named.
 */
export const coverPageOnlyLine = (o: { about: boolean; cover: boolean }, done: boolean): string => {
  if (!o.cover) return o.about ? (done ? ABOUT_ONLY_DONE : ABOUT_ONLY_CHECK) : '';
  const what = o.about ? `the cover and ${ABOUT_NAME}` : 'the cover';
  return done ? `No version saved first — only ${what} changed, no set.` : `No version is saved first — only ${what} change${o.about ? '' : 's'}, no set.`;
};

/** The sentence that says the name shown is the readable id (Q5 A). DRAFT wording. */
const unnamedNote = (shown: string | undefined): string => (shown === undefined ? '' : ` No display name is set, so it shows ${shown}, from the brand’s id.`);

/** The dry run's line for the cover, or ''. DRAFT wording, the wireframe's where it has one; the `no-version` line is approved
 *  by the owner, 2027-01-01. */
export const coverDueLine = (d: CoverDue | undefined, engine: string = ENGINE_VERSION): string => {
  if (!d) return '';
  if (d.state === 'missing') return d.noBrand ? `${COVER_NAME}: the file has no brand yet. Run Update file with Theme ticked, then it draws the cover.` : `${COVER_NAME}: to draw on the Cover page.${unnamedNote(d.unnamed)}`;
  if (d.state === 'no-version') return `${COVER_EDITED}: its version text is gone, so Update file writes nothing to it.`;
  if (d.state !== 'stale') return '';
  if (d.redraw) return `${COVER_NAME}: to redraw in the new design, at ${engine}.${unnamedNote(d.unnamed)}`;
  const what = [
    ...(d.shows !== undefined ? [`set the version to ${engine} (shows ${d.shows || 'nothing'})`] : []),
    ...(d.name ? [`set the brand name to ${d.name.to} (shows ${d.name.from || 'nothing'})`] : []),
    ...(d.bind ? ['bind its colors and fonts to the theme'] : []),
  ];
  return d.edited ? `${COVER_EDITED}: to ${what.join(', ')}. Only its version text changes; every other edit is kept.`
    : `${COVER_NAME}: to ${what.join(', ')}.${unnamedNote(d.unnamed)}`;
};

export type CoverOutcome = {
  /** What was done: `drawn` a new cover, `redrawn` a first-design one in this design, `refreshed` an unedited one,
   *  `version` set in an edited one, or nothing. */
  did: 'drawn' | 'redrawn' | 'refreshed' | 'version' | 'none';
  /** Why nothing was done, when it was not. */
  skipped?: string;
  /** #6016: Figma refused the write, so the run is a warning. */
  refused?: true;
  /** The version now shown, when it was set. */
  engine?: string;
  /** The brand name now shown, when it was set. */
  name?: string;
  /** The name written, when it is the readable id because no display name is set (Q5 A). */
  unnamed?: string;
  /** The file thumbnail: `set` to the cover now, already the cover, a frame the designer chose (`theirs`, named),
   *  or not readable by this host. */
  thumbnail?: 'set' | 'ours' | 'default' | { theirs: string } | 'unavailable';
  /** True when a placeholder fill or font was bound to the theme. */
  bound?: true;
  fontMisses: string[];
};

/** The result's line for the cover, or ''. DRAFT wording, the wireframe's where it has one. */
export const coverLine = (o: CoverOutcome | undefined): string => {
  if (!o) return '';
  const fonts = o.fontMisses.length ? ` ${o.fontMisses.map((m) => m[0].toUpperCase() + m.slice(1)).join('. ')}.` : '';
  const thumb = typeof o.thumbnail === 'object' ? ` The file thumbnail is your frame "${o.thumbnail.theirs}"; Prism3 left it.` : '';
  const set = o.thumbnail === 'set' ? ' Set as the file thumbnail.' : '';
  const unnamed = unnamedNote(o.unnamed);
  if (o.did === 'none') return o.skipped ? `${COVER_NAME}: ${o.skipped}.` : '';
  if (o.did === 'drawn') return o.thumbnail === 'set' ? `${COVER_NAME}: drawn and set as the file thumbnail.${unnamed}${fonts}` : `${COVER_NAME}: drawn.${thumb}${unnamed}${fonts}`;
  if (o.did === 'redrawn') return `${COVER_NAME}: redrawn in the new design.${set}${thumb}${unnamed}${fonts}`;
  if (o.did === 'version') return `${COVER_EDITED}: only its version text was set, to ${o.engine}; every other edit was kept.${thumb}`;
  const what = [...(o.engine ? [`version set to ${o.engine}`] : []), ...(o.name ? [`brand name set to ${o.name}`] : []), ...(o.bound ? ['bound to the theme'] : [])];
  return `${COVER_NAME}: ${what.length ? `${what.join(', ')}.` : 'not changed.'}${set}${thumb}${unnamed}${fonts}`;
};

/** Paint a node's fill from a variable, or the placeholder while there is none. */
const paint = (api: CoverApi, vars: readonly CoverVariable[], tail: string, placeholder: string): unknown[] => {
  const v = byTail(vars, tail);
  const base = solid(placeholder);
  if (!v || !api.variables) return base;
  try { return [api.variables.setBoundVariableForPaint(base[0] as never, 'color', v as never)]; } catch { return base; }
};

/** The fonts a cover's texts can take, each loaded: the two fallbacks and the brand's own, read on `at`, a layer of the
 *  cover's page. One that isn't installed is left out, and the text that wanted it names it. */
const loadFaces = (api: CoverApi, type: BrandType, at: CNode): Promise<Set<string>> =>
  loadLooks(api, [REGULAR, SEMIBOLD, ...PART_ORDER.flatMap((p) => looksOf(type, at, p).map((l) => l.font))]);

/** Whether the name fits as it's set: no word wider than the inset, and the lines no taller than `NAME_TALLEST`. */
const fits = (t: CNode, width: number): boolean => {
  const name = String(t.characters);
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  t.characters = name.split(/\s+/).join('\n');
  const widest = t.width ?? 0;
  t.characters = name;
  t.resize?.(width, t.height ?? NAME_SIZE);
  t.textAutoResize = 'HEIGHT';
  return widest <= width && (t.height ?? 0) <= NAME_TALLEST;
};
/**
 * SET A TEXT IN THE BEST LOOK WHOSE FACE LOADED, else its fallback, with `chars` in it. The name takes the first look it
 * fits in, else the smallest. Null with no face loaded: Figma refuses characters on an unloaded font, so it stays as it was.
 */
const dress = (type: BrandType, at: CNode, t: CNode, part: CoverPart, chars: string, loaded: Set<string>, misses: string[]): Look | null => {
  const spec = TEXT_PARTS[part], brand = looksOf(type, at, part), has = (l: Look): boolean => loaded.has(fontKey(l.font));
  const own = brand.filter(has), inter = { font: spec.fallback, size: spec.want.px, lineHeight: percent(spec.leading), letterSpacing: percent(spec.tracking) };
  const styled = own.filter((l) => l.style), rest = styled.length ? styled : [...own, inter].filter(has).slice(0, 1);
  if (brand.length && !has(brand[0])) misses.push(`${fontKey(brand[0].font)} unavailable${rest.length ? ` — kept ${fontKey(rest[0].font)}` : ''}`);
  const looks = part !== 'brand' ? rest.slice(0, 1) : styled.length ? rest : rest.flatMap((l) => [l, ...NAME_STEPS.map((size) => ({ ...l, size }))]);
  for (const look of looks) {
    wear(t, look);
    t.characters = chars;
    if (look === looks[looks.length - 1] || fits(t, COVER_WIDTH - 2 * TEXT_INSET)) return look;
  }
  return null;
};

/**
 * PLACE THE PARTS (the wireframe's direction A): the name and the subtitle as one block, each wrapping inside
 * `TEXT_INSET` and centered on its lines, the block centered on the frame with `NAME_GAP` between; the version
 * `EDGE_INSET` in from the bottom-left corner. A text whose face is not loaded (`ready` false) is moved, never resized:
 * Figma refuses that on an unloaded font.
 */
const place = (at: (part: CoverPart) => CNode | null, ready: (t: CNode) => boolean): void => {
  const width = COVER_WIDTH - 2 * TEXT_INSET;
  const block = (['brand', 'subtitle'] as const).map(at).filter((t): t is CNode => !!t);
  for (const t of block) {
    if (ready(t)) {
      t.resize?.(width, t.height ?? TEXT_PARTS[partOf(t) as CoverPart].want.px);
      t.textAutoResize = 'HEIGHT';
    }
    t.x = TEXT_INSET;
  }
  const tall = block.reduce((s, t) => s + (t.height ?? 0), 0) + NAME_GAP * Math.max(0, block.length - 1);
  let y = Math.round((COVER_HEIGHT - tall) / 2);
  for (const t of block) { t.y = y; y += (t.height ?? 0) + NAME_GAP; }
  const version = at('version');
  if (version) {
    version.x = EDGE_INSET;
    version.y = COVER_HEIGHT - EDGE_INSET - (version.height ?? VERSION_SIZE);
  }
};

/** A text's current font, loaded, so its characters can be written. False when the host will not load it. */
const loadOwn = async (api: CoverApi, t: CNode): Promise<boolean> => {
  const f = t.fontName as { family?: unknown; style?: unknown } | undefined;
  if (!f || typeof f !== 'object' || typeof f.family !== 'string' || typeof f.style !== 'string') return false;
  try { await api.loadFontAsync({ family: f.family, style: f.style }); return true; } catch { return false; }
};

/** The thumbnail rule: set the cover as the thumbnail only while the file's is Figma's default. */
const settleThumbnail = async (api: CoverApi, frame: CNode): Promise<CoverOutcome['thumbnail']> => {
  if (!api.getFileThumbnailNodeAsync) return 'unavailable';
  let now: unknown;
  try { now = await api.getFileThumbnailNodeAsync(); } catch { return 'unavailable'; }
  if (now === frame || (now && frame.id !== undefined && (now as CNode).id === frame.id)) return 'ours';
  if (now) return { theirs: String((now as CNode).name ?? 'unnamed') };
  if (!api.setFileThumbnailNodeAsync) return 'default';
  try { await api.setFileThumbnailNodeAsync(frame); return 'set'; } catch { return 'default'; }
};

/**
 * ONE TAGGED TEXT, appended to the frame: dressed, inked and aligned. With no face loaded it stays empty and unstyled, the
 * miss is named, as `file-components.ts`'s `makeText` does, and it returns null.
 */
const addText = (api: CoverApi, frame: CNode, type: BrandType, loaded: Set<string>, part: CoverPart, chars: string, misses: string[]): [CNode, Look] | null => {
  const spec = TEXT_PARTS[part];
  const t = api.createText() as CNode;
  t.name = spec.layer;
  t.setSharedPluginData?.(COVER_NS, COVER_PART_KEY, part);
  frame.appendChild?.(t);
  t.fills = paint(api, type.vars as readonly CoverVariable[], spec.ink, spec.placeholder);
  const look = dress(type, frame, t, part, chars, loaded, misses);
  if (!look) { misses.push(`${fontKey(spec.fallback)} unavailable, so the ${spec.layer.toLowerCase()} is empty`); return null; }
  t.textAlignHorizontal = part === 'version' ? 'LEFT' : 'CENTER';
  if (part !== 'brand') t.textAutoResize = 'WIDTH_AND_HEIGHT';
  return [t, look];
};

/** Record the cover: by its texts' faces while their styles aren't on yet (`byFace`), else as it stands. */
const keepRecord = (frame: CNode, r: Omit<CoverRecord, 'print'>, byFace = false, going: readonly CNode[] = []): void =>
  frame.setSharedPluginData?.(COVER_NS, COVER_KEY, JSON.stringify({ ...r, print: coverPrint(frame, byFace, going) } satisfies CoverRecord));
/** Give the texts their styles, then record the cover with them on, only if it reads as it did before the waits: a change
 *  made meanwhile is somebody's. Then, or where Figma refuses the record, the one by faces stays. */
const finish = async (frame: CNode, r: Omit<CoverRecord, 'print'>, worn: ReadonlyMap<CNode, Look>): Promise<void> => {
  const whole = coverPrint(frame, false, [], stylesOf(worn)), refused = await attach(worn);
  try { if (coverPrint(frame, false, [], refused) === whole) keepRecord(frame, r); } catch { /* the next run finds the texts in their styles and records them */ }
};

/**
 * FURNISH A FRAME IN THIS DESIGN: its ground, the name, the subtitle, the version and the logo slot, placed, and the
 * record written, all in one go: nothing here waits. The texts' looks are returned, for `finish`. The frame is new (`drawNew`) or a first-design cover (`drawCover`),
 * whose own unedited parts go last, once the new ones and the record are there.
 */
const furnish = (api: CoverApi, frame: CNode, type: BrandType, loaded: Set<string>, name: string, engine: string, misses: string[]): Map<CNode, Look> => {
  const old = [...(frame.children ?? [])];
  frame.fills = paint(api, type.vars as readonly CoverVariable[], GROUND_VARIABLE, GROUND_PLACEHOLDER);
  const ready = new Map<CNode, Look>();
  for (const [part, chars] of [['brand', name], ['subtitle', COVER_SUBTITLE], ['version', coverVersion(engine)]] as const) {
    const t = addText(api, frame, type, loaded, part, chars, misses);
    if (t) ready.set(...t);
  }
  const slot = api.createFrame() as CNode;
  slot.name = LOGO_NAME;
  slot.setSharedPluginData?.(COVER_NS, COVER_PART_KEY, 'logo');
  frame.appendChild?.(slot);
  slot.resize?.(LOGO_WIDTH, LOGO_HEIGHT);
  slot.fills = [];
  slot.clipsContent = false;
  slot.x = COVER_WIDTH - EDGE_INSET - LOGO_WIDTH;
  slot.y = EDGE_INSET;
  const drawn = (frame.children ?? []).filter((c) => !old.includes(c));
  place((p) => drawn.find((c) => partOf(c) === p) ?? null, (t) => ready.has(t));
  keepRecord(frame, { engine, name, design: COVER_DESIGN }, true, old);
  // The first can still be refused with nothing lost. After it, a layer that won't go stays, and the cover reads as edited.
  old.forEach((c, i) => { try { c.remove?.(); } catch (e) { if (!i) throw e; } });
  return ready;
};

const contentRight = (page: CoverPage): { right: number; top: number } | null => {
  const ns = page.children.filter((n) => typeof n.x === 'number' && typeof n.y === 'number');
  if (!ns.length) return null;
  return { right: Math.max(...ns.map((n) => (n.x as number) + (n.width ?? 0))), top: Math.min(...ns.map((n) => n.y as number)) };
};

/** Draw a new cover on the page: at the origin of an empty page, else `COVER_GAP` right of what it holds. */
const drawNew = async (api: CoverApi, page: CoverPage, name: string, engine: string): Promise<CoverOutcome> => {
  const misses: string[] = [];
  const type = await brandType(api);
  // The brand's fonts are read on a layer of this page, made and removed before anything waits.
  const loaded = await wholeDraw(api as never, async (a: CoverApi) => {
    const probe = a.createText() as CNode;
    page.appendChild(probe);
    const loading = loadFaces(api, type, probe);
    probe.remove?.();
    return loading;
  });
  const [frame, worn] = await wholeDraw(api as never, async (a: CoverApi) => {
    const box = contentRight(page);
    const f = a.createFrame() as CNode;
    f.name = COVER_NAME;
    f.resize?.(COVER_WIDTH, COVER_HEIGHT);
    f.clipsContent = true;
    page.appendChild(f);
    if (box) { f.x = box.right + COVER_GAP; f.y = box.top; } else { f.x = 0; f.y = 0; }
    return [f, furnish(a, f, type, loaded, name, engine, misses)] as const;
  });
  await finish(frame, { engine, name, design: COVER_DESIGN }, worn);
  return { did: 'drawn', engine, name, thumbnail: await settleThumbnail(api, frame), fontMisses: [...new Set(misses)] };
};

/**
 * DRAW THE COVER, OR KEEP IT CURRENT. `brand` is the name to show (`brandNameOf`), or null when the file holds no brand;
 * `unnamed` says it is the readable id. Neither given: the brand the file holds. No cover yet: one is drawn, and needs
 * a brand. An unedited first-design cover: redrawn in this design in the same frame. An unedited cover: its version
 * and name are set and placeholders bound, in place. An edited cover: only its tagged version text is set, or nothing
 * when that text is gone. Never throws for a missing page or font; a refused host write is the caller's to catch.
 */
export const drawCover = async (api: CoverApi, root: CoverRoot, o: { brand?: string | null; unnamed?: boolean; engine?: string } = {}): Promise<CoverOutcome> => {
  const engine = o.engine ?? ENGINE_VERSION;
  const { brand, unnamed } = nameFor(root, o);
  const named = unnamed !== undefined ? { unnamed } : {};
  const page = coverPage(root);
  if (!page) return { did: 'none', skipped: 'not drawn, the file has no Cover page. Run Update file — its first run sets the file up', fontMisses: [] };
  const own = ownCover(page);
  if (!own) {
    if (brand === null) return { did: 'none', skipped: 'the file has no brand yet. Run Update file with Theme ticked, then it draws the cover', fontMisses: [] };
    return { ...(await drawNew(api, page, brand, engine)), ...named };
  }
  const { frame, record } = own;
  const edited = isEdited(frame, record);
  const version = findPart(frame, 'version');
  // As `coverDue` reads it: never a second cover, since `ownCover` would keep finding this one.
  if (!version) return { did: 'none', skipped: 'edited by hand, and its version text is gone. Nothing was written', fontMisses: [] };
  // An unedited cover in the first design: every layer in it is Prism3's (any other would be an edit), so
  // this design is drawn in the same frame and they go, which keeps its place and the thumbnail pointer.
  if (!edited && record.design !== COVER_DESIGN && brand !== null) {
    const misses: string[] = [];
    const type = await brandType(api);
    const loaded = await loadFaces(api, type, frame);
    // Someone edited it while the fonts loaded: it's theirs now, and only its version text is set.
    if (isEdited(frame, record)) return drawCover(api, root, o);
    const was = { fills: frame.fills, record: frame.getSharedPluginData?.(COVER_NS, COVER_KEY) ?? '' };
    let worn: Map<CNode, Look>;
    try { worn = await wholeDraw(api as never, async (a: CoverApi) => furnish(a, frame, type, loaded, brand, engine, misses)); }
    catch (e) { frame.fills = was.fills; frame.setSharedPluginData?.(COVER_NS, COVER_KEY, was.record); throw e; }
    await finish(frame, { engine, name: brand, design: COVER_DESIGN }, worn);
    const thumb = await settleThumbnail(api, frame);
    return { did: 'redrawn', engine, name: brand, ...named, ...(thumb === 'set' || typeof thumb === 'object' ? { thumbnail: thumb } : {}), fontMisses: [...new Set(misses)] };
  }
  const misses: string[] = [];
  const out: CoverOutcome = { did: edited ? 'version' : 'refreshed', fontMisses: misses };
  const type = await brandType(api), vars = type.vars as readonly CoverVariable[];
  const loaded = edited ? new Set<string>() : await loadFaces(api, type, frame), ready = new Set<CNode>();
  for (const part of PART_ORDER) { const t = findPart(frame, part); if (t && (!edited || t === version) && await loadOwn(api, t)) ready.add(t); }
  // Someone edited it while the fonts loaded: it's theirs now. From here to its record, an unedited cover's refresh never waits.
  if (!edited && isEdited(frame, record)) return drawCover(api, root, o);
  if (version.characters !== coverVersion(engine)) {
    if (ready.has(version)) { version.characters = coverVersion(engine); out.engine = engine; }
    else misses.push(`the version text’s font ${font(version) || '(mixed)'} would not load, so it still shows ${String(version.characters ?? '')}`);
  }
  if (edited) {
    if (!out.engine) return { did: 'none', fontMisses: misses };
    out.engine = engine;
    const thumb = await settleThumbnail(api, frame);
    if (typeof thumb === 'object') out.thumbnail = thumb;
    return out;
  }
  const wordmark = findPart(frame, 'brand');
  // A name whose own font isn't here is left whole: set again, it would lose the brand's face.
  let rename = !!wordmark && brand !== null && wordmark.characters !== brand;
  if (rename && !ready.has(wordmark!)) {
    rename = false;
    misses.push(`the brand text’s font ${font(wordmark!) || '(mixed)'} would not load, so it still shows ${String(wordmark!.characters ?? '')}`);
  }
  const before = paintKey(frame.fills);
  if (isPlaceholder(frame.fills, GROUND_PLACEHOLDER)) frame.fills = paint(api, vars, GROUND_VARIABLE, GROUND_PLACEHOLDER);
  let bound = paintKey(frame.fills) !== before;
  const worn = new Map<CNode, Look>();
  for (const part of PART_ORDER) {
    const t = findPart(frame, part);
    const spec = TEXT_PARTS[part];
    if (!t) continue;
    const was = paintKey(t.fills);
    if (isPlaceholder(t.fills, spec.placeholder)) t.fills = paint(api, vars, spec.ink, spec.placeholder);
    if (paintKey(t.fills) !== was) bound = true;
    const renamed = rename && t === wordmark, chars = renamed ? brand! : String(t.characters ?? '');
    if (record.design === COVER_DESIGN) {
      const wanted = looksOf(type, frame, part).filter((l) => betters(t, l)), better = wanted.some((l) => loaded.has(fontKey(l.font)));
      if (better || renamed) {
        const look = dress(type, frame, t, part, chars, loaded, misses);
        if (look) { worn.set(t, look); ready.add(t); }
        if (better) bound = true;
      } else if (wanted.length) misses.push(`${fontKey(wanted[0].font)} unavailable — kept ${font(t)}`);
    }
    if (renamed) { t.characters = chars; out.name = chars; Object.assign(out, named); }
  }
  // A new name or face can change the block's height: centered again, as drawn, each text resized only on a face
  // that loads.
  if ((out.name || bound) && record.design === COVER_DESIGN) {
    place((p) => findPart(frame, p), (t) => ready.has(t));
  }
  // The design stays what it was: a first-design cover reaches here only while the file holds no brand to redraw it for.
  const { print: _print, ...kept } = { ...record, engine, name: out.name ?? record.name };
  if (worn.size) { keepRecord(frame, kept, true); await finish(frame, kept, worn); } else keepRecord(frame, kept);
  out.thumbnail = await settleThumbnail(api, frame);
  // Nothing moved and the thumbnail was already settled: no line.
  if (!out.engine && !out.name && !bound && out.thumbnail !== 'set' && !misses.length) return { did: 'none', fontMisses: [] };
  return bound ? { ...out, bound: true } : out;
};
