/**
 * THE AS-BUILT LEDGER (#2909 IA v2 phase 2, owner decision Q2909.8 A; v2's "How Update file decides what's due").
 *
 * WHAT IT IS. One record in the file's root plugin data (shared, `file-record.ts`), one entry per component set Prism3 wrote: a hash of the def
 * the set was built from AFTER the brand's levers were applied (`materializeForBrand`, before projection), the
 * `EXECUTOR_REVISION` and the `ENGINE_VERSION` that wrote it, and (#3082, Q811 A) a print of the plans it was drawn
 * from (`printOf`): one hash of the whole projection, and per part a short hash of each facet of it, for the reason
 * line. Build writes an entry for each set it lands whole, and the in-place Update for each set it acts on (`main.ts`).
 *
 * WHAT IT ANSWERS: which sets are due, with one root read and no page loaded (`dueOf`). The due check materializes
 * every def the file holds against the file's brand, hashes it and lays it against the entry:
 *   · `current`     the def, the revision and the engine all match; or (#5918) another build of the plugin moved the def's
 *                   words alone, so the plans print the same; or (Q811 A) only `ENGINE_VERSION` moved and the
 *                   set's projected plans print as they did when it was drawn, so its drawing would not change; or
 *                   (#3101) `EXECUTOR_REVISION` moved by revisions that do not reach the set (`executor-reach.ts`), read
 *                   then as if it had not moved;
 *   · `due`         `definition` when the materialized def moved under the same engine (a lever the set follows), and under
 *                   another build only when the plans moved with it (#5918);
 *                   `engine` when the engine moved and the plans with it, naming what moved (`movedOf`); or (#5879)
 *                   when another build of the plugin drew the set (`build`) and the plans moved under the same version
 *                   and def: a change to the code that makes plans moves neither until the next fold; or when the
 *                   engine moved past an entry from before Q811 A, which has no print to lay the plans against, so
 *                   nothing is named (`moved` absent) and the set reads due as it did before Q811 A;
 *                   `executor` when `EXECUTOR_REVISION` moved by a revision that reaches the set, whatever the plans
 *                   say (Q811.1 and #3101, below);
 *                   `panel` (#3205) when the set is otherwise current but its usage panel was last checked at another
 *                   panel format (`PANEL_FORMAT`, `doc-panel.ts`) than today's: the entry's `panel` against `now`'s;
 *                   or (#2889, owner decision A) when its panel's "Last changed in" block would read differently now
 *                   (`changed`, `lastChangedKey`): after a fold, only the lead sets whose block moved; or (#5918) when
 *                   the words it shows moved (`text`);
 *                   `definition` too (#6967) when a size the brand turned off, kept while something used it, is free to go;
 *   · `unrecorded`  no entry: a set built before the ledger existed, or by hand. Only the full check can tell.
 *
 * WHY A PRINT-LESS ENTRY UNDER A MOVED ENGINE IS DUE, NOT UNRECORDED (#3090 review, finding 1). An unrecorded set the
 * scoped check reads up to date is never ticked, so no apply acts on it and nothing records it: it would read "not
 * checked yet" on every open. A due set is ticked, and the apply acts on it whether or not a member changes, so the one
 * update records it with its print. Recording the up-to-date unrecorded sets from the apply instead was weighed and
 * not built: the apply's hash covers only the sets it acts on, so it would record sets from a check it did not
 * re-verify, and when the check finds nothing to change there is no apply at all.
 *
 * WHY A REVISION MOVE MAKES ONLY THE SETS IT REACHES DUE (Q811.1, the owner's decision Q820 A, 2026-10-27; #3101). A
 * plan print cannot see the executor: `EXECUTOR_REVISION` moves exactly when the code that turns a plan into layers
 * moves (`executor-revision.ts`: 7 of 22 pipeline commits changed the executor alone and no plan byte). So the print
 * does not decide a revision move; the reach record does (`executor-reach.ts`): each revision names the sets whose
 * drawing it changes, measured in CI by drawing every set with both executors (`lint-executor-reach.ts`). A set no
 * revision in `(recorded, today]` reaches reads as if the revision had not moved, and the update's dry run reads its
 * members the same way (`update-plan.ts`), so the two still agree. A revision with no record (at or below the
 * record's floor) reaches every set, which is Q820 A's reading for it.
 *
 * WHAT IT CANNOT SEE: hand edits. Those need the members read, which the background pass after load does a set at a
 * time (`handEditsOf`, `update-plan.ts`), and the full check scoped to the flagged sets does again, exactly, before
 * anything is written.
 *
 * TWO COPIES (#4154). The record is shared; a plugin from before #4154 keeps a private one, which the other build cannot
 * read. So a read merges the two, set by set. The first shared write takes this build's private entries in, clears them
 * and leaves `MOVED_KEY`. Where both copies hold a set:
 *   · before `MOVED_KEY`, the shared entry wins. The two carry no time, so they can't be ordered: a set this build built
 *     last, on the older version, can read as the other build's entry.
 *   · after it, a private entry can only come from an older version of this plugin run since, so it wins, and a set that
 *     version rebuilt reads due. If the other build has built the set again since, it still reads due, once.
 * The other build sees neither until this one writes.
 *
 * Pure: the root is passed in, so a Node test drives it on a fake. A missing, unreadable or malformed record reads as
 * empty, never a throw: every set is then `unrecorded`.
 */
import { componentDescription, type AnatomyPlan, type FigmaNodePlan, type ComponentDef } from '@prism3/engine/components';
import { ENGINE_VERSION, formerDefIds } from '@prism3/engine';
import { EXECUTOR_REVISION } from './executor-revision';
import { reaches } from './executor-reach';
import { stampBuild } from './build-stamp';
import { leafForDef } from './file-taxonomy';
import { ownCopy, setOwnCopy, sharedCopy, writeRecord, type RecordNode } from './file-record';

/** The root plugin-data key. */
export const LEDGER_KEY = 'prism3:asBuilt';
/** #4154: private, set once this build's own record has moved to shared data. */
export const MOVED_KEY = `${LEDGER_KEY}:moved`;
/** The record's format. A record in another one reads as empty. */
export const LEDGER_V = 1;

/** What a part of a set's plans can move in, for the reason line. Every plan field falls in one; an unknown one is
 *  `content`. */
export const FACETS = ['size', 'color', 'type', 'effect', 'layout', 'content'] as const;
export type Facet = typeof FACETS[number];
/** A set's plans, printed (#3082 Q811 A): `plan` hashes them whole and decides; `parts` holds, per part name, one 4-hex
 *  chunk per facet in `FACETS` order, plus `set` for the plans' own fields (names, coordinates, axes), and only words
 *  the reason. */
export type PlanPrint = { readonly plan: string; readonly parts: Readonly<Record<string, string>>; readonly set: string };
/** `panel` (#3205): the usage-panel format (`PANEL_FORMAT`; 0 while its last draw did not land, #5898) the set's panel was last checked at, on a family's lead set
 *  while Documentation has the panels on. Absent on any other set, and on an entry from before it. */
/** `held` (#3421, owner decision Q39 A): the update that wrote the entry kept hand edits the plan would also have changed,
 *  so the set holds its edits in place of those changes: how many members, and each change kept out, as the verdict
 *  names it. Absent when the update wrote every change, and on any build. */
export type Held = { readonly members: number; readonly changes: readonly string[] };
/** `changed` (#2889): the "Last changed in" block's text the set's panel was last checked with, hashed
 *  (`doc-panel.ts` `lastChangedKey`); carried with `panel`, on the same sets. */
/** `line` (#5250): the first lines the set's panel was last checked with (`doc-panel.ts` `firstLineKey`), the
 *  template's label and description line heights; carried with `panel`, on the same sets. */
export type LedgerEntry = { readonly def: string; readonly rev: number; readonly engine: string; readonly print?: PlanPrint; readonly panel?: number; readonly changed?: string; readonly line?: string; readonly held?: Held;
  /** #5918: a hash of the words the set's panel was last checked with (`doc-panel.ts`, `planDocPanel`'s hash); carried
   *  with `panel`, on the same sets. Absent on an entry from before it; empty when the set was recorded again without
   *  its panel being checked against words that may have moved (`quietOf`). */
  readonly text?: string;
  /** #4895: a hash of the description Prism3 writes on the set (`componentDescription`), the summary and the Use when /
   *  Avoid when lines. Neither `def` nor `print` sees it: the composer can move with no def byte moving, and a plan holds
   *  no description. Absent on an entry recorded before it, which then reads due once, so the update rewrites a
   *  description still Prism3's and records the entry with it. */
  readonly desc?: string;
  /** #5879: a hash of the plugin build that wrote the entry (`PRISM3_BUILD`). Between two folds the plans can move with
   *  no version and no def moving, so under another build's entry the plans are printed and compared. Absent on an entry
   *  from before it, read as another build's, and where no build is stamped (a Node test). */
  readonly build?: string;
  /** #6016: Figma refused this set's canvas labels when it was last written, so it stays due until a run draws them. */
  readonly undrawn?: true };
export type Ledger = Readonly<Record<string, LedgerEntry>>;

/** #4154: kept in shared plugin data (`file-record.ts`), so the online and offline builds read one record. */
type DataRoot = RecordNode;

/** FNV-1a, 64-bit as two 32-bit halves, hex: the same hash the update's dry run keeps its stamps in. Fed a piece at a
 *  time (`fnvStream`), so a hash of a long string can be taken across several turns (#3301) and is the hash of the whole. */
const fnvStream = () => {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  return {
    add(s: string): void {
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
        h2 = Math.imul(h2 ^ c, 0x811c9dc5) >>> 0;
      }
    },
    hex: (): string => h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0'),
  };
};
const fnv = (s: string): string => { const h = fnvStream(); h.add(s); return h.hex(); };

const FACET_OF: Readonly<Record<string, Facet>> = {
  aspectRatio: 'size', minWidth: 'size', minHeight: 'size', maxWidth: 'size', placementWidth: 'size', placementHeight: 'size', glyphPx: 'size',
  glyphInset: 'size', layoutGrow: 'size', instanceSizing: 'size', nestFill: 'size', primaryAxisSizingMode: 'size', counterAxisSizingMode: 'size',
  textAutoResize: 'size', minLines: 'size', firstLine: 'size', absoluteInset: 'size', absoluteStrokeInset: 'size', absoluteCenter: 'size',
  absoluteCenterOn: 'size', absoluteScale: 'size', cornerInset: 'size', cornerEdge: 'size', footPin: 'size', footShare: 'size', atNextStart: 'size', pin: 'size', paddingPx: 'size', strokeInLayout: 'size', bound: 'size',
  paints: 'color', gradientFill: 'color', descendantFills: 'color', nestTextInk: 'color', fixedPaint: 'color',
  textStyle: 'type', characters: 'type', textDefault: 'type', textAlignVertical: 'type', textAlignHorizontal: 'type',
  effectStyle: 'effect', zeroOpacity: 'effect',
  layoutMode: 'layout', gridColumns: 'layout', primaryAxisAlignItems: 'layout', counterAxisAlignItems: 'layout', layoutAlign: 'layout', clipsContent: 'layout',
};

/**
 * THE PRINT OF A SET'S PLANS (#3082 Q811 A), as the executor would draw them: the plans `figmaAnatomySet` gives for the
 * materialized def, the same ones a build or an update hands the executor. Each node's fields, children aside, go to its
 * part name and facet, plan by plan in order, so a part's chunk moves when any variant's value of that facet moves.
 */
export const printOf = (plans: readonly AnatomyPlan[]): PlanPrint => {
  const steps = printSteps(plans);
  for (let r = steps.next(); ; r = steps.next()) if (r.done) return r.value;
};

/** `printOf` a plan at a time (#3301): it pauses after each plan, so a caller can hand its thread back between them, and
 *  returns the same print. `printOf` is this, drained. Every hash is fed as it goes, a plan at a time, rather than over
 *  strings built up and hashed at the end (hashing Button's 576 plans at the end held the thread for about 0.2 s in
 *  Node): the plan hash is `JSON.stringify(plans)`'s, and each part's facet chunk and the set's are their strings'. */
export function* printSteps(plans: readonly AnatomyPlan[]): Generator<void, PlanPrint> {
  const acc = new Map<string, ReturnType<typeof fnvStream>[]>();
  const put = (part: string, f: Facet, v: string): void => {
    let a = acc.get(part);
    if (!a) acc.set(part, a = FACETS.map(() => fnvStream()));
    a[FACETS.indexOf(f)].add(v);
  };
  const set = fnvStream();
  const plan = fnvStream();
  plan.add('[');
  for (const [i, p] of plans.entries()) {
    plan.add(`${i ? ',' : ''}${JSON.stringify(p)}`);
    const { root, ...own } = p;
    set.add(JSON.stringify(own));
    const walk = (n: FigmaNodePlan): void => {
      const { children, name, ...fields } = n;
      for (const [k, v] of Object.entries(fields)) put(name, FACET_OF[k] ?? 'content', `${i}.${k}=${JSON.stringify(v)};`);
      // A part present in a plan is a fact of its own, so a part that appears in more variants moves.
      put(name, 'content', `${i};`);
      children.forEach(walk);
    };
    walk(root);
    yield;
  }
  plan.add(']');
  return {
    plan: plan.hex(),
    parts: Object.fromEntries([...acc].map(([k, a]) => [k, a.map((h) => h.hex().slice(0, 4)).join('')])),
    set: set.hex().slice(0, 4),
  };
}

/** #5879: this plugin build, hashed; `undefined` where none is stamped. */
const BUILD = typeof PRISM3_BUILD === 'string' ? fnv(PRISM3_BUILD) : undefined;
/** #5879: whether another build than `is`'s wrote `was`. */
const otherBuild = (was: LedgerEntry, is: LedgerEntry): boolean => is.build !== undefined && was.build !== is.build;
/** Whether `was` names another engine, revision or build than `is`, or carries no print: a set still current by its plans
 *  is then recorded again (`quietOf`). */
export const outdated = (was: LedgerEntry, is: LedgerEntry): boolean => is.engine !== was.engine || is.rev !== was.rev || otherBuild(was, is) || !was.print;

/** The entry a set built now from `materialized` gets; `plans`, the plans drawn from it, give its print. */
export const entryFor = (materialized: ComponentDef, plans?: readonly AnatomyPlan[], rev: number = EXECUTOR_REVISION, engine: string = ENGINE_VERSION, build: string | undefined = BUILD): LedgerEntry =>
  ({ def: fnv(JSON.stringify(materialized)), rev, engine, ...(build ? { build } : {}), ...(plans ? { print: printOf(plans) } : {}), ...descOf(materialized) });
/** #4895: the entry's `desc`, the hash of the description the build and the update write (`componentDescription`). */
const descOf = (d: ComponentDef): { desc?: string } => (d.summary && d.ai ? { desc: fnv(componentDescription(d)) } : {});

const isPrint = (v: unknown): v is PlanPrint => !!v && typeof v === 'object' && typeof (v as PlanPrint).plan === 'string'
  && typeof (v as PlanPrint).set === 'string' && !!(v as PlanPrint).parts && typeof (v as PlanPrint).parts === 'object'
  && Object.values((v as PlanPrint).parts).every((c) => typeof c === 'string');

const isEntry = (v: unknown): v is LedgerEntry => !!v && typeof v === 'object'
  && typeof (v as LedgerEntry).def === 'string' && typeof (v as LedgerEntry).rev === 'number' && typeof (v as LedgerEntry).engine === 'string'
  && ((v as LedgerEntry).print === undefined || isPrint((v as LedgerEntry).print))
  && ((v as LedgerEntry).panel === undefined || typeof (v as LedgerEntry).panel === 'number')
  && ((v as LedgerEntry).changed === undefined || typeof (v as LedgerEntry).changed === 'string')
  && ((v as LedgerEntry).line === undefined || typeof (v as LedgerEntry).line === 'string')
  && ((v as LedgerEntry).text === undefined || typeof (v as LedgerEntry).text === 'string')
  && ((v as LedgerEntry).held === undefined || isHeld((v as LedgerEntry).held))
  && ((v as LedgerEntry).desc === undefined || typeof (v as LedgerEntry).desc === 'string')
  && ((v as LedgerEntry).build === undefined || typeof (v as LedgerEntry).build === 'string');
const isHeld = (v: unknown): v is Held => !!v && typeof v === 'object' && typeof (v as Held).members === 'number'
  && Array.isArray((v as Held).changes) && (v as Held).changes.every((c) => typeof c === 'string');

type Copy = typeof sharedCopy;
/** How many keys a copy of the record spans. */
const partsIn = (root: DataRoot, copy: Copy): number => {
  try { const { parts } = JSON.parse(copy(root, LEDGER_KEY)) as { parts?: unknown }; return typeof parts === 'number' && parts > 1 ? parts : 1; } catch { return 1; }
};

/** The file's ledger, by def id: both copies, merged set by set (TWO COPIES, above). */
export const readLedger = (root: DataRoot): Ledger => {
  const shared = readCopy(root, sharedCopy), own = readCopy(root, ownCopy);
  let moved = false;
  try { moved = !!ownCopy(root, MOVED_KEY); } catch { /* unreadable: not moved */ }
  return moved ? { ...shared, ...own } : { ...own, ...shared };
};

const readCopy = (root: DataRoot, copy: Copy): Ledger => {
  let raw = '';
  try { raw = copy(root, LEDGER_KEY); } catch { return {}; }
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as { v?: unknown; sets?: unknown; parts?: unknown };
    if (v.v !== LEDGER_V || !v.sets || typeof v.sets !== 'object') return {};
    // #4162: a record too large for one key carries the rest in `prism3:asBuilt:1…`. A part that cannot be read is
    // left out, so its sets read as unrecorded, as a missing record does.
    const parts = typeof v.parts === 'number' && Number.isInteger(v.parts) && v.parts > 1 ? v.parts : 1;
    const all: Record<string, unknown> = { ...(v.sets as Record<string, unknown>) };
    for (let i = 1; i < parts; i++) {
      try {
        const p = JSON.parse(copy(root, partKey(i))) as { sets?: unknown };
        if (p.sets && typeof p.sets === 'object') Object.assign(all, p.sets);
      } catch { /* unreadable part: its sets read as unrecorded */ }
    }
    return Object.fromEntries(Object.entries(all).filter(([, e]) => isEntry(e))) as Ledger;
  } catch { return {}; }
};

/** #4162: the key of the record's `i`th further part. */
export const partKey = (i: number): string => `${LEDGER_KEY}:${i}`;
/** #4162: the most one key's value may hold, in UTF-8 bytes. Figma caps a plugin-data entry (plugin id, key and value
 *  together) at 100 kB and throws above it; this leaves room for the id and the key. */
export const PART_BUDGET = 90_000;
/** UTF-8 length, counted by hand: Figma's main thread has no `TextEncoder`. A surrogate pair is four bytes. */
export const bytesOf = (s: string): number => {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; }
    else n += 3;
  }
  return n;
};

/** The record as the values its keys hold: one key, in the format every earlier plugin reads, while it fits in
 *  `PART_BUDGET`; past that, the sets in order across as many keys as they need, the first carrying `parts`. */
export const ledgerParts = (sets: Ledger): string[] => {
  const one = JSON.stringify({ v: LEDGER_V, sets });
  if (bytesOf(one) <= PART_BUDGET) return [one];
  const chunks: Record<string, LedgerEntry>[] = [{}];
  let used = 0;
  // Room for the first part's `{"v":1,"parts":NNN,"sets":{}}` wrapper, the largest of the three shapes.
  const room = PART_BUDGET - 64;
  for (const [id, e] of Object.entries(sets)) {
    const size = bytesOf(JSON.stringify(id)) + 1 + bytesOf(JSON.stringify(e)) + 1;
    if (used + size > room && Object.keys(chunks[chunks.length - 1]).length) { chunks.push({}); used = 0; }
    chunks[chunks.length - 1][id] = e;
    used += size;
  }
  return chunks.map((c, i) => JSON.stringify(i === 0 ? { v: LEDGER_V, parts: chunks.length, sets: c } : { sets: c }));
};

/** Record `entries` in the file, over what it holds for those defs. A refused write throws, for the caller to catch.
 *  An entry with no `panel` keeps the one the file holds (#3205), and its `changed` (#2889), `line` (#5250) and `text` (#5918): a write
 *  with the panels off did not touch the panel. */
export const recordSets = (root: DataRoot, entries: Ledger): void => {
  if (!Object.keys(entries).length) return;
  const was = readLedger(root);
  const merged = Object.fromEntries(Object.entries(entries).map(([id, e]) => [id, e.panel === undefined && was[id]?.panel !== undefined
    ? { ...e, panel: was[id].panel, ...(was[id].changed !== undefined ? { changed: was[id].changed } : {}), ...(was[id].line !== undefined ? { line: was[id].line } : {}), ...(e.text === undefined && was[id].text !== undefined ? { text: was[id].text } : {}) } : e]));
  // #5968: a member recorded with a new def while its family's panel stays as it was. An entry that doesn't name its panel's words
  // could only tell by that def, so it says here that they may have moved, as `quietOf` does.
  for (const [id, e] of Object.entries(entries)) if (was[id] && was[id].def !== e.def && was[id].engine === e.engine) for (const m of familyOf(id)) {
    if (!entries[m] && was[m]?.panel !== undefined && was[m].text === undefined) merged[m] = { ...was[m], text: '' };
  }
  // #4162: the further parts first, then the first key, which names how many there are; then any part an earlier,
  // larger record left past the new count is cleared. A refused write still throws, for the caller to catch.
  const values = ledgerParts({ ...was, ...merged });
  const before = Math.max(partsIn(root, sharedCopy), partsIn(root, ownCopy));
  for (let i = 1; i < values.length; i++) writeRecord(root, partKey(i), values[i]);
  writeRecord(root, LEDGER_KEY, values[0]);
  for (let i = values.length; i < before; i++) writeRecord(root, partKey(i), '');
  // #4154: the private entries are in the shared record now (TWO COPIES, above).
  for (let i = 1; i < before; i++) setOwnCopy(root, partKey(i), '');
  setOwnCopy(root, LEDGER_KEY, '');
  setOwnCopy(root, MOVED_KEY, '1');
  stampBuild(root, Object.keys(entries).map((id) => `set:${id}`)); // #6013
};

/** What moved between two prints, for the reason line: each part whose facets moved, each part added or dropped, and
 *  whether the plans' own fields (names, coordinates, axes) moved. */
export type Moved = {
  readonly parts: readonly { readonly part: string; readonly facets: readonly Facet[] }[];
  readonly added: readonly string[]; readonly dropped: readonly string[]; readonly set: boolean;
};
export const movedOf = (was: PlanPrint, is: PlanPrint): Moved => {
  const parts: { part: string; facets: Facet[] }[] = [];
  for (const [part, c] of Object.entries(is.parts)) {
    const w = was.parts[part];
    if (w === undefined) continue;
    const facets = FACETS.filter((_, i) => c.slice(i * 4, i * 4 + 4) !== w.slice(i * 4, i * 4 + 4));
    if (facets.length) parts.push({ part, facets });
  }
  return {
    parts,
    added: Object.keys(is.parts).filter((p) => !(p in was.parts)),
    dropped: Object.keys(was.parts).filter((p) => !(p in is.parts)),
    set: was.set !== is.set,
  };
};

export type DueReason = 'definition' | 'engine' | 'executor' | 'panel' | 'description' | 'moved' | 'labels';
export type SetDue = { readonly state: 'current' | 'unrecorded' }
  /** #3421 (Q39 A): otherwise current, but its last update kept hand edits over changes the plan makes (`held`). Listed
   *  under Kept edits until an update overwrites them or accepts them as the baseline. */
  | { readonly state: 'kept'; readonly held: Held }
  | { readonly state: 'due'; readonly reason: 'definition' | 'executor' | 'panel' | 'description' | 'moved' | 'labels' }
  | { readonly state: 'due'; readonly reason: 'engine'; readonly moved?: Moved }
  /** #2956 (owner decisions 2026-11-17): the set's updates are off (`updates-off.ts`), and who turned them off. Update
   *  file leaves it as it is, so it is never due, and the badge never counts it, whatever its entry says. `list` (#5510, owner decision L8 A): a right-to-left set the brand no longer lists. */
  | { readonly state: 'off'; readonly by: 'auto' | 'designer' | 'list' };

/** #5918: whether the words `was`'s usage panel was checked with are not today's. An entry that doesn't name them can't
 *  say, so it is read as moved when its def moved under the same version, or, since the panel shows the Do and Don't items of
 *  its whole family, another member's did (#5968). After a fold `changed` answers, as before. */
const wordsMoved = (id: string, ledger: Ledger, now: (def: string) => LedgerEntry | null): boolean => {
  const text = ledger[id]?.text;
  if (text !== undefined) return text !== now(id)?.text;
  return familyOf(id).some((m) => { const was = ledger[m], is = was && now(m); return !!is && was.def !== is.def && was.engine === is.engine; });
};
/** The defs whose Do and Don't items one panel shows, `id` first: the ones on its page. */
const familyOf = (id: string): readonly string[] => [id, ...(leafForDef(id)?.leaf.defs ?? []).filter((m) => m !== id)];

/** #4882: what of a set's usage panel is behind today's (`is`), by the entry it was last checked under: the format it is drawn
 *  in, its words (the "Last changed in" block's among them) or its first lines. Empty when nothing is, and for a set that
 *  carries no panel. `retry`: its last draw did not land (#5898). */
export const panelBehind = (id: string, ledger: Ledger, now: (def: string) => LedgerEntry | null): ('retry' | 'look' | 'words' | 'type')[] => {
  const was = ledger[id], is = now(id);
  return is?.panel === undefined ? [] : [
    ...(was?.panel !== is.panel ? [was?.panel === 0 ? 'retry' as const : 'look' as const] : []),
    ...((is.changed !== undefined && was?.changed !== is.changed) || (is.text !== undefined && !!was && wordsMoved(id, ledger, now)) ? ['words' as const] : []),
    ...(is.line !== undefined && was?.line !== is.line ? ['type' as const] : []),
  ];
};

/** #3770: the entry a set has under an id its def was renamed from, nearest first; null when it has none. */
export const formerEntry = (ledger: Ledger, id: string): LedgerEntry | null => {
  for (const from of formerDefIds(id)) if (ledger[from]) return ledger[from];
  return null;
};

/** The sets whose read needs their plans printed now: the engine moved past an entry that carries a print, or (#5879)
 *  another build wrote it, and the revision did not move by one that reaches the set. The caller prints only these (projecting a set is the costly part), then calls `dueOf`. */
export const needsPrint = (ledger: Ledger, present: readonly string[], now: (def: string) => LedgerEntry | null): string[] =>
  present.filter((id) => {
    const was = ledger[id];
    const is = was && was.print ? now(id) : null;
    return !!is && !reaches(id, was.rev, is.rev) && (was.engine !== is.engine || otherBuild(was, is));
  });

/**
 * Each of `present`'s sets, read against the ledger. `now` is the entry a set built now would get, without its print;
 * `print` is the print of the plans it would be drawn from now, asked only for the sets `needsPrint` names.
 */
export const dueOf = (ledger: Ledger, present: readonly string[], now: (def: string) => LedgerEntry | null, print: (def: string) => PlanPrint | null = () => null,
  /** #2956: the present sets whose updates are off, read off each set node (`updates-off.ts`), by def id. */
  off: Readonly<Record<string, 'auto' | 'designer' | 'list'>> = {},
  /** #4809: the present lead sets the read's panel census found with no usage panel, while usage panels are added. */
  unpaneled: readonly string[] = [],
  /** #5012: the present sets the read found moved away from their labels, backdrop or usage panel (`set-moved.ts`). */
  moved: readonly string[] = [],
  /** #6967: the present sets holding a turned-off size an earlier update kept, that the check would now offer to remove. */
  freed: readonly string[] = []): Record<string, SetDue> => {
  const out: Record<string, SetDue> = {};
  for (const id of present) {
    const was = ledger[id];
    const is = now(id);
    // A SET RECORDED ONLY UNDER AN EARLIER ID (#3770): built before its def was renamed (#2759, #3148), so the file still
    // holds it under that id, and nothing has updated it since (an update records it under the current one). Its rename
    // is a change the update makes, so it is due whatever else moved; read as unrecorded, it was never in Update file's
    // check, and a set nesting it read "this file doesn't have" a set the file holds.
    if (!was && is && formerEntry(ledger, id)) { out[id] = { state: 'due', reason: 'engine', moved: { parts: [], added: [], dropped: [], set: false } }; continue; }
    if (!was || !is) { out[id] = { state: 'unrecorded' }; continue; }
    if (reaches(id, was.rev, is.rev)) { out[id] = { state: 'due', reason: 'executor' }; continue; }
    if (was.engine === is.engine) {
      // #5918: within one build only the brand moves a def. Under another build its words can move alone, which no layer
      // shows, so the plans decide below; what the words do reach, the description and the usage panel, is read after.
      if (was.def !== is.def && (!was.print || !otherBuild(was, is))) { out[id] = { state: 'due', reason: 'definition' }; continue; }
      // #5879: the plans can move under one version and def, but not within one build. An entry with no print has none to compare.
      if (!was.print || !otherBuild(was, is)) { out[id] = { state: 'current' }; continue; }
    }
    // Q811 A: the engine moved, or (#5879) another build drew the set. Due only when the drawing would: the print of the plans, not the version. An entry with
    // no print is due with nothing named, so the next update records it (finding 1, above).
    if (!was.print) { out[id] = { state: 'due', reason: 'engine' }; continue; }
    const p = print(id);
    out[id] = !p ? { state: 'unrecorded' }
      : p.plan === was.print.plan ? { state: 'current' }
      : was.engine === is.engine && was.def !== is.def ? { state: 'due', reason: 'definition' }
      : { state: 'due', reason: 'engine', moved: movedOf(was.print, p) };
  }
  // A KEPT SIZE NOTHING USES ANY MORE (#6967): its set was recorded as built while something used it, and no entry sees its
  // instances move since. Due for the brand's settings, as it is when the instances move before the update.
  for (const id of freed) if (out[id]?.state === 'current') out[id] = { state: 'due', reason: 'definition' };
  // THE DESCRIPTION (#4895): a set otherwise current is due when the description Prism3 writes on it moved since its
  // entry was recorded, or its entry predates the record. Neither the def hash nor the print sees it, so without this
  // the panel never listed the set, and Update file never rewrote a description the dry run (`descriptionDue`) names.
  // The check then decides: a description a designer edited is kept, and the update records the set either way.
  for (const id of present) {
    const is = now(id);
    if (out[id].state === 'current' && is?.desc !== undefined && ledger[id]?.desc !== is.desc) out[id] = { state: 'due', reason: 'description' };
  }
  // A SET MOVED AWAY FROM ITS FURNITURE (#5012, Q5012.1 B): a set otherwise current is due when the read found it moved
  // from the labels, backdrop or usage panel drawn for it (`set-moved.ts`). Neither the entry nor the print sees where a
  // set sits, so without this the panel never listed it, and its furniture stayed behind while the bridge's dry run
  // (`furnitureDue`, `docPanelDue`) named it. The check then decides what is drawn. Before the panel credit, so a moved
  // set reads `moved`, the reason its row names.
  for (const id of moved) if (present.includes(id) && out[id]?.state === 'current') out[id] = { state: 'due', reason: 'moved' };
  // LABELS FIGMA REFUSED (#6016): nothing else here sees that the last write left them out.
  for (const id of present) { if (out[id].state === 'current' && ledger[id]?.undrawn) out[id] = { state: 'due', reason: 'labels' }; }
  // THE FORMAT-DUE CREDIT (#3205): a set otherwise current is due when its usage panel was last checked at another
  // panel format than today's. The panel's drawing moved, not the set's, so nothing else here sees it; without this the
  // set is never in Update file's check, and its panel is never offered or redrawn. A set due for another reason is
  // checked anyway, and the check reads the panel's own plan (`docPanelDue`). THE BLOCK'S CREDIT (#2889, owner decision
  // A): the same when the panel's "Last changed in" block reads differently now, which a fold can do to a set it leaves
  // current; a fold that leaves the block's text alone leaves the set current. THE TYPE'S CREDIT (#5250): the same when
  // the template's label or description line height moved, a brand's type change, so the part discs line up again. THE WORDS' CREDIT (#5918):
  // the same when the words the panel shows moved (`wordsMoved`). NOT A SET WITH NO PANEL (#4809): the credit
  // brings a drawn panel up to date, and a set the census found without one has none to bring. Update file's Usage panels
  // group lists it (#3137) and its update draws the panel, so the set is listed once, there, never as Due as well.
  for (const id of present) {
    if (unpaneled.includes(id)) continue;
    const is = now(id);
    if (out[id].state === 'current' && is && panelBehind(id, ledger, now).length) out[id] = { state: 'due', reason: 'panel' };
  }
  // KEPT EDITS (#3421, Q39 A): a set its last update recorded with changes held back by kept hand edits is never read as
  // current: it is listed under Kept edits until a later update writes those changes or accepts the edits. A set due for
  // another reason reads due: its update meets the same edits again, and its check names them.
  for (const id of present) {
    const held = ledger[id]?.held;
    if (out[id].state === 'current' && held) out[id] = { state: 'kept', held };
  }
  // UPDATES OFF (#2956): read over every other state. The update leaves such a set as it is, so neither its due reason
  // nor its kept edits are work for this run; once updates are back on, the next read gives it its own state again.
  for (const id of present) if (off[id]) out[id] = { state: 'off', by: off[id] };
  return out;
};

/**
 * THE QUIET RE-RECORD (Q811 A): the sets `dueOf` read `current` although their entry names another engine, (#3101)
 * another revision or (#5879) another build, or carries no print yet (an entry from before Q811 A, under today's engine), each with the entry
 * it gets now. `now` here carries the print. Recorded by the next write, never by a read
 * (`main.ts`, `restampQuiet`).
 */
export const quietOf = (ledger: Ledger, due: Readonly<Record<string, SetDue>>, now: (def: string) => LedgerEntry | null): Record<string, LedgerEntry> => {
  const out: Record<string, LedgerEntry> = {};
  for (const [id, d] of Object.entries(due)) {
    const was = ledger[id];
    if (d.state !== 'current' || !was) continue;
    const e = now(id);
    // #5918: the entry takes today's def, so one that never named its panel's words says here that they may have moved.
    if (e && outdated(was, e)) out[id] = e.panel === undefined && was.panel !== undefined && was.text === undefined && wordsMoved(id, ledger, now) ? { ...e, text: '' } : e;
  }
  return out;
};
