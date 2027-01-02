/**
 * A COMPONENT'S USAGE ON THE CANVAS, AS A FILE HOLDS IT (#846; two sheets under the set since #4488): its tag, which family it
 * covers, the cuts its words take, and above all how a drawing somebody changed by hand is told from Prism3's own.
 *
 * CANVAS FURNITURE, KEPT APART FROM ITS LABELS. The drawing is a frame on the set's own parent, never inside the set, so the
 * update's hand-edit check and the as-built record stay blind to it. It carries its own tag (`prism3`/`docPanel`), not the
 * labels', because the labels' clear removes what it finds, and a drawing somebody edited must never be removed.
 *
 * HAND EDITS ARE KEPT (Q406.9 A). It records what it holds when it is drawn (`panelPrint`, the style guide's `fingerprintOf`) and
 * the plan it was drawn from. One that still prints as it was recorded is replaced when it is drawn again; one that does not was
 * edited, and is kept whole (`usage-draw.ts`, `earlier-docs.ts`). A print is read in the form it was recorded in, so the panels
 * older releases drew beside their sets are told apart the same way.
 *
 * What is drawn is `usage-plan.ts` and `usage-sheet.ts`; when, `usage-draw.ts`; where, `sheet-place.ts`.
 */
import { asWritten } from './written-modes';
import { readSetMark } from './set-moved';
import { facade } from './host-facade';
import { partName, type DocSectionId, type ComponentDef, componentDefs, CANVAS_FURNITURE } from '@prism3/engine/components';
import { leadOf, leafForDef } from './file-taxonomy';
import { isTemplateSet } from './file-components';
import { boundable, tailFinder } from './host-lookups';
import { fingerprintOf, fnv, type SgNode } from './style-guide';
import { ASIDE, both, examplesRead, fromList, mainsOf, shownKey, shownOn, whyAside, type Mains, type Reading } from './shown-words';
import { NS } from './persist-figma';
import { STAMP_KEY } from './write-components';
import { builtByPrism3, overrideTypes, readBaseline } from './member-baseline';
import { readTag } from './canvas-furniture';
import { readSpecTag, surelyOwn, tagIsOwn } from './spec-tag';
import { lastChangedIn, lastChangedLines, type ReleaseIndex } from './library-about';
import { DOC_BLOCK_SET, DO_ROWS, docBlockVariant, variantValues } from './doc-block';
import { contrast, type RGB } from '@prism3/engine';
import { find, type AnatomyMark, type Box } from './part-markers';

export { LEADER, MARK_CORNER, MARK_DISC, MARK_DOT, MARK_GAP, MARK_INK, MARK_NUMERAL, MARK_SEP, anatomyMembers, type AnatomyMark, type Box } from './part-markers';

export const DOC_PANEL_NS = 'prism3';
export const DOC_PANEL_KEY = 'docPanel';
/** What the panel held when it was drawn, and the plan it was drawn from. Shared, so another tool can read them. */
export const DOC_PANEL_PRINT = 'docPanelPrint';
export const DOC_PANEL_PLAN = 'docPanelPlan';
/** What an untouched panel prints as once its List items hold a nested Title (#2456, `recordBarePrints`). */
export const DOC_PANEL_BARE = 'docPanelBare';
/** The sets Related's names linked to when the panel was drawn, by def id (#2970): a set built, rebuilt or deleted since
 *  makes the panel due, so its links never point at a node that is gone or miss one that is now there. */
export const DOC_PANEL_LINKS = 'docPanelLinks';
/** The panel's narrowest width. A set whose specimens need more widens its panel (`panelWidthFor`, #2970 Q1 A). */
export const PANEL_WIDTH = 560;
/** Between the set's right edge and the panel. More than `BACKDROP_PAD`, so a backdrop never reaches it. */
export const PANEL_GAP = 40;
export const PANEL_PAD = 24;
export const SECTION_GAP = 24;
/** A spec's width, so a color table keeps each variable on one line (`spec-panel.ts`). */
export const SPEC_WIDTH = 880;
/** The sections the panel leaves to the docs site (Q406.2 A). */
export const PANEL_OMITS: readonly DocSectionId[] = ['code'];
/** The Overview rows drawn in full, not cut to two sentences (#4930, owner decision A, 2026-12-05): each Avoid when
 *  sentence routes to a different component, so a cut drops whole alternatives. */
export const PANEL_FULL_ROWS: readonly string[] = ['Avoid when'];
export const PANEL_DO_ITEMS = DO_ROWS;
/** The modes the Theming section shows side by side, when the file's color collection has them (Q406.6 A). */
export const PANEL_MODES = ['light', 'dark'] as const;
/** Raise when the panel's layout moves without its plan moving, so every drawn panel reads as due again. 2: one panel
 *  per family, and the anatomy markers with their leaders (#2927). 3: the title sizes, the space above Do and Don't, and
 *  Related as linked lists (#2970). 4: each specimen at its member's own width, the panel widening to fit (#2970 items 1
 *  and 4, #2916). 5: a specimen never under what its def declares, so Dialog's anatomy no longer collapses (#3205).
 *  6: each specimen sized again once its panel is on the page, where the host kept 5's width only until the panel
 *  moved there (#3205 follow-up). 7: each specimen FILLs its stage, its width set by the stage's padding, since Figma drops a
 *  width written to a layer inside an instance and 4–6's widths never held in a real file (#3205, owner review 2026-11-13).
 *  8: the anatomy markers as `_Label`-ink discs with one direct leader per part, each ending in a dot on its part's
 *  edge, and no brackets (#3773, owner decision B). 9: each anatomy entry's number drawn as its marker's disc, not
 *  as text in its label (#2927, owner decision Q2927-R1 A). 10: every frame the panel makes hugs its height, so
 *  Theming's row of modes no longer clips a member taller than 100px (#5241); and each mode's example is a member that
 *  reads on that mode's ground, so a provider's black mark is no longer drawn on the dark one (#5242), and its caption names the style it shows (`Dark · White`) when that is not the default.
 *  11: each anatomy entry's disc, and every Field label, centered on the description's first line (#5250, owner
 *  decision C): the disc in a `marker-slot` padded down, the label in the template's `label-cell`.
 *  12: List item's text is a nested Title (#2456), so each Do and Don't line, typed on the text layer that goes, is
 *  written again.
 *  13: two sheets under the set, Overview and Guidance, in place of a panel beside it (#4488).
 *  The as-built ledger records it per set (`panel`, `main.ts` `ledgerNow`), so a raise
 *  makes a lead set due in Update file's check even when its set is current (#3205, the format-due credit). */
export const PANEL_FORMAT = 13;
export interface LinkItem { name: string; def?: string; note?: string }
/** The release notes the "Last changed in" block reads: the plugin's own engine and the bundled notes, unless a test
 *  pins them. */
export interface PanelReleases { engine?: string; ix?: ReleaseIndex }
/**
 * THE "LAST CHANGED IN" BLOCK'S LINES FOR A PANEL (#2889): the family's LEAD set's history, the set the panel sits beside
 * and is tagged with. A member's own release items are not read: the block names one set's release, as the approved
 * wireframe drew it for one component (Q479). `lastChangedIn` caps it at the engine.
 */
export const lastChangedFor = (defId: string, r: PanelReleases = {}): string[] => lastChangedLines(lastChangedIn(defId, r.engine, r.ix));
/** The block's text as the as-built ledger keeps it on a lead set (`changed`, #2889 decision A): a fold that moves it makes
 *  the set due for its panel even when the set itself is current; one that leaves it does not. */
export const lastChangedKey = (defId: string, r: PanelReleases = {}): string => fnv(JSON.stringify(lastChangedFor(defId, r)), false);
/** THE FAMILY A DEF'S PANEL COVERS (#2927, owner decision Q551 A on Q1): the defs on its taxonomy page that build a
 *  set, in page order, and the one that leads (`leadOf`). A def on no page is a family of one. Null for a def that
 *  builds no set, which draws no panel. A set of one member (Popover, Menu, Menu.Group; #4008, #4007) has no canvas
 *  furniture, because it has no grid to label, and still has its panel: the switch was the furniture list until then,
 *  when every set had a grid. */
export interface PanelFamily { page: string; lead: string; members: string[] }
const buildsSet = (defId: string): boolean => {
  if (CANVAS_FURNITURE.has(defId)) return true;
  const d = componentDefs.find((x) => x.id === defId);
  return !!d?.figmaProperties && !d.figmaProperties.emitAsComponents;
};
export const panelFamily = (defId: string): PanelFamily | null => {
  if (!buildsSet(defId)) return null;
  const found = leafForDef(defId);
  if (!found) return { page: defId, lead: defId, members: [defId] };
  const lead = leadOf(found.leaf) ?? defId;
  return buildsSet(lead) ? { page: found.leaf.page, lead, members: found.leaf.defs.filter(buildsSet) } : null;
};
/** Whether `defId`'s set carries its family's panel: only the lead's does. */
export const leadsPanel = (defId: string): boolean => panelFamily(defId)?.lead === defId;
/** A def as another panel's Related names it (#2970 Q5 A): a member of a family of more than one by the family's page
 *  name, linked to its lead's set; any other def by its own name and set. */
export const familyRef = (id: string, name: (id: string) => string): { name: string; def: string } => {
  const f = panelFamily(id);
  return f && f.members.length > 1 ? { name: f.page, def: f.lead } : { name: name(id), def: id };
};
/** A member's name within its family (#2970 Q4 A): its display name less the family's page name and a dot, so
 *  "Checkbox.Row" on the Checkbox page reads "Row"; a name the page does not prefix ("Button.Group" on Buttons) stays. */
export const nameInFamily = (name: string, page: string): string => (name.startsWith(`${page}.`) && name.length > page.length + 1 ? name.slice(page.length + 1) : name);

/** A variant value or axis as text: hyphens to spaces, first letter capitalized. The labels' rule (`sentenceCase`). */
const sentence = (s: string): string => { const t = s.replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
/** Prose as the panel plans it: whitespace folded, code spans kept in their backticks (#3552 Q-UG2 A). The draw writes
 *  each line without them and draws each span in the brand's inline code style (`CODE_STYLE`, `codeRuns`), so
 *  `<button>` reads as code; a file without the style, a brand with no code face (#4806), draws it in the tool's own
 *  mono (`TOOL_MONO`). */
export const plain = (s: string): string => s.replace(/\s+/g, ' ').trim();
/** CODE AS CODE (#3552 Q-UG2 A): a planned line as the panel writes it, its backticks removed, with the range of each code
 *  span in the written text. A backtick with no partner is dropped and starts no span. */
export const codeRuns = (s: string): { text: string; runs: [number, number][] } => {
  const runs: [number, number][] = [];
  let text = '', last = 0;
  for (const m of s.matchAll(/`([^`\n]+)`/g)) {
    text += s.slice(last, m.index).replace(/`/g, '');
    runs.push([text.length, text.length + m[1].length]);
    text += m[1];
    last = m.index! + m[0].length;
  }
  return { text: text + s.slice(last).replace(/`/g, ''), runs };
};
/** The first `n` sentences of `s`, the wireframe's cut: a sentence ends at `.` or `)` before a capital or a quote. Each
 *  sentence inside a quoted example still counts toward `n`, but the cut never falls inside an open `"…"` (#3552 N1):
 *  when the `n`th sentence leaves a quote open, the sentences after it are kept until it closes. */
export const firstSentences = (s: string, n: number): string => {
  const pieces = plain(s).split(/(?<=[.)])\s+(?=[A-Z"(])/);
  const open = (k: number): boolean => (pieces.slice(0, k).join(' ').match(/"/g) ?? []).length % 2 === 1;
  let k = Math.min(n, pieces.length);
  while (k < pieces.length && open(k)) k++;
  return pieces.slice(0, k).join(' ');
};

/**
 * THE ANATOMY'S NUMBERED ENTRIES (#2916, #2927, #3265), from the def's part tree: pure, so the runs and the container rule
 * are checked with no host. `listed` is the model's parts, in its order. A repeat (Q551 A on Q4) is a numbered sibling of
 * one name (`item1`, `item2`) nesting one component; its overrides (an item's own text) are content, not settings.
 * NUMBERED INSTANCES (#3265, owner decisions Q3265.1 A and Q3265.2 A): each instance keeps its number, and NEIGHBORS that
 * look the same ON THE SPECIMEN make one entry, a run (`run`, its parts in order). "The same on the specimen" is the variant
 * each one resolves to on the default member, never its `variantWhen` for other members: Code input's six cells differ
 * only at the focus states, so on the default member they rest alike and make one run. Two parts with different names
 * (`decrement`, `increment`) nest one component for different jobs, so they stay apart. The first part of a run carries its
 * marker; the numbering runs over the entries.
 */
export const anatomyMarks = (def: ComponentDef, listed: readonly string[]): AnatomyMark[] => {
  type Nesting = { kind?: string; variant?: Record<string, string>; follow?: readonly string[]; expose?: readonly string[];
    variantWhen?: Record<string, Record<string, Record<string, string>>>; variantWhere?: ReadonlyArray<{ when: Record<string, string>; set: Record<string, string> }> };
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { kind?: string; children?: string[]; nests?: string; nesting?: Nesting; presentWhen?: unknown; optional?: boolean }>;
  const root = def.anatomy?.root;
  const parentOf = new Map<string, string>();
  for (const [id, p] of Object.entries(parts)) for (const c of p.children ?? []) parentOf.set(c, id);
  const pathOf = (id: string): string[] => { const out: string[] = []; for (let q: string | undefined = id; q && q !== root; q = parentOf.get(q)) out.unshift(q); return out; };
  // The default member, as the Anatomy's specimen shows it: each axis's first value, and the first state.
  const shownOn: Record<string, string> = Object.fromEntries(Object.entries(def.variants ?? {}).flatMap(([a, vs]) => (vs?.length ? [[a, vs[0]]] : [])));
  if (def.states?.length && shownOn.state === undefined) shownOn.state = def.states[0];
  // The variant a nest resolves to on that member, as the projection resolves it: the fixed variant, then `variantWhen`,
  // then `variantWhere`, then `follow` (`anatomy-figma.ts`'s `nestVariantOf`).
  const resolved = (n: Nesting): Record<string, string> => {
    const out: Record<string, string> = { ...(n.variant ?? {}) };
    for (const [axis, byValue] of Object.entries(n.variantWhen ?? {})) { const v = shownOn[axis]; if (v !== undefined && byValue[v]) Object.assign(out, byValue[v]); }
    for (const w of n.variantWhere ?? []) if (Object.entries(w.when).every(([a, v]) => shownOn[a] === v)) Object.assign(out, w.set);
    for (const axis of n.follow ?? []) { const v = shownOn[axis]; if (v !== undefined) out[axis] = v; }
    return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
  };
  const key = (id: string): string | null => {
    const p = parts[id];
    return p?.kind === 'nest' && /\d$/.test(id)
      ? JSON.stringify([id.replace(/\d+$/, ''), parentOf.get(id) ?? '', p.nests, p.nesting?.kind ?? null, p.nesting?.expose ?? null, p.nesting ? resolved(p.nesting) : null, p.presentWhen ?? null, !!p.optional])
      : null;
  };
  const entries: { part: string; run: string[]; key: string | null }[] = [];
  for (const id of listed) {
    const k = key(id);
    const last = entries[entries.length - 1];
    if (k !== null && last?.key === k) { last.run.push(id); continue; }
    entries.push({ part: id, run: [id], key: k });
  }
  const marked = new Set(entries.map((e) => e.part));
  const holds = (id: string): boolean => [...marked].some((o) => o !== id && pathOf(o).includes(id));
  return entries.map((e, i) => ({ n: i + 1, part: e.part, path: pathOf(e.part), container: e.part === root || holds(e.part), parts: e.run.length, run: e.run }));
};

/** The number a repeat's part carries (`cell4` → 4), or null for a part that is not numbered. */
const instanceNo = (id: string): string | null => /\d+$/.exec(id)?.[0] ?? null;
/** A legend entry's name and caption (#3265, owner decisions Q3265.1 A and Q3265.2 A). The
 *  name is the def's part key through `partName`, never a layer's name; a part that holds a repeat reads "Cell slot"
 *  (#3552 Q-UG5 A). One instance reads "Cell 4" and keeps its own note. A run reads "Cells 1–6" (an en dash) and takes its parts' note when they share one, else the nested component's
 *  summary, so the caption is true of every part the entry covers. */
export const anatomyEntry = (def: ComponentDef, m: AnatomyMark, caption: (id: string) => string): { label: string; caption: string } => {
  const no = instanceNo(m.part);
  const all = (def.anatomy?.parts ?? {}) as Record<string, { kind?: string; nests?: string; children?: readonly string[] }>;
  const nests = all[m.part];
  // A SLOT THAT HOLDS A RUN (#3552 Q-UG5 A) is named for what it holds, "Item slot", so it
  // does not read like the run below it ("Items" above "Items 1–2"). Generated from the first repeat it holds.
  const held = m.part === def.anatomy?.root ? undefined : (nests?.children ?? []).find((c) => instanceNo(c) && all[c]?.kind === 'nest');
  if (held) return { label: `${partName(held.replace(/\d+$/, ''))} slot`, caption: caption(m.part) };
  if (!no || nests?.kind !== 'nest') return { label: partName(m.part), caption: caption(m.part) };
  const name = partName(m.part.replace(/\d+$/, ''));
  if (m.run.length === 1) return { label: `${name} ${no}`, caption: caption(m.part) };
  const notes = new Set(m.run.map(caption));
  const shared = notes.size === 1 ? [...notes][0] : componentDefs.find((d) => d.id === nests.nests)?.summary ?? '';
  return { label: `${name}s ${no}\u2013${instanceNo(m.run[m.run.length - 1])}`, caption: shared };
};
export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
/** Where the panel goes: `PANEL_GAP` right of the set, top-aligned with it. */
export const panelSpot = (set: { x?: number; y?: number; width?: number }): { x: number; y: number } =>
  ({ x: (set.x ?? 0) + (set.width ?? 0) + PANEL_GAP, y: set.y ?? 0 });

/* ── the executor ──────────────────────────────────────────────────────────────────────────────────────── */

/** The node surface this module touches — optional-everything, as in `canvas-furniture.ts`. */
export interface PNode {
  readonly id?: string;
  readonly type?: string;
  name?: string;
  x?: number;
  y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly removed?: boolean;
  readonly parent?: unknown;
  readonly children?: readonly PNode[];
  characters?: string;
  fontName?: unknown;
  fontSize?: unknown;
  letterSpacing?: unknown;
  setRangeHyperlink?(start: number, end: number, link: { type: 'NODE' | 'URL'; value: string } | null): void;
  setRangeListOptions?(start: number, end: number, options: { type: 'ORDERED' | 'UNORDERED' | 'NONE' }): void;
  setRangeTextDecoration?(start: number, end: number, decoration: 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH'): void;
  setRangeTextStyleIdAsync?(start: number, end: number, styleId: string): Promise<void>;
  setRangeFontName?(start: number, end: number, fontName: { family: string; style: string }): void;
  visible?: boolean;
  fills?: unknown;
  strokes?: unknown;
  strokeWeight?: unknown;
  layoutMode?: unknown;
  layoutPositioning?: unknown;
  layoutSizingHorizontal?: unknown;
  layoutSizingVertical?: unknown;
  layoutGrow?: unknown;
  /** Figma's auto-layout floor (#3205): the specimen of a member built at a width never goes under it. */
  minWidth?: unknown;
  itemSpacing?: unknown;
  paddingTop?: unknown;
  paddingRight?: unknown;
  paddingBottom?: unknown;
  paddingLeft?: unknown;
  readonly componentProperties?: Readonly<Record<string, unknown>>;
  /** What an instance sets on itself and its layers, by layer id (#3303): its own values, never its main's. */
  readonly overrides?: readonly { id: string; overriddenFields: readonly string[] }[];
  /** The component property a layer's visibility follows (`visible`), by its key: how a hidden part is shown. */
  readonly componentPropertyReferences?: Readonly<Record<string, string>> | null;
  /** Where the node sits on the canvas, laid out: the one box a marker is placed from (#2916). */
  readonly absoluteBoundingBox?: { x: number; y: number; width: number; height: number } | null;
  /** What the node draws, with no room around it: a text's own words. */
  readonly absoluteRenderBounds?: { x: number; y: number; width: number; height: number } | null;
  readonly opacity?: number;
  clipsContent?: boolean;
  cornerRadius?: unknown;
  textAutoResize?: unknown;
  textAlignHorizontal?: unknown;
  textAlignVertical?: unknown;
  setProperties?(props: Record<string, string | boolean>): void;
  setExplicitVariableModeForCollection?(collection: unknown, modeId: string): void;
  resize?(w: number, h: number): void;
  appendChild?(child: unknown): void;
  createInstance?(): PNode;
  remove?(): void;
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
}
export interface PanelParent {
  readonly name?: string;
  readonly children: readonly unknown[];
  appendChild(child: unknown): void;
  insertChild(index: number, child: unknown): void;
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
}
export interface PanelVariable {
  id: string; name: string; variableCollectionId?: string;
  /** Its value in each mode, by mode id: a color (0–1 channels) or an alias to another variable (#5242). */
  readonly valuesByMode?: Readonly<Record<string, unknown>>;
}
export interface PanelApi {
  root: { findAllWithCriteria(criteria: { types: ('COMPONENT' | 'COMPONENT_SET' | 'INSTANCE' | 'FRAME')[]; sharedPluginData?: { namespace: string; keys: string[] } }): readonly unknown[] };
  loadFontAsync(font: { family: string; style: string }): Promise<void>;
  /** The file's text styles: the code style a code span is drawn in (#3552 Q-UG2 A). */
  getLocalTextStylesAsync?(): Promise<readonly { id: string; name: string; fontName?: { family: string; style: string } }[]>;
  createFrame(): PNode;
  /** The part markers' numerals (#3773): the disc is the panel's own furniture, not a block. */
  createText(): PNode;
  variables?: {
    getLocalVariablesAsync(): Promise<readonly PanelVariable[]>;
    getLocalVariableCollectionsAsync?(): Promise<readonly { id: string; name: string; modes: readonly { modeId: string; name: string }[] }[]>;
    setBoundVariableForPaint(paint: never, field: 'color', variable: never): unknown;
  };
}

/** The tag on a panel. `live` is the panel the plugin keeps drawn; `kept` is one a designer edited, set aside. `def` is
 *  the family's lead and `set` its set; `family` names the taxonomy page the panel covers (#2927), absent on a panel
 *  drawn before one panel per family. `id` is the frame's own (#5897), so a copy of it reads as no panel (`tagIsOwn`);
 *  absent on a panel drawn before it. */
export interface PanelTag { v: 1; def: string; set: string; state: 'live' | 'kept'; family?: string; id?: string }
export const readPanelTag = (n: PNode): PanelTag | null => {
  try {
    const raw = n.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<PanelTag>;
    return t && t.v === 1 && typeof t.def === 'string' && typeof t.set === 'string' && (t.state === 'live' || t.state === 'kept') && tagIsOwn(n, t) ? (t as PanelTag) : null;
  } catch { return null; }
};
/** A panel the plugin keeps drawn: it follows its set when the update spaces the sets. */
export const isLivePanel = (n: PNode): boolean => readPanelTag(n)?.state === 'live';
export const writePanelTag = (n: PNode, t: PanelTag): void => n.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_KEY, JSON.stringify({ ...t, id: String(n.id ?? '') }));

export type SheetBack = 'usage' | 'specs';
/** The run's line for a sheet put back (#7106). Which of the two was moved can't be told, so it says neither. DRAFT wording. */
export const backLine = (def: string, which: SheetBack): string => (which === 'usage'
  ? `The usage sheet for ${def} is back under its set. Somebody had moved one of the two` : `The specs sheet for ${def} is back in its place under the set. Somebody had moved one of the two`);
/** What drawing did for one set. */
export interface PanelOutcome {
  def: string;
  drawn: boolean;
  /** The model sections the drawn panel holds, in order. */
  sections: string[];
  /** Earlier panels of this set removed because they still held what was written. */
  replaced: number;
  /** Earlier panels a designer edited, kept aside under these names. */
  kept: string[];
  /** #7106: the sheets this draw put back under the set, where somebody had moved them. */
  back?: readonly SheetBack[];
  skipped: string[];
  missing?: string[];
  /** Part markers placed on the Anatomy specimen. */
  marked?: number;
  /** Text a font kept from being written, a part the specimen does not name, a variable or member not found. */
  misses: string[];
  /** A mode whose example stays the default though it reads under the floor there (#5242): each is its own clause,
   *  since that example was written, not missed. The wording is the owner's (2026-12-10 on #5244), not DRAFT. */
  grounds?: string[];
  /** The draw did not land and the set keeps the panel it had, so it is still to draw (#5898, `panelFor`). */
  owed?: boolean;
}

const byTail = <T extends { name: string }>(all: readonly T[], tail: string): T | undefined =>
  all.find((v) => v.name === tail || v.name.endsWith(`/${tail}`));

/** The file's `_Doc-block` set: exact name first, then any case — the furniture's template rule. */
export const findDocBlock = (api: Pick<PanelApi, 'root'>): PNode | undefined => {
  const all = api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[];
  return all.find((n) => n.type === 'COMPONENT_SET' && n.name === DOC_BLOCK_SET) ?? all.find((n) => n.type === 'COMPONENT_SET' && isTemplateSet(n.name, DOC_BLOCK_SET));
};
/**
 * THE EXAMPLE FOR ITS GROUND (#5242). Theming shows the default member in each mode, pinned, and a member whose colors
 * follow the theme reads in either. A provider's own colors do not follow it (a wallet's or a sign-in button's, a
 * mark's): Apple Pay's black logo stays black on the dark frame, where it all but vanishes. The provider's rule is to
 * pick the style for the ground, a light one on a dark ground, so each mode's example is picked the same way:
 *
 *   · a member whose visible paint is all literal (`fixedInk`) is judged by its dominant color, the fill of its largest
 *     painted layer, against the stage's ground in that mode (`groundIn`), at WCAG's non-text floor (`NON_TEXT_FLOOR`);
 *   · under it, the example is the first member, in the set's order, that differs from the default on one axis only,
 *     never `state` alone (an example shows a member at rest), the value sharing most of the default's (`button/apple-pay-black` before `button/google-pay-white`), and clears it;
 *   · a member with any bound color follows the mode, and stays as it is, `surface=inverse` included: that is a ground
 *     inside one mode, not the dark mode itself, so picking it there would draw the reverse of this bug.
 *
 * Measured off the members as the file holds them, never listed by def, so a provider added to a set is judged the day
 * it lands. A mode with no member that clears the floor keeps the default, and says so in the run, in its own clause.
 */
export const NON_TEXT_FLOOR = 3;
type Paint = { type?: string; visible?: boolean; opacity?: number; color?: { r: number; g: number; b: number }; boundVariables?: { color?: unknown } };
const shownPaints = (v: unknown): Paint[] =>
  (Array.isArray(v) ? (v as Paint[]) : []).filter((p) => p && p.type === 'SOLID' && p.visible !== false && (p.opacity ?? 1) > 0);
/** The color a member shows when every paint it shows is literal: the fill of its largest painted layer, 0–255. `null`
 *  when it shows a bound color (it follows the mode) or no fill at all (nothing to judge). */
export const fixedInk = (member: PNode): RGB | null => {
  let best: { area: number; c: RGB } | null = null;
  let bound = false;
  const visit = (n: PNode): void => {
    if (n.visible === false || bound) return;
    for (const p of [...shownPaints(n.fills), ...shownPaints(n.strokes)]) if (p.boundVariables?.color) bound = true;
    const fill = shownPaints(n.fills)[0];
    const area = Number(n.width ?? 0) * Number(n.height ?? 0);
    if (fill?.color && !fill.boundVariables?.color && (!best || area > best.area)) best = { area, c: { r: fill.color.r * 255, g: fill.color.g * 255, b: fill.color.b * 255 } };
    for (const c of n.children ?? []) visit(c);
  };
  visit(member);
  return bound || !best ? null : (best as { c: RGB }).c;
};
/** A color variable's value in `modeId`, 0–255, its aliases followed (an alias into another collection reads that
 *  variable's own first mode when it has no `modeId`). `null` when it cannot be read. */
export const groundIn = (vars: readonly PanelVariable[], tail: string, modeId: string, variableAt = tailFinder(vars)): RGB | null => {
  let v = variableAt(tail);
  for (let hops = 0; v && hops < 8; hops++) {
    const all = v.valuesByMode ?? {};
    const val = (modeId in all ? all[modeId] : Object.values(all)[0]) as { type?: string; id?: string; r?: number; g?: number; b?: number } | undefined;
    if (val && typeof val.r === 'number' && typeof val.g === 'number' && typeof val.b === 'number') return { r: val.r * 255, g: val.g * 255, b: val.b * 255 };
    if (val?.type !== 'VARIABLE_ALIAS') return null;
    v = vars.find((x) => x.id === val.id);
  }
  return null;
};
/** A mode's caption when its example is not the default member (#5242, owner decision B on #5244): the mode, then
 *  each value the shown member changes, as `Dark · White`. A mode that shows the default keeps its caption. */
export const groundCaption = (caption: string, member: PNode | undefined, shown: PNode | undefined): string => {
  if (!member || !shown || shown === member) return caption;
  const was = variantValues(member.name);
  const now = variantValues(shown.name);
  const moved = Object.keys(now).filter((k) => now[k] !== was[k]).map((k) => sentence(now[k]));
  return moved.length ? [caption, ...moved].join(' \u00b7 ') : caption;
};
/** The member to show on `ground` (above): the default when it reads there or follows the mode, else its nearest
 *  one-axis sibling that does, never one that differs only by `state` (an example is a member at rest); `null` when the default does not read and no sibling does. */
export const groundExample = (set: PNode, member: PNode, ground: RGB): PNode | null => {
  const ink = fixedInk(member);
  if (!ink || contrast(ink, ground) >= NON_TEXT_FLOOR) return member;
  const was = variantValues(member.name);
  const shared = (a: string, b: string): number => { let k = 0; while (k < a.length && a[k] === b[k]) k++; return k; };
  const near = (set.children ?? []).flatMap((m, order) => {
    if (m === member) return [];
    const now = variantValues(m.name);
    const keys = new Set([...Object.keys(was), ...Object.keys(now)]);
    const diff = [...keys].filter((k) => was[k] !== now[k]);
    return diff.length === 1 && diff[0] !== 'state' ? [{ m, order, score: shared(was[diff[0]] ?? '', now[diff[0]] ?? '') }] : [];
  }).sort((a, b) => b.score - a.score || a.order - b.order);
  return near.find(({ m }) => { const k = fixedInk(m); return !!k && contrast(k, ground) >= NON_TEXT_FLOOR; })?.m ?? null;
};

/** The modes the sheets show: those of the file's color collection (the one holding `color/background/primary`) that
 *  `PANEL_MODES` names, in that order, with each one's collection and id for pinning. None before a theme.
 *  An added brand's own colors are hidden, and in a collection that has none of these (#6523). */
export const usageModes = async (api: Pick<PanelApi, 'variables'>): Promise<{ modes: string[]; pin: Map<string, { collection: unknown; modeId: string }> }> => {
  const pin = new Map<string, { collection: unknown; modeId: string }>();
  const vars = api.variables;
  if (!vars?.getLocalVariableCollectionsAsync) return { modes: [], pin };
  const ground = byTail(boundable(await vars.getLocalVariablesAsync()), 'color/background/primary');
  const cols = await vars.getLocalVariableCollectionsAsync();
  const col = cols.find((c) => c.id === ground?.variableCollectionId);
  if (!col) return { modes: [], pin };
  for (const m of PANEL_MODES) {
    const mode = asWritten(col).modes.find((x) => x.name.toLowerCase() === m);   // #7104; the pin takes the collection itself
    if (mode) pin.set(m, { collection: col, modeId: mode.modeId });
  }
  return { modes: [...pin.keys()], pin };
};

/** Every component set in the file, by id. */
export const setIds = (api: Pick<PanelApi, 'root'>): Set<string> => new Set((api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).map((s) => String(s.id ?? '')));
/** Every panel in the file, with its tag. */
const allPanels = (api: Pick<PanelApi, 'root'>): { node: PNode; tag: PanelTag }[] =>
  (api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY] } }) as readonly PNode[])
    .flatMap((node) => { const tag = readPanelTag(node); return tag && !node.removed ? [{ node, tag }] : []; });
/** Whether a live panel is surely Prism3's, never a copy that may be a designer's (#5897, `surelyOwn`). One with no id beside a set
 *  that recorded another frame as its panel (`markAnchor`, #5012) is a copy, wherever the original went (#5977). */
export const ownPanel = (n: PNode, tag: PanelTag, setGone = false): boolean => {
  const set = tag.id === undefined ? ((n.parent as { children?: readonly PNode[] } | null | undefined)?.children ?? []).find((c) => String(c.id ?? '') === tag.set) : undefined;
  const drawn = set && readSetMark(set as never)?.panel?.id;
  return (!drawn || drawn === String(n.id)) && surelyOwn(n, tag, readPanelTag, (s) => { const m = readSetMark(s as never)?.panel; return [panelSpot(s), ...(m ? [{ x: (s.x ?? 0) + m.dx, y: (s.y ?? 0) + m.dy }] : [])]; }, setGone);
};
/** This set's live panels: by its id (a panel from before #5897 only beside it), its def's on its parent whose set is gone, and, on its
 *  parent, the panels its family's other members carried before one panel per family (#2927): the family's panel
 *  replaces them, so they go as an earlier panel of this set does (removed unedited, kept aside edited). */
export const earlierPanels = (api: Pick<PanelApi, 'root'>, set: PNode, defId: string): PNode[] => {
  const present = setIds(api);
  const others = new Set((panelFamily(defId)?.members ?? []).filter((m) => m !== defId));
  return allPanels(api).filter(({ node, tag }) => tag.state === 'live'
    && (tag.set === String(set.id ?? '') || (node.parent === set.parent && ((tag.def === defId && !present.has(tag.set)) || others.has(tag.def))))
    && ownPanel(node, tag, !present.has(tag.set))).map((p) => p.node);
};

/**
 * THE PANEL AS ITS PRINT READS IT (#2927 P0, the stacked panels). The print is the style guide's `fingerprintOf`, read
 * through this view, which leaves out what the panel shows but does not hold:
 *   - a specimen's content: its layers, its member and its properties are the documented set's, so a set rebuilt or
 *     updated changes them with no one touching the panel. Words somebody types on one are read apart (`examplesRead`, #6886);
 *   - every width and height, since a specimen's size reaches every frame that hugs it, up to the panel;
 *   - every instance's main component: rebuilding Badge, Tag or List.Item gives the panel's markers, chips and items a
 *     new one. Their properties, text and visibility stay in.
 * Read whole, a panel whose member was rebuilt read as edited by hand: it was kept aside below a fresh one, so the set
 * showed two panels stacked (Progress, owner QA 2026-10-22). What a designer edits, text, fills, a hidden or deleted
 * layer, still moves the print.
 */
// The proxy's target is a plain object, never the node: a host node's own fixed properties would bind the trap to them.
const printView = (n: SgNode): SgNode => new Proxy({}, {
  get(_, k) {
    const t = n as object, own = n as unknown as PNode;
    if (k === 'width' || k === 'height') return 0;
    if (k === 'getMainComponentAsync' || k === 'mainComponent') return undefined;
    // Asked only where it matters: every read crosses into Figma, and a print makes about forty a layer (#6891).
    const specimen = (k === 'children' || k === 'componentProperties') && own.type === 'INSTANCE' && own.name === 'specimen';
    if (k === 'children') return specimen ? [] : ((own.children ?? []) as unknown as SgNode[]).map(printView);
    if (specimen && k === 'componentProperties') return undefined;
    const v = Reflect.get(t, k, t) as unknown;
    return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  },
}) as SgNode;
/** A print in the second form starts with this: `printView` read whole, an instance's layers and all. Exported so a
 *  test can age a panel to it. */
const PRINT_V2 = '2:';
export const printV2 = async (n: PNode): Promise<string> => `${PRINT_V2}${await fingerprintOf(printView(n as unknown as SgNode))}`;

/**
 * THE PANEL AS PRISM3 LEFT IT (#3303). The second form still read every layer inside an instance: List.Item's padding,
 * Badge's fill, the `_Doc-block` template's own text. Those are the instance's MAIN's, and Update rebuilds those
 * components, so an untouched panel printed differently afterwards and was kept aside as "(edited)" below a fresh one
 * (23 sets in the template after one Update, 2026-11-02). In this form an instance is read only through what it sets
 * itself, the host's `overrides`: the text, size, properties and visibility the draw wrote, and anything a designer
 * changed on it since. What its main gives it, its layers, their names, fills, padding and the properties it leaves at
 * their default, is not in it. Every frame and text of the panel's own is read as `printView` reads it.
 *
 * Left out of an override too, as `printView` leaves them out of a frame: size and placement (a specimen's size reaches
 * every block that hugs it), and plugin data. A specimen swap is the set's, so a property that swaps reads by type only.
 * A host that reports no `overrides` on an instance has it read whole, as in the second form: the safe direction.
 */
const PRINT_V3 = '3:';
export const UNPRINTED = new Set(['width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'x', 'y', 'relativeTransform', 'rotation', 'constraints',
  'layoutAlign', 'layoutGrow', 'layoutPositioning', 'counterAxisSizingMode', 'primaryAxisSizingMode', 'textAutoResize', 'parent', 'pluginData', 'expanded', 'autoRename']);
/** What each layer under `inst` overrides, by layer id, gathered over `inst` and every instance inside it (a specimen's
 *  aside); null when the host reports none on `inst`. */
const overridesUnder = (inst: PNode): Map<string, Set<string>> | null => {
  if (!Array.isArray(inst.overrides)) return null;
  const out = new Map<string, Set<string>>();
  const take = (q: PNode): void => {
    if (q !== inst && q.type === 'INSTANCE' && q.name === 'specimen') return;
    for (const o of (q.type === 'INSTANCE' && Array.isArray(q.overrides) ? q.overrides : [])) {
      const f = o.overriddenFields.filter((k: string) => !UNPRINTED.has(k));
      if (f.length) out.set(o.id, new Set([...(out.get(o.id) ?? []), ...f]));
    }
    for (const c of q.children ?? []) take(c);
  };
  take(inst);
  return out;
};
/** A swap's value is a member's id: the set's, so read by type only. */
const ownProps = (props: unknown): unknown => (props && typeof props === 'object'
  ? Object.fromEntries(Object.entries(props as Record<string, { type?: unknown; value?: unknown }>).map(([k, v]) => [k, v?.type === 'INSTANCE_SWAP' ? { type: v.type } : v]))
  : props);
/** One layer of an instance as its overrides read it: its type, which fields it overrides, and only those fields' values. */
const overrideView = (n: PNode, fields: ReadonlySet<string>, kids: SgNode[], top: boolean): SgNode => new Proxy({}, {
  get(_, k) {
    const t = n as object;
    if (k === 'type') return n.type;
    if (k === 'children') return kids;
    if (k === 'width' || k === 'height') return 0;
    if (k === 'getMainComponentAsync' || k === 'mainComponent' || k === 'getPluginData' || k === 'findOne') return undefined;
    // Which fields it overrides, so an override the print does not read the value of still moves it.
    if (k === 'name') return `${fields.has('name') ? String(n.name ?? '') : ''}|${[...fields].sort().join(',')}`;
    // Pinned modes on a block are the draw's own (Theming), not its main's.
    if (k === 'explicitVariableModes') return top ? Reflect.get(t, k, t) : undefined;
    if (k === 'componentProperties') return fields.has('componentProperties') ? ownProps(Reflect.get(t, k, t)) : undefined;
    if (typeof k === 'string' && !fields.has(k) && !(k === 'getStyledTextSegments' && fields.has('styledTextSegments'))) return undefined;
    const v = Reflect.get(t, k, t) as unknown;
    return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  },
}) as SgNode;
/** An instance on the panel, read through its overrides: itself, then each layer under it that overrides something, in
 *  order, flat, so a layer its main adds, drops or moves does not move the print. `spec` reads a specimen inside it. */
const instanceView = (inst: PNode, ovr: Map<string, Set<string>>, spec: (c: PNode) => SgNode = (c) => printView(c as unknown as SgNode), bare = false): SgNode => {
  const flat: SgNode[] = [];
  const take = (q: PNode, inItem: boolean): void => {
    for (const c of q.children ?? []) {
      if (c.type === 'INSTANCE' && c.name === 'specimen') { flat.push(spec(c)); continue; }
      const f = ovr.get(String(c.id ?? ''));
      if (f && !(bare && inItem && c.type === 'TEXT')) flat.push(overrideView(c, f, [], false));
      take(c, inItem || (c.type === 'INSTANCE' && /^item\d+$/.test(String(c.name))));
    }
  };
  take(inst, false);
  return overrideView(inst, ovr.get(String(inst.id ?? '')) ?? new Set(), flat, true);
};
/** `printView`, with each instance on the panel read through its overrides (`instanceView`). `spec` reads a specimen:
 *  as `printView` does in the third form, through its own overrides in the fourth (`specimenView`). `bare` leaves out what is
 *  written on the text of a Do or Don't row. */
const ownView = (n: SgNode, spec: (c: PNode) => SgNode = (c) => printView(c as unknown as SgNode), bare = false): SgNode => new Proxy({}, {
  get(_, k) {
    const own = n as unknown as PNode;
    if (k === 'children') {
      return ((own.children ?? []) as readonly PNode[]).map((c) => {
        if (c.type !== 'INSTANCE') return ownView(c as unknown as SgNode, spec, bare);
        if (c.name === 'specimen') return spec(c);
        const ovr = overridesUnder(c);
        return ovr ? instanceView(c, ovr, spec, bare) : printView(c as unknown as SgNode);
      });
    }
    // What a print looks for with it is a style guide's title cell, which nothing read here holds, and looking asks Figma for
    // every layer under this one, those in each copy too (#6891).
    if (k === 'findOne') return undefined;
    return Reflect.get(printView(n), k);
  },
}) as SgNode;
/** A layer as `printView` reads it, with each instance read through what it sets itself (#3303): what a sheet of parts is
 *  printed from, so a restyled part isn't an edit (`about-frame.ts`, #4882). */
export const asLeft = (n: SgNode): SgNode => ownView(n);
/** A print in the third form (#3303): a specimen read as `printView` reads it. Exported so a test can age a panel to it. */
export const printV3 = async (n: PNode): Promise<string> => `${PRINT_V3}${await fingerprintOf(ownView(n as unknown as SgNode))}`;
/**
 * THE SPECIMEN AS THE PANEL SET IT (#4070). `printView` empties a specimen, but it still read the specimen's own root:
 * its fills, strokes, corners and effects. Those are the documented member's, read through the instance, so an Update
 * that redrew the member's root (Wallet and Sign-in buttons' corners under Control shape, #3794) moved the print of a
 * panel nobody touched, and it was kept aside as "(edited)" (three on the template file, 2026-11-18). In the fourth form
 * a specimen is read, as `instanceView` reads an instance, only through what is set on the specimen itself, its own entry
 * in `overrides`: a fill or a corner a designer sets there still moves the print. Its properties stay out, as in every
 * form: which member it shows is the set's. A host that reports no `overrides` has it read as the third form reads it.
 */
const PRINT_V4 = '4:';
const specimenView = (sp: PNode): SgNode => {
  if (!Array.isArray(sp.overrides)) return printView(sp as unknown as SgNode);
  const mine = (sp.overrides as { id: string; overriddenFields: string[] }[]).find((o) => o.id === String(sp.id ?? ''));
  const fields = new Set((mine?.overriddenFields ?? []).filter((k) => !UNPRINTED.has(k) && k !== 'componentProperties'));
  return overrideView(sp, fields, [], false);
};
/** A print in the fourth form (#4070): each text's type read as the values it resolves to. Exported so a test can age a
 *  panel to it. */
export const printV4 = async (n: PNode): Promise<string> => `${PRINT_V4}${await fingerprintOf(ownView(n as unknown as SgNode, specimenView))}`;
/**
 * THE PANEL'S TYPE BY ITS BINDINGS (#4470). The fourth form read each text's resolved font, size and weight. The file's
 * text styles bind their family to a font variable, so a theme that changed the display or title family moved the print
 * of every panel with a styled text, and Update kept each aside as "(edited)" below a fresh one (about 35 on the template,
 * 2026-11-22). In the fifth form a text in a style reads as that style, and a font field bound to a variable as that
 * variable (`fingerprintOf`'s `bindings`). A font set by hand detaches the style, so it still moves the print, as a
 * different style does.
 */
const PRINT_V5 = '5:';
export const printV5 = async (n: PNode, bare = false): Promise<string> => `${PRINT_V5}${await fingerprintOf(ownView(n as unknown as SgNode, specimenView, bare), { bindings: true })}`;
/**
 * AND WHAT EACH COPY SHOWS (#6881). The third, fourth and fifth forms read an instance only through Figma's `overrides`, which
 * doesn't list words set through a component property, so a reworded row read as untouched and its sheet was removed. The sixth
 * form is the fifth with what each copy shows and its component doesn't (`shownOn`), read off the copy.
 */
const PRINT_V6 = '6:';
export const panelPrint = async (n: PNode, bare = false, mains?: Mains): Promise<string> => {
  mains ??= await mainsOf(n);
  const shown = shownKey(shownOn(n as unknown as SgNode, mains, bare)), own = (await printV5(n, bare)).slice(PRINT_V5.length);
  return `${PRINT_V6}${own}${fnv(shown, false)}${fnv(shown, true)}`;
};
/** The bold and italic `n`'s runs list over their text style, each with where it sits when `at`. Links and underlines are
 *  left out: the draw sets those itself. Any other kind is kept, one Figma adds later too (#6758). Empty on a host that cannot list them. */
const emphasisOf = (n: PNode, at?: boolean): string[] => {
  let runs: unknown;
  try { runs = (n as unknown as SgNode).getStyledTextSegments?.(['textStyleOverrides']); } catch { /* read as none */ }
  return (Array.isArray(runs) ? runs as { start: number; end: number; textStyleOverrides?: unknown }[] : [])
    .flatMap((r) => overrideTypes(r.textStyleOverrides).filter((o) => o !== 'HYPERLINK' && o !== 'TEXT_DECORATION').map((o) => (at ? `${o} ${r.start}-${r.end}` : o)));
};
/**
 * A BOLD OR ITALIC A PERSON SET ON THE PANEL (#4513). Cmd+B or Cmd+I over a whole styled line can keep the line's text style
 * and list the change as an override of it (`textStyleOverrides`), so the fifth form, which reads a styled text as its
 * style, does not see it. Neither draw, this file's or the spec panel's, writes a weight or an italic over a style, so it
 * is read off the panel itself, whatever form its print is in, which covers every panel already in a file. A specimen is
 * the documented set's, and is not read.
 *
 * ONE THE PANEL INHERITS IS NOT ONE. A text in a block shows what the block's component holds, so a label made bold in
 * `_Doc-block` or in List item is bold on every panel, a fresh one included, and would leave a copy at every redraw. So
 * each is read against the same layer in the block's main component: Figma names an instance's layer `I<instance>;<layer>`,
 * and one nested deeper `I<instance>;<nested>;<layer>`, which the main holds as `I<nested>;<layer>`. Only a kind that layer
 * lacks is a person's; while the two hold the same words, where it sits counts too. A layer that cannot be found leaves
 * nothing to inherit from, so its bold is a person's: the safe direction.
 */
const emphasized = async (panel: PNode): Promise<boolean> => {
  const found: { t: PNode; block?: PNode }[] = [];
  const walk = (n: PNode, block?: PNode): void => {
    if (n.type === 'INSTANCE' && n.name === 'specimen') return;
    if (n.type === 'TEXT' && emphasisOf(n).length) found.push({ t: n, block });
    for (const c of n.children ?? []) walk(c, block ?? (n.type === 'INSTANCE' ? n : undefined));
  };
  walk(panel);
  for (const { t, block } of found) {
    const layer = String(t.id).slice(`I${block?.id};`.length), id = layer.includes(';') ? `I${layer}` : layer;
    let twin: PNode | null | undefined;
    try { twin = (await (block as unknown as { getMainComponentAsync(): Promise<{ findOne(p: (n: PNode) => boolean): PNode | null } | null> }).getMainComponentAsync())?.findOne((n) => n.id === id); } catch { /* nothing to inherit from */ }
    const at = twin?.characters === t.characters, theirs = twin ? emphasisOf(twin, at) : [];
    if (emphasisOf(t, at).some((e) => !theirs.includes(e))) return true;
  }
  return false;
};
/**
 * SOMETHING A PERSON PUT ON THE PANEL THAT NO PRINT READS (#6396): an annotation, an export setting, a dev status, a lock, a
 * mask, a prototype link, a web link, a strikethrough, or an underline that is no link's. Prism3 writes none of them on a panel,
 * the spec panel's draw included, so one is proof of an edit whatever form the print is in, on a panel already in a file too. A
 * link to a layer is Prism3's where the panel's own record names that layer (`DOC_PANEL_LINKS`, `linksKey`), or
 * where the panel is from before that record.
 *
 * ONE THE PANEL INHERITS IS NOT ONE, as with a bold (`emphasized`): a layer in a block or a specimen shows what its component
 * holds, and a specimen's prototype links are the documented set's. So each is read against the same layer in the main
 * component of every instance around it, since a swapped example's layers are in its own main and not the block's (an inline
 * link's underline is its style's), and only what those lack counts. What can't be read counts as a person's: the safe direction.
 */
const MARKS = ['annotations', 'exportSettings', 'devStatus', 'locked', 'isMask', 'reactions'] as const;
const marksOn = (n: PNode, links: string): string[] => {
  const x = n as unknown as Record<string, unknown>, out: string[] = [];
  for (const k of MARKS) { const v = x[k]; if (Array.isArray(v) ? v.length : v) out.push(`${k} ${JSON.stringify(v)}`); }
  if (n.type !== 'TEXT') return out;
  type Run = { hyperlink?: { type: string; value: string } | null; textDecoration?: string };
  for (const r of (n as unknown as { getStyledTextSegments?(f: string[]): Run[] }).getStyledTextSegments?.(['hyperlink', 'textDecoration']) ?? []) {
    if (r.hyperlink ? r.hyperlink.type !== 'NODE' || (links && !links.includes(JSON.stringify(r.hyperlink.value))) : r.textDecoration && r.textDecoration !== 'NONE') out.push(`text ${JSON.stringify([r.hyperlink ?? null, r.textDecoration])}`);
  }
  return out;
};
const markedByHand = async (panel: PNode): Promise<boolean> => {
  const links = panel.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_LINKS) ?? '';
  type Main = PNode & { findOne?(p: (n: PNode) => boolean): PNode | null };
  const mainOf = async (i: PNode): Promise<Main | null> => await (i as unknown as { getMainComponentAsync?(): Promise<Main | null> }).getMainComponentAsync?.() ?? null;
  const walk = async (n: PNode, around: readonly PNode[]): Promise<boolean> => {
    const mine = marksOn(n, links);
    if (mine.length) {
      const from: PNode[] = [];
      for (const [k, i] of around.entries()) {
        const layer = String(n.id).slice(`${k ? '' : 'I'}${i.id};`.length), id = layer.includes(';') ? `I${layer}` : layer;
        const twin = (await mainOf(i))?.findOne?.((x) => x.id === id);
        if (twin) from.push(twin);
      }
      if (n.type === 'INSTANCE') { const m = await mainOf(n); if (m) from.push(m); }
      const theirs = new Set(from.flatMap((x) => marksOn(x, links)));
      if (mine.some((m) => !theirs.has(m))) return true;
    }
    for (const c of n.children ?? []) if (await walk(c, n.type === 'INSTANCE' ? [...around, n] : around)) return true;
    return false;
  };
  try { return await walk(panel, []); } catch { return true; }
};
/**
 * Whether `n` still prints as `print`, read in the form it was recorded in. A print in the fourth form (#4070) is compared
 * in that form: a panel drawn before #4470 still matches until its theme's fonts change, and then reads as edited, as it
 * did; that form cannot tell a theme's font from a designer's. Once redrawn, a panel carries the fifth. A print in the second form (#2927) is
 * compared in that form: a panel drawn before #3303 and untouched since still matches until a component it nests is
 * rebuilt, and then reads as edited, as it did. That is the safe rule for those panels: the second form cannot tell a
 * rebuild from a hand edit, so nothing a designer did is drawn over. Once redrawn, a panel carries this form.
 *
 * `unsure` (#6881): it matches in the third, fourth or fifth form, but its copies show words or switches Figma's list leaves out,
 * so that print never read them. The second form and the one before it read every layer, so a match there is a match.
 */
export const printRead = async (n: PNode, print: string, mains?: Mains): Promise<Reading> => {
  if (!print || await emphasized(n) || await markedByHand(n)) return 'edited';
  const by = mains ?? await mainsOf(n);
  const was = ([[PRINT_V6, (x: PNode) => panelPrint(x, false, by)], [PRINT_V5, printV5], [PRINT_V4, printV4], [PRINT_V3, printV3], [PRINT_V2, printV2]] as const).find(([form]) => print.startsWith(form));
  if (!was || (await was[1](n)) !== print) return 'edited';
  return both(was[0] === PRINT_V6 || was[0] === PRINT_V2 ? 'same' : fromList(n as unknown as SgNode, by), examplesRead(n as unknown as SgNode, by));
};
export const printMatches = async (n: PNode, print: string, mains?: Mains): Promise<boolean> => (await printRead(n, print, mains)) === 'same';
/**
 * A PANEL THAT READS UNEDITED, RECORDED AGAIN IN THE CURRENT FORM (#4097, owner decision Q4097 A). A print written in
 * an earlier form is compared in that form (`printMatches`), so a panel drawn before #4470 reads as
 * "(edited)" at the next change its older form cannot tell from a hand edit, and nothing ever redrew a panel whose plan
 * is current. When the panel still matches its recorded print, its print is rewritten as `panelPrint` reads it now; one
 * that does not match, one in the sixth form already, one that can't be told and one with no print or a legacy one are left exactly as they
 * are, so a real edit stays one. Returns whether it wrote. Only a write path calls it (Update's pre-pass).
 */
export const rerecordPrint = async (n: PNode, ns: string, key: string): Promise<boolean> => {
  const print = n.getSharedPluginData?.(ns, key) ?? '';
  if (!print || print.startsWith(PRINT_V6)) return false;
  const mains = await mainsOf(n);
  if (!(await printMatches(n, print, mains))) return false;
  n.setSharedPluginData?.(ns, key, await panelPrint(n, false, mains));
  return true;
};
/** `set`'s live usage panels on its parent, recorded again where unedited (`rerecordPrint`): how many were written. Read off
 *  the set's parent, never a search of the file: Update's apply searches no whole file (`apply/no-walk`). */
export const rerecordDocPanels = async (set: PNode): Promise<number> => {
  let n = 0;
  for (const node of (set.parent as PanelParent | null | undefined)?.children as readonly PNode[] ?? []) {
    const tag = node.removed ? null : readPanelTag(node);
    if (tag?.state === 'live' && tag.set === String(set.id ?? '') && (await rerecordPrint(node, DOC_PANEL_NS, DOC_PANEL_PRINT).catch(() => false))) n++;   // #6758: one Figma won't read keeps its record
  }
  return n;
};
/** Whether a panel still holds what it was drawn with. A panel with no record reads as edited: the safe direction. A
 *  print recorded before `printView` is read as `legacyUnedited` reads it. */
export const panelUnedited = async (_api: unknown, n: PNode): Promise<boolean> => (await panelRead(n)) === 'same';
/** The same, telling one that was edited from one that can't be told (#6881, `printRead`). */
export const panelRead = async (n: PNode, mains?: Mains): Promise<Reading> => {
  const print = n.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_PRINT) ?? '';
  if (!print || await emphasized(n) || await markedByHand(n)) return 'edited';
  const bare = n.getSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_BARE);
  mains ??= await mainsOf(n);
  const examples = examplesRead(n as unknown as SgNode, mains);
  if (bare && bare === await panelPrint(n, false, mains)) return examples;
  if (bare && bare === await printV5(n)) return both(fromList(n as unknown as SgNode, mains), examples);
  return /^[2-6]:/.test(print) ? printRead(n, print, mains) : (await fingerprintOf(n as unknown as SgNode)) === print ? examples : 'edited';
};
/**
 * LIST ITEM'S TEXT LAYER IS ABOUT TO GO (#2456). Each Do and Don't line is typed on the text layer of a List item in the
 * panel. When Update gives List item its nested Title, that layer goes and Figma drops the line with it, so a panel nobody
 * touched would no longer match its print, and be kept aside as "(edited)" beside a fresh one. So, right before List item
 * is written, each live panel that reads unedited records what it will print as with those lines gone. A panel edited
 * before then holds List item back (`item-edits.ts`), and one edited after matches neither print, so it is still kept. Nothing to do once the
 * template's items hold a Title.
 */
export const recordBarePrints = async (api: Pick<PanelApi, 'root'>, breathe?: () => Promise<void>): Promise<void> => {
  const block = find((findDocBlock(api)?.children ?? []).find((m) => m.name === docBlockVariant('Do-Dont', 'sm')), 'item1');
  if (block && find(block, 'title')) return;
  for (const { node, tag } of allPanels(api)) {
    if (tag.state !== 'live') continue;
    const mains = await mainsOf(node).catch(() => undefined);
    if (!mains || (await panelRead(node, mains).catch(() => 'edited')) !== 'same') continue;
    node.setSharedPluginData?.(DOC_PANEL_NS, DOC_PANEL_BARE, await panelPrint(node, true, mains));
    await breathe?.();
  }
};

/** Whether a node is a set Prism3 built: one of its members is, by the shared member test (`builtByPrism3`, #2510). */
export const prism3Set = (n: PNode | undefined): boolean => {
  if (!n || n.type !== 'COMPONENT_SET') return false;
  const reads = (n.children ?? []).map((m) => ({ id: m.id === undefined ? undefined : String(m.id), stamp: m.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m as never)?.id }));
  return reads.some(builtByPrism3(reads));
};
/** The set a node on the page stands for, as an obstacle: a set is itself, and a set's labels, backdrop or live
 *  panel or specs are that set's, a copy somebody made of its specs aside. Anything else stands for nothing. */
export const ownerSet = (n: PNode, kids: readonly PNode[]): PNode | undefined => {
  if (n.type === 'COMPONENT_SET') return n;
  const spec = readSpecTag(n), id = readTag(n as never)?.set ?? (readPanelTag(n)?.state === 'live' ? readPanelTag(n)?.set : undefined)
    ?? (spec?.state === 'live' && tagIsOwn(n, spec) ? spec.set : undefined);
  return id ? kids.find((k) => k.type === 'COMPONENT_SET' && String(k.id ?? '') === id) : undefined;
};
/** Whether `set` has a live panel beside it: after a draw that did not land, the one it had (#5898). */
export const hasPanel = (set: PNode): boolean =>
  (((set.parent as PanelParent | null | undefined)?.children ?? []) as readonly PNode[]).some((c) => { const t = c.removed ? null : readPanelTag(c); return t?.state === 'live' && t.set === String(set.id ?? ''); });
/** How a run names a panel it did not draw (#5898): the set's own panel, when it still has one, stays as it was. */
export const notDrawn = (set: PNode, defId: string): string => (hasPanel(set) ? `The usage sheet for ${defId} stays as it was` : `No usage sheet for ${defId}`);

/**
 * A DRAW THE HOST REFUSES LEAVES NOTHING (#5821, #5898). Figma puts each layer a plugin creates on the current page until
 * it is moved into the panel, and the panel itself there until it is placed. So `draw` is handed a host that lists every
 * layer it makes (`made`, which `draw` adds each template block to, and empties of what must stay), and a throw takes them
 * all back, then goes on to the caller, who names it. The usage panel and the spec panel both use it.
 */
export const wholeDraw = async <A extends PanelApi, T>(host: A, draw: (api: A, made: PNode[]) => Promise<T>): Promise<T> => {
  const made: PNode[] = [];
  const add = (n: PNode): PNode => { made.push(n); return n; };
  try { return await draw(facade(host, { createFrame: () => add(host.createFrame()), ...(host.createText ? { createText: () => add(host.createText()) } : {}) }), made); }
  catch (e) {
    for (const n of made) { try { if (!n.removed) n.remove?.(); } catch { /* gone with the layer that held it */ } }
    throw e;
  }
};

/** Whether the file's brand has a component's right-to-left set. Undefined: the brand has no right-to-left script at all. */
export type HasRtl = (id: string) => boolean | undefined;
/** The run's clauses for a panel: each skip, each panel kept aside, and what could not be written. DRAFT: only the "edited by hand … kept in Earlier docs" clause, which an executor-revision follow-up rewords. */
export const panelItems = (o: PanelOutcome | undefined): string[] => {
  if (!o) return [];
  const parts = [...o.skipped, ...(o.grounds ?? []), ...(o.back ?? []).map((b) => backLine(o.def, b))];
  for (const k of o.kept) parts.push(`The usage sheet for ${o.def} ${whyAside(k)}, so it is kept as "${k}" in Earlier docs. ${k.endsWith(ASIDE.unsure) ? 'Remove it in Clean up if it holds nothing of yours' : "Move the change into the component's definition to keep it in the sheet"}`);
  if (o.drawn && o.misses.length) parts.push(`Parts of the usage sheet for ${o.def} were not written (${o.misses.slice(0, 3).join('; ')}${o.misses.length > 3 ? '; …' : ''})`);
  return parts;
};
