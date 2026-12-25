/**
 * The Build style guides page's model (UI redesign S11.2): the tree, the selection and what a click on Draw sends.
 * DOM-free, so `test-style-guides.ts` asserts it in Node; `shell/style-guides.ts` draws it.
 *
 * THE OWNER'S DECISIONS IT CARRIES (2026-10-05, on the approved mockup):
 *   • P2 A: THE TREE IS THE ONE SELECTION. The selection is a set of tables. The four kind boxes check or clear every
 *     table of their kind in view and show checked, mixed or empty from it. Adding tables by typed title was removed
 *     (#5404, owner decision 2026-12-14).
 *   • P3 B: WHOLE TABLES. A group's box checks every table under it. The tree stops at the table level: a group or a
 *     variable inside a single table shows, with no box of its own, since it cannot be drawn apart from its table.
 *   • P4 A: every mode, side by side. The page sends no mode.
 *   • P5 A: a variable no phase draws is shown, grayed out and tagged "Later phase", and cannot be checked.
 *   • The mockup's call 2: a group starts open while it holds more than one table, a group that is one table starts
 *     closed, and with every collection shown the collections themselves start closed. A chain of single groups is
 *     one row ("pds3 / core").
 *   • H4–H9: the options and their defaults. REM is off (H6) and the Name cell off (H9).
 */
import type { StyleGuideCatalog, StyleGuideKind, StyleGuideOptions } from '../../../plugin/src/messages';

/** A tree row: a group (with children) or one variable or text style. */
export type SgNode = {
  /** Stable across repaints: the collection's id and the row's path. */
  readonly id: string;
  readonly label: string;
  readonly kids: readonly SgNode[];
  /** The variable or text style a leaf is; null for a group. */
  readonly item: { readonly name: string; readonly table: number; readonly value: string } | null;
  /** Every table a drawable leaf under this row is drawn in, ascending. Empty: nothing here is drawn yet (P5). */
  readonly tables: readonly number[];
  /** Leaves under this row (itself, for a leaf), drawable and in all. */
  readonly drawable: number;
  readonly leaves: number;
  /** Whether this row carries a box: it is at or above the table level (P3 B). */
  readonly box: boolean;
};

/** Every collection's tree, in the catalog's order, its root labeled by the collection's name. Pure. */
export const treesOf = (cat: StyleGuideCatalog): SgNode[] => cat.collections.map((col) => {
  type Raw = { label: string; kids: Map<string, Raw>; leaves: { name: string; table: number; value: string; last: string }[] };
  const root: Raw = { label: col.name, kids: new Map(), leaves: [] };
  for (const it of col.items) {
    const segs = it.name.split('/');
    let n = root;
    for (const s of segs.slice(0, -1)) {
      if (!n.kids.has(s)) n.kids.set(s, { label: s, kids: new Map(), leaves: [] });
      n = n.kids.get(s)!;
    }
    n.leaves.push({ ...it, last: segs[segs.length - 1] });
  }
  const compose = (r: Raw, path: string, top: boolean, parentTables: number): SgNode => {
    // A chain of single groups is one row ("pds3 / core"). The collection's own row keeps its name, and folds the
    // chain under it away (`core` opens straight onto `palette`, `dimension` and `font`).
    let label = r.label, cur = r, p = path;
    while (cur.kids.size === 1 && cur.leaves.length === 0) {
      cur = [...cur.kids.values()][0];
      p = `${p}/${cur.label}`;
      if (!top) label = `${label} / ${cur.label}`;
    }
    const own = new Set<number>();
    const visit = (x: Raw): void => { for (const lf of x.leaves) if (lf.table >= 0) own.add(lf.table); for (const k of x.kids.values()) visit(k); };
    visit(cur);
    const tables = [...own].sort((a, b) => a - b);
    const groups = [...cur.kids.values()].map((k) => compose(k, `${p}/${k.label}`, false, tables.length));
    // A variable carries a box when it sits directly in a row that spans more than one table: its table has no
    // row of its own. Below the table level nothing carries one (P3 B).
    const leaves = cur.leaves.map((lf): SgNode => ({
      id: `${col.id}:${p}/${lf.last}`, label: lf.last, kids: [], item: { name: lf.name, table: lf.table, value: lf.value },
      tables: lf.table >= 0 ? [lf.table] : [], drawable: lf.table >= 0 ? 1 : 0, leaves: 1, box: tables.length > 1 && lf.table >= 0,
    }));
    const kids = [...groups, ...leaves];
    return {
      id: `${col.id}:${p}`, label, kids, item: null, tables,
      drawable: kids.reduce((a, k) => a + k.drawable, 0), leaves: kids.reduce((a, k) => a + k.leaves, 0),
      box: top || parentTables > 1,
    };
  };
  return compose(root, col.name, true, 0);
});

/** The rows that start open (the mockup's call 2). */
export const defaultOpen = (trees: readonly SgNode[], everyCollection: boolean): Set<string> => {
  const open = new Set<string>();
  const visit = (n: SgNode, top: boolean): void => {
    if (!(top && everyCollection) && n.tables.length > 1) open.add(n.id);
    for (const k of n.kids) if (!k.item) visit(k, false);
  };
  for (const t of trees) visit(t, true);
  return open;
};

/** A row's box: checked, mixed (part of its tables are selected), or empty; and off when nothing in it is drawn. */
export type BoxState = 'on' | 'mixed' | 'off';
export const boxOf = (tables: readonly number[], sel: ReadonlySet<number>): BoxState => {
  const on = tables.filter((t) => sel.has(t)).length;
  return on === 0 ? 'off' : on === tables.length ? 'on' : 'mixed';
};

/** The tables in view: every table, or the one collection's (`view`, a collection id). */
export const tablesInView = (cat: StyleGuideCatalog, trees: readonly SgNode[], view: string | null): number[] =>
  [...new Set(trees.filter((_, i) => view === null || cat.collections[i]?.id === view).flatMap((t) => t.tables))].sort((a, b) => a - b);

/** A selection carried onto a newer catalog, by table key: a table still in the file stays selected, a new one is not. */
export const keepSelection = (was: StyleGuideCatalog, sel: ReadonlySet<number>, now: StyleGuideCatalog): Set<number> => {
  const keys = new Set([...sel].map((i) => was.tables[i]?.key).filter(Boolean));
  return new Set(now.tables.flatMap((t, i) => (keys.has(t.key) ? [i] : [])));
};

/** What a selection's summary counts: its tables, and the variables, text styles, effect styles, gradient styles, grid
 *  styles and animation patterns they draw. */
export interface SgCounts { tables: number; variables: number; textStyles: number; effectStyles: number; gradientStyles: number; gridStyles: number; patterns: number }
/** The variables (not styles), text styles, effect styles and gradient styles (#2353 batch 2a) and grid styles (#3171) a
 *  selection draws, counted. */
export const countsOf = (cat: StyleGuideCatalog, sel: ReadonlySet<number>): SgCounts => {
  let variables = 0, textStyles = 0, effectStyles = 0, gradientStyles = 0, gridStyles = 0, patterns = 0;
  // An animation row (#4815) is a pattern, not a variable (owner decision, PR #4828 comment 7366607384).
  for (const col of cat.collections) for (const it of col.items) if (it.table >= 0 && sel.has(it.table)) {
    if (col.modesSheet) continue; // its roles are counted where they are listed (#4488)
    if (col.animationStyles) patterns++; else if (col.textStyles) textStyles++; else if (col.effectStyles) effectStyles++;
    else if (col.gradientStyles) gradientStyles++; else if (col.gridStyles) gridStyles++; else variables++;
  }
  return { tables: sel.size, variables, textStyles, effectStyles, gradientStyles, gridStyles, patterns };
};

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** The summary beside Draw (approved copy, P12). */
export const summaryText = (c: SgCounts): { lead: string; rest: string } | null =>
  c.tables === 0 ? null : {
    lead: plural(c.tables, 'table', 'tables'),
    rest: [c.variables && plural(c.variables, 'variable', 'variables'), c.textStyles && plural(c.textStyles, 'text style', 'text styles'),
      c.effectStyles && plural(c.effectStyles, 'effect style', 'effect styles'), c.gradientStyles && plural(c.gradientStyles, 'gradient style', 'gradient styles'),
      c.gridStyles && plural(c.gridStyles, 'grid style', 'grid styles'), c.patterns && plural(c.patterns, 'pattern', 'patterns')].filter(Boolean).join(', '),
  };
/** Draw's label (approved copy, P12): "Draw 32 tables", or "Draw" with nothing selected. */
export const drawLabel = (n: number): string => (n ? `Draw ${plural(n, 'table', 'tables')}` : 'Draw');

/** The kinds a selection holds, which decide the option groups shown (the owner's H1: no text options for color). */
export const kindsOf = (cat: StyleGuideCatalog, sel: ReadonlySet<number>): Set<StyleGuideKind> => new Set([...sel].map((t) => cat.tables[t]?.kind).filter(Boolean) as StyleGuideKind[]);
/** REM shows only when a length kind is selected. */
export const hasLengths = (k: ReadonlySet<StyleGuideKind>): boolean => k.has('dimension') || k.has('font') || k.has('text');

/** The page's options and their defaults (H4–H9). */
export type PageOptions = {
  header: 'dark' | 'light'; aliases: boolean; description: boolean; nameCell: boolean; rem: boolean;
  valueFormat: 'hex' | 'rgba' | 'hsl' | 'hsb';
  colorSample: 'auto' | 'default' | 'text' | 'border' | 'icon' | 'transparency';
  dimensionDisplay: 'filled' | 'line';
  fontSample: 'auto' | 'generic' | 'family' | 'size' | 'weight' | 'letterSpacing' | 'lineHeight';
  paragraphSpacing: boolean; textDecoration: boolean;
  /** The Token column (#2372): the full variable path, or the short name below the table's prefix. */
  tokenNames: 'full' | 'short';
};
export const DEFAULT_OPTIONS: Readonly<PageOptions> = {
  header: 'dark', aliases: true, description: true, nameCell: false, rem: false, valueFormat: 'hex', colorSample: 'auto',
  dimensionDisplay: 'filled', fontSample: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'full',
};

/** What a click on Draw posts. Every option goes, so the run draws what the page shows. The selection goes as table
 *  KEYS, and only when it is not every table in the file: an unfiltered run is the one that judges superseded tables
 *  (#1778), and a key, unlike a title, names one table. */
export const drawOptions = (cat: StyleGuideCatalog, sel: ReadonlySet<number>, o: PageOptions): StyleGuideOptions => {
  const all = cat.tables.length > 0 && cat.tables.every((_, i) => sel.has(i));
  return {
    header: o.header, aliases: o.aliases, description: o.description, titleCell: o.nameCell, rem: o.rem,
    valueFormat: o.valueFormat, display: o.colorSample, dimensionDisplay: o.dimensionDisplay, fontDisplay: o.fontSample,
    paragraphSpacing: o.paragraphSpacing, textDecoration: o.textDecoration, tokenNames: o.tokenNames,
    ...(all ? {} : { tables: [...sel].sort((a, b) => a - b).map((i) => cat.tables[i].key) }),
  };
};

// ── the saved record (#2909, owner decision Q2909.23 A) ───────────────────────────────────────────────
// Documentation › Style guides holds settings only, and Update file draws with them, so they are kept in the file
// (`apps/plugin/src/doc-settings.ts`, whose `styleGuide` field is this record, stored as sent). The selection is kept by
// table KEY, as `keepSelection` maps one across catalogs, so a later catalog with more or fewer tables reads it the same
// way; `tables: null` means every table, so a table the file gains later is drawn too.
export type SavedStyleGuide = { readonly tables: readonly string[] | null; readonly view: string | null; readonly opt: PageOptions;
  /** #4762 (owner decision, 2026-12-02): Update file's style-guide queue, by table key: the tables Docs' add action queued
   *  (`addedWith`). Never written by a settings change, only by the add, and emptied of each table a run draws. */
  readonly added: readonly string[];
  /** #5410: the file's choice, and the tables Chosen keeps, by key. Absent in a record from before the choice, which
   *  `guidesChoiceOf` reads from what the file holds. */
  readonly choice?: GuidesChoice; readonly list?: readonly string[] };
/** #5410 (owner decisions 2026-12-04 and 2026-12-22): None draws no table; All, every table, one added later included;
 *  Chosen, the tables added in Docs. */
export type GuidesChoice = 'none' | 'all' | 'chosen';
export const GUIDES_CHOICES: readonly GuidesChoice[] = ['none', 'all', 'chosen'];

/** The record for a selection, a collection view and the options. */
export const savedOf = (cat: StyleGuideCatalog, sel: ReadonlySet<number>, view: string | null, opt: PageOptions, was: Pick<SavedStyleGuide, 'added' | 'choice' | 'list'> | null = null): SavedStyleGuide => {
  const all = cat.tables.length > 0 && cat.tables.every((_, i) => sel.has(i));
  return { tables: all ? null : [...sel].sort((a, b) => a - b).map((i) => cat.tables[i]?.key).filter((k): k is string => !!k), view, opt: { ...opt }, added: [...(was?.added ?? [])],
    ...(was?.choice ? { choice: was.choice, list: [...(was.list ?? [])] } : {}) };
};

const OPTION_VALUES: { readonly [K in keyof PageOptions]: readonly PageOptions[K][] } = {
  header: ['dark', 'light'], aliases: [true, false], description: [true, false], nameCell: [true, false], rem: [true, false],
  valueFormat: ['hex', 'rgba', 'hsl', 'hsb'], colorSample: ['auto', 'default', 'text', 'border', 'icon', 'transparency'],
  dimensionDisplay: ['filled', 'line'], fontSample: ['auto', 'generic', 'family', 'size', 'weight', 'letterSpacing', 'lineHeight'],
  paragraphSpacing: [true, false], textDecoration: [true, false], tokenNames: ['full', 'short'],
};

/** #5817: what a save sends: the fields of `next` that differ from the record as this panel last knew it, and of the options only
 *  the ones that do. The file keeps its own for the rest, which this panel may hold old. All of `next` with no record yet. */
export const changedOf = (was: SavedStyleGuide | null, next: SavedStyleGuide): Record<string, unknown> => {
  if (!was) return { ...next };
  const diff = (a: object, b: object): Record<string, unknown> => Object.fromEntries(Object.entries(b).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify((a as Record<string, unknown>)[k])));
  const out = diff(was, next);
  return out.opt ? { ...out, opt: diff(was.opt, next.opt) } : out;
};
/** #5948: what an add sends: what changed, and the choice, the queue and the list whole, since the file may hold others than this
 *  panel knew. `over` is the queue and the list it did know: the file lays the add over its own by them (`doc-settings.ts`). */
export const addOf = (was: SavedStyleGuide | null, next: SavedStyleGuide): { readonly sent: Record<string, unknown>; readonly over: { readonly added: readonly string[]; readonly list: readonly string[] } } =>
  ({ sent: { ...changedOf(was, next), choice: next.choice, added: next.added, list: next.list }, over: { added: was?.added ?? [], list: was?.list ?? [] } });
const keysOf = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((t): t is string => typeof t === 'string'))] : []);
/** A stored record read back: each field that holds an allowed value, the default for every other. Never throws: the
 *  record is file data any plugin can write. `null` for no record (nothing saved yet). */
export const readSaved = (v: unknown): SavedStyleGuide | null => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const raw = (o.opt && typeof o.opt === 'object' ? o.opt : {}) as Record<string, unknown>;
  const opt = { ...DEFAULT_OPTIONS } as Record<string, unknown>;
  for (const k of Object.keys(OPTION_VALUES) as (keyof PageOptions)[]) if ((OPTION_VALUES[k] as readonly unknown[]).includes(raw[k])) opt[k] = raw[k];
  return {
    tables: Array.isArray(o.tables) ? o.tables.filter((t): t is string => typeof t === 'string') : null,
    view: typeof o.view === 'string' && o.view ? o.view : null,
    opt: opt as PageOptions,
    added: keysOf(o.added),
    ...(GUIDES_CHOICES.includes(o.choice as GuidesChoice) ? { choice: o.choice as GuidesChoice, list: keysOf(o.list) } : {}),
  };
};

/** The selection a record names in `cat`: every table for `tables: null` (or no record), else the tables whose key it
 *  lists, in catalog order. */
export const selectionOf = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): Set<number> =>
  new Set(cat.tables.flatMap((t, i) => (!rec || rec.tables === null || rec.tables.includes(t.key) ? [i] : [])));

/** WHAT YOU SEE IS DRAWN (#4480, owner decision Q1 A, 2026-11-23): the tables a selection draws under a collection view.
 *  With one collection in view (`view`, a collection id the catalog holds), only the selected tables in that collection;
 *  with every collection in view, or a view the catalog no longer holds, the whole selection. Tables selected in another
 *  collection stay in the selection, so choosing Every collection again brings them back, but they are not drawn. The
 *  page's summary and Draw and Update file's step all count and draw through this. */
export const drawnOf = (cat: StyleGuideCatalog, sel: ReadonlySet<number>, view: string | null): Set<number> => {
  const col = view === null ? undefined : cat.collections.find((c) => c.id === view);
  if (!col) return new Set(sel);
  const own = new Set(col.items.flatMap((it) => (it.table >= 0 ? [it.table] : [])));
  return new Set([...sel].filter((t) => own.has(t)));
};

// ── #4762 (owner decisions, 2026-12-02): STYLE GUIDES IN UPDATE FILE, AS COMPONENTS ──────────────────────────────────
// Components' model: Docs › Style guides' add action queues the tables it shows selected (`addedWith`), as Components'
// boxes queue sets. Update file lists the queued tables, drawn or not (`guidesQueuedOf`, Components' To add), and each
// table the file holds that a run would redraw, a theme or variable change having made it stale (`guidesDueOf`,
// Components' Due), and ticks the row while it lists any. A saved setting alone queues nothing, so a first run with
// nothing added offers nothing. The step draws exactly those tables (`guidesRunOf`) with Docs' saved options, and each
// table it draws leaves the queue (`addedAfter`). Since #5410 the queue says "draw these again" and the file's choice
// (None, All, Chosen) says which tables it keeps, so the step also draws a kept table the file lacks (`guidesMissingOf`).
// Owner decisions on the re-review (2026-12-02): THE ADD MEANS "DRAW THESE" (finding 1 a): a queued table runs whether
// the file holds it or not, so an option changed in Docs reaches tables already drawn once they are added again, and no
// queued key outlives the run that draws it. THE ADD REPLACES THE QUEUE (finding 2 a): it queues exactly the tables the
// page shows selected, so a second add with fewer tables narrows it.

/** The queue after Docs' add action: exactly each table the page draws now (`drawnOf`: the selection in the collection
 *  in view), by key, in catalog order. It replaces what the queue held (finding 2 a). */
export const addedWith = (cat: StyleGuideCatalog, sel: ReadonlySet<number>, view: string | null): string[] =>
  [...drawnOf(cat, sel, view)].sort((a, b) => a - b).map((i) => cat.tables[i]?.key).filter((k): k is string => !!k);

/** #5410: the file's choice, with the tables Chosen keeps. A record from before the choice (or none) reads as Chosen over
 *  the tables the file holds or has queued, so it keeps what it had and gains none; with neither, None. */
export const guidesChoiceOf = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): { readonly choice: GuidesChoice; readonly list: readonly string[] } => {
  if (rec?.choice) return { choice: rec.choice, list: rec.list ?? [] };
  const list = cat.tables.flatMap((t) => (t.drawn || rec?.added.includes(t.key) ? [t.key] : []));
  return { choice: list.length ? 'chosen' : 'none', list };
};
/** The record with another choice. The list outlives All and None, so going back to Chosen finds it; Chosen with none kept
 *  starts from the tables the file holds. None empties the queue. */
export const withChoice = (cat: StyleGuideCatalog, rec: SavedStyleGuide, choice: GuidesChoice): SavedStyleGuide => {
  const was = guidesChoiceOf(cat, rec).list;
  return { ...rec, choice, added: choice === 'none' ? [] : rec.added, list: was.length || choice !== 'chosen' ? was : cat.tables.flatMap((t) => (t.drawn ? [t.key] : [])) };
};
/** The record after Docs' add (the page's, and an agent's). Under All it queues every table again. Else the choice is
 *  Chosen: the tables in view that are selected are kept and queued, those in view that are not leave the list, and the
 *  list's tables in other collections stay. From None the list starts again, so nothing unticked comes back with it. */
export const withAdded = (cat: StyleGuideCatalog, rec: SavedStyleGuide, sel: ReadonlySet<number>, view: string | null): SavedStyleGuide => {
  const was = guidesChoiceOf(cat, rec);
  const every = new Set(cat.tables.map((_, i) => i));
  if (was.choice === 'all') return { ...rec, ...was, added: addedWith(cat, every, null) };
  const added = addedWith(cat, sel, view), seen = addedWith(cat, every, view);
  return { ...rec, choice: 'chosen', added, list: [...(was.choice === 'chosen' ? was.list.filter((k) => !seen.includes(k)) : []), ...added] };
};

/** #4864: which notice a save shows: `new` when it gives Update file a table to draw that it did not have, `again` when an
 *  add queues what is queued already, none for any other change. */
export const addKindOf = (cat: StyleGuideCatalog, was: SavedStyleGuide | null, next: SavedStyleGuide, add: boolean): 'new' | 'again' | undefined => {
  const had = guidesRunOf(cat, was), queued = was?.added ?? [];
  if (add) return queued.length === next.added.length && next.added.every((k) => queued.includes(k)) ? 'again' : 'new';
  return next.choice !== was?.choice && [...guidesRunOf(cat, next)].some((i) => !had.has(i)) ? 'new' : undefined;
};

/** The queued tables Update file lists: each the queue names that the catalog lists, whether the file holds it or not
 *  (finding 1 a: the add means "draw these", with Docs' settings as they are at the run). */
export const guidesQueuedOf = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): Set<number> =>
  new Set(cat.tables.flatMap((t, i) => (rec?.added.includes(t.key) ? [i] : [])));

/** The due tables: each the file holds that a run would redraw (`drawn: 'changed'`, the host's `diffRows` over the rows the
 *  table last wrote), queued or not, as a set the file holds is Due whatever Components holds. */
export const guidesDueOf = (cat: StyleGuideCatalog): Set<number> =>
  new Set(cat.tables.flatMap((t, i) => (t.drawn === 'changed' ? [i] : [])));

/** #5410, #5413: the kept tables the file does not hold: every one under All, a table added later included, and the
 *  list's under Chosen. So a table deleted by hand is drawn again, as a set or a usage panel is. */
export const guidesMissingOf = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): Set<number> => {
  const { choice, list } = guidesChoiceOf(cat, rec);
  return new Set(cat.tables.flatMap((t, i) => (!t.drawn && (choice === 'all' || (choice === 'chosen' && list.includes(t.key))) ? [i] : [])));
};

/** What Update file's Style guides step draws, and its row counts: the queued tables, the kept ones the file lacks and the
 *  due ones, in catalog order. Empty under None, and on a first run with nothing added, so the row is not listed. */
export const guidesRunOf = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): Set<number> =>
  new Set(guidesChoiceOf(cat, rec).choice === 'none' ? [] : [...guidesQueuedOf(cat, rec), ...guidesMissingOf(cat, rec), ...guidesDueOf(cat)].sort((a, b) => a - b));

/** What the step posts: those tables, with Docs' saved options (the defaults with nothing saved). */
export const guidesDrawOptions = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): StyleGuideOptions =>
  drawOptions(cat, guidesRunOf(cat, rec), rec?.opt ?? DEFAULT_OPTIONS);

/** The queue once a run that drew `drawn` (table keys) finished: each table it drew leaves the queue, as a set Components
 *  queued leaves the queue once built. */
export const addedAfter = (rec: SavedStyleGuide, drawn: readonly string[]): string[] => rec.added.filter((k) => !drawn.includes(k));

/** The record to keep once a run ended (`drawn`, what its Style guides step drew, empty with none), or null when it holds
 *  that already. #5413: a record from before the choice gets it here, read from the catalog as the run found it, so a table
 *  deleted from then on is known to be missing. A file with no style guide is left with no choice. */
export const recordAfter = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null, drawn: readonly string[]): SavedStyleGuide | null => {
  const was = rec ?? readSaved({})!, now = guidesChoiceOf(cat, rec), added = addedAfter(was, drawn);
  return (was.choice || now.choice === 'none') && added.length === was.added.length ? null : { ...was, ...now, added };
};
