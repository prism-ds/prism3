/**
 * WHAT EACH ROW OF DOCS SAYS (#4882, build brief PR 3; Q-DX1 A, owner decision 2026-12-23): Docs is one page with a row for
 * each output, and a row's state line says what of it is in the file. This turns the host's answer (`docs-state`,
 * `apps/plugin/src/docs-state.ts`) into those lines, in the design's words.
 *
 * WHAT IS COUNTED. Usage and specs count components, the unit people pick. The style guides count sheets: the host answers by
 * table, and a sheet holds several, so a sheet is out of date when any part of it is, or when part of it is missing, and is to
 * draw only when none of it is there.
 *
 * Pure: no DOM. Every string is DRAFT until the owner has read it on the built page.
 */
import { STYLE_GUIDE_GROUPS } from '@prism3/engine';
import { guidesChoiceOf, withChoice, type GuidesChoice, type SavedStyleGuide } from './style-guides';
import type { StyleGuideCatalog } from '../../../plugin/src/messages';
import { withPicked, type OutputChoice } from '../../../plugin/src/output-choice';
import type { DocsOutput, DocsRow, DocsState, DocsWhy } from '../../../plugin/src/messages';

export const DOCS_ROW_COPY = {
  name: { guides: 'Style guides', usage: 'Usage', specs: 'Specs', cover: 'Cover' } as Record<DocsOutput, string>,
  notDrawn: 'Not drawn',
  upToDate: (what: string): string => `${what} up to date`,
  toDraw: (what: string): string => `${what} to draw`,
  stale: (what: string, why: string): string => `${what} out of date: ${why}`,
  coverStale: (why: string): string => `Out of date: ${why}`,
  /** Under None, what is drawn stays: nothing keeps it up to date, so it is not called so. */
  drawn: (what: string): string => `${what} drawn`,
  noneKeeps: 'None keeps what is drawn until you remove it in Updates › Clean up.',
  /** #4882, DRAFT: a cover under None that Clean up leaves. */
  stays: 'Edited by hand, so Clean up leaves it.',
  /** Built before Prism3 kept a record, as Updates says of a component it can't judge yet. */
  unknown: (what: string): string => `${what} not checked yet. Check them in Updates.`,
  off: (what: string, n: number): string => `${what} left as ${n === 1 ? 'it is' : 'they are'}: updates are off`,
  failed: (what: string, n: number, why: string): string => `Couldn’t draw ${what}: ${why}${n > 1 ? ', and more' : ''}`,
  /** #4882 (Q-DX7 A), DRAFT: after a failure, what stayed; and a row the last run didn't get to. */
  stayed: (n: number): string => `The ${n === 1 ? 'one drawn stays' : `${n} drawn stay`}.`,
  notRunPerson: 'Not run: you stopped the last run.',
  notRunAfter: (row: string): string => `Not run: the last run stopped at ${row}.`,
  retry: 'Try again',
  retryName: (row: string): string => `Try again: ${row}`,
  lastRun: (drawn: number, failed: number, notRun: number): string => `Last run: ${drawn} drawn, ${failed} failed, ${notRun} not run.`,
  stopped: (row: string, drawn: number, failed: number, notRun: number): string => `Stopped at ${row}: ${drawn} drawn, ${failed} failed, ${notRun} not run.`,
  failedRun: (why: string): string => `The last run ended before it drew any: ${why}`,
  why: {
    values: 'token values changed', tokens: 'tokens were added or removed', names: 'a token was renamed', look: 'Prism3 draws them differently now',
    options: 'an option changed', words: 'their text changed', type: 'text sizes changed', moved: 'a component was moved',
    component: 'the component or the brand’s settings changed', version: 'it shows an earlier Prism3 version', name: 'it shows an earlier brand name',
    theme: 'the theme arrived after it', retry: 'the last draw failed',
  } as Record<DocsWhy, string>,
  /** #4882 (Q-DX5 A), DRAFT: one component's usage or specs, in the strip for the selected one. */
  one: {
    notDrawn: 'not drawn', toDraw: 'to draw', upToDate: 'up to date', drawn: 'drawn', unknown: 'not checked yet', off: 'left alone: updates are off',
    stale: (why: string): string => `out of date: ${why}`, failed: (why: string): string => `couldn’t be drawn: ${why}`,
  },
} as const;

/** The foot (build brief PR 4): what its one button, Update file, draws, or why it draws nothing. */
export const DOCS_FOOT_COPY = {
  go: 'Update file',
  reading: 'Reading this file…',
  due: (names: readonly string[], stale: boolean): string => `${names.length} to ${stale ? 'update' : 'draw'}: ${names.join(', ')}. Saves a version first.`,
  current: 'Docs are up to date.',
  none: 'Nothing is chosen yet.',
  notSetUp: 'Opens Updates, which sets this file up first.',
  nothing: 'Nothing to draw.',
  busy: 'Another run is writing to this file.',
  waits: (n: number): string => `Usage for ${n} component${n === 1 ? '' : 's'} waits: the component${n === 1 ? ' is' : 's are'} out of date too. Update ${n === 1 ? 'it' : 'them'} in Updates.`,
  theme: 'Your theme changes aren’t in this file yet, so sheets are drawn from the theme it has. Apply them in Updates.',
} as const;

/** #4882 (build brief PR 9): people's own work on a row's drawings, counted by drawing, and the way to each. DRAFT for the owner. */
export const DOCS_EDIT_COPY = {
  edited: (n: number): string => `${n} edited by hand`,
  written: (n: number): string => `${n} with notes written in`,
  writtenStays: ' A redraw never touches them.',
  earlier: (n: number): string => `${n} edited by hand, kept in Earlier docs`,
  unsure: (n: number): string => `${n} drawn by an earlier version, so Prism3 can’t tell whether anybody edited ${n === 1 ? 'it' : 'them'}`,
  cover: 'Edited by hand',
  show: 'Show on canvas',
  showName: (name: string): string => `Show on canvas: ${name}`,
  list: 'Show list',
  hide: 'Hide list',
  listName: (row: string, text: string): string => `List for ${row}: ${text}`,
  gone: 'No longer in this file',
} as const;

/** One line of a row: `due` asks for a run, `bad` says one failed, `none` is only information. `retry`: the line offers
 *  Try again, the foot's own Update file. */
export type DocsLine = { readonly tone: 'ok' | 'due' | 'bad' | 'none'; readonly text: string; readonly retry?: true };

/** #4882 (Q-DX7 A): how Docs' last Update file went, when it ended short: the row it ended at, its rows drawn, failed and not
 *  run, why each failed row did (the run's own words, for a failure the host keeps no item of), and the rows it never ran. */
export type DocsLast = { readonly by: 'person' | 'failure'; readonly at: DocsOutput; readonly drawn: number; readonly failed: number; readonly notRun: number;
  readonly why: Readonly<Partial<Record<DocsOutput, string>>>; readonly skipped: readonly DocsOutput[];
  /** The rows it was to draw and didn't; `through`: it went on past every one, so it stopped at none (#6801). */
  readonly missed: readonly DocsOutput[]; readonly through?: true;
  /** #6865: a row that was drawn, with what the run said it left short. No failure: the run went on. */
  readonly noted?: Readonly<Partial<Record<DocsOutput, string>>> };
/** What a row still owes a run; a usage sheet that waits for its component is Updates' to draw. */
const owedOf = (r: DocsRow): number => r.toDraw.length + r.stale.filter((s) => !r.waits?.includes(s.id)).length;

/** Each table's sheet, by table key: its group, or itself when it stands alone. */
export type SheetOf = (table: string) => string;
export const sheetsBy = (tables: readonly { readonly key: string; readonly group?: string }[]): SheetOf => {
  const at = new Map(tables.map((t) => [t.key, t.group ?? t.key]));
  return (k) => at.get(k) ?? k;
};

/** One thing Chosen picks: a sheet or a component, by the name people read. */
export type DocsItem = { readonly id: string; readonly name: string };
/** The sheets a file's tokens make, in the order they are drawn, each by its title; two of one title are told apart by page. */
export const sheetItems = (cat: StyleGuideCatalog): DocsItem[] => {
  const of = new Map<string, { title: string; page: string }>();
  for (const t of cat.tables) if (!of.has(t.group ?? t.key)) of.set(t.group ?? t.key, { title: STYLE_GUIDE_GROUPS.find((g) => g.id === t.group)?.title ?? t.title, page: t.page });
  const twice = (title: string): boolean => [...of.values()].filter((x) => x.title === title).length > 1;
  return [...of].map(([id, x]) => ({ id, name: twice(x.title) ? `${x.title} (${x.page})` : x.title }));
};
/** The style guides' choice as sheets: Chosen's list holds a sheet while it holds any table of it. */
export const sheetChoice = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): OutputChoice => {
  const c = guidesChoiceOf(cat, rec), of = sheetsBy(cat.tables);
  return { choice: c.choice, list: [...new Set(c.list.filter((k) => cat.tables.some((t) => t.key === k)).map(of))] };
};
/** The record after another choice, or after a sheet is picked or unpicked: its tables join or leave the list together. A
 *  table left out leaves the queue too, so nothing unpicked is drawn. */
export const withSheetChoice = (cat: StyleGuideCatalog, rec: SavedStyleGuide, choice: GuidesChoice): SavedStyleGuide => withChoice(cat, rec, choice);
export const withSheetPicked = (cat: StyleGuideCatalog, rec: SavedStyleGuide, sheet: string, on: boolean): SavedStyleGuide => {
  const of = sheetsBy(cat.tables), next = withPicked(guidesChoiceOf(cat, rec), cat.tables.map((t) => t.key).filter((k) => of(k) === sheet), on, cat.tables.map((t) => t.key));
  return { ...rec, choice: next.choice, list: next.list, added: next.choice === 'none' ? [] : rec.added.filter((k) => next.choice === 'all' || next.list.includes(k)) };
};
/** The record after an option changes. Every table the file keeps and holds is drawn again with it (`added`), so an option
 *  reaches the sheets already drawn with no second press. */
export const withOption = (cat: StyleGuideCatalog, rec: SavedStyleGuide, opt: SavedStyleGuide['opt']): SavedStyleGuide => {
  const drawn = guidesChoiceOf(cat, rec).choice === 'none' ? [] : cat.tables.filter((t) => t.drawn).map((t) => t.key);
  return { ...rec, opt, added: [...new Set([...rec.added, ...drawn])] };
};

/** The style guides' row, counted in sheets. */
export const bySheet = (r: DocsRow, of: SheetOf): DocsRow => {
  const uniq = (ids: readonly string[]): string[] => [...new Set(ids.map(of))];
  const drawn = uniq(r.drawn), missing = uniq(r.toDraw), stale = new Map<string, Set<DocsWhy>>();
  for (const s of r.stale) { const at = of(s.id); if (!stale.has(at)) stale.set(at, new Set()); for (const w of s.why) stale.get(at)!.add(w); }
  // A sheet with a part missing beside parts it holds: a token group arrived, or somebody deleted it.
  for (const id of missing) if (drawn.includes(id) || stale.has(id)) { if (!stale.has(id)) stale.set(id, new Set()); stale.get(id)!.add('tokens'); }
  const failed = new Map<string, { id?: string; reason: string }>();
  for (const f of r.failed ?? []) { const id = f.id === undefined ? undefined : of(f.id); if (!failed.has(id ?? '')) failed.set(id ?? '', id === undefined ? { reason: f.reason } : { id, reason: f.reason }); }
  return { ...r, drawn: drawn.filter((id) => !stale.has(id)), toDraw: missing.filter((id) => !stale.has(id)), stale: [...stale].map(([id, why]) => ({ id, why: [...why] })), ...(r.failed ? { failed: [...failed.values()] } : {}) };
};

const count = (o: DocsOutput, n: number): string => (o === 'cover' ? DOCS_ROW_COPY.name.cover : `${n} ${o === 'guides' ? 'sheet' : 'component'}${n === 1 ? '' : 's'}`);
/** The reasons of a group of stale items, the commonest first; past two, the first two. */
const whyOf = (stale: DocsRow['stale']): string => {
  const n = new Map<DocsWhy, number>();
  for (const s of stale) for (const w of s.why) n.set(w, (n.get(w) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => DOCS_ROW_COPY.why[w]).join(', and ');
};

/** #4882 (Q-DX5 A): how component `id`'s usage and specs stand, in a sentence each. */
export const docsOf = (s: DocsState, id: string): string => (['usage', 'specs'] as const).map((o) => {
  const c = DOCS_ROW_COPY.one, r = s[o], failed = r.failed?.find((f) => f.id === id), stale = r.stale.find((x) => x.id === id);
  const said = failed ? c.failed(failed.reason) : stale ? c.stale(whyOf([stale])) : r.toDraw.includes(id) ? c.toDraw : r.drawn.includes(id) ? (r.choice === 'none' ? c.drawn : c.upToDate)
    : r.unknown?.includes(id) ? c.unknown : r.off?.includes(id) ? c.off : c.notDrawn;
  return `${DOCS_ROW_COPY.name[o]} ${said.replace(/[.]$/, '')}.`;
}).join(' ');

/** A row's lines, in the order they matter: what failed, what is due, then what stands. `r` is already in sheets for the style guides. */
export const docsLines = (o: DocsOutput, r: DocsRow, last: DocsLast | null = null): DocsLine[] => {
  const c = DOCS_ROW_COPY, out: DocsLine[] = [], failed = (r.failed ?? []).filter((f) => f.id !== undefined), run = (r.failed ?? []).find((f) => f.id === undefined);
  const said = new Set(failed.map((f) => f.id));
  const stays = r.drawn.length && o !== 'cover' ? ` ${c.stayed(r.drawn.length)}` : '';
  const sentence = (s: string): string => (/[.!?]$/u.test(s) ? s : `${s}.`);
  // The approved design's count: how many of the row's it couldn't draw, when some are drawn.
  const of = (n: number): string => (o === 'cover' ? 'the cover' : r.drawn.length ? `${n} of ${count(o, n + r.drawn.length)}` : count(o, n));
  if (failed.length) out.push({ tone: 'bad', retry: true, text: `${sentence(c.failed(of(failed.length), new Set(failed.map((f) => f.reason)).size, failed[0].reason))}${stays}` });
  if (run) out.push({ tone: 'bad', retry: true, text: `${sentence(c.failedRun(run.reason))}${stays}` });
  // A step of the last run that failed with nothing the host kept: the run's own words. And a row it never got to.
  const owed = owedOf(r);
  const whole = !!run || (owed > 0 && !failed.length && !!last?.why[o]);
  if (owed && !failed.length && !run && last?.why[o]) out.push({ tone: 'bad', retry: true, text: `${sentence(c.failed(of(owed), 1, last.why[o]!))}${stays}` });
  if (owed && last?.skipped.includes(o)) out.push({ tone: 'none', retry: true, text: last.by === 'person' ? c.notRunPerson : c.notRunAfter(c.name[last.at]) });
  // An item that failed is said once, with its reason, not again as due.
  // A row that failed whole says so once: what it owes is what it couldn't draw.
  const stale = whole ? [] : r.stale.filter((s) => !said.has(s.id)), toDraw = whole ? [] : r.toDraw.filter((id) => !said.has(id));
  if (stale.length) out.push({ tone: 'due', text: o === 'cover' ? c.coverStale(whyOf(stale)) : c.stale(count(o, stale.length), whyOf(stale)) });
  if (toDraw.length) out.push({ tone: 'due', text: c.toDraw(count(o, toDraw.length)) });
  if (r.drawn.length) out.push(r.choice === 'none' ? { tone: 'none', text: c.drawn(count(o, r.drawn.length)) } : { tone: 'ok', text: c.upToDate(count(o, r.drawn.length)) });
  if (r.drawn.length && last?.noted?.[o]) out.push({ tone: 'none', text: sentence(last.noted[o]!) });
  if (r.unknown?.length) out.push({ tone: 'none', text: c.unknown(count(o, r.unknown.length)) });
  if (r.off?.length) out.push({ tone: 'none', text: c.off(count(o, r.off.length), r.off.length) });
  // Said beside its Show on canvas instead, once the cover's edits are read (`docsEdits`).
  if (r.choice === 'none' && r.drawn.length && !(r.stays && r.edited?.length)) out.push({ tone: 'none', text: r.stays ? c.stays : c.noneKeeps });
  return out.length ? out : [{ tone: 'none', text: c.notDrawn }];
};

/** #4882 (build brief PR 9): what a row holds of people's own, said apart by what becomes of it, each with the drawings to go to. */
export type DocsEdits = { readonly key: 'edited' | 'written' | 'earlier' | 'unsure'; readonly text: string; readonly items: readonly { readonly layer: string; readonly name: string }[] };
export const docsEdits = (o: DocsOutput, r: DocsRow): DocsEdits[] => {
  const c = DOCS_EDIT_COPY, all = r.edited ?? [];
  const group = (key: DocsEdits['key'], text: (n: number) => string): DocsEdits[] => {
    // One set aside that somebody moved out of Earlier docs is not said to be there.
    const items = all.filter((e) => (e.unsure ? 'unsure' : e.written ? 'written' : e.aside && !e.elsewhere ? 'earlier' : 'edited') === key).map(({ layer, name }) => ({ layer, name }));
    if (!items.length) return [];
    // One is named on the line itself.
    const said = o === 'cover' ? (r.stays ? DOCS_ROW_COPY.stays : c.cover) : `${text(items.length)}${items.length === 1 ? `: ${items[0].name}` : ''}`;
    return [{ key, text: key === 'written' ? `${said}.${c.writtenStays}` : said, items }];
  };
  return [...group('edited', c.edited), ...group('written', c.written), ...group('earlier', c.earlier), ...group('unsure', c.unsure)];
};

/** The components whose usage sheet is behind and whose component is not, which Docs' Update file updates (`DocsRow.waits`). */
export const usageSheetsOf = (r: DocsRow | undefined): string[] => (r ? r.stale.map((s) => s.id).filter((id) => !r.waits?.includes(id)) : []);

/** The foot from the rows: which outputs Update file would draw, in the page's order, and the line beside it. Null: still reading. */
export type DocsFoot = { readonly runs: readonly DocsOutput[]; readonly text: string; readonly waits: string | null; /** A file not set up: the button opens Updates, whose run sets it up. */ readonly opens?: true };
export const docsFoot = (s: DocsState | null, setUp = true, last: DocsLast | null = null): DocsFoot => {
  const c = DOCS_FOOT_COPY;
  if (!setUp) return { runs: [], text: c.notSetUp, waits: null, opens: true };
  if (!s) return { runs: [], text: c.reading, waits: null };
  const order = ['guides', 'usage', 'specs', 'cover'] as const, n = s.usage.waits?.length ?? 0;
  const owed = (o: DocsOutput): number => s[o].toDraw.length + s[o].stale.length - (o === 'usage' ? n : 0);
  const runs = order.filter((o) => owed(o) > 0);
  const quiet = order.every((o) => (s[o].choice ?? 'none') === 'none') ? c.none : n || order.some((o) => s[o].unknown?.length) ? c.nothing : c.current;
  const stale = s.guides.stale.length + s.specs.stale.length + s.cover.stale.length + usageSheetsOf(s.usage).length > 0;
  // #4882 (Q-DX7 A): while a row the last run failed or never ran is still owed, the foot says how that run went.
  const short = !!last && runs.some((o) => last.skipped.includes(o) || last.missed.includes(o));
  const due = c.due(runs.map((o) => DOCS_ROW_COPY.name[o]), stale);
  return { runs, text: short ? last!.through ? DOCS_ROW_COPY.lastRun(last!.drawn, last!.failed, last!.notRun) : DOCS_ROW_COPY.stopped(DOCS_ROW_COPY.name[last!.at], last!.drawn, last!.failed, last!.notRun) : runs.length ? due : quiet, waits: n ? c.waits(n) : null };
};

/**
 * WHETHER DOCS OFFERS THE RECOMMENDED DOCS (#4882, PR 5; Q-DX3 A): only in a file with no docs and no choices, which is every
 * row at None and nothing of any row drawn. A file with one row chosen, or a sheet drawn under None, keeps what it has and is
 * offered nothing. Both are read: the record, which a press changes at once, and the host's state, which alone knows what is
 * drawn. Nothing is offered until both have answered. `guides`: null until the file's tables are read.
 */
export const offersRecommended = (s: DocsState | null, rec: { readonly cover: boolean | null; readonly usage: OutputChoice; readonly specs?: OutputChoice }, guides: GuidesChoice | null): boolean =>
  !!s && guides === 'none' && rec.cover !== true && rec.usage.choice === 'none' && (rec.specs?.choice ?? 'none') === 'none' &&
  (['guides', 'usage', 'specs', 'cover'] as const).every((o) => !s[o].drawn.length && !s[o].toDraw.length && !s[o].stale.length);

/** #6801: what Docs' Update file is about to draw, row by row, for the list it shows while it reads the file. */
export const docsDue = (s: DocsState | null): { readonly output: DocsOutput; readonly what: string }[] =>
  (s ? (['guides', 'usage', 'specs', 'cover'] as const).flatMap((o) => { const n = owedOf(s[o]); return n ? [{ output: o, what: o === 'cover' ? '' : count(o, n) }] : []; }) : []);
