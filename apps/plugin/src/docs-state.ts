/**
 * WHAT EACH DOCS OUTPUT IS IN THIS FILE NOW (#4882, build brief PR 2): style guides, usage, specs and the cover, each read
 * the same way: what is drawn and up to date, what is to draw, what is out of date and why, what somebody edited, and why the
 * last draw failed. Docs shows it as each row's state line.
 *
 * ONE ANSWER WITH UPDATE FILE. `toDraw` and `stale` together are exactly what Update file's Docs rows draw: the same rules
 * decide them (`guidesRunOf`, `unpaneledOf`, `withDrawn`, `panelBehind`, `specPanelStale`, `coverDue`), never a second reading.
 *
 * WHY SOMETHING IS OUT OF DATE comes from what the file already records, so no new record is written and a file from before
 * this reads as well as a new one:
 *   - a style guide keeps the rows it was drawn with (`diffRows`), so a changed value, an added, removed or renamed token
 *     and an earlier look are told apart;
 *   - a usage panel's checked format, words and first lines are in the as-built ledger, and its set's place is on the set;
 *   - a spec keeps its format and one hash of its whole plan, so a newer look is told from a change to the component or the
 *     brand's settings, and no finer than that;
 *   - the cover shows its version and the brand's name.
 *
 * NONE HAS NOTHING TO DRAW. Nothing is kept up to date under None, so nothing is to draw or out of date. The specs' row still tells
 * which of its drawn sheets are behind (#7131), since one can be drawn from the selection and stay.
 *
 * A FAILURE IS KEPT WHILE THE PLUGIN IS OPEN, by item, until that item is drawn. It is shown only while the item is still
 * owed: one no longer kept, or deleted with its component, is not a failure any more. Closing the plugin forgets it, and the
 * row then says "to draw", which is as true.
 *
 * Pure: every fact is passed in, so a Node test types both sides.
 */
import type { DocsFailure, DocsOutput, DocsRow, DocsStale, DocsWhy, StyleGuideCatalog } from './messages';
import type { LedgerEntry, SetDue } from './as-built-ledger';
import { panelBehind } from './as-built-ledger';
import type { CoverDue } from './cover-frame';
import { guidesChoiceOf, guidesRunOf, type SavedStyleGuide } from '../../studio/src/state/style-guides';
import { keeps, withDrawn, type OutputChoice } from './output-choice';

const row = (drawn: string[], toDraw: string[], stale: DocsStale[], more: Partial<DocsRow> = {}): DocsRow => ({ drawn, toDraw, stale, ...more });

/** The style guides, by table key. A current table queued to be drawn again (an option changed) is out of date for `options`. */
export const guidesRow = (cat: StyleGuideCatalog, rec: SavedStyleGuide | null): DocsRow => {
  const run = guidesRunOf(cat, rec), out = row([], [], []);
  cat.tables.forEach((t, i) => {
    if (t.drawn && !run.has(i)) out.drawn.push(t.key);
    else if (t.drawn) out.stale.push({ id: t.key, why: t.why?.length ? t.why : ['options'] });
    else if (run.has(i)) out.toDraw.push(t.key);
  });
  return { ...out, choice: guidesChoiceOf(cat, rec).choice };
};

/** The usage panels, by component. `leads`: the present sets that lead a family; `off`: the ones whose updates are off, which
 *  no run touches; `unknown`: a panel on a set the ledger has no entry for, which only Update file's check can judge. */
export const usageRow = (f: { choice: OutputChoice; leads: readonly string[]; paneled: readonly string[]; moved: readonly string[]; off: Readonly<Record<string, unknown>>; was: Readonly<Record<string, LedgerEntry>>; now: (id: string) => LedgerEntry | null }): DocsRow => {
  const kept = withDrawn(f.choice, f.paneled), out = row([], [], []), unknown: string[] = [], off: string[] = [];
  for (const id of f.leads) {
    const drawn = f.paneled.includes(id);
    if (!keeps(kept, id)) { if (drawn) out.drawn.push(id); continue; }
    // #7203: before "to draw". No run draws for a set whose updates are off, sheet or no sheet.
    if (f.off[id]) { off.push(id); continue; }
    if (!drawn) { out.toDraw.push(id); continue; }
    const was = f.was[id], is = f.now(id);
    if (!was || !is) { unknown.push(id); continue; }
    const why: DocsWhy[] = [...panelBehind(id, f.was, f.now), ...(f.moved.includes(id) ? ['moved' as const] : [])];
    if (why.length) out.stale.push({ id, why }); else out.drawn.push(id);
  }
  return { ...out, choice: f.choice.choice, ...(unknown.length ? { unknown } : {}), ...(off.length ? { off } : {}) };
};

/** Of the usage row's due components, the ones Docs' Update file leaves (PR 4): the component is due for a change of its own, or
 *  keeps hand edits over one, and its sheet is drawn only as the component is updated. `sets`: Update file's own reading of them. */
export const usageWaits = (r: DocsRow, sets: Readonly<Record<string, SetDue>>): string[] => {
  const sheetOnly = (d: SetDue | undefined): boolean => d?.state === 'due' && (d.reason === 'panel' || d.reason === 'moved');
  return [...r.toDraw.filter((id) => sets[id]?.state === 'due' && !sheetOnly(sets[id])), ...r.stale.map((s) => s.id).filter((id) => !sheetOnly(sets[id]))];
};

/** The specs, by component, from the states the last read left (`missing`, `current`, or why it is behind). */
export type SpecState = 'missing' | 'current' | 'look' | 'component';
/** `states` is by set, and a component is counted by its family's lead (`leadOf`), as people pick it: to draw while a sheet of a picked
 *  one is missing, and behind while any drawn sheet of it is. */
export const specsRow = (choice: OutputChoice, states: ReadonlyMap<string, SpecState>, leadOf: (id: string) => string = (id) => id): DocsRow => {
  const drawn = [...new Set([...states].filter(([, s]) => s !== 'missing').map(([id]) => leadOf(id)))], kept = withDrawn(choice, drawn), out = row([], [], []);
  const all = new Set([...states.keys()].map(leadOf)), behind: string[] = [];
  for (const id of all) {
    const of = [...states].filter(([x]) => leadOf(x) === id).map(([, s]) => s), why = (['look', 'component'] as const).filter((w) => of.includes(w));
    if (keeps(choice, id) && of.includes('missing')) out.toDraw.push(id);
    else if (!drawn.includes(id)) continue;
    else if (!why.length || !keeps(kept, id)) { out.drawn.push(id); if (why.length) behind.push(id); }
    else out.stale.push({ id, why: [why[0]] });
  }
  return { ...out, choice: choice.choice, of: all.size, ...(behind.length ? { behind } : {}) };
};

/** The cover, whose one item is `cover`. Added in Docs, it is drawn by the first run of a file not set up, whatever its page holds. */
export const coverRow = (added: boolean, due: CoverDue | undefined, setUp: boolean, stays = false): DocsRow => {
  const choice = added ? 'all' as const : 'none' as const;
  const there = due?.state === 'stale' || due?.state === 'current' || due?.state === 'no-version';
  if (!added) return row(there ? ['cover'] : [], [], [], { choice, ...(there && stays ? { stays: true as const } : {}) });
  if (due?.state === 'stale') {
    const why: DocsWhy[] = [...(due.redraw ? ['look' as const] : []), ...(due.shows !== undefined ? ['version' as const] : []), ...(due.name ? ['name' as const] : []), ...(due.bind ? ['theme' as const] : [])];
    return row([], [], [{ id: 'cover', why }], { choice });
  }
  return there ? row(['cover'], [], [], { choice }) : row([], !setUp || due?.state === 'missing' ? ['cover'] : [], [], { choice });
};

/** Why each output's last draw failed, by item; '' is the whole run's own reason, when it ended before any item. */
export type DocsFailures = { note(output: DocsOutput, drew: readonly string[], failed?: Readonly<Record<string, string>>): void; whole(output: DocsOutput, reason: string): void; of(output: DocsOutput, r: DocsRow): DocsFailure[] };
export const docsFailures = (): DocsFailures => {
  const kept = new Map<DocsOutput, Map<string, string>>();
  const at = (o: DocsOutput): Map<string, string> => { let m = kept.get(o); if (!m) kept.set(o, m = new Map()); return m; };
  return {
    note: (o, drew, failed = {}) => { const m = at(o); m.delete(''); for (const id of drew) m.delete(id); for (const [id, why] of Object.entries(failed)) m.set(id, why); },
    whole: (o, reason) => { at(o).set('', reason); },
    of: (o, r) => {
      const owed = [...r.toDraw, ...r.stale.map((s) => s.id)];
      return [...at(o)].filter(([id]) => (id ? owed.includes(id) : owed.length > 0)).map(([id, reason]) => (id ? { id, reason } : { reason }));
    },
  };
};
/** The reason in a draw's own line, after what it is about: "No spec panel for tag: there is a frame in the way" gives the last part. */
export const reasonIn = (line: string): string => line.slice(line.indexOf(': ') < 0 ? 0 : line.indexOf(': ') + 2);
