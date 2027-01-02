/**
 * THE OVERVIEW SHEET (#4488, PR 8 of its brief, Q4488.1 C): the brand at a glance, in front of the other sheets, as the
 * drawing approved on #4488 (comment 7970217852) has it: components in use, the palettes, the main type, space, corners,
 * shadows and how long movement lasts, with no variable names or contrast figures.
 *
 * NOTHING HERE IS A VALUE OF ITS OWN. Each section's rows are borrowed from the tables the other sheets are drawn from
 * (`overviewTables`), so what it shows is bound to the file's variables and styles or read from them, and a changed brand
 * makes its sections due as any other. A section is left out where the file has nothing for it.
 *
 * IT IS A TABLE LIKE ANY OTHER to a run: chosen or left out, stopped, redrawn and kept by the same code (`style-guide.ts`,
 * `style-guide-sheet.ts`). Only its shapes and its width are its own.
 *
 * DRAFT: the "Type", "Space" and "Depth" section lines, which an executor-revision follow-up rewords.
 */
import type { SgCatalog, SgRow, SgTable, SgVariable } from './style-guide';

/** The sheet's group, and the pseudo-collection its tables' keys name. */
export const OVERVIEW_GROUP = 'overview';
export const OVERVIEW_ID = 'overview-sheet';

export type OverviewPart = 'use' | 'palette' | 'type' | 'space' | 'shape' | 'depth' | 'motion';
/** The longest a motion bar is drawn: the longest duration, the others in proportion. */
export const BAR_W = 1200;
/** The height of a palette's ramp, and of a brand color's. */
export const RAMP = { plain: 80, brand: 160 } as const;

const tail = (name: string, end: string): boolean => name === end || name.endsWith(`/${end}`);
const isDesktop = (r: SgRow): boolean => r.cells.some((c) => !c.script);
/** A text style's size where it is read first. */
const sizeOf = (r: SgRow): number => r.cells.find((c) => !c.script)?.num ?? 0;

/** The three voices the Type section shows: the largest display no larger than 112 (or the smallest there is), the largest
 *  title, and the large body. */
const voices = (rows: readonly SgRow[]): { name: string; row: SgRow }[] => {
  const group = (g: string): SgRow[] => rows.filter((r) => r.token.split('/')[0] === g && isDesktop(r)).sort((a, b) => sizeOf(b) - sizeOf(a));
  const display = group('display'), title = group('title'), body = group('body');
  const picked: [string, SgRow | undefined][] = [
    ['Display', display.find((r) => sizeOf(r) <= 112) ?? display[display.length - 1]],
    ['Title', title.find((r) => r.token.startsWith('title/xl/')) ?? title[0]],
    ['Body', body.find((r) => r.token === 'body/lg/default') ?? body[0]],
  ];
  return picked.flatMap(([name, row]) => (row ? [{ name, row }] : []));
};

/** The variables the In use card is painted with, by the end of their names. */
const CARD_ROLES = ['color/foreground/raised', 'color/text/primary', 'color/text/secondary', 'color/border/secondary',
  'color/inverse/background/secondary', 'color/inverse/text/primary', 'color/inverse/text/secondary'] as const;

/**
 * The Overview's tables, from the file's other tables. `seconds`: a duration variable's value, its aliases followed.
 */
export const overviewTables = (tables: readonly SgTable[], catalog: SgCatalog, page: string, seconds: (v: SgVariable) => number | null): SgTable[] => {
  const semantic = tables.filter((t) => t.kind === 'semantic' && !t.columns);
  const colorRows = semantic.filter((t) => t.type === 'color').flatMap((t) => t.rows.map((row): SgRow => ({ ...row, collectionId: row.collectionId ?? t.collectionId })));
  const role = (end: string): SgRow | undefined => colorRows.find((r) => tail(r.name, end));
  const rowsOf = (type: string, pick: (r: SgRow, t: SgTable) => boolean): SgRow[] => semantic.filter((t) => t.type === type)
    .flatMap((t) => t.rows.filter((r) => pick(r, t)).map((r): SgRow => ({ ...r, collectionId: r.collectionId ?? t.collectionId })));
  const styles = semantic.find((t) => t.type === 'typography');
  // The radius scale itself: the control radii are other names for steps of it.
  const radius = rowsOf('dimension', (r, t) => r.specimen?.kind === 'radius' && /(^|\/)radius$/.test(t.key.split('|')[2]));
  const shadows = rowsOf('shadow', (r) => /^(shadow\/)?[^/]+$/.test(r.token) && r.specimen?.kind === 'effect' && /(^|\/)shadow\//.test(r.name));
  const out: SgTable[] = [];
  // The roles the card is painted with are what makes a file's variables a brand to show: without them there is no sheet.
  if (!role('color/foreground/raised') || !role('color/text/primary')) return out;
  const add = (part: OverviewPart, title: string, rows: SgRow[], modes: SgTable['modes'] = [{ modeId: '', name: '' }]): void => {
    if (rows.length) out.push({ key: `overview|${OVERVIEW_ID}|${part}`, type: 'overview', kind: 'semantic', page, collectionId: OVERVIEW_ID, title: `Overview, ${title}`, modes, rows, overview: part });
  };

  const lg = radius.find((r) => r.token === 'lg') ?? radius[radius.length - 1];
  add('use', 'in use', [...CARD_ROLES.flatMap((n) => role(n) ?? []), ...(lg ? [lg] : []), ...shadows.filter((r) => tail(r.name, 'shadow/md')),
    ...voices(styles?.rows ?? []).filter((v) => v.name === 'Title').map((v): SgRow => ({ ...v.row, collectionId: styles!.collectionId }))]);
  // Every solid palette: a see-through one is a scale of one color, and the base table's black and white are no family.
  add('palette', 'palette', tables.filter((t) => t.type === 'color' && t.kind === 'primitive' && !t.rows.some((r) => r.sheer))
    .flatMap((t) => t.rows.map((r): SgRow => ({ ...r, collectionId: r.collectionId ?? t.collectionId, family: t.title }))));
  add('type', 'type', voices(styles?.rows ?? []).map((v): SgRow => ({ ...v.row, collectionId: styles!.collectionId })), styles?.modes);
  add('space', 'space', rowsOf('dimension', (r, t) => /(^|\/)space$/.test(t.key.split('|')[2]) && (r.cells[0]?.num ?? 0) > 1));
  add('shape', 'shape', [...radius].sort((a, b) => (a.cells[0]?.num ?? 0) - (b.cells[0]?.num ?? 0)));
  add('depth', 'depth', shadows);
  // How long a movement lasts, shortest first. A loop's time (`spin`, `sweep`) is one turn of it, and no movement's length.
  add('motion', 'motion', catalog.variables.flatMap((v): SgRow[] => {
    const m = /(?:^|\/)motion\/duration\/([^/]+)$/.exec(v.name), s = m ? seconds(v) : null;
    if (!m || s === null || !(s > 0) || /^(spin|sweep)$/.test(m[1])) return [];
    const ms = Math.round(s * 1000);
    return [{ variableId: v.id, name: v.name, token: m[1], display: 'default', collectionId: v.variableCollectionId,
      cells: [{ modeId: '', modeName: '', value: `${ms} ms`, alias: null, raw: String(ms), num: ms, groundId: null, contrast: null }] }];
  }).sort((a, b) => a.cells[0].num! - b.cells[0].num!));
  return out;
};

/** Each section's heading and its one line. */
export const OVERVIEW_WORDS: Readonly<Record<OverviewPart, readonly [string, string]>> = {
  use: ['In use', 'A card, with a badge, a divider and buttons where the file has them.'],
  palette: ['Palette', 'Each color family from light to dark.'],
  type: ['Type', 'The main voices.'],
  space: ['Space', 'The steps between things, smallest first.'],
  shape: ['Shape', 'Corners from square to round.'],
  depth: ['Depth', 'Each step sits a little higher.'],
  motion: ['Motion', 'How long movement lasts, shortest to longest.'],
};
/** The words on the In use card. */
export const CARD_COPY = { badge: 'New', title: 'Evening ferry', body: 'Leaves the north pier at 18:40, every day until March.', primary: 'Book a seat', secondary: 'Timetable' } as const;
