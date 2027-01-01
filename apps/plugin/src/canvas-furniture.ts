/**
 * THE CANVAS FURNITURE (#2406 Q171, #2188 Q172/Q173) — `_Label` instances around a component set, and an
 * `_inverse-backdrop` instance behind its inverse rows.
 *
 * WHAT IS DRAWN. After a build or an in-place update lands a set, this places, OUTSIDE the set and on the set's own
 * parent (the page, in every build):
 *   - COLUMN LABELS above the set, one per value of the def's grid axis (`gridAxis`), a `Text=Top` label as wide as
 *     its column, or as its own text where that is wider, centered on it; the columns widen to the widest label so
 *     no two meet (`widenColumns`, #2705);
 *   - ROW LABELS to the left, `Text=Left` labels as tall as the rows they group: nested brackets for the OUTER row
 *     axes only, `ROW_LABEL_DEPTH` of them, innermost nearest the set, plus `size` wherever the cap cut it (#3475). An on/off axis (one whose values are
 *     `true`/`false`, such as "leading icon") gets none. A bracket is drawn only where its axis actually varies
 *     inside the group around it: Button's `inset` is `default` on every filled row, so a filled block carries no
 *     inset bracket;
 *   - ONE "Inverse" ROW BRACKET outermost for a set with `surface=inverse` rows (Q171.5, in the normal label color,
 *     outside the backdrop), and one backdrop behind each contiguous band of inverse rows — one per set, since the
 *     `planSetLayout` groups the inverse rows into one block (Q173 A).
 * The wording is the variant values in sentence case, one vocabulary (Q171.2): `focus-visible` → "Focus visible".
 *
 * PLACED FROM WHERE THE MEMBERS ARE, NOT FROM WHERE THE PLAN SAYS. Rows and columns are measured off the set's
 * members as the host holds them, so a label lines up with what a designer sees even on a set laid out by an earlier
 * plugin. The plan supplies only which row and column each member is in (`planSetLayout`'s cells, by member name).
 *
 * PRISM3'S OWN, AND TAGGED SO. Every instance carries shared plugin data `prism3`/`furniture` naming its def and its
 * set. A rebuild or update clears the pieces that still read as the draw left them (`drawnPieces`, #7009), beside the set or
 * where it was moved from (#2485), and draws them fresh, so they never drift from the grid. A copy keeps the tag, so the
 * tag alone never decides: a piece somebody copied, moved, retyped or restyled stays, and the run says so. Prune removes furniture whose set is gone or on another parent (`staleFurniture`). The update's hand-edit check and the as-built
 * record read the set's members only, and furniture is never a member: it is never appended into the set, which is
 * what keeps both blind to it (`test-canvas-furniture.ts` `update/…` holds that).
 *
 * BELOW THE PAGE HEADER. On a first build the header is placed after the run's builds and measures the content,
 * labels included, so it lands above them. On a page whose header is already there, the column labels take
 * `LABEL_GAP` plus one label's height above the set, inside the header's 80px gap (`page-header.ts` `HEADER_GAP`).
 *
 * HELD FOR THE OWNER, every number here: `LABEL_GAP`, `LEVEL_GAP`, `BACKDROP_PAD` and `ROW_LABEL_DEPTH`.
 *
 * NEVER THROWS FOR A MISSING TEMPLATE. A file where file setup has not run since this change has no `_Label` or no
 * `_inverse-backdrop`; that part is skipped and the outcome names the template (`missing`), the `page-header.ts`
 * posture. A run reports it ONCE, as its own line asking the designer to run Set up file (`templatesLine`, #2598):
 * it was one clause per set, and an update's clauses reached its lines but not its summary, so a run that drew no
 * labels on a file without templates read as if nothing had been left out. The build does not make the templates
 * itself: they go on `↳ File Components`, a page only file setup may create, and an update's apply may write only
 * what its dry run showed.
 */
import { anchorMoved, markAnchor, readSetMark } from './set-moved';
import { failureDetail } from './apply-summary';
import { currentDefId, formerDefIds } from '@prism3/engine';
import { componentDefs, planSetLayout, CANVAS_FURNITURE, type AnatomyPlan } from '@prism3/engine/components';
import { isTemplateSet } from './file-components';
import { setNameOf, sourceIdOf } from './build-deps';
import { HEADER_FOR_KEY } from './page-header';
import { LABEL_SET, BACKDROP_COMPONENT, BRACKET_PROPERTY, labelVariant, bindBackdrop } from './furniture-templates';
import type { BackdropVariables } from './furniture-templates';
import { NS } from './persist-figma';
import { SET_GAP, STAMP_KEY, placeNewSet, pageBox, reachOf } from './write-components';
import { builtByPrism3, earlierLone, readBaseline } from './member-baseline';
import { readUpdatesOff } from './updates-off';
import { LABEL_COLUMN_KEY, labelColumns, readLabelColumn } from './label-columns';
import { panelItems, UNPRINTED, type PanelOutcome } from './doc-panel';
import { isSheetNode } from './sheet-place';
import type { Cause } from './messages';
import { cause, mergeCauses, CAUSE_WHAT } from './causes';
import { BACKDROP_PAD, EARLIER_SCRIM, SCRIM_DEF, SCRIM_BACKDROPS } from './scrim-backdrops';

export { CANVAS_FURNITURE, BACKDROP_PAD, SCRIM_DEF, SCRIM_BACKDROPS };
/** Shared plugin data namespace and key the tag lives under. The namespace is `persist-figma.ts`'s `NS`. */
export const FURNITURE_NS = 'prism3';
export const FURNITURE_KEY = 'furniture';
/** Space between the set's edge and the nearest labels, top and left, in px. HELD FOR THE OWNER. */
export const LABEL_GAP = 16;
/** Space between two nested row-label columns, in px. HELD FOR THE OWNER. */
export const LEVEL_GAP = 8;
/** How many outer row axes are labeled (Q171.1: "the outer two or three"). The inverse bracket is extra. */
export const ROW_LABEL_DEPTH = 3;
/** A def's furniture switch: the engine's list, the one switch `planSetLayout` reads too. A right-to-left set has what its
 *  component has (#5510), whether or not the brand still lists it. */
export const hasFurniture = (defId: string): boolean => CANVAS_FURNITURE.has(sourceIdOf(defId));

/** A variant value as label text: hyphens to spaces, first letter capitalized (`read-only` → "Read only"). */
export const sentenceCase = (value: string): string => {
  const s = value.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/* ── the pure planner ──────────────────────────────────────────────────────────────────────────────────── */

/** One member as the planner reads it: its cell, its coordinate values, and its box relative to the set. */
export interface GridMember {
  row: number;
  col: number;
  values: Readonly<Record<string, string>>;
  x: number;
  y: number;
  width: number;
  height: number;
}
/** What to draw, in the coordinates of the set's parent. */
export interface FurniturePlan {
  /** A `Text=Top` label: `x`/`width` span the column, `bottom` is where the label's bottom edge sits. */
  columns: { text: string; x: number; width: number; bottom: number }[];
  /** A `Text=Left` label: `y`/`height` span the rows, `level` 0 is the column nearest the set. */
  rows: { text: string; axis: string; level: number; y: number; height: number }[];
  /** Where the row labels' innermost column ends: its right edge. */
  rowsRight: number;
  backdrops: { x: number; y: number; width: number; height: number }[];
  /** One scrim behind each member a `SCRIM_BACKDROPS` entry names (#2609); empty for every other def. */
  scrims: { x: number; y: number; width: number; height: number }[];
  /** The row axes that are labeled, outermost first (`surface` first where it is). */
  rowAxes: string[];
}

const ON_OFF = new Set(['true', 'false']);

/**
 * The furniture for one set: pure over the set's position, its members' cells and boxes, and the layout's axis
 * lists. Exported so the whole placement rule is checked against literals with no host (`test-canvas-furniture.ts`).
 */
export const planFurniture = (
  set: { x: number; y: number },
  members: readonly GridMember[],
  layout: { rowKeys: readonly string[]; colKey: string; colVals: readonly string[] },
  defId?: string,
): FurniturePlan => {
  // THE ROWS IN THE ORDER THEY SIT, top to bottom — not by index, which on a set an earlier plugin laid out may not
  // be the order on the canvas.
  const byRow = new Map<number, GridMember[]>();
  for (const m of members) byRow.set(m.row, [...(byRow.get(m.row) ?? []), m]);
  const rows = [...byRow.entries()].map(([row, ms]) => ({
    row,
    top: Math.min(...ms.map((m) => m.y)),
    bottom: Math.max(...ms.map((m) => m.y + m.height)),
    left: Math.min(...ms.map((m) => m.x)),
    right: Math.max(...ms.map((m) => m.x + m.width)),
    values: ms[0].values,
  })).sort((a, b) => a.top - b.top || a.row - b.row);

  const onOff = (axis: string): boolean => members.every((m) => ON_OFF.has(m.values[axis] ?? ''));
  // `size` IS ALWAYS LABELED (#3475), past `ROW_LABEL_DEPTH` like the Inverse bracket: it is the innermost row axis,
  // so a set with more outer axes than the cap (Badge, Accordion, Link, Pagination item) lost exactly the axis a
  // designer reads first. Kept in row-key order, so it stays the column nearest the set.
  const outer = layout.rowKeys.filter((k) => k !== 'surface' && !onOff(k)).slice(0, ROW_LABEL_DEPTH);
  const labeled = layout.rowKeys.filter((k) => outer.includes(k) || (k === 'size' && !onOff(k)));
  const withSurface = layout.rowKeys.includes('surface');
  const rowAxes = [...(withSurface ? ['surface'] : []), ...labeled];

  // RUNS: maximal stretches of adjacent rows that agree on every axis down to this level.
  const keyOf = (values: Readonly<Record<string, string>>, depth: number): string =>
    rowAxes.slice(0, depth + 1).map((k) => values[k]).join('\u0000');
  const runsAt = (depth: number) => {
    const runs: { from: number; to: number }[] = [];
    rows.forEach((r, i) => {
      const last = runs[runs.length - 1];
      if (last && keyOf(rows[last.to].values, depth) === keyOf(r.values, depth)) last.to = i;
      else runs.push({ from: i, to: i });
    });
    return runs;
  };
  const span = (run: { from: number; to: number }) => ({ y: set.y + rows[run.from].top, height: rows[run.to].bottom - rows[run.from].top });

  const rowLabels: FurniturePlan['rows'] = [];
  rowAxes.forEach((axis, depth) => {
    const level = rowAxes.length - 1 - depth;
    if (axis === 'surface') {
      for (const run of runsAt(depth))
        if (rows[run.from].values.surface === 'inverse') rowLabels.push({ text: sentenceCase('inverse'), axis, level, ...span(run) });
      return;
    }
    // A bracket only where the axis varies inside the group around it — its parent run.
    const parents = depth === 0 ? [{ from: 0, to: rows.length - 1 }] : runsAt(depth - 1);
    for (const run of runsAt(depth)) {
      const parent = parents.find((p) => p.from <= run.from && run.to <= p.to)!;
      const distinct = new Set(rows.slice(parent.from, parent.to + 1).map((r) => r.values[axis]));
      if (distinct.size < 2) continue;
      rowLabels.push({ text: sentenceCase(rows[run.from].values[axis]), axis, level, ...span(run) });
    }
  });

  const columns: FurniturePlan['columns'] = [];
  if (layout.colKey) {
    layout.colVals.forEach((value, col) => {
      const ms = members.filter((m) => m.col === col);
      if (!ms.length) return;
      const left = Math.min(...ms.map((m) => m.x));
      const right = Math.max(...ms.map((m) => m.x + m.width));
      columns.push({ text: sentenceCase(value), x: set.x + left, width: right - left, bottom: set.y - LABEL_GAP });
    });
  }

  // ONE BACKDROP PER CONTIGUOUS BAND of inverse rows — one per set once the inverse rows are grouped.
  const backdrops: FurniturePlan['backdrops'] = [];
  if (withSurface) {
    for (const run of runsAt(0)) {
      if (rows[run.from].values.surface !== 'inverse') continue;
      const band = rows.slice(run.from, run.to + 1);
      const left = Math.min(...band.map((r) => r.left));
      const right = Math.max(...band.map((r) => r.right));
      backdrops.push({
        x: set.x + left - BACKDROP_PAD,
        y: set.y + band[0].top - BACKDROP_PAD,
        width: right - left + 2 * BACKDROP_PAD,
        height: band[band.length - 1].bottom - band[0].top + 2 * BACKDROP_PAD,
      });
    }
  }
  // ONE SCRIM BEHIND EACH MEMBER whose placement has a reach (#2609), in member order.
  const scrims: FurniturePlan['scrims'] = [];
  const spec = defId ? SCRIM_BACKDROPS[defId] : undefined;
  if (spec) {
    for (const m of members) {
      const reach = spec.reach[m.values[spec.axis] ?? ''];
      if (!reach) continue;
      const [top, right, bottom, left] = reach;
      scrims.push({ x: set.x + m.x - left, y: set.y + m.y - top, width: m.width + left + right, height: m.height + top + bottom });
    }
  }
  return { columns, rows: rowLabels, rowsRight: set.x - LABEL_GAP, backdrops, scrims, rowAxes };
};

/* ── the executor ──────────────────────────────────────────────────────────────────────────────────────── */

/** The node surface this module touches — optional-everything, as in `page-header.ts`. */
export interface XNode {
  readonly id?: string;
  readonly type?: string;
  name?: string;
  x?: number;
  y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly removed?: boolean;
  readonly locked?: boolean;
  readonly overrides?: readonly { id?: unknown; overriddenFields?: readonly unknown[] }[];
  readonly parent?: unknown;
  readonly children?: readonly XNode[];
  characters?: string;
  visible?: boolean;
  readonly componentProperties?: Readonly<Record<string, unknown>>;
  readonly componentPropertyDefinitions?: Readonly<Record<string, { type?: unknown; defaultValue?: unknown }>>;
  setProperties?(props: Record<string, string | boolean>): void;
  readonly fontName?: unknown;
  fills?: unknown;
  layoutSizingHorizontal?: unknown;
  layoutSizingVertical?: unknown;
  resize?(w: number, h: number): void;
  setBoundVariable?(field: 'width' | 'height', variable: null): void;
  findOne?(predicate: (n: XNode) => boolean): XNode | null;
  createInstance?(): XNode;
  remove?(): void;
  getSharedPluginData?(ns: string, key: string): string;
  setSharedPluginData?(ns: string, key: string, value: string): void;
}
/** The set's parent — the page in every build. `insertChild` puts the backdrop behind the set. */
export interface FurnitureParent {
  readonly name?: string;
  readonly children: readonly unknown[];
  appendChild(child: unknown): void;
  insertChild(index: number, child: unknown): void;
}
/** The host surface: a file-wide template search, font loading, and the variables the backdrop binds. */
export interface FurnitureApi {
  root: {
    findAllWithCriteria(criteria: {
      types: ('COMPONENT' | 'COMPONENT_SET' | 'INSTANCE')[];
      sharedPluginData?: { namespace: string; keys: string[] };
    }): readonly unknown[];
  };
  loadFontAsync(font: { family: string; style: string }): Promise<void>;
  variables?: BackdropVariables;
}

/** What drawing did for one set. */
export interface FurnitureOutcome {
  def: string;
  parent: string;
  columns: number;
  rows: number;
  backdrops: number;
  /** Scrims drawn behind the members (#2609); 0 for a def with none. */
  scrims: number;
  /** Instances of this set's earlier furniture removed first, each still as it was drawn (`drawnPieces`). */
  cleared: number;
  /** #7009: instances carrying this set's tag that were left alone: somebody copied, moved or changed them. */
  kept?: number;
  /** #6971: an earlier name's pieces hidden and untagged, never removed (Q-6971 B). */
  hidden?: number;
  /** #6016: Figma refused the draw, so the set has no labels, or only some; `skipped` says why. */
  refused?: true;
  /** A part not drawn, as the verdict sentence: a missing variant, a set with no parent, an ungrouped set. */
  skipped: string[];
  /** The templates this set needed and the file does not hold (#2598). Reported once per run (`templatesLine`). */
  missing?: string[];
  fontMisses: string[];
  /** `bound` when this run bound the backdrop template to the inverse ground; `no-variable` before a theme. */
  backdropBinding?: 'bound' | 'kept' | 'no-variable';
  /** The usage panel beside the set (#846, `doc-panel.ts`); its missing `_Doc-block` is in `missing`. */
  panel?: PanelOutcome;
}

/** What the executor reads of `planSetLayout`: each member's cell by name, and the axis lists. */
export interface FurnitureLayout {
  cells: readonly { name: string; row: number; col: number }[];
  rowKeys: readonly string[];
  colKey: string;
  colVals: readonly string[];
}
/** The layout for the plans a set was built or updated from. */
export const furnitureLayout = (plans: AnatomyPlan[]): FurnitureLayout => planSetLayout(plans, 'drawFurniture');

/**
 * WHAT THE DRAW WROTE ON ONE PIECE (#7014 review), kept in its tag so a later update compares and never works it out: the
 * piece's own node id, which a copy doesn't have; its place against the set, and its size; where the set stood (`at`); which
 * sides hug what they hold; its words, its name and its properties by name; whether it turned the bracket off; and the fields Figma listed as overridden once it
 * was drawn, where they are not ones the draw is known to write.
 */
export interface Drawn { id: string; name: string; at: Spot; x: number; y: number; w: number; h: number; hug: string; text: string | null; props: Record<string, string>; bare?: true; listed?: string[] }
/** A place in the file: the node it is in, and where in it. */
interface Spot { on: string; x: number; y: number }
/** The tag on a furniture instance. `as` is absent on a piece drawn before #7009. */
export interface FurnitureTag { v: 1; def: string; set: string; kind: 'label' | 'backdrop'; as?: Drawn }

export const readTag = (n: XNode): FurnitureTag | null => {
  try {
    const raw = n.getSharedPluginData?.(FURNITURE_NS, FURNITURE_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<FurnitureTag>;
    return t && t.v === 1 && typeof t.def === 'string' && typeof t.set === 'string' && (t.kind === 'label' || t.kind === 'backdrop') ? (t as FurnitureTag) : null;
  } catch { return null; }
};
/** Tag a piece, placed and sized, with what the draw wrote on it. */
const tag = (n: XNode, t: FurnitureTag, set: XNode, bare = false): void => n.setSharedPluginData?.(FURNITURE_NS, FURNITURE_KEY, JSON.stringify({ ...t, as: { ...readDrawn(n, set), ...(bare ? { bare } : {}) } }));

/**
 * PRISM3 MOVES A NODE (#7014 review): a set, or a piece that goes with it. Every place where it moves a set and its pieces
 * goes through here: seating a new set, re-spacing a page, the right-to-left block, and a set changing pages. A piece's
 * record holds where its set stood, so that shifts by the same amount, and whether somebody moved the piece reads the same
 * after as before. `pages`: the ids of the page it left and the one it is on now.
 */
export const moveOwn = (n: XNode, dx: number, dy: number, pages?: { from: string; to: string }): void => {
  n.x = (n.x ?? 0) + dx;
  n.y = (n.y ?? 0) + dy;
  const t = readTag(n), at = t?.as?.at;
  if (!at || (!dx && !dy && !pages)) return;
  // CAUGHT: the node is moved, and a record that can't be written only reads as in doubt.
  try { n.setSharedPluginData?.(FURNITURE_NS, FURNITURE_KEY, JSON.stringify({ ...t, as: { ...t!.as, at: { on: pages && at.on === pages.from ? pages.to : at.on, x: at.x + dx, y: at.y + dy } } })); } catch { /* in doubt */ }
};

/** Remove `defId`'s furniture from `parent`'s top level, by its tag alone. ONLY FOR A SET THAT IS GONE (a build that makes it
 *  again, `main.ts`): with a set standing, `clearDrawn` says which pieces are Prism3's. Returns how many instances went. */
export const clearFurniture = (parent: FurnitureParent, defId: string): number => {
  let n = 0;
  for (const c of [...(parent.children as readonly XNode[])]) {
    if (readTag(c)?.def !== defId) continue;
    c.remove?.();
    n++;
  }
  return n;
};

/** A furniture instance with its tag, read once: a check looks at every piece of every set. */
interface Piece { n: XNode; t: FurnitureTag }
const pieces = (kids: readonly unknown[]): Piece[] => (kids as readonly XNode[]).flatMap((n) => { const t = n.removed ? null : readTag(n); return t ? [{ n, t }] : []; });
/** Every furniture instance in the file, and the ones on `parent`, each once. */
const taggedIn = (api: Pick<FurnitureApi, 'root'>, parent: FurnitureParent): Piece[] =>
  [...new Map(pieces([...parent.children, ...api.root.findAllWithCriteria({ types: ['INSTANCE'], sharedPluginData: { namespace: FURNITURE_NS, keys: [FURNITURE_KEY] } })]).map((p) => [String(p.n.id), p] as const)).values()];

/** What only a person sets, as `InstanceNode.overrides` lists it: the draw writes none of these on an instance. */
const BY_HAND = /^(name|locked|hyperlink|reactions|flowStartingPoints|exportSettings|guides|layoutGrids|gridStyleId|rotation|(min|max)(Width|Height)|isMask|maskType|clipsContent|overflowDirection|fills|fillStyleId|backgrounds|backgroundStyleId|stroke(s|StyleId|Weight|Align|Cap|Join|MiterLimit|(Top|Bottom|Left|Right)Weight)|stokeTopWeight|dashPattern|effects|effectStyleId|opacity|blendMode|corner(Radius|Smoothing)|(top|bottom)(Left|Right)Radius|font(Name|Size)|openTypeFeatures|textStyleId|text(Case|Decoration|Truncation|WrapStyle)|maxLines|letterSpacing|lineHeight|leadingTrim|paragraph(Indent|Spacing)|listSpacing|hanging(Punctuation|List)|textAlign(Horizontal|Vertical)|layout(Mode|Wrap)|padding(Left|Top|Right|Bottom)|itemSpacing|counterAxis(Spacing|AlignItems|AlignContent)|primaryAxisAlignItems|itemReverseZIndex|explicitVariableModes)$/;
/** What the draw does write there, or Figma may list for it, beside `UNPRINTED` (size, place, the tag): the words and the bracket. */
const DRAWS = new Set(['characters', 'styledTextSegments', 'constrainProportions', 'componentProperties', 'componentPropertyReferences', 'boundVariables', 'visible', 'layoutSizingHorizontal', 'layoutSizingVertical']);
/** What a field Figma lists on a piece says: somebody set it, the draw did, or neither list knows it. */
export const overrideSays = (f: string): 'hand' | 'draw' | 'unknown' => (BY_HAND.test(f) ? 'hand' : DRAWS.has(f) || UNPRINTED.has(f) ? 'draw' : 'unknown');
const listed = (n: XNode): string[] => (n.overrides ?? []).flatMap((o) => (o.overriddenFields ?? []).map(String));
/** The pieces nobody set anything on. A field neither list knows counts as set by somebody, unless Figma listed it when the
 *  piece was drawn, or most pieces of its kind list it. Every field Figma documents for a layer is in one of the two lists
 *  (the suite holds that), so this last is only for one it adds later, which would otherwise keep and double every piece. */
const untouched = <P extends Piece>(all: readonly P[]): P[] => {
  const unknown = new Map(all.map((p) => [p, new Set(listed(p.n).filter((f) => overrideSays(f) === 'unknown'))] as const));
  const common = (p: P, f: string): boolean => { const kin = all.filter((k) => k.t.kind === p.t.kind); return kin.length > 2 && kin.filter((k) => unknown.get(k)!.has(f)).length * 2 > kin.length; };
  return all.filter((p) => p.n.type === 'INSTANCE' && p.n.visible !== false && p.n.locked !== true && !listed(p.n).some((f) => overrideSays(f) === 'hand')
    && ![...unknown.get(p)!].some((f) => !p.t.as?.listed?.includes(f) && !common(p, f)));
};

/** An instance's properties by name, without Figma's `#id`, which a rebuilt template changes; null when they can't be read. */
const propsOf = (n: XNode): Record<string, string> | null => {
  try { return Object.fromEntries(Object.entries(n.componentProperties ?? {}).map(([k, v]) => [k.split('#')[0], String((v as { value?: unknown } | null)?.value)])); }
  catch { return null; /* a template set with errors */ }
};
const wordsOf = (n: XNode): string | null => { const t = labelTextLayer(n); return typeof t === 'string' ? null : String(t.characters); };
const hugs = (n: XNode): string => `${n.layoutSizingHorizontal === 'HUG' ? 'w' : ''}${n.layoutSizingVertical === 'HUG' ? 'h' : ''}`;
const spotOf = (n: XNode): Spot => ({ on: parentIdOf(n), x: n.x ?? 0, y: n.y ?? 0 });
const readDrawn = (n: XNode, set: XNode): Drawn => {
  const more = [...new Set(listed(n))].filter((f) => overrideSays(f) === 'unknown');
  return { id: String(n.id ?? ''), name: String(n.name ?? ''), at: spotOf(set), x: (n.x ?? 0) - (set.x ?? 0), y: (n.y ?? 0) - (set.y ?? 0), w: n.width ?? 0, h: n.height ?? 0, hug: hugs(n), text: wordsOf(n), props: propsOf(n) ?? {}, ...(more.length ? { listed: more } : {}) };
};
/** Scrim under either of its names: Prism3 renames it itself (#6201), so going from one to the other is no swap. */
const oneName = (name: string): string => (name === EARLIER_SCRIM ? SCRIM_DEF : name);
/** A piece's template as the file holds it now: its name, what its properties are, and its variants. */
interface Template { name: string; props: Readonly<Record<string, { type?: unknown; defaultValue?: unknown }>> | null; members: readonly XNode[] }
const templatesNow = (api: Pick<FurnitureApi, 'root'>, defId: string): ((kind: FurnitureTag['kind']) => Template) => {
  const read = (n: XNode | undefined): Template => {
    let props: Template['props'] = null;
    try { const d = n?.componentPropertyDefinitions; props = d ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k.split('#')[0], v])) : null; } catch { /* a template set with errors */ }
    return { name: String(n?.name ?? ''), props, members: n?.children ?? [] };
  };
  const pick = templatePicker(api), label = read(pick('COMPONENT_SET', LABEL_SET)), behind = read(SCRIM_BACKDROPS[defId] ? prism3Scrim(api) : pick('COMPONENT', BACKDROP_COMPONENT));
  return (kind) => (kind === 'label' ? label : behind);
};
/**
 * Whether a piece still is what `as` says was drawn, its place aside. A change to its TEMPLATE reaches every piece, and nobody
 * touched one (#7014 review), so what differs from the record is somebody's only where it differs from the template as it is
 * now too: its name, a property the template has, a switch it isn't on by default, words it could hold, and, for a label, a
 * side the size of neither its words nor the template. One swapped to another component has a name or lacks a property.
 */
const stillDrawn = (n: XNode, as: Drawn, now: Template): boolean => {
  const hug = hugs(n), props = propsOf(n), name = String(n.name ?? ''), words = wordsOf(n);
  const side = (k: 'width' | 'height', c: string, was: number): boolean => near(n[k], was) || (as.hug.includes(c) && hug.includes(c)) || (as.text !== null && now.members.some((m) => variantProps(m.name) === variantProps(Object.entries(props ?? {}).filter(([p]) => now.props?.[p]?.type === 'VARIANT').map(([p, v]) => `${p}=${v}`).join(',')) && near(m[k], n[k] ?? 0)));
  return side('width', 'w', as.w) && side('height', 'h', as.h)
    && (words === as.text || (words === null && now.members.some((m) => typeof labelTextLayer(m) === 'string')))
    && (oneName(name) === oneName(as.name) || name === now.name)
    && (!props || Object.entries(as.props).every(([k, v]) => (k in props ? props[k].toLowerCase() === v.toLowerCase() || (!as.bare && now.props?.[k]?.type === 'BOOLEAN' && props[k] === String(now.props[k].defaultValue)) : !now.props || !(k in now.props))));
};
const near = (a: number | undefined, b: number): boolean => Math.abs((a ?? 0) - b) <= 0.501;

/**
 * THE MEMBERS AT THE SIZE THEY WERE LAID OUT AT (#7014 review), for a piece with no record of its draw. A theme or a nested component changes a member's size where
 * it stands, and the labels drawn around it no longer fit. Its place holds until the next layout, and the layout puts 24
 * between rows and columns and 24 inside the set's frame, so the places say the sizes: a row ends 24 above the next one, the
 * last 24 inside the frame. Columns are read from the right (`far`, the frame's inner edge plus 24), since a column narrower
 * than the set's label column (`label-columns.ts`) holds its members centered in it.
 *
 * ONLY THE WIDEST AND TALLEST ARE KNOWN: a place says its column's width and its row's height, and a smaller member's own size
 * is lost where members grew by different amounts. `cells` holds each member at its cell's size, the most it can have been.
 */
const asLaid = (set: XNode, members: readonly GridMember[], far: number): { grid: GridMember[]; cells: GridMember[] } => {
  const GAP = 24, min = readLabelColumn(set);
  const each = (vs: number[]): number[] => vs.sort((a, b) => a - b).filter((v, i, all) => !i || !near(v, all[i - 1]));
  // Every member's place, one the plan no longer has too: it took a row or a column when the grid was laid.
  const kids = set.children ?? [], tops = each(kids.map((k) => k.y ?? 0));
  const tall = (y: number): number => (tops.find((t) => t > y + 0.5) ?? set.height ?? 0) - GAP - y;
  const wide: { x: number; w: number }[] = [];
  let edge = far - GAP;
  for (const x of each(kids.filter((k) => members.some((m) => near(k.y, m.y))).map((k) => k.x ?? 0)).reverse()) {
    const inset = x - (edge - min);
    wide.push({ x, w: inset > 0.5 ? min - 2 * inset : edge - x });
    edge = (inset > 0.5 ? edge - min : x) - GAP;
  }
  const most = (k: 'width' | 'height', at: 'x' | 'y', v: number): number => Math.max(...members.filter((o) => near(o[at], v)).map((o) => o[k]));
  const laid = members.map((m) => ({ m, w: wide.find(({ x }) => near(x, m.x))?.w ?? m.width, h: tall(m.y) }));
  return {
    grid: laid.map(({ m, w, h }) => ({ ...m, width: m.width + w - most('width', 'x', m.x), height: m.height + h - most('height', 'y', m.y) })),
    cells: laid.map(({ m, w, h }) => ({ ...m, width: w, height: h })),
  };
};

/**
 * THE PIECES PRISM3 DREW FOR `set` THAT NOBODY HAS CHANGED (#7009), the only ones a redraw removes. Figma keeps the hidden
 * tag on a copy, so the tag alone says nothing. IN DOUBT, A PIECE ISN'T LISTED, and stays.
 *
 * BY ITS RECORD (`Drawn`), where the draw kept one: its own id, words, size and place are the ones written, and nothing else
 * was set on it. Nothing is worked out from the variants, so their size, order and names can change freely. A copy has another
 * id. Two kinds of piece with another id are still the set's own, where they sit exactly as recorded: one pasted with its set,
 * which then has another id too, and one cut and pasted, whose original is nowhere in the file (one to a place, and none where the set has its own).
 *
 * EACH PIECE SPEAKS FOR ITSELF, never by what most of them did (#7014 review): somebody who drags all the row labels moves most
 * of a set's pieces. One is unmoved where it still sits at its place against the set, or where the set stood when it left the
 * piece there (#2485). Prism3's own moves keep that place true (`moveOwn`).
 *
 * WITH NO RECORD ON ANY, the set was last drawn before #7009, and they are worked out (`earlierPieces`), once: the draw that
 * follows records its own.
 */
export const drawnPieces = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, moves: readonly { from: string; to: string }[] = []): XNode[] =>
  piecesBy(api, set, layout, defId, moves, (t) => t.def === defId, false);

/**
 * THE SAME FOR PIECES UNDER A NAME THE COMPONENT HAD BEFORE (#6971): #5629 renamed a set in place, so its labels stayed
 * tagged with the old def, which no redraw took, and the new ones were drawn over them. The same rule, over pieces tagged
 * with this set's id. These are never removed: the draw hides them and drops the tag (Q-6971 B, `clearDrawn`).
 */
export const formerPieces = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, moves: readonly { from: string; to: string }[] = []): XNode[] => {
  const former = formerDefIds(defId), setId = String(set.id ?? '');
  return former.length && setId ? piecesBy(api, set, layout, defId, moves, (t) => t.set === setId && former.includes(t.def), true) : [];
};

const piecesBy = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, moves: readonly { from: string; to: string }[], owns: (t: FurnitureTag) => boolean, former: boolean): XNode[] => {
  const parent = set.parent as FurnitureParent | null | undefined;
  if (!parent?.children) return [];
  const setId = String(set.id ?? ''), here = spotOf(set);
  const same = (a: Spot, b: Spot): boolean => a.on === b.on && near(a.x, b.x) && near(a.y, b.y);
  type Recorded = Piece & { as: Drawn; id: string; /** Where the set stands if this piece is unmoved. */ from: Spot };
  const recorded = (all: readonly Piece[]): Recorded[] => all.flatMap((p) => {
    const as = p.t.as, c = spotOf(p.n);
    return as && owns(p.t) ? [{ ...p, as, id: String(p.n.id), from: { on: c.on, x: c.x - as.x, y: c.y - as.y } }] : [];
  });
  const own = (p: Recorded): boolean => p.t.set === setId && p.as.id === p.id;
  let all = recorded(pieces(parent.children));
  // The rest of the file is searched only where a piece can be elsewhere: the set changed page or frame, or a piece beside it
  // has another's id, whose original is looked for.
  if (!all.some(own) || all.some((p) => p.t.set === setId && (own(p) ? p.as.at.on !== here.on : same(p.from, here)))) all = recorded(taggedIn(api, parent));
  const ids = new Set(all.map((p) => p.id)), place = (p: Recorded): string => `${p.t.kind}/${Math.round(p.as.x)}/${Math.round(p.as.y)}`;
  const taken = new Set(all.filter((p) => own(p) && same(p.from, here)).map(place));
  const standsIn = (p: Recorded): boolean => !ids.has(p.as.id) && !taken.has(place(p)) && !!taken.add(place(p));
  const pool = all.filter((p) => own(p) || (same(p.from, here) && (p.t.set !== setId || standsIn(p))));
  if (!pool.length) return earlierPieces(api, set, layout, defId, moves, owns, former);
  const template = templatesNow(api, defId);
  return untouched(pool).filter((p) => (same(p.from, here) || same(p.from, p.as.at)) && stillDrawn(p.n, p.as, template(p.t.kind))).map((p) => p.n);
};

/**
 * THE SAME FOR PIECES DRAWN BEFORE THE RECORD, worked out from the set: a piece is Prism3's where it is what the draw makes of
 * the set as it stands, the same word, place and size, not restyled and not swapped. One piece to a place, the lowest, since
 * a duplicate lands above its original. Three changes can't be read: a label made longer on its free side (a row label's left,
 * a column label's top), which its own words could also have made; a scrim made smaller with its corner held; and the right
 * edge of a backdrop dragged inside the set's last column. Each could also be the variants' own size then.
 *
 * READ BEFORE THE SET IS WRITTEN: an update moves the grid the pieces were drawn around, so its check reads this and the
 * draw after the write is handed the ids. Read at the members' sizes now and at the ones they were laid out at (`asLaid`),
 * whichever more pieces fit. `moves` are the check's renames, so a member still under its old name has its cell. Where the set
 * was moved, its mark says where from (`set-moved.ts`).
 */
const earlierPieces = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, moves: readonly { from: string; to: string }[], owns: (t: FurnitureTag) => boolean, former: boolean): XNode[] => {
  const parent = set.parent as FurnitureParent;
  // A member under its old name takes its new name's cell, and keeps the words its labels were drawn with.
  const cellOf = new Map(layout.cells.map((c) => [c.name, c] as const));
  const cells = [...layout.cells, ...moves.flatMap((m) => { const c = cellOf.get(m.to); return c && !cellOf.has(m.from) ? [{ ...c, name: m.from }] : []; })];
  const newName = new Map(layout.cells.map((c) => [`${c.row}/${c.col}`, c.name] as const));
  const members = gridMembers(set, cells).map((m) => ({ ...m, values: { ...valuesOf(newName.get(`${m.row}/${m.col}`)), ...m.values } }));
  if (!members.length) return [];
  const colVals = layout.colVals.map((v, col) => members.find((m) => m.col === col)?.values[layout.colKey] ?? v);
  const labels = templatePicker(api)('COMPONENT_SET', LABEL_SET);
  const w = (n: XNode): number => n.width ?? 0, h = (n: XNode): number => n.height ?? 0;
  const setId = String(set.id ?? '');
  const widest = readLabelColumn(set);

  // The last column's right edge, by the set's frame, and by an even pitch where a kept row below made the frame wider.
  const xs = [...new Set(members.map((m) => m.x))].sort((a, b) => a - b);
  const grids = [{ grid: members, cells: members }, asLaid(set, members, set.width ?? 0), ...(xs.length > 1 ? [asLaid(set, members, xs.length * (xs[1] - xs[0]) + 24)] : [])];
  // AN EARLIER NAME'S SET MAY HAVE BEEN COMBINED SINCE (#6971): an update before this one added an axis and laid the grid
  // again, so its old members are those holding one value of it, packed back as the executor lays a grid (24 in, 24 apart).
  const packed = (some: readonly GridMember[]): GridMember[] => {
    const rows = [...new Set(some.map((m) => m.row))].sort((a, b) => a - b);
    const tall = rows.map((r) => Math.max(...some.filter((m) => m.row === r).map((m) => m.height)));
    return some.map((m) => { const i = rows.indexOf(m.row); return { ...m, row: i, y: 24 + tall.slice(0, i).reduce((a, b) => a + b + 24, 0) }; });
  };
  interface Grid { grid: GridMember[]; cells: GridMember[]; rowKeys?: readonly string[] }
  const every: Grid[] = !former ? grids : grids.flatMap((g): Grid[] => [g, ...layout.rowKeys.filter((k) => k !== 'surface').flatMap((axis) =>
    [...new Set(g.grid.map((m) => m.values[axis]))].map((value) => {
      const old = packed(g.grid.filter((m) => m.values[axis] === value));
      return { grid: old, cells: old, rowKeys: layout.rowKeys.filter((k) => k !== axis) };
    }))]);
  const around = (at: { x: number; y: number }, pool: readonly Piece[], all: readonly Piece[]): XNode[] =>
    every.map((g) => fit(at, pool, all, g.grid, g.cells, g.rowKeys ?? layout.rowKeys)).reduce((a, b) => (b.length > a.length ? b : a));
  // AN EARLIER NAME'S PIECE IS HELD TO ITS SIZE TOO (#6984 review): it has no record to compare, so a column label is as tall
  // as its template and as wide as its column or its words, and a row label as wide as its words and what the template has
  // beside its text. A backdrop is behind the set. Where a size can't be read, the piece stays.
  const template = (side: 'Top' | 'Left'): XNode | undefined => (labels ? labelMember(labels, side) : undefined);
  const natural = (n: XNode, side: 'Top' | 'Left'): number | undefined => {
    const from = template(side), own = textLayers(n)[0]?.width, its = from && textLayers(from)[0]?.width;
    return own !== undefined && its !== undefined && from?.width !== undefined ? own + from.width - its : undefined;
  };
  const columnSized = (n: XNode, column: number, slack: number): boolean => {
    const hugged = natural(n, 'Top'), tall = template('Top')?.height;
    return !former || (hugged !== undefined && tall !== undefined && near(h(n), tall) && Math.abs(w(n) - Math.max(column, hugged)) <= slack);
  };
  const rowSized = (n: XNode): boolean => { const hugged = natural(n, 'Left'); return !former || (hugged !== undefined && near(w(n), hugged)); };
  const behind = (n: XNode): boolean => { const kids = parent.children as readonly XNode[], at = kids.indexOf(n); return !former || at < 0 || at < kids.indexOf(set); };
  const fit = (at: { x: number; y: number }, pool: readonly Piece[], all: readonly Piece[], grid: readonly GridMember[], cells: readonly GridMember[], rowKeys: readonly string[]): XNode[] => {
    const plan = planFurniture(at, grid, { ...layout, rowKeys, colVals }, defId);
    const out: XNode[] = [];
    const take = (kind: FurnitureTag['kind'], fits: (n: XNode) => boolean): XNode | undefined => {
      const n = pool.find((p) => p.t.kind === kind && !out.includes(p.n) && fits(p.n))?.n;
      if (n) out.push(n);
      return n;
    };
    // The placeholder is the draw's own too: a label whose font would not load keeps it. One with no text has no word to change.
    const says = (n: XNode, text: string): boolean => { const t = labelTextLayer(n); return typeof t === 'string' ? !textLayers(n).length : (t.characters === text || t.characters === 'Label'); };
    /** Still the variant the draw placed. */
    const asPlaced = (n: XNode, side: 'Top' | 'Left'): boolean => {
      const from = labels && labelMember(labels, side);
      if (!from) return true;
      const props = Object.fromEntries(Object.entries(propsOf(n) ?? {}).map(([k, v]) => [k.toLowerCase(), v.toLowerCase()]));
      return Object.entries(valuesOf(from.name)).every(([k, v]) => (props[k.trim().toLowerCase()] ?? v.toLowerCase()) === v.toLowerCase());
    };
    for (const c of plan.columns)
      take('label', (n) => says(n, c.text) && asPlaced(n, 'Top') && near((n.x ?? 0) + w(n) / 2, c.x + c.width / 2) && near((n.y ?? 0) + h(n), c.bottom)
        && w(n) >= c.width - 0.5 && w(n) <= Math.max(c.width, widest) + 0.5 && columnSized(n, c.width, cells === members ? 0.501 : 1.001));
    // From the set outward: each column of row labels ends `LEVEL_GAP` left of the widest in the one before it. One that is
    // missing or was dragged is as wide as another with the same words; with none, the columns outside it are in doubt.
    const wide = (text: string): number | null => { const ws = all.filter((p) => p.t.kind === 'label' && p.n.type === 'INSTANCE' && asPlaced(p.n, 'Left') && wordsOf(p.n) === text).map((p) => w(p.n)); return ws.length ? Math.min(...ws) : null; };
    let right: number | null = plan.rowsRight;
    for (const level of [...new Set(plan.rows.map((r) => r.level))].sort((a, b) => a - b)) {
      const edge: number | null = right;
      if (edge === null) break;
      const here = plan.rows.filter((r) => r.level === level);
      const lefts: (number | null)[] = here.map((r) => { const n = take('label', (n) => says(n, r.text) && asPlaced(n, 'Left') && rowSized(n) && near((n.x ?? 0) + w(n), edge) && near((n.y ?? 0) + h(n) / 2, r.y + r.height / 2)
        // A thin row's label keeps its own height, which the draw never fixes.
        && (near(h(n), r.height) || (h(n) > r.height && (n.layoutSizingVertical !== 'FIXED' || (!!labels && labelMember(labels, 'Left')?.layoutSizingVertical === 'FIXED')))));
        const width = n ? null : wide(r.text);
        return n ? n.x ?? 0 : width === null ? null : edge - width; });
      right = lefts.every((x) => x !== null) ? Math.min(edge, ...(lefts as number[])) - LEVEL_GAP : null;
    }
    // A narrow column's members are centered to a whole pixel, so the width worked back from their place is up to 1 off.
    const slack = cells === members ? 0.501 : 1.001;
    const most = planFurniture(at, cells, { ...layout, rowKeys, colVals }, defId);
    const box = (b: FurniturePlan['scrims'][number], max: FurniturePlan['scrims'][number], fits: (n: XNode) => boolean): void => {
      const corner = (n: XNode): boolean => near(n.x, b.x) && near(n.y, b.y) && behind(n);
      if (!take('backdrop', (n) => corner(n) && Math.abs(w(n) - b.width) <= slack && near(h(n), b.height)))
        take('backdrop', (n) => corner(n) && w(n) <= max.width + slack && h(n) <= max.height + 0.501 && fits(n));
    };
    // A corner doesn't move when variants grow. A scrim's size is its own variant's, which can't be worked back for one smaller
    // than its row or column, so up to its cell it is taken as drawn. A backdrop's height is its rows', and its right edge
    // falls in the last column.
    const last = Math.max(...cells.map((m) => m.x));
    if (cells !== members) {
      plan.backdrops.forEach((b, i) => box(b, most.backdrops[i], (n) => near(h(n), b.height) && (n.x ?? 0) + w(n) > at.x + last));
      plan.scrims.forEach((b, i) => box(b, most.scrims[i], () => true));
    } else for (const b of [...plan.backdrops, ...plan.scrims]) box(b, b, () => false);
    return out;
  };

  const read = (kids: readonly unknown[]): Piece[] => pieces(kids).filter((p) => owns(p.t) && !p.t.as);
  const kids = read(parent.children), beside = around({ x: set.x ?? 0, y: set.y ?? 0 }, untouched(kids), kids);
  const mark = readSetMark(set)?.furniture;
  if (!mark) return beside;
  const isAnchor = (c: XNode): boolean => String(c.id) === mark.id && !c.removed && parentIdOf(c) === mark.parent;
  const anchor = (parent.children as readonly XNode[]).find(isAnchor) ?? taggedIn(api, parent).find((p) => isAnchor(p.n))?.n;
  const was = anchor && (anchor.parent as FurnitureParent | null | undefined);
  if (!anchor || !was?.children || !anchorMoved(set, mark, anchor)) return beside;
  // The set was moved only where no piece speaks for its place now: one that fits beside it and not around the old place was
  // left there, and the anchor is what somebody dragged.
  const there = read(was.children).filter((p) => p.t.set === setId), left = around({ x: (anchor.x ?? 0) - mark.dx, y: (anchor.y ?? 0) - mark.dy }, untouched(there), there);
  return beside.every((n) => left.some((o) => o.id === n.id)) ? left : beside;
};

/** Remove `drawnPieces`, or the ones a check read before the set was written (`ids`). Returns how many went, and how many
 *  that carry this set's tag, or sit beside it with its def's, stayed. */
export const clearDrawn = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, ids?: ReadonlySet<string>): { cleared: number; kept: number; hidden: number } => {
  const parent = set.parent as FurnitureParent;
  const ours = ids ?? new Set(drawnPieces(api, set, layout, defId).map((n) => String(n.id)));
  const former = formerDefIds(defId);
  let cleared = 0, kept = 0, hidden = 0;
  for (const { n: c, t } of taggedIn(api, parent)) {
    // Q-6971 B (owner decision 2026-12-31): an earlier name's piece is hidden and untagged, never removed. With no tag it
    // is the person's: no later update, and no Clean up, finds it.
    if (ours.has(String(c.id)) && former.includes(t.def)) { c.visible = false; c.setSharedPluginData?.(FURNITURE_NS, FURNITURE_KEY, ''); hidden++; }
    else if (ours.has(String(c.id))) { c.remove?.(); cleared++; }
    else if (t.set === String(set.id ?? '') || (t.def === defId && parentIdOf(c) === parentIdOf(set))) kept++;
  }
  return { cleared, kept, hidden };
};

/** A variant name's axis values. */
const valuesOf = (name: unknown): Record<string, string> =>
  Object.fromEntries(String(name ?? '').split(', ').filter((kv) => kv.includes('=')).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]));

/** Members by cell, read off the set as the host holds it. A member whose name is not a coordinate is skipped. */
const gridMembers = (set: XNode, cells: readonly { name: string; row: number; col: number }[]): GridMember[] => {
  const byName = new Map(cells.map((c) => [c.name, c] as const));
  const out: GridMember[] = [];
  for (const m of set.children ?? []) {
    const cell = byName.get(String(m.name));
    if (!cell) continue;
    out.push({ row: cell.row, col: cell.col, values: valuesOf(m.name), x: m.x ?? 0, y: m.y ?? 0, width: m.width ?? 0, height: m.height ?? 0 });
  }
  return out;
};

/**
 * WIDEN THE COLUMNS TO THE LABELS (#2705, `label-columns.ts`): record `min`, the widest column label's own width, on the
 * set, and re-lay its columns at least that wide, the members centered in the extra, as the executor's LAY OUT pass
 * lays them from the record. Only `x` moves, and the set grows to the right; rows and the set's position stay.
 *
 * NOTHING MOVES UNLESS THE GRID IS THE EXECUTOR'S: every member Prism3 built must sit where the grid at the width
 * recorded before puts it. A set laid out by hand or by an earlier plugin keeps its members; the record still
 * changes, so the update that moves them onto the grid (its dry run lists them) lays the widened one. A member Prism3
 * didn't build is never moved (#2325, #2464), and counts toward its column's width, as the executor counts it.
 * Returns whether any member moved, so the caller re-reads them.
 */
export const widenColumns = (set: XNode, cells: readonly { name: string; row: number; col: number }[], min: number): boolean => {
  const was = readLabelColumn(set);
  if (!(min > 0) || min === was) return false;
  set.setSharedPluginData?.(NS, LABEL_COLUMN_KEY, String(min));
  // The grid's own numbers, as `write-components.ts` lays it: 24 in from the set's edge, columns 24 apart.
  const PAD = 24, GAP = 24;
  const byName = new Map(cells.map((c) => [c.name, c] as const));
  const kids = [...(set.children ?? [])];
  const cellOf = kids.map((k) => byName.get(String(k.name)));
  const colW: number[] = [];
  kids.forEach((k, i) => { const c = cellOf[i]; if (c) colW[c.col] = Math.max(colW[c.col] ?? 0, k.width ?? 0); });
  const left = (cols: { width: number[]; inset: number[] }, col: number): number =>
    PAD + cols.width.slice(0, col).reduce((a, b) => a + (b || 0) + GAP, 0) + (cols.inset[col] ?? 0);
  const before = labelColumns(colW, was);
  const after = labelColumns(colW, min);
  const ownership = kids.map((k) => ({ id: k.id, stamp: k.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(k)?.id }));
  const owned = builtByPrism3(ownership);
  const ours = kids.map((k, i) => !!cellOf[i] && (!k.getSharedPluginData || owned(ownership[i])));
  if (kids.some((k, i) => ours[i] && Math.abs((k.x ?? 0) - left(before, cellOf[i]!.col)) > 0.5)) return false;
  let moved = false;
  kids.forEach((k, i) => {
    if (!ours[i]) return;
    const x = left(after, cellOf[i]!.col);
    if (Math.abs((k.x ?? 0) - x) > 0.5) { k.x = x; moved = true; }
  });
  // The set as wide as the widened grid, or as anything outside it (a kept deprecated row, a designer's copy) needs.
  const gridW = after.width.reduce((a, b) => a + (b || 0) + GAP, 0) - GAP + 2 * PAD;
  const width = Math.max(gridW, ...kids.filter((_, i) => !cellOf[i]).map((k) => (k.x ?? 0) + (k.width ?? 0) + PAD));
  if (moved && Math.abs((set.width ?? 0) - width) > 0.5) set.resize?.(width, set.height ?? 0);
  return moved;
};

/** Whether the members with `surface=inverse` form one band no other member's rows enter. True with none. */
export const inverseContiguous = (members: readonly GridMember[]): boolean => {
  const inv = members.filter((m) => m.values.surface === 'inverse');
  if (!inv.length) return true;
  const top = Math.min(...inv.map((m) => m.y));
  const bottom = Math.max(...inv.map((m) => m.y + m.height));
  return members.every((m) => m.values.surface === 'inverse' || m.y + m.height <= top || m.y >= bottom);
};

/** Every TEXT layer under `n`, in tree order. */
const textLayers = (n: XNode): XNode[] =>
  (n.children ?? []).flatMap((c) => [...(c.type === 'TEXT' ? [c] : []), ...textLayers(c)]);

/**
 * The text layer a label's value goes into (#2558). The plugin's own `_Label` names it `text`; a file's own copy may
 * spell it `Text`, or call it something else. So: the layer named `text` exactly, then `text` in any case, then the
 * instance's only TEXT layer. More than one TEXT layer and none named `text` is a miss, never a guess. Returns the
 * miss sentence when there is no layer to write.
 */
export const labelTextLayer = (inst: XNode): XNode | string => {
  const all = textLayers(inst);
  const found = all.find((n) => n.name === 'text') ?? all.find((n) => String(n.name ?? '').toLowerCase() === 'text') ?? (all.length === 1 ? all[0] : undefined);
  if (found) return found;
  return all.length
    ? `${LABEL_SET} has ${all.length} text layers and none named "text"`
    : `${LABEL_SET} has no text layer`;
};

/** Write a label's text, loading the face its text node carries. A face that will not load keeps "Label". */
const writeText = async (api: FurnitureApi, inst: XNode, value: string, misses: string[]): Promise<void> => {
  const t = labelTextLayer(inst);
  if (typeof t === 'string') { misses.push(t); return; }
  const font = t.fontName as { family?: unknown; style?: unknown } | undefined;
  if (!font || typeof font.family !== 'string' || typeof font.style !== 'string') { misses.push(`${LABEL_SET}: mixed or unreadable font`); return; }
  try { await api.loadFontAsync({ family: font.family, style: font.style }); }
  catch { misses.push(`${font.family} ${font.style} unavailable for ${LABEL_SET}`); return; }
  t.characters = value;
};

/** Turn a label's bracket off (#2568): through the `_Label` set's `Show bracket` boolean where the instance has it, so
 *  the label stays a plain instance of the template; else the `bracket` layer's visibility, on a `_Label` from before
 *  the boolean. The property's key carries Figma's `#id` suffix, so it is found by its name. */
const hideBracket = (inst: XNode): void => {
  const key = Object.keys(inst.componentProperties ?? {}).find((k) => k === BRACKET_PROPERTY || k.startsWith(`${BRACKET_PROPERTY}#`));
  if (key && inst.setProperties) { inst.setProperties({ [key]: false }); return; }
  const b = inst.findOne?.((n) => n.name === 'bracket');
  if (b) b.visible = false;
};

/** A variant name as its properties, keys and values in lower case: `Text=Top, surface=default` → {text: top, …}. */
const variantProps = (name: unknown): string =>
  String(name ?? '').split(',').map((kv) => kv.split('=').map((x) => x.trim().toLowerCase()).join('=')).sort().join(', ');

/**
 * The `_Label` member a placement selects (#2558): its exact Figma name first, then the same properties in any case
 * and any order, so a file whose own `_Label` spells `Surface=Default` or lists `surface` first still matches.
 */
export const labelMember = (labels: XNode, placement: 'Top' | 'Left'): XNode | undefined => {
  const want = labelVariant(placement);
  const members = labels.children ?? [];
  return members.find((c) => c.name === want) ?? members.find((c) => variantProps(c.name) === variantProps(want));
};

/** The file's furniture templates by type and name: exact case first, then any case — the `page-header.ts` rule, so a
 *  plugin-built `_Label` wins over a user's copy. One lookup, read by the draw and by the dry run's check alike. */
const templatePicker = (api: Pick<FurnitureApi, 'root'>): ((type: string, name: string) => XNode | undefined) => {
  const templates = api.root.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] }) as readonly XNode[];
  return (type, name) => templates.find((n) => n.type === type && n.name === name) ?? templates.find((n) => n.type === type && isTemplateSet(n.name, name));
};

/** THE SCRIM PRISM3 BUILT (#5489 review): the Scrim component the scrims are drawn from is the one a Scrim build made,
 *  named exactly `scrim` and carrying its member stamp. Not `templatePicker`'s any-case rule: a designer's own `Scrim`
 *  is common in product files, and drawing it behind Dialog's examples would hide the missing-Scrim line. A file with no
 *  Prism3 Scrim counts it as missing. One an earlier build left as `scrim/Component` (#6201) is Prism3's too. */
const prism3Scrim = (api: Pick<FurnitureApi, 'root'>): XNode | undefined => {
  // Read over every exact-name candidate, so `builtByPrism3`'s duplicate rule can fire: a Figma Duplicate of Prism3's
  // Scrim copies its stamp and its as-built record, which names the original's id, not its own.
  const comps = (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly XNode[]).filter((n) => n.type === 'COMPONENT');
  const named = comps.filter((n) => n.name === SCRIM_DEF);
  const reads = named.map((n) => ({ id: n.id, stamp: n.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(n)?.id }));
  const ours = builtByPrism3(reads);
  return named.find((_, i) => ours(reads[i])) ?? earlierLone(comps, SCRIM_DEF, STAMP_KEY);
};

/** What a set's furniture lacks, as the dry run lists it (#2803). Each count is a part the draw would place and the page
 *  does not hold where the draw would place it; `clear` counts the set's own drawn pieces (`drawnPieces`) on its parent that
 *  no wanted part matched, which the draw clears. All zero when the furniture is current. */
export interface FurnitureDue { labels: number; backdrops: number; clear: number; /** An earlier name's pieces to hide and untag (#6971). */ hide?: number; /** The usage panel to draw (#846, `docPanelDue`). */ panels?: number }
export const furnitureDueCount = (d: FurnitureDue | undefined): number => (d ? d.labels + d.backdrops + d.clear + (d.hide ?? 0) + (d.panels ?? 0) : 0);

/**
 * WHAT THE DRAW DREW OF WHAT WAS DUE (#4954). The update's line named a set's furniture as drawn from the check's list,
 * so a draw that was skipped (no single set by that name, a host refusal caught as a skip, a set with no furniture)
 * still read as drawn. Each part is credited only up to what this set's own outcomes drew, matched by `defId`: an
 * outcome for another set never counts here. `left` is what was due and not drawn.
 */
export const drawnOfDue = (due: FurnitureDue, outcomes: readonly FurnitureOutcome[], defId: string): { drawn: FurnitureDue; left: FurnitureDue } => {
  const own = outcomes.filter((o) => o.def === defId);
  const sum = (f: (o: FurnitureOutcome) => number): number => own.reduce((k, o) => k + f(o), 0);
  const labels = Math.min(due.labels, sum((o) => o.columns + o.rows));
  const backdrops = Math.min(due.backdrops, sum((o) => o.backdrops + o.scrims));
  const clear = Math.min(due.clear, sum((o) => o.cleared));
  const panels = Math.min(due.panels ?? 0, sum((o) => (o.panel?.drawn ? 1 : 0)));
  const rest = (due.panels ?? 0) - panels;
  const hide = Math.min(due.hide ?? 0, sum((o) => o.hidden ?? 0)), unhidden = (due.hide ?? 0) - hide;
  return {
    drawn: { labels, backdrops, clear, ...(hide ? { hide } : {}), ...(panels ? { panels } : {}) },
    left: { labels: due.labels - labels, backdrops: due.backdrops - backdrops, clear: due.clear - clear, ...(unhidden ? { hide: unhidden } : {}), ...(rest ? { panels: rest } : {}) },
  };
};

/**
 * THE DRY RUN'S FURNITURE CHECK (#2803, owner decision Q379 A). The update compared a set's members only, so furniture
 * that was missing or stale was never a change: an update on a file without `_inverse-backdrop` said "Run Set up file,
 * then update again", and once Set up file added it the next dry run read "No changes found", with nothing to apply.
 *
 * READ AS THE DRAW WOULD DRAW IT, never as a second rule: the same members (`gridMembers`), the same planner
 * (`planFurniture`), the same template lookup (`templatePicker`) and the same guards as `drawFurniture`. A part whose
 * template the file lacks, or whose variant cannot be instanced, is not due: the apply could not draw it, and the
 * run's Set up file line (`templatesLine`) already says so. A set whose inverse rows are not one block draws none, so
 * it is due none; its regroup is the members' change, and the apply redraws after it.
 *
 * WHAT COUNTS AS DRAWN is the def's tagged furniture on the set's parent, matched in place: a backdrop or scrim by its box,
 * a column label by its center, its bottom and a width at least its column's (#2705: a label wider than its column is
 * as wide as its text, centered on the column), a row label by its vertical center (a thin row's label is centered
 * on it) and its right edge, which the draw sets column by column. Each drawn instance answers one wanted part. Text and a
 * label's own width are the template's and are not compared, so a label whose text the designer edited is not due.
 * Positions match within half a pixel.
 */
export const furnitureDue = (api: Pick<FurnitureApi, 'root'>, set: XNode, layout: FurnitureLayout, defId: string, ours: readonly XNode[] = drawnPieces(api, set, layout, defId), former: readonly XNode[] = formerPieces(api, set, layout, defId)): FurnitureDue => {
  // #6971: an earlier name's pieces are listed whatever else can be read: before the write, a combined set's variants don't
  // yet have their new names, so it has no cell of this layout.
  const hide = former.length ? { hide: former.length } : {};
  const none: FurnitureDue = { labels: 0, backdrops: 0, clear: 0, ...hide };
  const parent = set.parent as FurnitureParent | null | undefined;
  if (!parent || typeof parent.insertChild !== 'function') return none;
  const members = gridMembers(set, layout.cells);
  if (!members.length) return none;
  if (layout.rowKeys.includes('surface') && !inverseContiguous(members)) return none;
  const plan = planFurniture({ x: set.x ?? 0, y: set.y ?? 0 }, members, layout, defId);
  const pick = templatePicker(api);
  const labels = pick('COMPONENT_SET', LABEL_SET);
  const top = labels && labelMember(labels, 'Top');
  const left = labels && labelMember(labels, 'Left');
  const columns = top?.createInstance ? plan.columns : [];
  const rows = left?.createInstance ? plan.rows : [];
  const boxes = [
    ...(plan.backdrops.length && pick('COMPONENT', BACKDROP_COMPONENT)?.createInstance ? plan.backdrops : []),
    ...(plan.scrims.length && prism3Scrim(api)?.createInstance ? plan.scrims : []),
  ];
  // Every instance of this def's furniture on the parent, a changed one too: it holds its place (`drawFurniture`), after Prism3's own.
  const isOurs = (n: XNode): boolean => ours.some((o) => o.id === n.id);
  const drawn = (parent.children as readonly XNode[]).filter((c) => !c.removed && readTag(c)?.def === defId).sort((a, b) => Number(isOurs(b)) - Number(isOurs(a)));
  const take = (pool: XNode[], fits: (n: XNode) => boolean): boolean => {
    const i = pool.findIndex(fits);
    if (i < 0) return false;
    pool.splice(i, 1);
    return true;
  };
  const drawnLabels = drawn.filter((c) => readTag(c)?.kind === 'label');
  const drawnBoxes = drawn.filter((c) => readTag(c)?.kind === 'backdrop');
  const h = (n: XNode): number => n.height ?? 0;
  const w = (n: XNode): number => n.width ?? 0;
  let due = 0;
  for (const c of columns)
    // Centered on its column and at least as wide (#2705): a label wider than its column is its own text's width.
    if (!take(drawnLabels, (n) => near((n.x ?? 0) + w(n) / 2, c.x + c.width / 2) && w(n) >= c.width - 0.5 && near((n.y ?? 0) + h(n), c.bottom))) due++;
  // Column by column, innermost first, as the draw places them: each column's right edge is `LEVEL_GAP` left of the
  // widest label in the one before it, read off the labels matched there. A column with a part missing has no edge to
  // read, so every label in the columns outside it is due: the draw places them from that edge.
  let right: number | null = plan.rowsRight;
  for (const level of [...new Set(rows.map((r) => r.level))].sort((a, b) => a - b)) {
    const edge: number | null = right;
    const here = rows.filter((x) => x.level === level);
    if (edge === null) { due += here.length; continue; }
    const matched: XNode[] = [];
    for (const r of here) {
      const i = drawnLabels.findIndex((n) => near((n.y ?? 0) + h(n) / 2, r.y + r.height / 2) && near((n.x ?? 0) + w(n), edge));
      if (i < 0) { due++; continue; }
      matched.push(...drawnLabels.splice(i, 1));
    }
    right = matched.length === here.length ? Math.min(edge, ...matched.map((n) => n.x ?? 0)) - LEVEL_GAP : null;
  }
  let dueBoxes = 0;
  for (const b of boxes)
    if (!take(drawnBoxes, (n) => near(n.x, b.x) && near(n.y, b.y) && near(w(n), b.width) && near(h(n), b.height))) dueBoxes++;
  return { labels: due, backdrops: dueBoxes, clear: [...drawnLabels, ...drawnBoxes].filter(isOurs).length, ...hide };
};

/**
 * Clear the set's drawn furniture (`clearDrawn`; `ours` where the update's check read it) and draw it fresh from the set's members. `layout` is the set's
 * `planSetLayout` (`furnitureLayout`): it says which cell each member is in.
 *
 * THE PARENT IS READ OFF THE SET, never passed in: furniture goes beside the set, on whatever holds it, and never into
 * the set itself, where the update's hand-edit check and the as-built record would read it as a member.
 */
export const drawFurniture = async (api: FurnitureApi, set: XNode, layout: FurnitureLayout, defId: string, ours?: ReadonlySet<string>): Promise<FurnitureOutcome> => {
  const parent = set.parent as FurnitureParent | null | undefined;
  const beside = (): XNode[] => ((parent?.children ?? []) as readonly XNode[]).filter((c) => !c.removed && readTag(c)?.def === defId);
  const ids = ours ?? new Set([...drawnPieces(api, set, layout, defId), ...formerPieces(api, set, layout, defId)].map((n) => String(n.id)));
  const isOurs = (c: XNode): boolean => ids.has(String(c.id));
  const right = (n: XNode): number => (n.x ?? 0) + (n.width ?? 0), bottom = (n: XNode): number => (n.y ?? 0) + (n.height ?? 0);
  const samePlace = (a: XNode, b: XNode): boolean => readTag(a)?.kind === readTag(b)?.kind && (readTag(a)?.kind === 'backdrop'
    ? near(a.x, b.x ?? 0) && near(a.y, b.y ?? 0) && near(right(a), right(b)) && near(bottom(a), bottom(b))
    : (near((a.x ?? 0) + right(a), (b.x ?? 0) + right(b)) && near(bottom(a), bottom(b))) || (near(right(a), right(b)) && near((a.y ?? 0) + bottom(a), (b.y ?? 0) + bottom(b))));
  // #7009: A CHANGED PIECE STILL IN ITS PLACE HOLDS IT, as `furnitureDue` reads it, so a second one isn't drawn over it. A
  // copy lying on its untouched original doesn't: the original is redrawn under it.
  const mine = beside().filter(isOurs);
  const held = beside().filter((c) => !isOurs(c) && !mine.some((m) => samePlace(m, c)));
  const { cleared, kept, hidden } = parent && typeof parent.insertChild === 'function' ? clearDrawn(api, set, layout, defId, ids) : { cleared: 0, kept: 0, hidden: 0 };
  const stoodIds = new Set(beside().map((c) => c.id));
  const out = await drawFurnitureOnce(api, set, layout, defId);
  out.cleared = cleared;
  if (kept) out.kept = kept;
  if (hidden) out.hidden = hidden;
  const drawn = beside().filter((c) => !stoodIds.has(c.id));
  for (const c of drawn) if (held.some((k) => samePlace(k, c))) c.remove?.();
  // #5012 (Q5012.1 B): the set's mark, one node this draw made and where it sits against the set (`set-moved.ts`), so
  // the file read can tell when the set is moved away from it. Nothing drawn drops the mark's furniture anchor.
  markAnchor(set, 'furniture', drawn.find((c) => !c.removed) ?? null);
  return out;
};
const drawFurnitureOnce = async (
  api: FurnitureApi,
  set: XNode,
  layout: FurnitureLayout,
  defId: string,
): Promise<FurnitureOutcome> => {
  const parent = set.parent as FurnitureParent | null | undefined;
  if (!parent || typeof parent.insertChild !== 'function')
    return { def: defId, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [`No canvas labels for ${defId}: the set has no parent to place them on`], fontMisses: [] };
  const out: FurnitureOutcome = { def: defId, parent: parent.name ?? '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [] };
  let members = gridMembers(set, layout.cells);
  if (!members.length) { out.skipped.push(`No labels for ${defId}: the set has no variant Prism3 lays out`); return out; }
  // ONLY OVER ONE INVERSE BLOCK (#2188 Q173): a set still laid out the earlier way has a band of inverse rows per
  // appearance, and would get a backdrop and an "Inverse" bracket on each. Its old furniture is cleared above; none
  // is drawn until the set is regrouped. DRAFT wording for the owner.
  // A def whose `surface` is the GRID axis (Focus ring) has its inverse members in a column, beside the default ones,
  // never in rows of their own; there is no row block to wait for, and no backdrop is planned (#2502).
  if (layout.rowKeys.includes('surface') && !inverseContiguous(members)) { out.skipped.push(`No labels for ${defId}: its inverse rows aren't together yet. Run Update file to move them, then the labels are drawn`); return out; }
  let plan = planFurniture({ x: set.x ?? 0, y: set.y ?? 0 }, members, layout, defId);
  const setTag = { v: 1 as const, def: defId, set: String(set.id ?? '') };

  const pick = templatePicker(api);
  const labels = pick('COMPONENT_SET', LABEL_SET);
  if (!labels) out.missing = [...(out.missing ?? []), LABEL_SET];
  else {
    const top = labelMember(labels, 'Top');
    const left = labelMember(labels, 'Left');
    if (plan.columns.length && !top?.createInstance) out.skipped.push(`No column labels for ${defId}: ${LABEL_SET} has no ${labelVariant('Top')} variant`);
    else if (plan.columns.length) {
      // EVERY COLUMN LABEL READS IN FULL (#2705). Each is written first and measured as its text hugs it; the columns
      // then widen to the widest (`widenColumns`), and each label is as wide as its column, or as its own text where
      // that is wider, centered on the column. A label was fixed to its column's width, and on radio-control's 32px
      // columns "Hover" read "Hove".
      const made: XNode[] = [];
      for (const c of plan.columns) {
        const inst = top!.createInstance!();
        parent.appendChild(inst);
        await writeText(api, inst, c.text, out.fontMisses);
        made.push(inst);
      }
      const natural = made.map((inst) => inst.width ?? 0);
      if (widenColumns(set, layout.cells, Math.ceil(Math.max(...natural)))) {
        members = gridMembers(set, layout.cells);
        plan = planFurniture({ x: set.x ?? 0, y: set.y ?? 0 }, members, layout, defId);
      }
      plan.columns.forEach((c, i) => {
        const inst = made[i];
        const width = Math.max(c.width, natural[i]);
        inst.layoutSizingHorizontal = 'FIXED';
        inst.resize?.(width, inst.height ?? 0);
        inst.x = c.x + (c.width - width) / 2;
        inst.y = c.bottom - (inst.height ?? 0);
        tag(inst, { ...setTag, kind: 'label' }, set);
        out.columns++;
      });
    }
    if (plan.rows.length && !left?.createInstance) out.skipped.push(`No row labels for ${defId}: ${LABEL_SET} has no ${labelVariant('Left')} variant`);
    else {
      // Innermost column first; each next column starts left of the widest label in the one before it.
      let right = plan.rowsRight;
      const levels = [...new Set(plan.rows.map((r) => r.level))].sort((a, b) => a - b);
      for (const level of levels) {
        let leftmost = right;
        for (const r of plan.rows.filter((x) => x.level === level)) {
          const inst = left!.createInstance!();
          parent.appendChild(inst);
          await writeText(api, inst, r.text, out.fontMisses);
          // A ROW THINNER THAN ITS LABEL (#2568, owner decision Q258 A): the horizontal Divider is 1px tall, and a
          // label fixed to that height clips its text and its bracket. Such a row keeps the label's own height and
          // draws it centered on the row with no bracket, overhanging the row. Every other row is unchanged.
          const natural = inst.height ?? 0;
          if (r.height < natural) {
            hideBracket(inst);
            inst.y = r.y + (r.height - natural) / 2;
          } else {
            inst.layoutSizingVertical = 'FIXED';
            inst.resize?.(inst.width ?? 0, r.height);
            inst.y = r.y;
          }
          inst.x = right - (inst.width ?? 0);
          leftmost = Math.min(leftmost, inst.x);
          tag(inst, { ...setTag, kind: 'label' }, set, r.height < natural);
          out.rows++;
        }
        right = leftmost - LEVEL_GAP;
      }
    }
  }

  if (plan.backdrops.length) {
    const backdrop = pick('COMPONENT', BACKDROP_COMPONENT);
    if (!backdrop) out.missing = [...(out.missing ?? []), BACKDROP_COMPONENT];
    // Wording approved, Q284.2 A.
    else if (!backdrop.createInstance) out.skipped.push(`No inverse backdrop for ${defId}: ${BACKDROP_COMPONENT} cannot be instanced`);
    else {
      out.backdropBinding = await bindBackdrop(api.variables, backdrop);
      for (const b of plan.backdrops) {
        const inst = backdrop.createInstance();
        // BEHIND THE SET: inserted at the set's own index, which moves the set one up.
        const at = (parent.children as readonly unknown[]).indexOf(set);
        parent.insertChild(at < 0 ? 0 : at, inst);
        inst.resize?.(b.width, b.height);
        inst.x = b.x;
        inst.y = b.y;
        tag(inst, { ...setTag, kind: 'backdrop' }, set);
        out.backdrops++;
      }
    }
  }

  // THE SCRIMS (#2609), behind the set like the inverse backdrop, one per member that has one: Scrim instances since #5436.
  // The Scrim's own size is bound to its nominal 720px square (`container/narrow`), and an instance inherits that
  // binding, so each instance's width and height are unbound before it takes the reach the plan gives it.
  if (plan.scrims.length) {
    const scrim = prism3Scrim(api);
    if (!scrim) out.missing = [...(out.missing ?? []), SCRIM_DEF];
    else if (!scrim.createInstance) out.skipped.push(`No scrim for ${defId}: the ${SCRIM_DEF} component cannot be instanced`);
    else {
      for (const b of plan.scrims) {
        const inst = scrim.createInstance();
        const at = (parent.children as readonly unknown[]).indexOf(set);
        parent.insertChild(at < 0 ? 0 : at, inst);
        inst.setBoundVariable?.('width', null);
        inst.setBoundVariable?.('height', null);
        inst.resize?.(b.width, b.height);
        inst.x = b.x;
        inst.y = b.y;
        tag(inst, { ...setTag, kind: 'backdrop' }, set);
        out.scrims++;
      }
    }
  }
  return out;
};

/**
 * A NEW SET, PLACED AGAIN ONCE ITS LABELS ARE DRAWN (#2723, owner decision Q335 A). The gap between sets is measured
 * from each set's furniture, and a label's width is its text's, which only the host knows once the label is drawn.
 * So the build places a new set with no furniture (`placeNewSet`, in the executor), draws the furniture, then calls
 * this: the set's own furniture is measured as its reach, and the set is placed again by the same rule against every
 * other node on its parent. The set and its furniture move together, by `x` only, so nothing is redrawn and the
 * labels keep their place against the members. Returns how far they moved; 0 when the set has no furniture or is
 * already where the rule puts it.
 *
 * NO ROOM FOR SHEETS (#4488, Q4488.3 A): they go under the sets and make way for them, so a new set is seated as though the
 * page held none, and `settleSheets` then moves any it reached.
 *
 * ONLY FOR A SET THIS RUN CREATED (`ComponentApplyResult.placed`). A set that was already there is the designer's to
 * place; Update's re-spacing (`respaceSets`) is the only thing that moves it.
 */
export const seatNewSet = (set: XNode, defId: string): number => {
  const parent = set.parent as FurnitureParent | null | undefined;
  // A right-to-left set is seated once the run has drawn everything else on its page (`seatRtl`, `rtl-block.ts`).
  if (!parent || isRtlName(defId)) return 0;
  const setId = String(set.id ?? '');
  const kids = parent.children as readonly XNode[];
  // By the set's id and its def, the pair `drawFurniture` tagged it with.
  const own = kids.filter((c) => { const t = c === set ? null : readTag(c); return !!t && t.set === setId && t.def === defId; });
  const box = (c: XNode) => pageBox(c as Parameters<typeof pageBox>[0]);
  const frame = box(set);
  const reach = reachOf(frame, own.map(box));
  // The right-to-left block counts as one box, as wide as its header, so the page's header over this set clears theirs
  // (#6802). Theirs carries the header set's name and isn't the page's.
  const others = kids.filter((c) => c !== set && !own.includes(c) && !isSheetNode(c));
  const block = others.filter(isRtlNode).map(box), rest = others.filter((c) => !isRtlNode(c)).map(box);
  if (!own.length && !block.length) return 0;
  if (block.length) {
    const x = Math.min(...block.map((b) => b.x)), y = Math.min(...block.map((b) => b.y));
    rest.push({ x, y, width: Math.max(...block.map((b) => b.x + b.width)) - x, height: Math.max(...block.map((b) => b.y + b.height)) - y });
  }
  const at = placeNewSet(rest, frame.height, frame.width, reach);
  const dx = at ? at.x - frame.x : 0;
  if (!dx) return 0;
  for (const c of [set, ...own]) moveOwn(c, dx, 0);
  return dx;
};

/** Whether a name is a right-to-left set's of a component Prism3 has: `rtl/text-field`, `_rtl/icon/resize-grip`. Read off
 *  the name, so a set the brand no longer lists still counts, and a designer's own `rtl/…` doesn't. A set still
 *  under its component's earlier name counts too (#6529): an update finds it there and renames it. */
export const isRtlName = (name: string): boolean => { const id = setNameOf(name), from = sourceIdOf(id); return from !== id && componentDefs.some((d) => d.id === currentDefId(from)); };
/** The value of the header tag (`HEADER_FOR_KEY`) on the header over a page's right-to-left sets. */
export const RTL_HEADER = 'rtl';
/** Whether Prism3 built a component, or any variant of a set: by stamp and record (`builtByPrism3`), never by name. */
export const prism3Built = (n: XNode): boolean => {
  const reads = (n.type === 'COMPONENT_SET' ? n.children ?? [] : [n]).map((m) => ({ id: m.id, stamp: m.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m)?.id }));
  return reads.some(builtByPrism3(reads));
};
/** A right-to-left set Prism3 built on a page, or what it drew for one: its canvas labels, or the header over them. A
 *  person's own set of the same name is theirs (review of #6521), so nothing here moves it. */
export const isRtlNode = (n: XNode): boolean =>
  ((n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') && isRtlName(n.name ?? '') && prism3Built(n)) || isRtlName(readTag(n)?.def ?? '')
  || n.getSharedPluginData?.(FURNITURE_NS, HEADER_FOR_KEY) === RTL_HEADER;
/** Whether the block may move to make room: not while one of its sets has its updates off, which holds it still (#2956). */
export const rtlMoves = (kids: readonly unknown[]): boolean => !(kids as readonly XNode[]).some((k) => k.type === 'COMPONENT_SET' && readUpdatesOff(k) && isRtlNode(k));

/** The outcome of a set with no canvas furniture (Popover, Menu): nothing drawn, so its usage panel has one to fold into
 *  (`withPanel`), on an update (#4928) and on a build (#4953). */
export const bareFurniture = (def: string): FurnitureOutcome =>
  ({ def, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [], fontMisses: [] });

/**
 * THE UPDATE'S FURNITURE (#2406, #2188; #2803), redrawn for every piloted set the apply acted on — from the members as
 * they now sit, so the labels follow the update — including a set whose only work was its furniture. A set is found
 * by its component name and drawn only when exactly one set has it. Nothing is drawn when the apply refused the
 * confirm: the named version was not saved, so nothing may be written. A refusal of a write is CAUGHT per set and
 * reported as a skip, never rethrown: the update is already written, and furniture is labeling.
 */
export const furnishUpdate = async (
  api: FurnitureApi,
  r: { outcomes: readonly { def: string }[]; refusedAll?: string },
  targets: readonly { def: string; plans: AnatomyPlan[] }[],
  /** The usage panel's draw for a set (#846), after its labels; absent, no panel is drawn. */
  panel?: (set: XNode, defId: string) => Promise<PanelOutcome>,
  /** The ids of the set's drawn furniture as the check read it, before the set was written (`drawnPieces`). */
  ours?: ReadonlySet<string>,
): Promise<FurnitureOutcome[]> => {
  const out: FurnitureOutcome[] = [];
  if (r.refusedAll) return out;
  for (const o of r.outcomes) {
    const t = targets.find((x) => x.def === o.def);
    // #4928: a set with no furniture (Popover, Menu) still gets its usage panel, drawn alone.
    const labeled = hasFurniture(o.def);
    if (!t || (!labeled && !panel)) continue;
    const name = t.plans[0]?.component ?? t.def;
    const sets = (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly XNode[]).filter((n) => n.type === 'COMPONENT_SET' && n.name === name);
    if (sets.length !== 1) continue;
    try {
      const f: FurnitureOutcome = labeled ? await drawFurniture(api, sets[0], furnitureLayout(t.plans), o.def, ours) : bareFurniture(o.def);
      if (panel) withPanel(f, await panel(sets[0], o.def));
      out.push(f);
    }
    catch (e) { out.push({ def: o.def, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [`No canvas labels for ${o.def}: Figma refused the write (${failureDetail(e)})`], fontMisses: [], refused: true }); }
  }
  return out;
};

/**
 * The furniture prune removes: instances whose set is gone, whose def no longer has furniture, or whose set is alive
 * but on another parent (#2485, Q294 A: a designer moved the set, and its labels and backdrop stayed behind). Each
 * item carries `parent`, the id of the node it sits in; `setParent` answers for a set id the id of that set's parent,
 * or null when no component set with that id is in the file. Furniture is always drawn on its set's parent, so a copy
 * anywhere else is one the set left. Pure, so the rule is checked offline.
 */
export const staleFurniture = <T extends { tag: FurnitureTag; parent: string }>(items: readonly T[], setParent: (setId: string) => string | null): T[] =>
  items.filter((i) => {
    if (!hasFurniture(i.tag.def)) return true;
    const home = setParent(i.tag.set);
    return home === null || home !== i.parent;
  });

/** The id of the node `n` sits in, or '' when it has none. */
export const parentIdOf = (n: { readonly parent?: unknown }): string => String((n.parent as { id?: unknown } | null | undefined)?.id ?? '');

/**
 * PRUNE'S HALF: remove the stale furniture among `nodes` (every tagged instance in the file). Returns how many went.
 * A node with no furniture tag is never touched, so a hand-placed `inverse-bg` rectangle stays (Q172.5). Each removal
 * is tried on its own (#3697 R6): one that throws is recorded in `failed`, when given, and not counted.
 */
export const pruneFurniture = (nodes: readonly XNode[], setParent: (setId: string) => string | null, failed?: string[]): number => {
  const tagged = nodes.map((node) => ({ node, tag: readTag(node), parent: parentIdOf(node) })).filter((x): x is { node: XNode; tag: FurnitureTag; parent: string } => x.tag !== null);
  let n = 0;
  for (const f of staleFurniture(tagged, setParent)) {
    if (f.node.removed) continue;
    try { f.node.remove?.(); n++; }
    catch (e) { failed?.push(`furniture:${f.tag.def} (${(e as Error)?.message ?? String(e)})`); }
  }
  return n;
};

/** The prune's sentence for furniture, preview or applied. Empty when there is none. */
export const furniturePruneText = (n: number, applied: boolean): string => {
  if (n === 0) return '';
  const what = `${n} canvas label${n === 1 ? '' : 's'} or backdrop${n === 1 ? '' : 's'}`;
  return applied
    ? `Removed ${what} left from a set that was deleted or moved.`
    : `${what} ${n === 1 ? 'belongs' : 'belong'} to a set that was deleted or moved. Deleting ${n === 1 ? 'it' : 'them'} touches no component.`;
};

/** A set's usage panel folded into its furniture outcome, so the run's template line and warning cover both. */
export const withPanel = (f: FurnitureOutcome, p: PanelOutcome): FurnitureOutcome => {
  f.panel = p;
  if (p.missing?.length) f.missing = [...(f.missing ?? []), ...p.missing];
  return f;
};

/** The templates whose absence makes a run a warning (Q284.3 A): the canvas labels, the inverse backdrop and the Scrim
 *  component (#5436). `_Doc-block` is not one: since #3467 (Q2 A) a missing usage-panel template is a note
 *  (`docBlockNotes`). */
const WARN_TEMPLATES = [LABEL_SET, BACKDROP_COMPONENT, SCRIM_DEF] as const;
/** The templates `o` lacked that make the run a warning. */
const warnMissingOf = (o: FurnitureOutcome): string[] => (o.missing ?? []).filter((t) => (WARN_TEMPLATES as readonly string[]).includes(t));

/**
 * THE MISSING-TEMPLATE LINE (#2598), once per run, naming every warning template a set needed and the file lacks, and
 * what to do: run Set up file, then the same action again. Empty when nothing is missing. Wording approved, Q284.1 A.
 * `_Doc-block` has its own line since #3467 (`docBlockLine`).
 */
export const templatesLine = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): string => {
  const lacks = (t: string): boolean => outcomes.some((o) => o.missing?.includes(t));
  const again = action === 'build' ? 'build again' : 'run Update file again';
  const missing = WARN_TEMPLATES.filter((t) => t !== SCRIM_DEF && lacks(t));
  const what = missing.map((t) => (t === LABEL_SET ? 'canvas labels' : 'inverse backdrops')).join(' or ');
  const setUp = missing.length ? `No ${what} drawn: this file has no ${missing.join(' or ')} component. Run Set up file, then ${again}` : '';
  // THE SCRIM IS A COMPONENT, NOT A SET-UP TEMPLATE (#5436): the fix is to build it. DRAFT (#5436), held for the owner.
  const scrim = lacks(SCRIM_DEF) ? `No scrims drawn: this file has no Scrim component. Build Scrim, then ${again}` : '';
  return [setUp, scrim].filter(Boolean).join('. ');
};

/** THE USAGE-SHEETS LINE (#3467, #4488), once per run when a set's sheets found no File Components page to keep their shared
 *  parts on: what is missing and the fix. DRAFT wording. */
export const docBlockParts = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): [string, string] | null =>
  outcomes.some((o) => o.panel?.missing?.length) ? ['No usage sheets drawn: this file has no File Components page', `Run Set up file, then ${action === 'build' ? 'build again' : 'run Update file again'}`] : null;
/** The usage-panel line as one sentence for a verdict's summary and lines. */
export const docBlockLine = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): string => {
  const p = docBlockParts(outcomes, action);
  return p ? `${p[0]}. ${p[1]}` : '';
};
/** The usage-panel line as the run's one note (#3390's `note` kind): said under Notes, never counted, and the run stays
 *  clean. The run's own, so `subject` is null. */
export const docBlockNotes = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): Cause[] => {
  const p = docBlockParts(outcomes, action);
  return p ? [cause('note', null, `${p[0]}.`, [`${p[1]}.`])] : [];
};

/** The verdict clauses for a build or update: the missing-template line first, then one per set whose furniture
 *  was skipped in part or fell back. */
export const furnitureItems = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): string[] => {
  const line = templatesLine(outcomes, action);
  const parts: string[] = line ? [line] : [];
  for (const o of outcomes) {
    parts.push(...o.skipped);
    // DRAFT wording for the owner (#7009).
    if (o.kept) parts.push(`Kept ${o.kept} ${o.kept === 1 ? 'canvas label or backdrop' : 'canvas labels or backdrops'} for ${o.def} that may have been copied, moved or changed`);
    if (o.fontMisses.length) parts.push(`Some canvas labels for ${o.def} kept their placeholder text (${[...new Set(o.fontMisses)].join('; ')})`);
    if (o.backdropBinding === 'no-variable') parts.push(`The inverse backdrop for ${o.def} is not bound yet: run Update file with Theme ticked, then build again`);
    parts.push(...panelItems(o.panel));
  }
  return parts;
};

/**
 * AN UPDATE'S VERDICT WITH THE FURNITURE CLAUSES (#2598): each a sentence of its own, in its lines AND its summary, the
 * shape `applyVerdict` gives every other line. They reached the lines only, so an agent reading the summary was told
 * nothing about labels the update did not draw.
 */
export const withFurnitureItems = <V extends { summary: string; lines: string[] }>(verdict: V, items: readonly string[]): V => {
  if (!items.length) return verdict;
  const sentences = items.map((x) => `${x}.`);
  return { ...verdict, summary: [verdict.summary, ...sentences].filter(Boolean).join('\n'), lines: [...verdict.lines, ...sentences] };
};

/**
 * THE TEMPLATE LINE'S CAUSES (#3326 PR 1, Q3326.1 A): one per set that lacked a template, its reason the template line
 * for that set alone (`templatesLine`, the approved words), so the drawer can mark the set the warning is about without
 * finding the line by its text. A build's set reads "built with problems", an update's "updated with problems".
 */
export const templateCauses = (outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): Cause[] =>
  outcomes.filter((o) => warnMissingOf(o).length).map((o) =>
    cause('warn', o.def, action === 'build' ? CAUSE_WHAT.built : CAUSE_WHAT.updated, [`${templatesLine([o], action)}.`]));

/**
 * A MISSING TEMPLATE MAKES THE RUN A WARNING (#2598, owner decision Q284.3 A): the build or update worked, but the page
 * is incomplete. The verdict turns `ok: false`, the state every partial result already takes (a build's set reads
 * "issues" and the panel opens its detail), and a `✓` headline becomes `⚠` over the same words, so no new pill copy
 * exists. A headline already `⚠` or `✗` is left as it is: it already reads as not clean. A run with every template
 * present is returned unchanged.
 *
 * #3326: the same predicate adds the template line's causes (`templateCauses`) to the verdict's own, so a run is never
 * turned `⚠` by a template without the cause that says which set and why.
 *
 * #3467 (Q2 A): `_Doc-block` is not a warning template. A set built without its usage panel was built correctly, and on a
 * fresh file the template's absence is expected, so it adds the run's note (`docBlockNotes`) and leaves `ok` and the
 * headline as they are. `_Label` and the backdrops keep Q284.3 A's warning.
 *
 * #6016: a build whose labels Figma refused is a warning by the same rule. An update counts them itself (#4954).
 */
export const withTemplateWarning = <V extends { ok: boolean; headline: string; causes?: Cause[] }>(verdict: V, outcomes: readonly FurnitureOutcome[], action: 'build' | 'update'): V => {
  // #3467 Q2 A: a missing `_Doc-block` is a note. It rides the verdict as it is, `ok` and headline untouched.
  const notes = docBlockNotes(outcomes, action);
  const noted = notes.length ? { ...verdict, causes: mergeCauses(verdict.causes, notes) } : verdict;
  const refused = action === 'build' ? outcomes.filter((o) => o.refused) : [];
  return refused.length || outcomes.some((o) => warnMissingOf(o).length)
    ? { ...noted, ok: false, headline: verdict.headline.startsWith('✓') ? `⚠${verdict.headline.slice(1)}` : verdict.headline,
      causes: mergeCauses(noted.causes, [...templateCauses(outcomes, action), ...refused.map((o) => cause('warn', o.def, CAUSE_WHAT.built, o.skipped))]) }
    : noted;
};
