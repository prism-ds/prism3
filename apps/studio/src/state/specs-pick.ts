/**
 * WHAT DOCS › SPECS SAYS OF THE COMPONENT SELECTED IN FIGMA, AND WHAT ITS DIALOG ASKS (#7131, owner's pick 2027-01-01): the block's name
 * and line for each thing a person can select, and the dialog that Draw specs now opens. What is selected comes from the plugin
 * (`sheet-pick.ts`), and how its sheet stands from the Specs row's own state, so the two can't disagree.
 *
 * NOTHING CHANGES A CHOICE IN SILENCE. On None a press draws one sheet and None stays, unless the person ticks that it is kept. On
 * Only some the dialog says that the component joins the list.
 *
 * Pure: no DOM. Every string is DRAFT until the owner has read it on the built page.
 */
import type { PickedComponent, SheetPick } from '../../../plugin/src/component-sheet-model';
import type { DocsRow } from '../../../plugin/src/messages';
import { keeps, type OutputChoice } from '../../../plugin/src/output-choice';

/** What the file says of its specs. `choice`, `row`: null until read; `unread`: the read failed, so a row may never come. `using`: the
 *  file only uses a library, so it has no list and no Update file. */
export type SpecsNow = { readonly choice: OutputChoice | null; readonly row: DocsRow | null; readonly unread?: boolean; readonly using?: boolean };

const few = (n: number): string => ['', '', 'two', 'three', 'four', 'five'][n] ?? String(n);
export const PICK_COPY = {
  nothing: ['Nothing selected', 'Select a component in Figma.'],
  several: ['Several layers selected', 'Select one component in Figma.'],
  detached: ['Not a component', 'A detached copy is a plain frame. Select a component, or a copy that’s still attached.'],
  other: ['Not a component', 'Select a component, or a copy of one.'],
  it: 'Selected in Figma.',
  copy: 'Selected in Figma: a copy.',
  library: 'Selected in Figma: a copy from a library. Nothing in this file redraws its sheet later.',
  twins: (n: number, name: string): string => `This file has ${few(n)} sets named ${name}, so Update file draws ${n === 2 ? 'neither' : 'none of them'}. Rename one.`,
  under: (name: string): string => `The sheet goes under ${name} itself.`,
  turned: 'Its left-to-right set’s sheet covers it.',
  here: 'The sheet goes on this page.',
  own: 'Not made by Prism3, so this is where to draw it.',
  ownDrawn: 'Not made by Prism3. Its sheet is on this page.',
  unlisted: 'Made by Prism3, but not in its list, so this is where to draw it.',
  ours: 'Made by Prism3.',
  edited: 'Made by Prism3, edited by hand. Draw it again to show the latest edits.',
  reading: 'Reading this file…',
  unread: 'Couldn’t read what is drawn in this file.',
  current: 'Its sheet is up to date.',
  behind: 'Its sheet is out of date. Update file redraws it too.',
  behindNone: 'Its sheet is out of date. Draw it again to update it.',
  copyBehind: 'It’s out of date.',
  copyEdited: 'Draw it again to show the latest edits.',
  joins: 'Drawing it adds it to the ones Update file redraws.',
  due: 'Update file draws its sheet too.',
  none: 'It has no sheet yet.',
  drawnHere: 'Its sheet is on this page.',
  /** The draw the dialog was closed on, whatever is selected by now. */
  drawing: 'Its sheet is being drawn. You can carry on.',
  drew: 'Its sheet is drawn.',
  failed: 'Its sheet wasn’t finished. See the result.',
  gone: 'Its sheet was drawn, and is no longer in this file.',
} as const;
export const DRAW_COPY = {
  title: (name: string): string => `Draw specs for ${name}`,
  where: 'Where', first: 'First', updates: 'Updates', after: 'Afterward',
  under: (name: string, page: string): string => `Under ${name}, on the page “${page}”.`,
  turned: (page: string): string => `On its left-to-right set’s sheet, on the page “${page}”.`,
  replaces: 'On this page, in place of its earlier sheet.',
  right: 'On this page, to the right of everything.',
  version: 'Saves a version of this file.',
  waits: 'What waits there stays. This doesn’t run it.',
  kept: 'Update file keeps it up to date.',
  joins: (name: string): string => `${name} joins the list under Only some, and Update file keeps it up to date.`,
  twins: (name: string): string => `Update file won’t update it while two sets are named ${name}.`,
  own: 'Update file can’t update it. Draw it again after a change.',
  library: 'Nothing in this file redraws it. Draw it again after a change.',
  keep: 'Keep these specs up to date',
  /** `others`: the sheets already drawn, which Only some keeps up to date as well. */
  keepDesc: (others: number): string => `Off, the sheet stays as drawn. On, Specs changes to Only some, and Update file keeps it up to date${others ? `, with the ${others === 1 ? 'one' : others} drawn before` : ''}.`,
} as const;

/** How the sheet of one Prism3 built in this file stands. */
const standOf = (p: PickedComponent, now: SpecsNow): 'reading' | 'unknown' | 'behind' | 'drawn' | 'none' => {
  const r = now.row, id = p.lead!;
  if (now.using) return p.drawn ? 'drawn' : 'none';
  if (!r) return now.unread ? 'unknown' : 'reading';
  return r.stale.some((s) => s.id === id) || r.behind?.includes(id) ? 'behind' : r.drawn.includes(id) ? 'drawn' : 'none';
};

/** The block: what is selected, a line about it, and whether its specs can be drawn now. */
export type PickSaid = { readonly name: string; readonly line: string; readonly can: boolean };
export const pickSaid = (pick: SheetPick | null, now: SpecsNow): PickSaid => {
  const c = PICK_COPY, p = pick?.picked;
  if (!p) { const [name, line] = c[pick && !pick.picked ? pick.none : 'nothing']; return { name, line, can: false }; }
  const say = (...parts: string[]): PickSaid => ({ name: p.name, line: parts.join(' '), can: true });
  if (p.library) return say(c.library);
  const it = p.copy ? c.copy : c.it;
  // Until the file's choice is known, what a draw would do to it can't be said, so none is offered.
  if (p.lead && !now.choice && !now.using) return { ...say(it, c.ours, now.unread ? c.unread : c.reading), can: false };
  if (p.twins) return say(it, c.twins(p.twins, p.name));
  if (!p.lead) return p.ours ? say(it, c.unlisted) : p.drawn ? say(it, c.ownDrawn) : p.copy ? say(it, c.here) : say(it, c.own);
  const stand = standOf(p, now), none = now.choice?.choice === 'none';
  if (stand === 'reading') return { ...say(it, c.ours, c.reading), can: false };
  if (now.using) return say(it, c.ours, stand === 'drawn' ? c.drawnHere : c.none);
  if (p.copy) return say(it, p.turned ? c.turned : c.under(p.name), ...(stand === 'behind' ? [c.copyBehind] : p.edited ? [c.copyEdited] : []));
  if (stand === 'unknown') return say(it, c.ours);
  if (stand === 'behind') return say(it, c.ours, none ? c.behindNone : c.behind);
  if (stand === 'drawn') return p.edited ? say(it, c.edited) : say(it, c.ours, c.current);
  return say(it, c.ours, none ? c.none : keeps(now.choice!, p.lead) ? c.due : c.joins);
};

/** The block while a draw is out, and until its result has been seen. `drew`: null while it goes; `gone`, drawn and deleted since. */
export const runSaid = (ask: DrawAsk, drew: boolean | 'gone' | null): PickSaid => ({ name: ask.picked.name, line: drew === null ? PICK_COPY.drawing : drew === 'gone' ? PICK_COPY.gone : drew ? PICK_COPY.drew : PICK_COPY.failed, can: true });

const ROW: DocsRow = { drawn: [], toDraw: [], stale: [] };
/** Every line the block can say, by asking `pickSaid` for each, so the block is always as tall as the longest. `name`: the longest a
 *  Prism3 component has; no line holds anybody else's. */
export const everyLine = (name: string): readonly string[] => {
  const out = new Set<string>([PICK_COPY.drawing, PICK_COPY.drew, PICK_COPY.failed, PICK_COPY.gone]), base: PickedComponent = { layer: '', id: '', name, ours: true, library: false, drawn: false };
  for (const none of ['nothing', 'several', 'detached', 'other'] as const) out.add(pickSaid({ picked: null, none }, { choice: null, row: null }).line);
  const nows: SpecsNow[] = [{ choice: null, row: null }, { choice: null, row: null, unread: true }, { choice: { choice: 'all', list: [] }, row: null, unread: true }, { choice: null, row: null, using: true }];
  for (const choice of ['none', 'all', 'chosen'] as const) for (const row of [ROW, { ...ROW, drawn: ['x'] }, { ...ROW, stale: [{ id: 'x', why: [] }] }]) nows.push({ choice: { choice, list: [] }, row });
  for (const now of nows) for (const copy of [{}, { copy: true as const }]) for (const more of [{ lead: 'x' }, { lead: 'x', edited: true as const }, { lead: 'x', drawn: true }, { lead: 'x', turned: true as const }, { lead: 'x', turned: true as const, edited: true as const }, { lead: 'x', twins: 2 }, { lead: 'x', twins: 3 }, { library: true }, {}, { ours: false }, { ours: false, drawn: true }])
    out.add(pickSaid({ picked: { ...base, ...copy, ...more } }, now).line);
  return [...out];
};

/** The dialog. It stays about the component it opened for, whatever is selected next; what it says follows the file's choice until the draw starts. */
export type DrawAsk = {
  readonly picked: PickedComponent; readonly title: string; readonly rows: readonly (readonly [label: string, text: string])[];
  /** Asked on None alone: what the tick does. */ readonly keep: string | null;
  /** The component joins the list, and the dialog says so. */ readonly joins: boolean;
  /** Where the sheet was drawn, for the result. */ readonly drawn: string;
};
/** `waiting`: something waits in Updates. */
export const drawAsk = (p: PickedComponent, now: SpecsNow, waiting: boolean): DrawAsk => {
  const c = DRAW_COPY, listed = !!p.lead && !p.twins && !now.using, choice = now.choice?.choice, asks = listed && choice === 'none';
  const joins = listed && choice === 'chosen' && !keeps(now.choice!, p.lead!);
  const where = p.page === undefined ? p.drawn ? c.replaces : c.right : p.turned ? c.turned(p.page) : c.under(p.name, p.page);
  const after = p.library || now.using ? c.library : p.twins ? c.twins(p.name) : !p.lead ? c.own : joins ? c.joins(p.name) : c.kept;
  const others = (now.row?.drawn ?? []).filter((id) => id !== p.lead).length, drawn = p.page === undefined && p.drawn ? 'On this page.' : where;
  return { picked: p, title: c.title(p.name), rows: [[c.where, where], [c.first, c.version], ...(waiting ? [[c.updates, c.waits] as const] : []), ...(asks ? [] : [[c.after, after] as const])],
    keep: asks ? c.keepDesc(others) : null, joins, drawn: `Drawn ${drawn[0].toLowerCase()}${drawn.slice(1)}` };
};
