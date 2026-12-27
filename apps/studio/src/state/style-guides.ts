/**
 * The style guides' model for Docs' row, Update file's step and an agent (UI redesign S11.2; #4882): which tables the file
 * keeps, the options they are drawn with, and what a run draws. DOM-free, so `test-style-guides.ts` asserts it in Node.
 * Adding tables by typed title was removed (#5404, owner decision 2026-12-14), and the tree that picked them by collection
 * with Docs as one page (#4882): people pick sheets (`docs-page.ts`), and an agent still names tables.
 *
 * H4–H9: the options and their defaults. REM is off (H6) and the Name cell off (H9).
 */
import type { StyleGuideCatalog, StyleGuideKind, StyleGuideOptions } from '../../../plugin/src/messages';

/** A row's box: checked, mixed (part of it is on), or empty. */
export type BoxState = 'on' | 'mixed' | 'off';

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
