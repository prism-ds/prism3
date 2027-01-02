/**
 * Update file's model (#2909 IA v2 phase 1): the checklist, and the run that works through it. Pure, no DOM, so
 * `test-update-file.ts` drives it in Node.
 *
 * THE CHECKLIST (owner decisions Q2909.2 A, Q2909.5 A, Q668 A). Update file is the plugin's one global write. It always
 * opens the checklist, even when only the theme is to be written (Q2909.2 A). Its items, in the order they run:
 *   · Set up file, on a file that is not set up: the first checklist on such a file is the setup (Q668 A). Since #3467
 *     (Q3 A) also on a set-up file while the host's read lists something setup owns that the file lacks
 *     (`setupIncomplete`): there it opens unticked, and names what is missing;
 *   · Theme: the brand's variables and styles (today's Apply Theme), ticked only when the file's variables differ from
 *     the brand, the signal the badge counts (`themeDueOf`, #3422 Q44 A); else unticked and "Up to date", and still
 *     tickable to apply it again. A file that is not set up holds no brand, so its Theme is always ticked;
 *   · To add (#3129, Q832 A, Q3129.7–10 A): the file's add queue, the sets chosen on Components, in Components' order
 *     and with its names (`queuedOf`). A queued set runs: its row has no tick, only Remove, and Remove all from two
 *     rows up. A file that is not set up starts with nothing queued and offers Add all, which writes every set it lacks
 *     into the queue. Building stays add-only underneath: a set the file holds is only ever updated in place;
 *   · Due: each set the as-built ledger reads as due, ticked, updated in place (phase 2, Q2909.8 A), with the one choice
 *     for hand edits (Keep mine, the default, or Use Prism3's);
 *   · Usage panels (#3137, Q3137.1 A, Q3137.2 A): while Documentation has panels on, each family whose lead set is in the
 *     file and has no live panel (`panelSetsOf`), less the Due sets and the queue, whose own runs draw the panel. One tick
 *     for the group, on by default. The panels ride the in-place update, scoped to these sets: the step's defs are the
 *     ticked Due sets and these (`updateDefsOf`), so the scoped check reads them and the page re-spaces to make room;
 *   · Style guides: drawn with Documentation's saved settings (Q2909.23 A). #4762 (owner decisions, 2026-12-02): as
 *     Components, listed while Docs' add action has queued a table the file lacks, or a table the file holds is stale
 *     (`guidesRunOf` in `style-guides.ts`), and then ticked (`guidesTickedOf`), as To add runs and Due opens ticked. A
 *     first run with nothing added offers nothing. Its chip counts the tables the step will draw (#4480 Q2 A).
 * The cover is not an item of its own: it follows Documentation's switch, drawn by Set up file. Nor is a panel a set gains
 * by being added or updated: its build or update draws it.
 * A run that sets the file up and writes its theme ends with one more step, `cover` (#3308, Q3308.4 A): Set up file,
 * run first, has no brand to draw the cover with, so the run draws the cover and About this library last, through the
 * in-place update over no sets, whose finish draws both (`finishAbout` in the plugin).
 *
 * WHAT IS DUE (Q2909.8 A): the as-built ledger says, from one root read (`file-sets`' `due`). A set the ledger holds no
 * entry for (built before it, or by hand) reads "Not checked yet", and the checklist offers to check it. As the checklist
 * opens it runs the full check over the due sets only (`update-check`), so its counts and the hash the update echoes are
 * exact; an update waits on that answer. Hand edits are a status of their own, never a warning: the background pass after
 * load fills them in (`hand-edits`), and the update keeps them unless the person chooses otherwise.
 *
 * THE RUN works through the ticked items one at a time, in order, and stops after a step that fails (its verdict is not
 * `ok`), or after the step running when Stop is asked for. `main.ts` starts each step and reports its verdict here.
 */
import type { Catalog } from './component-catalog';
import { endingOf } from './run-ending';
import { displayNameOf, inListOrder, isPrivate, ltrIdOf, neededOf } from './component-groups';
import type { ChangeKinds, CheckedSetView, FacetView, ListedEditView, MovedView, SetDueView, ThemeEditChoice, ThemeEditsView } from '../write-adapter';
import type { PruneGroups, PruneHold, PruneWhy, SetResult } from '../../../plugin/src/messages';
import type { ThemeDetail } from '../../../plugin/src/theme-detail';
import { keeps, type OutputChoice } from '../../../plugin/src/output-choice';
import { andList, byWhy, dueSetsOf, keptSetsOf, offSetsOf, keptRunOf, unrecordedOf, panelSetsOf, themeDueOf, guidesTickedOf, defaultTicks, blockedDueOf, updatableOf, recheckFirst, updateDefsOf, checkScopeOf, queueListOf, setupRowOf } from './update-scope';

/** #4994 PR A: the update step's scope rules live in `update-scope.ts`, shared with the plugin's main thread. */
export { byWhy, dueSetsOf, keptSetsOf, offSetsOf, keptRunOf, unrecordedOf, panelSetsOf, themeDueOf, guidesTickedOf, defaultTicks, blockedDueOf, updatableOf, recheckFirst, updateDefsOf, checkScopeOf, queueListOf, setupRowOf };
export type { CatalogOrder } from './update-scope';

/** `update` is the in-place update of the due sets (Q2909.8 A); `sets` builds the add queue (#3129); `cover` draws the
 *  cover and About this library at the end of a run that sets the file up and writes its theme (#3308, Q3308.4 A). */
export type StepKey = 'setup' | 'theme' | 'update' | 'sets' | 'guides' | 'specs' | 'cover';
/** Run order. */
export const STEP_ORDER: readonly StepKey[] = ['setup', 'theme', 'update', 'sets', 'guides', 'specs', 'cover'];

/** What the checklist reads when it opens: the file's sets, whether it is set up, and what the ledger says is due
 *  (`file-sets`). */
export type FileSets = { readonly present: readonly string[]; readonly setUp: boolean; readonly error: string | null;
  /** #6013: a newer Prism3 wrote the file: `error` is the host's words for it, to show as they are. */
  readonly newer?: true; readonly due: Readonly<Record<string, SetDueView>>;
  /** #3110: the host's answer at open, from the as-built ledger alone, before any page loaded: the sets the ledger names,
   *  not every set the file holds. A set it does not name reads Checking until the full read lands, and the checklist
   *  waits for that read. */
  readonly partial?: boolean;
  /** #3110: one of the host's own reads after open (the ledger's, then the file's against the stored brand), not an
   *  answer to the panel's request. */
  readonly atOpen?: boolean;
  /** #5510: the file has no Arabic type yet, and the right-to-left sets of the brand it was measured against (`waitsForTheme`). */
  readonly noArabicType?: true;
  readonly rtlSets?: readonly string[];
  /** #3467 (Q3 A, Q4 A): what Set up file would build on this file now, by name (the host's `setup-incomplete.ts`). Beside
   *  `setUp`, which is unchanged; while it lists anything, the checklist offers Set up file (`setupOfferedOf`). */
  readonly setupIncomplete?: readonly string[];
  /** #3137 Q3137.3 A: while Documentation has panels on, the present sets that lead a family and have no live usage
   *  panel, and how many present sets lead one (`panelLeads`). Absent while panels are off, and on the ledger's read. */
  readonly unpaneled?: readonly string[];
  readonly panelLeads?: number;
  /** #4100: how many Prism3 icons the file holds that nothing builds any more. Absent when none. */
  readonly retired?: number;
  /** #4876: the components Docs keeps a spec for whose spec is to draw or behind. Absent when none. */
  readonly specs?: readonly string[];
  /** #5415: once a cover is added in Docs, that it is to draw or to bring current. Absent otherwise. */
  readonly cover?: 'missing' | 'stale' };

export type { HandEditChoice, Ticks } from './update-scope';
import type { HandEditChoice, Ticks } from './update-scope';

/** The sets the file could add: buildable, and not in the file, in catalog order. Components' boxes and Add all act on
 *  them (#3129). */
export const newSetsOf = (catalog: Catalog, f: Pick<FileSets, 'present'>): string[] => catalog.filter((e) => e.buildable && !f.present.includes(e.id)).map((e) => e.id);
/** The add queue as Update file shows it and the `sets` step builds it (#3129 Q833 A, Q3129.2 A, Q3129.3 A): the queued
 *  sets the file lacks and the engine can build, in Components' list order. */
export const queuedOf = (catalog: Catalog, f: Pick<FileSets, 'present'> | null, queue: readonly string[] | null): string[] =>
  f && queue ? inListOrder(catalog, queue.filter((id, i) => queue.indexOf(id) === i && !f.present.includes(id) && catalog.some((e) => e.id === id && e.buildable))) : [];
/** #4876: the components the Specs step draws, as the row counts them: the ones the file read lists and, of the sets this run
 *  adds (`adding`), each component Docs keeps a spec for, so a component built now gets its spec in the same run. */
export const specRunOf = (f: Pick<FileSets, 'specs'> | null, kept: OutputChoice | null, leads: readonly string[], adding: readonly string[]): string[] =>
  [...new Set([...(f?.specs ?? []), ...(kept ? adding.filter((id) => leads.includes(id) && keeps(kept, id)) : [])])];
/** #3306 Q3306.5 A: To add's "Also adds" names: the sets the queued ones nest (`neededOf`, derived on read, never stored) that the
 *  file lacks. Each set once, as Components names it, in its list order. A private `_` part is still built but never named here
 *  (owner, B). The badge does not count these, and the `sets` step does not list them. */
export const alsoAddsOf = (catalog: Catalog, f: Pick<FileSets, 'present'> | null, queue: readonly string[] | null): string[] =>
  f && queue ? inListOrder(catalog, [...neededOf(catalog, queuedOf(catalog, f, queue), f.present).keys()].filter((id) => !isPrivate(id))).map((id) => displayNameOf(catalog, id)) : [];
/** #6631: WHAT THE PERSON CHOSE IN THE QUEUE, held apart from the ticks drawn, so a new reading of the file never undoes it.
 *  `own`: each row whose checkbox they pressed, by set id or `item=<row>`, whether or not the row is listed now. `cleared`:
 *  they cleared the list, so a row they never pressed is out, one that arrives later included. #6788: null in `own` is a tick
 *  already used (`ticksUsed`): the clear no longer holds that row, which follows its default. `kept`: `Ticks.kept`. */
export type Picks = { readonly cleared: boolean; readonly own: ReadonlyMap<string, boolean | null>; readonly kept: Ticks['kept'] };
export const NO_PICKS: Picks = { cleared: false, own: new Map(), kept: new Map() };
/** #4882 (Q-DX2 A): what Docs' Update file starts from: the Docs rows, and nothing else in the Queue. */
export const DOCS_PICKS: Picks = { cleared: true, own: new Map(['panels', 'guides', 'specs', 'cover'].map((k) => [`item=${k}`, true])), kept: new Map() };
/** #4882: `held`, the choices put aside while Docs' list shows, with what the person has since changed on that list, from `was`
 *  to `now`. So a tick made there stays, as one made in Updates does (#6631), and Docs' own ticks don't. */
export const picksOver = (held: Picks, was: Picks, now: Picks): Picks => {
  const over = <V>(h: ReadonlyMap<string, V>, a: ReadonlyMap<string, V>, b: ReadonlyMap<string, V>): ReadonlyMap<string, V> => {
    const out = new Map(h);
    for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k)) { if (b.has(k)) out.set(k, b.get(k)!); else out.delete(k); }
    return out;
  };
  return { cleared: was.cleared === now.cleared ? held.cleared : now.cleared, own: over(held.own, was.own, now.own), kept: over(held.kept, was.kept, now.kept) };
};
/** Whether a row is in: as the person left it, else its default, else out once they cleared the list. */
export const pickedOf = (p: Picks, key: string, byDefault = true): boolean => {
  const own = p.own.get(key);
  return own ?? (byDefault && (own === null || !p.cleared));
};
export const withPick = (p: Picks, ids: readonly string[], on: boolean | null): Picks => {
  const own = new Map(p.own);
  for (const id of ids) if (on === null) own.delete(id); else own.set(id, on);
  return { ...p, own };
};
/** #6788: each of `keys` ticked by hand is used: the tick is gone, so it writes nothing again, and the row is not held. An
 *  untick stays. */
export const ticksUsed = (own: Picks['own'], keys: readonly string[]): Picks['own'] =>
  new Map([...own].map(([k, on]) => [k, on && keys.includes(k) ? null : on]));
/** #6788: a new clear of the list holds every row again, one whose tick was used included. */
export const cleared = (p: Picks): Picks => ({ ...p, cleared: true, own: new Map([...p.own].filter(([, on]) => on !== null)) });
/** After a run: the ticks it carried out are used up, so none writes the same row again. Every untick stays, and so does the
 *  tick of a row the run never reached or that failed. */
export const picksAfter = (p: Picks, done: readonly string[]): Picks =>
  ({ ...p, own: ticksUsed(p.own, done), kept: new Map([...p.kept].filter(([k]) => !done.includes(k))) });
/** The ticks a reading of the file draws: its defaults (`defaultTicks`) under the person's choices, over the sets it lists. A set
 *  it doesn't list with a checkbox is one a hand-edit choice alone puts in (a Kept edits row), so one the person took out has none. */
export const ticksWith = (d: Ticks, p: Picks, sets: readonly string[]): Ticks => {
  const item = (k: 'setup' | 'theme' | 'guides' | 'panels' | 'specs' | 'cover'): boolean => pickedOf(p, `item=${k}`, d[k]);
  return { ...d, setup: item('setup'), theme: item('theme'), guides: item('guides'), panels: item('panels'), specs: item('specs'), cover: item('cover'),
    update: new Set(sets.filter((id) => pickedOf(p, id))), kept: new Map([...p.kept].filter(([id]) => sets.includes(id) || pickedOf(p, id))) };
};
/** #2956: the quiet reason line under an Updates off set: only when it turned off by itself (`auto`), else null. */
export const offReasonOf = (d: SetDueView | undefined): string | null => (d?.state === 'off' && d.by === 'auto' ? UPDATE_COPY.offReason : null);
/** #5510 (owner decision Q-RC11 A): why a right-to-left set waits for a later update while Theme isn't in this one, or null
 *  when it doesn't: the file has no Arabic type yet, or its saved brand, which a build reads, doesn't list the set (review of
 *  #6604). Theme writes both. */
export const waitsForTheme = (f: Pick<FileSets, 'noArabicType' | 'rtlSets'>, id: string, theme: boolean): string | null =>
  theme || ltrIdOf(id) === id ? null : f.noArabicType ? UPDATE_COPY.waitsForTheme : f.rtlSets?.includes(id) ? null : UPDATE_COPY.waitsForList;
/** A row under Updates off: its quiet reason line, and whether "Turn updates back on" is offered. */
export type OffRow = { readonly id: string; readonly line: string | null; readonly turnOn: boolean };
/** #2956: the sets whose updates are off. #5510 (owner decision L8 A):
 *  then the right-to-left sets the file holds that a brand doesn't list, the one on screen or the one the file was measured
 *  against. Without Theme those can differ (review of #6604), and one only the file's leaves out waits for Theme. Neither can be
 *  turned on from here, and their parts go unnamed. */
export const offRowsOf = (catalog: Catalog, f: Pick<FileSets, 'present' | 'due' | 'noArabicType' | 'rtlSets'>): OffRow[] => {
  const has = (id: string): boolean => catalog.some((e) => e.id === id), byList = (id: string): boolean => { const d = f.due[id]; return d?.state === 'off' && d.by === 'list'; };
  const unlisted = f.present.filter((id) => ltrIdOf(id) !== id && (byList(id) || !has(id)));
  return [
    ...offSetsOf(catalog, f).filter((id) => !unlisted.includes(id)).map((id) => ({ id, line: offReasonOf(f.due[id]), turnOn: true })),
    ...unlisted.filter((id) => !isPrivate(id)).map((id) => ({ id, line: has(id) ? waitsForTheme(f, id, false) : UPDATE_COPY.offUnlisted, turnOn: false })),
  ];
};
/** #3421: the per-set choices the update step carries (`UpdateChoices.sets`): one for each Kept edits set it runs. */
export const keptChoicesOf = (t: Pick<Ticks, 'kept'>, defs: readonly string[]): Record<string, HandEditChoice> =>
  Object.fromEntries([...t.kept].filter(([id, c]) => c !== 'keep' && defs.includes(id)));
/** Whether Update file's checklist is still waiting on the file (#3110): no answer since it asked (`asked`, the reading
 *  from before it did), or only the host's own reads after open. Those are the ledger's, which can miss a set the file
 *  holds, and the file's against the stored brand, which can land after the checklist asked (Q699 A: it measures
 *  against the panel's). The checklist shows "Checking the file…" meanwhile. */
export const awaitingRead = (f: FileSets | null, asked: FileSets | null | undefined): boolean =>
  !!f?.partial || (asked !== undefined && (f === asked || !!f?.atOpen));
/** How many due sets a ledger read finds (Q2909.8 A). */
export const dueCount = (catalog: Catalog, f: FileSets | null): number => (f && !f.error ? dueSetsOf(catalog, f).length : 0);

/** The badge's live recount (#3081 Q810 A, `file-due`): what is due against the brand the panel holds, and `theme`:
 *  the file does not hold that brand, so Apply Theme would change it. */
export type LiveDue = { readonly present: readonly string[]; readonly theme: boolean; readonly error: string | null; readonly due: FileSets['due'];
  /** #5198 slice 2: what Theme would change, from the file's value record against the panel's brand (`theme-record.ts`);
   *  null or absent with no whole record, or with nothing due. */
  readonly themeDetail?: ThemeDetail | null;
  /** #4472: the added brands the file holds, by slug; absent when it isn't known. */
  readonly brands?: readonly string[];
  /** #6017: the font families the last Theme run lacked: still missing, or, with `theme` true, here now and why it is due. */
  readonly themeFonts?: readonly string[];
  /** #3137: as `FileSets`' own, from the last full read's census. */
  readonly unpaneled?: readonly string[]; readonly panelLeads?: number;
  /** #4876, #5415: as `FileSets`' own. */
  readonly specs?: readonly string[];
  readonly cover?: 'missing' | 'stale' };
/** What the badge on Update file counts (#3081 Q810 A, #3129): everything Update file would change. That is the add
 *  queue (the queued sets the file lacks), each due set, and one item for unapplied Theme changes. It reads the live
 *  recount once one has answered, so a changed setting moves it before the checklist opens. Before that, or when the
 *  recount could not read the file, it reads the ledger read at load, with no Theme item, because only the recount
 *  compares the file's brand with the panel's. */
/** #3137 Q3137.4 A: the Usage panels group counts as one item (`panels`), however many sets it lists. #4762: so does the
 *  Style guides row (`guides`), while it is listed, and so ticked: the badge counts what the checklist opens ticked. */
export type BadgeParts = { readonly add: number; readonly due: number; readonly theme: boolean; readonly panels: boolean; readonly guides: boolean;
  /** #6562: Set up file, one item on a file that isn't set up, where its row starts checked. */
  readonly setup: boolean;
  /** #4876: the Specs row, one item while listed. */
  readonly specs: boolean;
  /** #5415: the Cover row, one item while listed. */
  readonly cover: boolean };
/** #3422 Q44.2 A (the review's recommendation; the owner's to confirm): whether the live recount measured the file and
 *  found it matching the brand. Only then does the Theme row read "Up to date". Before the first answer, when it could
 *  not read the file, or on the demo brand (no recount is shown), nothing was compared, so the row has no tag. */
export const themeMatchesOf = (live: LiveDue | null): boolean => !!live && !live.error && !live.theme && !live.themeFonts?.length;
/** #6017: the Theme row's line about the fonts its last run lacked, or null when it lacked none. */
export const themeFontsLine = (live: LiveDue | null): string | null =>
  live && !live.error && live.themeFonts?.length ? (live.theme ? UPDATE_COPY.themeFontsBack : UPDATE_COPY.themeFontsMissing)(live.themeFonts) : null;
/** `guides`: how many tables the Style guides step would draw (`guidesRunOf`) as the host last listed the file's tables,
 *  null before it has listed them (it lists them as Update file or Docs › Style guides opens, not at load). */
export const badgeParts = (catalog: Catalog, f: FileSets | null, live: LiveDue | null, queue: readonly string[] | null, guides: number | null = null): BadgeParts => {
  // #6562 (owner A, 2026-12-31): on a file that isn't set up, Set up file and Theme both start checked (`defaultTicks`), so
  // both are counted. A set-up file that lacks something lists Set up file unchecked, and an update leaves it: not counted.
  // Only the file's whole read knows: the ledger's read at open (`partial`) says `setUp: false` without having looked.
  const setup = !!f && !f.error && !f.partial && !f.setUp;
  if (live && !live.error) return { setup, add: queuedOf(catalog, live, queue).length, due: dueCount(catalog, { present: live.present, setUp: true, error: null, due: live.due }), theme: setup || themeDueOf(live), panels: panelSetsOf(catalog, live, queue).length > 0, guides: guidesTickedOf(guides), specs: !!live.specs?.length, cover: !!live.cover };
  return { setup, add: f && !f.error ? queuedOf(catalog, f, queue).length : 0, due: dueCount(catalog, f), theme: setup, panels: !!f && !f.error && panelSetsOf(catalog, f, queue).length > 0, guides: guidesTickedOf(guides), specs: !!f && !f.error && !!f.specs?.length, cover: !!f && !f.error && !!f.cover };
};
/** The parts as one count: the number in the Updates button's circle (#5950). */
export const badgeSum = (p: BadgeParts): number =>
  p.add + p.due + [p.setup, p.theme, p.panels, p.guides, p.specs, p.cover].filter(Boolean).length;
export const badgeCount = (catalog: Catalog, f: FileSets | null, live: LiveDue | null, queue: readonly string[] | null = null, guides: number | null = null): number => {
  return badgeSum(badgeParts(catalog, f, live, queue, guides));
};
/** How long the panel waits after the last change before it asks for the recount (#3081): one ask for a burst of
 *  edits, such as a slider drag or typing, never one a keystroke. */
export const DUE_DEBOUNCE_MS = 250;

/** #4762: the ticks a run reads. A Style guides tick left on from when the row was listed is dropped once the row is not
 *  (the host listed the tables again and none needs drawing), so no step runs that the checklist no longer shows. */
export const listedTicks = (t: Ticks, guides: number | null): Ticks => (t.guides && !(guides !== null && guides > 0) ? { ...t, guides: false } : t);

/** #3467 (Q3 A): whether the checklist offers Set up file: on a file that is not set up (Q668 A), ticked by default, and
 *  on a set-up file while the host's read lists something setup owns that the file lacks (`setupIncomplete`), unticked. */
export const setupOfferedOf = (f: Pick<FileSets, 'setUp' | 'setupIncomplete'>): boolean => setupRowOf(f) !== null;

/** The steps a set of ticks runs, in order. Set up file is a step only while it is offered (`setupOfferedOf`); `sets`
 *  only while it has a set to build (the add queue, `queuedOf`); `cover`
 *  after Set up file and Theme both run on a file that is not set up (#3308, Q3308.4 A), or (#5415) for a Cover row left
 *  in. `retire` (#4100): icons are ticked for removal, which the
 *  update step does, so it runs with no set to update too. `specs` (#4876): the Specs row is listed (`specRunOf`). */
export const stepsOf = (t: Ticks, f: FileSets, queued: readonly string[], retire = false, specs = false): StepKey[] =>
  STEP_ORDER.filter((k) => (k === 'setup' ? setupOfferedOf(f) && t.setup : k === 'sets' ? queued.length > 0 : k === 'update' ? t.update.size > 0 || retire
    : k === 'specs' ? t.specs && specs : k === 'cover' ? (!f.setUp && t.setup && t.theme) || (t.cover && !!f.cover) : t[k]));

/** The brand Update file's due read, its check and its update measure against (Q699 A, #3023 Q701 B): the panel's when
 *  the run's steps include Theme, which stores it before the update; else nothing, and the host reads the file's stored
 *  brand, the one the run leaves in the file. So the counts shown are the ones written, and the next load agrees. */
export const brandFor = <B>(theme: boolean, panel: B): B | undefined => (theme ? panel : undefined);

/** #4100: which offer the person ticked, as one key. The tick holds only while the offer lists the same icons: a check
 *  that lists others (Theme unticked, so another icon map) reads unticked again, since nobody agreed to that list. */
export const retireKey = (r: { readonly offer: readonly { readonly id: string }[] } | null | undefined): string | null =>
  r?.offer.length ? r.offer.map((x) => x.id).sort().join(' ') : null;

/** #5556: the removal offered for the sets this run updates, and its tick's key, as `retireKey`: a list that changes under
 *  the tick reads unticked again. */
export const sizesOfferFor = <O extends { readonly def: string }>(r: { readonly offer: readonly O[] } | null | undefined, defs: readonly string[]): O[] => (r?.offer ?? []).filter((x) => defs.includes(x.def));
export const sizesKey = (offer: readonly { readonly def: string; readonly sizes: readonly string[]; readonly variants: number }[]): string | null => (offer.length ? offer.map((x) => `${x.def}=${x.sizes.join()}=${x.variants}`).join(' ') : null);

/** #6824: each set the update writes as the person's check read it, for the plugin to hold it to: one that isn't so any more
 *  waits by itself, and the rest go on. `now` is the last check, which for fewer sets than were reviewed is one of its own.
 *  #3421: a set reviewed as blocked only by Theme's variables and styles reads otherwise once Theme wrote them, so it is held to
 *  `now`. One either check couldn't read has no entry, and waits. */
export const seenOf = (defs: readonly string[], reviewed: readonly CheckedSetView[], now: readonly CheckedSetView[]): Record<string, readonly [hash: string, drawn: string, edited: readonly string[]]> =>
  Object.fromEntries(defs.flatMap((id) => {
    const was = reviewed.find((c) => c.def === id), is = now.find((c) => c.def === id);
    return was && is ? [[id, [was.themeBlocked ? is.hash : was.hash, is.drawn ?? '', [...new Set(was.list?.flatMap((e) => (e.member ? [e.member] : [])))]] as const] as const] : [];
  }));
/** #6824: the sets under Can't update that the update leaves out, the ones the check couldn't read included, so a set that waits for one
 *  says so rather than to update both together. */
export const blockedOut = (defs: readonly string[], reviewed: readonly CheckedSetView[], refused: readonly string[]): string[] =>
  [...reviewed.filter((c) => c.blocked).map((c) => c.def), ...refused].filter((d) => !defs.includes(d));
/** #7086: the sets whose last check, made after Theme, breaks something for files using the library that the person's check didn't
 *  list: the button's count was their acknowledgement, so these wait and are asked about again. */
export const unshownBreaks = (defs: readonly string[], reviewed: readonly CheckedSetView[], now: readonly CheckedSetView[]): string[] =>
  defs.filter((id) => {
    const shown = new Set(reviewed.find((c) => c.def === id)?.changes?.breaking);
    return !!now.find((c) => c.def === id)?.changes?.breaking?.some((b) => !shown.has(b));
  });
/** #6631: the run's choices less any made over other hand edits than its check again reads. A set Theme unblocked is
 *  held to that check (`seenOf`), so only its edits made since are looked for. A dropped choice is Keep's: the edits
 *  stay, and the set's row says so once the run ends. */
export const choicesHeld = (sets: Readonly<Record<string, HandEditChoice>> | undefined, reviewed: readonly CheckedSetView[], now: readonly CheckedSetView[]): { readonly sets: Record<string, HandEditChoice>; readonly dropped: ReadonlyMap<string, DroppedChoice> } => {
  const kept: Record<string, HandEditChoice> = {}, dropped = new Map<string, DroppedChoice>();
  for (const [id, choice] of Object.entries(sets ?? {})) {
    const was = reviewed.find((c) => c.def === id), is = now.find((c) => c.def === id);
    if (was && is && was.edits === is.edits) kept[id] = choice; else dropped.set(id, { choice, edits: is?.edits ?? null });
  }
  return { sets: kept, dropped };
};
/** A choice as the panel's words have it. */
const choiceWord = (c: HandEditChoice): string => (typeof c === 'object' ? 'Stop listing' : UPDATE_COPY.handChoice[c]);
/** The variants of a set whose edits stop being listed. */
export const unlistOf = (c: HandEditChoice | undefined): readonly string[] => (typeof c === 'object' ? c.unlist : []);
/** A choice dropped, and the hand edits (`CheckedSetView.edits`) the check that dropped it read. */
export type DroppedChoice = { readonly choice: HandEditChoice; readonly edits: string | null };
/** #5484: a set's edits, one entry to a variant, in the order they were read. */
export const editsByVariant = (list: readonly ListedEditView[]): { readonly variant: string; readonly member?: string; readonly edits: readonly ListedEditView[] }[] => {
  const by = new Map<string, ListedEditView[]>();
  for (const e of list) by.set(e.member ?? e.variant, [...(by.get(e.member ?? e.variant) ?? []), e]);
  return [...by.values()].map((edits) => ({ variant: edits[0].variant, ...(edits[0].member !== undefined ? { member: edits[0].member } : {}), edits }));
};
/** #5484: up to this many variants show as the list opens; past it, the rest are one press away, and the press says how many. */
export const EDITS_INLINE = 8;
/** #3137 Q3137.5 A: up to this many names show inline in the Usage panels group; past it, under a closed disclosure. */
export const PANELS_INLINE = 6;
/** A set's statuses, as Components' list and the checklist show them (Q2909.8 A): Not in file, or To add once it is in
 *  the add queue (#3129 Q3129.4 A), or Needed while a queued set nests it (#3306 Q3306.2 A; Components reads that from
 *  `neededOf`, this function never returns it); or Due; Hand-edited (first class, beside Due when both); Not checked yet; Checking
 *  while the background pass has not reached it, or, for a set the ledger does not name, while the file is still being
 *  read (#3110); else Up to date. Empty before the host has said anything. */
export type SetStatus = 'queued' | 'needed' | 'new' | 'due' | 'kept' | 'off' | 'hand' | 'unchecked' | 'checking' | 'current';
export const statusesOf = (id: string, f: FileSets | null, hand: ReadonlyMap<string, { readonly edited: number }>, pass: 'idle' | 'running' | 'done', queue: readonly string[] | null = null): SetStatus[] => {
  if (!f || f.error) return [];
  if (!f.present.includes(id)) return f.partial ? ['checking'] : queue?.includes(id) ? ['queued'] : ['new'];
  const due = f.due[id]?.state ?? 'unrecorded';
  const h = hand.get(id);
  const out: SetStatus[] = [];
  if (due === 'due') out.push('due');
  // #3421 (Q39 A): kept edits over changes the plan makes, listed until resolved.
  if (due === 'kept') out.push('kept');
  // #2956: Updates off, beside Hand-edited when both: the update leaves it as it is.
  if (due === 'off') out.push('off');
  if (h && h.edited > 0) out.push('hand');
  if (due === 'unrecorded') out.push('unchecked');
  if (!h && pass === 'running' && due !== 'unrecorded') out.push('checking');
  return out.length ? out : ['current'];
};

/** #4992 S2: a Queue row's state while a run goes. */
export type RowRunState = 'done' | 'running' | 'waiting';
/** #4992 S2: what the run out is doing now, for the drawer's rows (`main.ts` reads it from the run, the build queue and
 *  the host's readings): the build queue's sets that have a result and the one it is building; the running step's own
 *  words and, where the step counts its own work (a set's variants, Apply Theme's stages, the style guides' tables), how
 *  far it has got; the run's clock; and "Still working on …", or the throttling note, when the strip says one. */
export type RunNow = {
  readonly built: readonly string[];
  /** #4992 S2 (owner call 12): the build queue's sets whose result failed, and those built with problems. */
  readonly failed: readonly string[];
  readonly issues: readonly string[];
  readonly building: string | null;
  readonly line: string | null;
  readonly fill: { readonly done: number; readonly total: number } | null;
  readonly clock: string;
  readonly still: string | null;
};

export type StepResult = { readonly step: StepKey; readonly ok: boolean; readonly headline: string;
  /** #3308: not clean, but the step did all it was asked: every queued set was built, some with problems. The run goes
   *  on to the next step; the verdict line says the step had problems. Never set with `ok`. #4067 `sets`: the update step's sets written to, its verdict's count. */
  readonly warn?: true; readonly sets?: number; /** #6801: it only drew usage sheets, how many components'. */ readonly usage?: number; /** #6801: Docs outputs it was to draw and didn't. */ readonly missed?: readonly ('usage' | 'cover')[];
  /** #6873: of a To add step that tried every set, how many failed. */ readonly failed?: number;
  /** #6761: the step wrote nothing and asked the person something. */ readonly asked?: true;
  /** #6724: the person's Stop left the step short, nothing having failed; `after`, the set it added last. */ readonly cut?: { readonly after: string | null } };
export type UpdateRun = {
  readonly steps: readonly StepKey[];
  /** The sets the `sets` step builds: the add queue, in Components' order (#3129). */
  readonly sets: readonly string[];
  /** The sets the `update` step updates in place, the check's hash it echoes, and the hand-edit choice. */
  readonly update: { readonly defs: readonly string[]; readonly previewHash: string; readonly handEdits: Ticks['handEdits'];
    /** #3421: each Kept edits set's own choice (`keptChoicesOf`). Absent when none. */
    readonly sets?: Readonly<Record<string, HandEditChoice>>;
    /** #4100: the icons ticked for removal, by node id. Absent when none. */
    readonly retire?: readonly string[];
    /** #5556: the sets ticked to remove their turned-off sizes, by def. Absent when none. */
    readonly dropSizes?: readonly string[] } | null;
  /** #5415: the Cover row was held, so every step of the run leaves the cover as it is. */
  readonly holdCover?: true;
  /** #6801: Docs' own Update file: every part of it draws Docs, and no component changes. */
  readonly docs?: true;
  /** #678: what the Theme step does with the variables somebody changed, and the list that was chosen over. */
  readonly edits?: ThemeEditChoice;
  readonly results: readonly StepResult[];
  readonly stopping: boolean;
  readonly done: boolean;
};

export const startUpdate = (steps: readonly StepKey[], sets: readonly string[], update: UpdateRun['update'] = null, holdCover = false, docs = false, edits?: ThemeEditChoice): UpdateRun =>
  ({ steps: [...steps], sets: [...sets], update, ...(holdCover ? { holdCover: true as const } : {}), ...(docs ? { docs: true as const } : {}), ...(edits ? { edits } : {}), results: [], stopping: false, done: steps.length === 0 });

/** #4882 (Q-DX7 A), #6615: whether a step failed (`endingOf`, the one place that says). */
export const stepFailed = (x: StepResult): boolean => endingOf(x) === 'failed';
/** #6801: the Docs outputs a run was to draw and didn't: a step that failed, and what a step that went on said it missed. A
 *  later step that draws an output again settles it (the cover's own step, after an update that drew it too). */
export const docsMissed = (results: readonly StepResult[]): ReadonlySet<'guides' | 'usage' | 'specs' | 'cover'> => {
  const OF = { update: 'usage', guides: 'guides', specs: 'specs', cover: 'cover' } as const;
  const out = new Set<'guides' | 'usage' | 'specs' | 'cover'>();
  for (const x of results) {
    const own = OF[x.step as keyof typeof OF];
    if (own) { if (stepFailed(x) || x.missed?.includes(own as 'usage' | 'cover')) out.add(own); else out.delete(own); }
    for (const o of x.missed ?? []) if (o !== own) out.add(o);
  }
  return out;
};

/** #6758: what a run that ends on the step it is on leaves undone, as a person reads it: that step's sets, and each step after it.
 *  The sets it was to add are named, unless they were added first (`setsFirst`). */
export const leftOutOf = (r: UpdateRun, nameOf: (id: string) => string): string[] =>
  r.steps.slice(r.results.length).flatMap((k) => (k === 'update' ? (r.update?.defs ?? []).map(nameOf) : k === 'sets' ? r.sets.map(nameOf) : [STEP_TITLE[k]]));

/** The step running, or null once the run is done. */
export const stepOf = (r: UpdateRun): StepKey | null => (r.done ? null : r.steps[r.results.length] ?? null);

/** The run after the running step's verdict: done after a failure, after Stop, or after the last step. A step that is
 *  not `ok` but did all it was asked (`warn`, #3308: every set built, some with problems) is not a failure: the run goes on. */
/** #6419: a run's edits kept, over every set's result. */
export const editsKeptIn = (rs: readonly SetResult[] | null | undefined): number => (rs ?? []).reduce((n, r) => n + (r.edits ?? 0), 0);
/** #6823: the components moved out of a set that a run changed, each once. */
export const looseIn = (rs: readonly SetResult[] | null | undefined): string[] => [...new Set((rs ?? []).flatMap((r) => r.loose ?? []))];
/** #6823: a row's notes, less the sentence that says it waits once Overwrite is chosen for every set the wait is on. */
export const notesAfter = (c: CheckedSetView, overwritten: (def: string) => boolean, choice?: HandEditChoice): string => {
  const e = c.overwriteEnds, ends = !!e && (e.needs.every(overwritten) || (choice === 'accept' && !!e.accept) || (choice === 'unrecorded' && (!!e.accept || !!e.stuck)));
  return ends ? (c.rebuilds ?? '').replace(e.line, '').replace(/ {2,}/g, ' ').trim() : c.rebuilds ?? '';
};
/** The choices a set is offered, in the order its control shows them. #7098: a set that holds a variant Prism3 has no record of waits for one. There, keeping it is
 *  recording it as it is (`accept`), since `keep` leaves the set as it is; and where it holds an edit Prism3 knows of too, one more choice replaces the variant and
 *  keeps the edit, as Use Prism3's takes both. */
export const choicesOf = (c: CheckedSetView | undefined): readonly Exclude<HandEditChoice, object>[] =>
  (!c?.noBaseline || c.blocked ? ['keep', 'overwrite'] : c.handEdited > 0 ? ['accept', 'unrecorded', 'overwrite'] : ['accept', 'overwrite']);
/** Which of them the control shows as chosen: Keep mine until somebody says otherwise, and none where the set waits. */
export const chosenOf = (its: ReturnType<typeof choicesOf>, c: HandEditChoice | undefined): Exclude<HandEditChoice, object> | null => its.find((k) => k === c) ?? its.find((k) => k === 'keep') ?? null;
/** #678: which choice the Theme row stands on: Keep mine until somebody says otherwise, and none where the file can't say whose the values are. One made over another list doesn't count for this one. */
export const themeChoiceOf = (e: ThemeEditsView | null | undefined, held: ThemeEditChoice | null): 'keep' | 'overwrite' | null => (!e ? 'keep' : held?.print === e.print ? held.choice : e.unsure && e.list.length ? null : 'keep');
/** #7098: what the one press for every set that waits chooses for one of them: never the edits Prism3 knows of. */
export const replaceOnly = (c: CheckedSetView | undefined): HandEditChoice => (choicesOf(c).includes('unrecorded') ? 'unrecorded' : 'overwrite');
/** #7098 (owner decision Q-HE5 A): a set with variants Prism3 has no record of waits, out of the run, until Overwrite or Accept as baseline is chosen for
 *  it. Ticking it can't say what those variants are, so its choice is what puts it in. One the check blocks has another reason to wait. */
export const waitsUnchecked = (c: CheckedSetView | undefined, choice: HandEditChoice | undefined): boolean => !!c && !c.blocked && c.noBaseline > 0 && (choice === undefined || choice === 'keep' || typeof choice === 'object');
export const stepDone = (r: UpdateRun, ok: boolean, headline: string, warn = false, sets: number | null = null, usage: number | null = null, missed: StepResult['missed'] | null = null, failed = 0, how: Pick<StepResult, 'asked' | 'cut'> = {}): UpdateRun => {
  const step = stepOf(r);
  if (!step) return r;
  const w = !ok && warn;
  const results: StepResult[] = [...r.results, { step, ok, headline, ...(w ? { warn: true as const } : {}), ...(step === 'update' && sets !== null ? { sets } : {}), ...(step === 'update' && usage !== null ? { usage } : {}), ...(missed?.length ? { missed } : {}), ...(step === 'sets' && failed ? { failed } : {}), ...how }];
  return { ...r, results, done: (!ok && !w) || r.stopping || results.length >= r.steps.length };
};

/** #6714: nothing follows the step the run is on that a Stop could still skip: it is the last one, and, in the update, no
 *  icon is ticked for removal, nor a size before the usage sheets are being drawn (`drawing`). The host removes sizes, then
 *  draws, then removes icons, and each removal reads Stop. */
export const endsRun = (r: UpdateRun, drawing: boolean): boolean => r.results.length === r.steps.length - 1
  && !(stepOf(r) === 'update' && (!!r.update?.retire?.length || (!drawing && !!r.update?.dropSizes?.length)));

/** Stop after the step running. */
export const stopUpdate = (r: UpdateRun): UpdateRun => (r.done ? r : { ...r, stopping: true });

const plural = (n: number): string => `${n} set${n === 1 ? '' : 's'}`;
/** A facet of a part, as the reason line names it. DRAFT (Q2909.10 A). */
const FACET_WORD: Readonly<Record<FacetView, string>> = { size: 'size', color: 'color', type: 'text', effect: 'effects', layout: 'layout', content: 'contents' };
const partWord = (p: string): string => p.replace(/[-_]+/g, ' ').trim();
/** What an engine update moved, in one line (#3082 Q811 A): each part and what moved in it, each part added or
 *  dropped, then the variants; three at most, then how many more. DRAFT (Q2909.10 A), except the "Prism3 update" lead and "its drawing changed" (approved
 *  by the owner, 2027-01-01). */
export const engineWhy = (m: MovedView): string => {
  const items = [
    ...m.parts.map((p) => `${partWord(p.part)} ${p.facets.map((f) => FACET_WORD[f]).join(' and ')}`),
    ...m.added.map((p) => `adds ${partWord(p)}`),
    ...m.dropped.map((p) => `drops ${partWord(p)}`),
    ...(m.set ? ['variants'] : []),
  ];
  if (!items.length) return 'Prism3 update: its drawing changed';
  return `Prism3 update: ${items.slice(0, 3).join(', ')}${items.length > 3 ? `, ${items.length - 3} more` : ''}`;
};

/** #3713 (3 of 4): why Update file is disabled, said beside it; null while it is enabled, and while the check is out
 *  (its progress in the foot says that already). The file's brand not restored (`off`) says so; else there are no steps
 *  to run, because each set ticked is one the check blocks (`blocked`, by name), or nothing is ticked. It never names a
 *  write it does not make: the button stays disabled. DRAFT (OWNER DECISION: copy). */
export const goWhyOf = (o: { readonly off: string | null; readonly waiting: boolean; readonly steps: number; readonly blocked: readonly string[];
  /** #678: Theme is ticked, and waits for a choice. */
  readonly themeWaits?: boolean;
  /** #4992 S5 (board B10): the agent's write out now, by its operation words, or null. The queue waits behind it. */
  readonly agent?: string | null;
  /** #7098: how many sets wait for a choice, where nothing else is in the run. */
  readonly toChoose?: number;
  /** #6065: a count of the last change is on its way, so whether there is anything to write is not known yet. */
  readonly counting?: boolean }): string | null =>
  o.off ? o.off : o.agent && o.steps > 0 ? UPDATE_COPY.agentWaits : o.themeWaits ? UPDATE_COPY.themeWaits : o.waiting || o.steps > 0 ? null : o.counting ? UPDATE_COPY.counting : o.toChoose ? UPDATE_COPY.nothingChosen(o.toChoose) : UPDATE_COPY.nothing(o.blocked);

/** #5198 slice 1: the plain status word on a Queue row's right (owner, 2026-12-09): a setting it follows, a Prism3 update
 *  to how it is drawn, its description, hand edits on it, or a set the check blocks. */
/** #5012 (Q5012.2 A): `moved`, a set moved away from its labels, backdrop or usage panel. */
export type StatusWord = 'settings' | 'engine' | 'description' | 'moved' | 'labels' | 'hand' | 'blocked';
/** #5198 slice 1: a due set's status word. Hand edits name it first (the update keeps them, by default); else why it is
 *  due: an engine, executor or usage-panel change is a Prism3 update, a description its own word, every other reason the
 *  brand's settings. */
export const statusWordOf = (d: SetDueView | undefined, handEdited: number): StatusWord | null => {
  if (handEdited > 0) return 'hand';
  if (d?.state !== 'due') return null;
  return d.reason === 'engine' || d.reason === 'executor' || d.reason === 'panel' ? 'engine' : d.reason === 'description' ? 'description' : d.reason === 'moved' || d.reason === 'labels' ? d.reason : 'settings';
};
/** #5198 slice 1: the master checkbox's state over the rows that carry changes: on when every one is in this update,
 *  off when none is, mixed between. No row: off. */
/** #5198 slice 2: the style kinds Theme writes (`theme-record.ts`). */
export type ThemeStyleKind = ThemeDetail['styles'][number]['kind'];
/** #5198 slice 2 (Q5198.5 A, Q5198.7 A): the detail the Theme row's chevron opens, or null when it draws none: no
 *  recount, nothing due, no whole record, or a record that lists nothing. */
export const themeDetailShown = (live: LiveDue | null): ThemeDetail | null => {
  const d = live && !live.error && live.theme ? live.themeDetail ?? null : null;
  return d && (d.collections.length || d.styles.length) ? d : null;
};
/** #5198 slice 2: the slide-over's first head, "8 collections · 39 values · 3 text styles": the collections and their
 *  listed values, then each style kind's listed styles. */
export const themeSummaryOf = (d: ThemeDetail): string => [
  ...(d.collections.length ? [UPDATE_COPY.collections(d.collections.length), UPDATE_COPY.values(d.collections.reduce((n, c) => n + c.rows.length, 0))] : []),
  ...d.styles.map((s) => UPDATE_COPY.themeStyleCount(s.kind, s.rows.length)),
].join(' · ');
export const masterOf = (k: number, n: number): 'on' | 'mixed' | 'off' => (n > 0 && k === n ? 'on' : k > 0 ? 'mixed' : 'off');

/** #5198 slice 4: Clean up's groups, in the board's order. A collection is a row in Variables, its stale variables or,
 *  for one no plan writes, the whole collection: the board draws no group of its own for it (asked on #5198). */
export const CLEAN_GROUPS = ['styles', 'variables', 'modes', 'furniture', 'panels', 'specs', 'tables', 'earlier', 'cover', 'pages'] as const;
export type CleanGroup = typeof CLEAN_GROUPS[number];

/** The words of the checklist that Components' tags and History draw on the web too. Each is a constant of its own, and
 *  `UPDATE_COPY` names them, so the web build keeps these and drops the rest of the plugin's checklist (about 4 KB gzip). A
 *  screen both hosts draw reads these, never `UPDATE_COPY`; `test-prod-bundle.ts` holds the web bundle to it. */
export const SET_STATUS_WORD = { queued: 'To add', needed: 'Needed', new: 'Not in file', due: 'Due', kept: 'Kept edits', off: 'Updates off', hand: 'Hand-edited', unchecked: 'Not checked yet', checking: 'Checking…', current: 'Up to date' } as Record<SetStatus, string>;
export const ROW_STATE_WORD = { done: 'Done', running: 'Running', waiting: 'Waiting' } as Record<RowRunState, string>;
export const ROW_TONE_WORD = { bad: 'Failed', warn: 'With problems' } as Record<'bad' | 'warn', string>;
export const backToWords = (level: string): string => `Back to ${level}`;
export const TAB_HISTORY = 'History';
/** #6883, DRAFT for the owner: after a run's result, wherever it is said: the pages whose canvas color the run set. Empty when none. */
export const canvasWords = (pages: number | undefined): string => (pages ? ` · canvas color set on ${pages} page${pages === 1 ? '' : 's'}` : '');
/** #6419, DRAFT for the owner: `edits`, how many of a person's edits the run kept. */
export const receiptSubWords = (done: number, of: number, took: string | null, edits = 0, canvas = 0): string => `${done} of ${of} done${took ? ` · took ${took}` : ''}${edits ? ` · your ${edits === 1 ? 'edit was' : `${edits} edits were`} kept` : ''}${canvasWords(canvas)}`;
/** #6419, DRAFT for the owner: the run's way back, by the name Figma's version history lists it under. */
export const versionWords = (title: string): string => `Version saved in Figma: “${title}”`;

/** What a check found on a set it can update. #6351: "variant" is the word on screen (`docs/voice-standard.md` §7), and an
 *  update that redraws none says what it does instead (`beside`), never "0 of 45". `update` counts neither the variants with
 *  no as-built record, which the update writes too, nor the hand-edited ones, whose edits it keeps or replaces: each is
 *  said, and "No variant changes" is for a set with none of them. `beside` also counts the variants of a size turned off.
 *  The first count names what it counts. */
const checkedLine = (c: CheckedSetView): string => {
  const parts = [c.update ? `${c.update} of ${c.members} variant${c.members === 1 ? ' changes' : 's change'}` : '', c.add ? `${c.add} added` : '', c.drop ? `${c.drop} kept and marked deprecated` : '', ...(c.beside ?? [])].filter(Boolean);
  const counted = (n: number, words: string): void => { if (n) parts.push(`${n}${parts.length ? '' : n === 1 ? ' variant' : ' variants'} ${words}`); };
  counted(c.noBaseline, 'not checked');
  counted(c.handEdited, 'edited by hand');
  const line = parts.join(' · ') || 'No variant changes';
  return line[0].toUpperCase() + line.slice(1);
};

/** The checklist's words, DRAFT placeholders until the owner words them (Q2909.10 A). */
export const UPDATE_COPY = {
  /** #4992 S1 (approved by the owner as built, 2026-12-06): the top bar's button that opens the Updates drawer, the drawer's title,
   *  its collapse control's name and its two tabs. #5867: a tab's count stands beside its label, with no middle dot. */
  button: 'Updates',
  title: 'Updates',
  collapse: 'Hide updates',
  tabQueue: 'Queue',
  tabClean: 'Clean up',
  /** #4992 S1 (approved, 2026-12-06): the Queue tab's groups and its rows. The `added`, `due` and `docs` groups are the run receipt's now (#5880). */
  groupFile: 'File',
  groupTheme: 'Theme',
  themeRow: 'Variables and styles',
  themeChanged: 'Differs from the brand',
  /** #678 (owner decision Q-HE4 A, 2026-12-24; DRAFT words): in a file with no record of what Prism3 wrote there, nobody can say which of its values
   *  somebody changed, so the row says that, and, ticked, that the update writes every one. */
  themeUnsure: 'Prism3 can’t tell whether somebody changed a variable or a style here.',
  themeWritesAll: 'This update writes all of them, replacing any edit.',
  /** #678, DRAFT: where nothing says whose the values are, each one this update would change waits for a choice; the foot's line while it does; Keep mine beside a style, which an update still writes over; and a
   *  choice made over another list. */
  themeChoose: (n: number): string => `Prism3 can’t tell whether somebody changed ${n === 1 ? 'the place' : `the ${n} places`} this update would write. Choose which to have.`,
  themeWaits: 'Choose Keep mine or Use Prism3’s for Variables and styles first.',
  themeStyles: (n: number): string => `Keep mine keeps variables. This update still writes over the ${n === 1 ? 'style' : `${n} styles`}.`,
  themeDropped: (c: 'keep' | 'overwrite'): string => `${UPDATE_COPY.handChoice[c]} was dropped because the changes here are others now. Choose again.`,
  /** #678, DRAFT: the list's last press, where a component's says variants. */
  themeEditsAll: (n: number): string => `Show all ${n} edits`,
  /** #6017 (DRAFT): the last Theme run left text styles out for a font it couldn't use (not installed, or no weight name Prism3 reads), and, once it is there, that they can be written. */
  themeFontsMissing: (f: readonly string[]): string => `Some text styles weren’t updated: Prism3 can’t use ${andList([...f])} here. Check that ${f.length === 1 ? 'it’s' : 'they’re'} installed`,
  themeFontsBack: (f: readonly string[]): string => `${andList([...f])} ${f.length === 1 ? 'is' : 'are'} installed now. Update the theme to use ${f.length === 1 ? 'it' : 'them'}`,
  groupAdded: 'Components · added',
  groupDue: 'Components · out of date',
  groupDocs: 'Docs',
  needs: (names: readonly string[]): string => `+ ${names.join(', ')}`,
  panelsCount: (n: number): string => `${n} component${n === 1 ? '' : 's'}`,
  /** #4992 S1 (approved, 2026-12-06; board B6): the empty Queue, then the last check's result and Check again. */
  empty: 'Nothing queued',
  emptyLead: 'What you choose on Components and in Docs is listed here.',
  /** #6646 (owner decision, 2026-12-26; DRAFT words, the owner's): the Queue while no brand is chosen. */
  chooseBrand: 'Choose a brand on Start first. Then this lists what Prism3 will add to the file.',
  goToStart: 'Go to Start',
  lastCheck: 'Last check',
  setsUpToDate: (n: number): string => `${plural(n)} up to date`,
  setsOutOfDate: (n: number): string => `${plural(n)} out of date`,
  checkAgain: 'Check again',
  /** #4992 S1 (approved, 2026-12-06): the foot's Update file, with the number of items it writes. */
  goItems: (label: string, n: number): string => (n ? `${label} · ${n} item${n === 1 ? '' : 's'}` : label),
  checking: 'Checking the file…',
  readError: 'Couldn’t read this file’s component sets. Close this and try again.',
  leadFresh: 'This file isn’t set up for Prism3 yet. This first update sets it up.',
  setup: 'Set up file',
  /** #5826 (DRAFT): what every file needs. The parts only Docs uses are built when something in Docs is first drawn. */
  setupSub: 'The pages, and the templates for their headers and labels.',
  /** #3467 (Q3 A): Set up file's line on a set-up file that lacks something setup owns. DRAFT for the owner's sign-off. */
  setupMissing: (names: readonly string[]) => `Builds what this file lacks: ${names.join(', ')}.`,
  theme: 'Theme',
  /** #3422 Q44 A: the Theme row's tag when the file's variables already match the brand. The sets' own status word. */
  themeCurrent: 'Up to date',
  /** #3129 (Q832 A, Q3129.7–11 A): the add queue's group and the due sets' group. DRAFT, the wireframe's own words.
   *  R6 (the owner, 2026-10-28): both sit under one section, Components, at Theme's level, as its two subtitles. */
  components: 'Components',
  toAdd: 'To add',
  /** #4809: DRAFT, panels are added in Docs, not switched on. */
  /** #3306 Q3306.5 A: the line under To add's rows naming the sets they nest that the file lacks. DRAFT, the proposal's words. */
  alsoAdds: (names: readonly string[]): string => `Also adds: ${names.join(', ')}.`,
  removeAll: 'Remove all',
  queueFresh: (n: number): string => `Nothing chosen yet. This file holds none of the ${n} component sets.`,
  addAll: (n: number): string => `Add all ${n}`,
  due: 'Due',
  /** #3713 (2 of 4, DRAFT): the group a blocked Due set is listed in, apart from Due and with no tick. */
  blocked: 'Can’t update yet',
  updateStep: 'Update sets in place',
  /** A due set's one-line reason (#3082 Q811 A): a setting it follows, or what an engine update moved in its drawing. */
  dueWhy: (d: Extract<SetDueView, { state: 'due' }>): string => (d.reason === 'engine' ? (d.moved ? engineWhy(d.moved) : UPDATE_COPY.engineUnprinted)
    : d.reason === 'executor' ? 'Prism3 update: it draws components differently' : d.reason === 'panel' ? 'Prism3 update: it draws usage sheets differently'
    // #4895 (approved by the owner, 2026-12-04): only the description Prism3 writes on the set moved.
    : d.reason === 'description' ? 'Due · its description changed'
    // #5012 (Q5012.2 A, DRAFT wording approved by the owner, 2026-12-17): the set was moved away from its labels,
    // backdrop or usage panel, which the update redraws beside it.
    // #6016, DRAFT: Figma refused the set's canvas labels when it was last written.
    : d.reason === 'labels' ? 'Due · its canvas labels weren’t drawn'
    : d.reason === 'moved' ? 'Due · the set moved' : 'Due · its settings changed'),
  /** #3090 finding 1: an engine update over a set recorded before Prism3 kept a print of its drawing, so nothing can be
   *  named; the next update records the print. Approved by the owner, 2027-01-01 (Q2909.10 A). */
  engineUnprinted: 'Prism3 update: built by an earlier version, so the changes can’t be listed',
  /** #3302 (the owner's Q3302.1–.3 A, 2026-11-02; the strings approved as written): the check's progress in the dialog's
   *  foot, "Reading this file…" until every set is found, then "Checked n of N sets"; and the line of the set being
   *  checked now. A set not reached yet has no line. */
  checkReading: 'Reading this file…',
  checkedOf: (done: number, total: number): string => `Checked ${done} of ${plural(total)}`,
  checkingSet: 'Checking…',
  /** #6758, DRAFT: the check failed as a whole. `why` is the host's words, `out` what is ticked and this run leaves out. `ended`:
   *  said of a run that has ended, which has nothing to close, and whose reader puts the last period. */
  checkError: (why: string, out: readonly string[], ended = false): string =>
    [`Couldn’t check the sets: ${why.replace(/[.\s]+$/, '')}`, ...(out.length ? [`Left out of this update: ${andList(out)}`] : []), ...(ended ? [] : ['Close this and try again.'])].join('. '),
  /** #6758, DRAFT: the second line of a ticked row such a run leaves out. */
  notChecked: 'Not in this update · its check failed',
  /** #3421 (approved by the owner, 2027-01-01, Q3421.1): a set only Theme's variables and styles block, with Theme ticked. */
  afterTheme: 'Updated after Theme — Theme first writes the variables and styles it uses',
  /** #5252 (the owner's option D, 2026-12-11; the words as mocked in "Option D: grouped"): the Queue's subgroup for the sets
   *  Theme unblocks, its heading (its count beside it, #5867) and the reason said once under it, in place of `afterTheme` on every row. */
  afterThemeTitle: 'After Theme',
  afterThemeWhy: (n: number): string => n === 1 ? 'Theme writes the variables and styles this set binds first, so it updates after Theme.'
    : 'Theme writes the variables and styles these sets bind first, so they update after Theme.',
  checked: (c: CheckedSetView, theme = false, nameOf?: (id: string) => string): string => c.blocked ? (theme && c.themeBlocked ? UPDATE_COPY.afterTheme : blockedLine(c.reasons, theme, nameOf))
    : c.upToDate ? 'No variant changes' : checkedLine(c),
  /** #3421 (owner decision Q39 A; DRAFT, Q3421.3–.6, except `keptLine`, approved by
   *  the owner, 2027-01-01): the Kept edits section, and each kept set's line. */
  kept: 'Kept edits',
  keptSub: (n: number): string => `${plural(n)} ${n === 1 ? 'holds' : 'hold'} hand edits over changes Prism3 makes. Each stays here until Use Prism3’s is chosen for it, or its edits stop being listed.`,
  keptLine: (h: { readonly members: number; readonly changes: readonly string[] }): string =>
    `${h.members} variant${h.members === 1 ? ' keeps' : 's keep'} your edits in place of ${h.changes.length} of Prism3’s values${h.changes.length ? `: ${h.changes.slice(0, 3).join(', ')}${h.changes.length > 3 ? `, ${h.changes.length - 3} more` : ''}` : ''}`,
  /** #5484 (Q-HE2 A), DRAFT: the name of a set's two choices, as a group. */
  keptChoice: (name: string): string => `Edits on ${name}`,
  /** #2956 (owner decisions 2026-11-17, approved): the state, its two actions and the quiet reason line, shown only when
   *  the update turned it off by itself. The group's line and the actions' accessible names are DRAFT. */
  off: 'Updates off',
  offReason: 'Turned off when an update couldn’t apply around your edits.',
  /** DRAFT (#5510): a right-to-left set the brand no longer lists. */
  offUnlisted: 'Not in this brand’s right-to-left list any more, so it isn’t updated.',
  /** The owner's words (Q-RC11 A). */
  waitsForTheme: 'Waits for Theme: this file has no Arabic type yet.',
  /** DRAFT (#5510, Q-RC16): the file has the type, and its saved brand doesn't list the set. */
  waitsForList: 'Waits for Theme: this file’s brand doesn’t list it yet.',
  turnOff: 'Turn off updates',
  turnOn: 'Turn updates back on',
  /** DRAFT: the line under the Updates off group's title. */
  offSub: (n: number): string => `${plural(n)} Update file leaves as ${n === 1 ? 'it is' : 'they are'}. Hand edits on ${n === 1 ? 'it' : 'them'} stay.`,
  /** DRAFT: each action's accessible name, naming the set. */
  turnOffName: (name: string): string => `Turn off updates for ${name}`,
  turnOnName: (name: string): string => `Turn updates back on for ${name}`,
  // #3083 (the owner's Q3083.4 A, 2026-10-28; DRAFT): the short forms, for each set's own select (#5252: the foot's one
  // select went, the owner, 2026-12-10).
  /** #5484 (Q-HE3 A), DRAFT for the owner: a set's row opens its edits. `n` null: not read yet. Each value stands after whose it is. */
  editsShow: (n: number | null, open: boolean): string => `${open ? 'Hide' : 'Show'} ${n === null ? 'edits' : `${n} edit${n === 1 ? '' : 's'}`}`,
  /** #7098, DRAFT: the same press where the list holds variants Prism3 has no record of; what each says there. */
  uncheckedShow: (edits: number, variants: number, open: boolean): string => `${open ? 'Hide' : 'Show'} ${[edits ? `${edits} edit${edits === 1 ? '' : 's'}` : '', `${variants} variant${variants === 1 ? '' : 's'}`].filter(Boolean).join(' and ')}`,
  /** On the row, in place of the check's whole sentence, which names each variant: here the list does. */
  uncheckedWhy: (c: Pick<CheckedSetView, 'members' | 'noBaseline' | 'handEdited' | 'overwriteEnds'>): string => {
    const n = c.noBaseline, one = n === 1, it = one ? 'it' : 'them', stuck = c.overwriteEnds?.stuck ?? 0;
    return `Waits for you: Prism3 has no record of ${one ? '1 variant' : `${n} variants`}. `
      + (c.handEdited ? `${UPDATE_COPY.handChoice.unrecorded} replaces ${it} and keeps the edits on the ${c.handEdited === 1 ? '1 variant' : `${c.handEdited} variants`} edited by hand. ${UPDATE_COPY.handChoice.overwrite} replaces those too. ` : `${UPDATE_COPY.handChoice.overwrite} replaces ${it}. `)
      + (stuck ? `Keep mine can’t keep ${it} here: this update changes the layers of ${one ? 'it' : stuck === n ? 'all of them' : `${stuck} of them`}, so it would leave ${stuck === 1 ? 'that one' : 'those'} and turn this set’s updates off.`
        : c.handEdited ? `Keep mine keeps them all as they are, in later updates too, stops listing those edits${n < c.members ? ', and updates the rest' : ''}.`
        : `Keep mine keeps ${it} as ${one ? 'it is' : 'they are'}, in later updates too${n < c.members ? ', and updates the rest' : ''}.`);
  },
  editsUnchecked: 'Prism3 has no record of how it built this, so it can’t check it for edits.',
  /** #7098, DRAFT: over the sets, where two or more wait: one choice for all of them. */
  uncheckedAll: (n: number, edited: number, accept: number): string => `${n} sets wait: Prism3 has no record of some of their variants, so it can’t tell whether anybody edited them. Choose for each below, or here. Use Prism3’s for all replaces those variants${edited ? `, and keeps the edits on ${edited === 1 ? '1 variant' : `${edited} variants`} edited by hand` : ''}. `
    + (accept ? 'Keep mine keeps them as they are, in later updates too.' : 'Keep mine can’t keep them: this update changes their layers.'),
  overwriteAll: (n: number): string => `Use Prism3’s for all ${n}`,
  acceptAll: (n: number, of: number): string => `Keep mine for ${n === of ? `all ${n}` : `${n} of ${of}`}`,
  editsReading: 'Reading the edits…',
  editsNone: 'Nothing here differs from what Prism3 wrote.',
  editsMine: 'Yours:',
  editsPrism3: 'Prism3’s:',
  editsDid: { added: 'Layer added', removed: 'Layer removed' } as Record<'added' | 'removed', string>,
  editsLeft: 'With a layer added or removed, Prism3 can’t update this variant. It stays as it is, whichever you choose.',
  editsAll: (n: number): string => `Show all ${n} variants`,
  editShow: 'Show in Figma',
  /** Docs' own words for it. */
  editGone: 'No longer in this file',
  /** #7098, DRAFT: the badge on such a set's row, in the place of Hand-edited, and why its box can't be ticked. */
  notCheckedBadge: 'Not checked',
  /** #7098, DRAFT: in a set that waits, Keep mine is `accept`: with no record, keeping a variant is recording it as it is. */
  handChoice: { keep: 'Keep mine', overwrite: 'Use Prism3’s', accept: 'Keep mine', unrecorded: 'Use Prism3’s where not checked' },
  /** #5484 (Q-HE2 A), DRAFT: what Use Prism3's does, on the row once it is chosen. `n`: the edits it replaces; `left`: the ones it can't. */
  useWhy: (n: number, left: number): string => (n ? `This update replaces ${n === 1 ? '1 edit' : `${n} edits`}${left ? ` and leaves ${left}` : ''}. The version it saves first is the way back.`
    : 'This update replaces none of these edits: each is in a variant with a layer added or removed.'),
  /** #7203, DRAFT: beside it, the property defaults somebody set, which Use Prism3's leaves. */
  useStays: (names: readonly string[]): string => `The default value of ${andList([...names])} stays as you set it.`,
  /** #7203, DRAFT: the same, where nobody is known to have set it. */
  useStaysUnrecorded: (names: readonly string[]): string => `The default value of ${andList([...names])} stays. Prism3 has no record of who set it.`,
  /** The quiet press on a variant's edits, and what it says once pressed. */
  unlist: (n: number): string => `Stop listing ${n === 1 ? 'this edit' : 'these edits'}`,
  relist: (n: number): string => `Keep listing ${n === 1 ? 'it' : 'them'}`,
  unlisted: (n: number): string => `${n === 1 ? 'It stays' : 'They stay'} in the file, and ${n === 1 ? 'isn’t' : 'aren’t'} listed after this update.`,
  keptWhole: 'This update changes the layers in this variant, so Keep mine leaves the whole variant as it is.',
  /** DRAFT for the owner (#6631): a choice made over other hand edits than the set holds now, and one made before the set's
   *  hand edits had been read. Then the same on the row of the run that dropped it. */
  choiceDropped: (c: HandEditChoice): string => `${choiceWord(c)} was dropped because the hand edits changed. Choose again.`,
  choiceAgain: 'The hand edits have now been read. Choose again.',
  choiceUnused: (c: HandEditChoice): string => `${choiceWord(c)} not used: the hand edits changed`,
  unrecorded: (n: number): string => `${n} set${n === 1 ? '' : 's'} not checked yet: built before Prism3 kept a record.`,
  checkUnrecorded: (n: number): string => `Check ${n} set${n === 1 ? '' : 's'}`,
  saves: 'Saves a version first.',
  status: SET_STATUS_WORD,
  /** Q3129.11 A: the badge's name, split: "Updates, 7 to add, 3 due" (#4992 S1, approved 2026-12-06: the button's own name first), with ", theme" when the Theme item counts, and
   *  (#3137 Q3137.4 A) ", usage panels" when the Usage panels group does. */
  badgeName: (p: BadgeParts): string => ['Updates', p.add ? `${p.add} to add` : '', p.due ? `${p.due} due` : '',
    // #6562, DRAFT: the Set up file row's part.
    p.setup ? 'set up file' : '', p.theme ? 'theme' : '', p.panels ? 'usage' : '',
    // #4762 (approved, comment 7351965380): the Style guides row's part, as the Usage panels group's.
    p.guides ? 'style guides' : '',
    // #4876, DRAFT: the Specs row's part.
    p.specs ? 'specs' : '',
    // #5415, DRAFT: the Cover row's part.
    p.cover ? 'cover' : ''].filter(Boolean).join(', '),
  /** #3137 (Q3137.1 A, Q3137.5 A, Q3137.7 A): the Usage panels group and Clean up's panels item. DRAFT, the wireframe's words. */
  panels: 'Usage',
  panelsAll: 'No component in this file has its usage sheet yet. Each is drawn under its component. No component moves and no variant changes.',
  panelsSome: (n: number): string => `${n} component${n === 1 ? ' in this file has' : 's in this file have'} no usage sheet. Each is drawn under its component. No component moves and no variant changes.`,
  panelsShow: (n: number): string => `Show the ${n} components`,
  cleanPanels: (n: number): string => `${n} usage sheet${n === 1 ? '' : 's'} already in this file.`,
  /** #4809: DRAFT, no switch to turn on again. #6881: a sheet an earlier build drew without recording all its words can't be told. */
  cleanPanelsKeep: 'Sheets edited by hand stay, and so do ones Prism3 can’t tell about. Choosing components in Docs draws the rest back.',
  /** #4100 (DRAFT for the owner): the opt-in icon delete: its row, what it removes, the rule it keeps to, and each icon
   *  it leaves, with why. */
  groupIcons: 'Unused icons',
  retire: 'Remove unused icons',
  retireLine: (names: readonly string[]): string => `${names.join(', ')} · Prism3 no longer builds ${names.length === 1 ? 'it' : 'them'} for this brand`,
  retireRule: 'After the update, each one is removed only if nothing in this file uses it.',
  retireKept: (x: { readonly names: readonly string[]; readonly why: string }): string => `Kept ${x.names.join(', ')}: ${x.why}.`,
  /** #5556 (DRAFT, pre-approved): the opt-in removal of the sizes a brand turned off: its row, what it takes, and what the
   *  check cannot see. The host sends a line for each size it keeps. */
  groupSizes: 'Sizes turned off',
  dropSizes: 'Remove sizes turned off',
  dropSizesLine: (name: string, sizes: readonly string[], variants: number): string => `${name}: ${sizes.join(', ')} (${variants} variant${variants === 1 ? '' : 's'}) · removed by the Sizes setting`,
  dropSizesRule: 'Each size is counted again after the update, and removed only if nothing in this file uses it.',
  /** What a variant's record can't show (Q5 A). The guide has the whole list. DRAFT since #5709, which the check now sees most of. */
  dropSizesUnseen: 'Prism3 can’t tell if a layer in one was only moved or resized, or if something was changed inside a nested component. Look through these sizes before you remove them.',
  dropSizesLimit: 'Prism3 can’t see other files. Where one uses a removed size from this library, its instances keep their look and stop updating.',
  guides: 'Style guides',
  /** #4876, #5417: the Specs row (owner decision 2026-12-04, item 11: the name is "Specs"). Its count, DRAFT. */
  specs: 'Specs',
  specsCount: (n: number): string => `${n} component${n === 1 ? '' : 's'}`,
  /** #5415, DRAFT for the owner: the Cover row and its line, for a cover to draw and one that is behind. */
  cover: 'Cover',
  coverLine: { missing: 'Drawn on the Cover page, with the brand’s name and Prism3 version.', stale: 'Its name, version or design is behind. Hand edits on it stay.' } as Record<'missing' | 'stale', string>,
  /** #3308 (Q3308.4 A): the last step of a run that sets the file up and writes its theme. DRAFT. */
  coverStep: 'Cover and About this library',
  guidesSub: 'Drawn with the settings in Docs. A rerun updates each one in place.',
  /** #4480 (owner decision Q2 A, 2026-11-23; DRAFT for the owner): the Style guides row's chip, the tables the step will
   *  draw, counted before the run (`guidesRunOf`, #4762). */
  guidesCount: (n: number): string => (n === 0 ? 'No tables' : `${n} table${n === 1 ? '' : 's'}`),
  go: 'Update file',
  /** #6065 (DRAFT): beside Update file, while the change just made is still being counted. */
  counting: 'Checking your last change…',
  /** #3713 (3 of 4, DRAFT): beside a disabled Update file, `goWhyOf`. */
  nothing: (blocked: readonly string[]): string => (blocked.length ? `Nothing to write: ${andList(blocked)} can’t be updated yet.` : 'Nothing to write: the queue is empty.'),
  /** #7098, DRAFT: the same, where every set listed waits for a choice. */
  nothingChosen: (n: number): string => `Nothing to write yet: choose Keep mine or Use Prism3’s for ${n === 1 ? 'the set' : 'a set'} above.`,
  goFresh: 'Set up and update',
  stop: 'Stop after this step',
  /** #3170 Q3170.2 A: a due set's state while the run updates it. DRAFT. */
  runState: { updating: 'Updating', updated: 'Updated' } as Record<'updating' | 'updated', string>,
  /** #4992 S2 (approved by the owner as built, 2026-12-06, on #5018; #5866): while a run goes, the top bar's button's name counts
   *  the Queue's items done; the drawer's head counts them, then the run's clock; a row's state, where it is not
   *  a set the update reaches (Q3170.2 A's words); and the polite line as a row starts. */
  runName: (done: number, of: number): string => `Updates, updating, ${done} of ${of} done`,
  runDone: (done: number, of: number): string => `${done} of ${of} done`,
  /** #4882 (Q-DX7 A), DRAFT: a Docs run's receipt. */
  docsSub: (drawn: number, failed: number, notRun: number, took: string | null, canvas = 0): string => `${drawn} drawn, ${failed} failed, ${notRun} not run${took ? ` · took ${took}` : ''}${canvasWords(canvas)}`,
  retry: 'Try again',
  /** #6801, DRAFT: what a row of Docs' run is doing, with its count where the host says one. */
  drawing: (at: { readonly done: number; readonly total: number } | null): string => (at && at.total > 0 ? `Drawing ${Math.min(at.done + 1, at.total)} of ${at.total}` : 'Drawing'),
  rowState: ROW_STATE_WORD,
  /** #4992 S2 (owner call 12, 2026-12-06: a set that failed, or was built with problems, gets its own mark, never the ok
   *  check, and still counts as finished). DRAFT for the owner: its word in place of "Done". */
  rowTone: ROW_TONE_WORD,
  runSay: (name: string, at: number, of: number): string => `${name}, ${at} of ${of}`,
  /** #4992 S3 (boards B3, B11). Owner-approved 2026-12-07: the rail's Expand; the rail's line, the row running now (or
   *  what the step is doing) and the run's clock; and the minimized strip's line, the button's words and the row running
   *  now. #5198 (owner, 2026-12-09) dropped the foot's Collapse: the head's sidebar control minimizes the run to the rail. */
  expand: 'Show updates',
  railCount: (done: number, of: number): string => `${done}/${of}`,
  /** #6779 (owner decision A, 2026-12-27): under an agent run's clock, after the Agent mark. */
  railAgent: 'Agent',
  stripRun: (done: number, of: number, name: string | null): string => `Updating · ${done} of ${of}${name ? ` · ${name}` : ''}`,
  /** #4992 S4 (boards B4, B12), approved by the owner, 2026-12-07: the History tab (the owner's own name for it, #4992); the Done
   *  receipt, its head under the run's verdict, each row's result where it is not a set the update reached (Updated,
   *  Q3170.2 A) or one that failed or had problems (S2 call 12), its link into History and its Done. */
  tabHistory: TAB_HISTORY,
  receiptSub: receiptSubWords,
  receiptWord: { added: 'Added', theme: 'Applied', setup: 'Set up', drawn: 'Drawn' } as Record<'added' | 'theme' | 'setup' | 'drawn', string>,
  /** #6419, #6418, DRAFT: a row's line and word where the set holds a person's edits. */
  editsKept: (n: number): string => `${n} edit${n === 1 ? '' : 's'} kept`,
  notUpdated: 'Not updated',
  receiptHistory: 'Show in History',
  receiptDone: 'Done',
  /** #4992 S5 (boards B8–B10). Approved by the owner, 2026-12-07: the group an agent's run is listed in at the head of the Queue, its
   *  Stop and Stop's name, the row's line once Stop is pressed (an update stops after the set it is on, a style guide
   *  after the table it is drawing), the line on a run with no safe place to stop, the top bar's button's name
   *  while an agent's run goes, and why Update file waits (B10). The row's Agent tag is History's (#1788) and its state word
   *  S2's "Running". */
  /** #5867 (approved as drawn, 2026-12-22): the agent's run, in its card at the head of the Queue. */
  agentRun: (title: string): string => `Agent · ${title}`,
  agentStop: 'Stop',
  agentStopName: (title: string): string => `Stop the agent’s ${title}`,
  agentStopping: (unit: 'set' | 'table' | 'layer'): string => `Stopping after this ${unit}`,
  agentNoStop: 'Runs to its end — it has no safe place to stop.',
  agentName: (title: string): string => `Updates, the agent is running ${title}`,
  /** #5867 (approved as drawn, 2026-12-22): the agent is named in its card above. */
  agentWaits: 'Update file is available when the agent’s run ends.',
  /** #5198 slice 1 (the Queue as Figma's Publish dialog; the strings approved as drawn on the Q4 board, owner, 2026-12-09):
   *  the master checkbox and its count, a held row's line, a component row's menu item, the foot's count and Cancel, the
   *  groups' labels and counts, and the status words on each row's right. */
  inUpdate: 'In this update',
  /** #5867: a master checkbox's count, muted after its label, "5 of 7". */
  countOf: (k: number, n: number): string => `${k} of ${n}`,
  held: 'Held · stays for a later update',
  removeFromQueue: 'Remove from queue',
  /** The ⋯ menu items' second lines and a queued row's status word, as the Q4 board draws them (approved, 2026-12-09). */
  removeFromQueueSub: 'Pick it on Components to add it back.',
  turnOffSub: 'Update file leaves this set as it is.',
  added: 'Added',
  /** #5867 (the words approved as drawn, 2026-12-22): the sets it can't update join the count, and `saves` follows it. */
  updatingOf: (k: number, n: number, blocked = 0): string => `Updating ${k} of ${n} changes${blocked ? ` · ${blocked} can’t update` : ''}`,
  /** #6636 (owner decision A): the line above Update file while sets will move. DRAFT words, the count's singular and the
   *  form without About this library (a file with no Cover page) included. */
  alsoMoves: (k: number, about: boolean): string => `Also moves ${k === 1 ? '1 set to its page' : `${k} sets to their pages`}${about ? ', and updates About this library' : ''}.`,
  /** #5207: a running row's status while a set's build counts its variants, "Updating · 12 of 18 variants" (the board's).
   *  The singular, "Updating · 1 of 1 variant". */
  runVariants: (done: number, total: number): string => `Updating · ${done} of ${total} ${total === 1 ? 'variant' : 'variants'}`,
  cancel: 'Cancel',
  groupDocsOnly: 'Docs',
  groupCount: (label: string, n: number): string => `${label} (${n})`,
  cantUpdate: 'Can’t update',
  unchanged: 'Unchanged',
  word: { settings: 'Brand settings', engine: 'Prism3 update', description: 'Description', moved: 'Moved', labels: 'No labels', hand: 'Hand-edited', blocked: 'Can’t update' } as Record<StatusWord, string>,
  /** #5198 slice 2 (the Theme slide-over; the strings drawn on the q4-theme-slide board, approved as drawn, 2026-12-09, and
   *  the words the owner's answers of 2026-12-10 name). Every string marked DRAFT is not on the board, and is the owner's. */
  themeNote: 'Theme is in or out as a whole. Hold it on the list with its checkbox.',
  changed: 'Changed',
  /** "16 → 18" (Q5198.2), and the arrow between a color pair's swatches. */
  valuePair: (from: string, to: string): string => `${from} → ${to}`,
  /** "14 values", "1 value" (both on the board). */
  values: (n: number): string => (n === 1 ? '1 value' : `${n} values`),
  /** "3 styles" (on the board); "1 style" DRAFT. */
  styles: (n: number): string => (n === 1 ? '1 style' : `${n} styles`),
  /** "8 collections" (on the board); "1 collection" DRAFT. */
  collections: (n: number): string => (n === 1 ? '1 collection' : `${n} collections`),
  /** A style kind's name: "Text styles" (on the board); the rest DRAFT. */
  themeStyleKind: { text: 'Text styles', paint: 'Color styles', effect: 'Effect styles', grid: 'Grid styles', animation: 'Animation styles' } as Record<ThemeStyleKind, string>,
  /** A style kind in the summary: "3 text styles" (on the board); the singular and the other kinds DRAFT. */
  themeStyleCount: (kind: ThemeStyleKind, n: number): string => {
    const w = { text: 'text', paint: 'color', effect: 'effect', grid: 'grid', animation: 'animation' }[kind];
    return `${n} ${w} ${n === 1 ? 'style' : 'styles'}`;
  },
  /** A collection's head: "14 changed values · 288 variables" (on the board); the singulars DRAFT. */
  changedValues: (n: number, total: number): string => `${n} changed ${n === 1 ? 'value' : 'values'} · ${total} ${total === 1 ? 'variable' : 'variables'}`,
  /** A style kind's head: DRAFT, in the collection head's form. */
  changedStyles: (n: number, total: number): string => `${n} changed ${n === 1 ? 'style' : 'styles'} · ${total} ${total === 1 ? 'style' : 'styles'}`,
  /** The slide-over's back control's accessible name (DRAFT). */
  backTo: backToWords,
  /** A value pair's words for a screen reader, the mode it shows first (DRAFT). */
  pairName: (mode: string, from: string | null, to: string): string => (from === null ? `${mode}: ${to}` : `${mode}: ${from} → ${to}`),
  /** #5198 slice 1 (approved by the owner, 2026-12-09): a ⋯ button's accessible name, for its set or for Components. */
  moreName: (name: string): string => `More actions for ${name}`,
  /** #5016 (owner decision 2026-12-06: yes; the words approved by the owner, 2026-12-07): a due row whose update also draws the set's usage panel. */
  duePanel: '+ usage sheet',
  stopped: (step: string, headline: string): string => `The last update stopped at ${step}: ${headline}`,
  /** #6873, DRAFT: To add tried every set, so it stopped at none of them. */
  setsFailed: (n: number, headline: string): string => `${plural(n)} ${n === 1 ? 'wasn’t' : 'weren’t'} added in the last update: ${headline}`,
  /** #6140 (Q-HE7 A; DRAFT words): the lead, the word after a name, and the line that says why a row starts unticked. */
  cleanLead: 'Things Prism3 wrote earlier and no longer writes. Anything that may be yours, or that other files may use, starts unticked.',
  cleanWhy: { edited: 'Edited', published: 'Published', unchecked: 'Not checked' },
  cleanWhyLine: (y: PruneWhy, vars: number | null): string => (vars ? `${vars} variable${vars === 1 ? '' : 's'} the brand doesn’t write · ` : '') + (y.w === 'published' ? 'Other files may use it. Prism3 can’t see them.'
    : y.w === 'unchecked' ? (vars ? `Prism3 can’t tell who made ${vars === 1 ? 'it' : 'them'}` : 'Prism3 can’t tell whether it was edited. Kept unless you tick it.') : y.of ? `A copy of ${y.of}. Kept unless you tick it.` : 'Its name or description was changed. Kept unless you tick it.'),
  cleanTableEdited: 'Edited, moved or copied since Prism3 drew it.',
  cleanTableOld: 'Too old for Prism3 to tell whether it was edited.',
  cleanChecking: 'Checking for stale items…',
  cleanNone: 'Nothing stale in this file.',
  /** #6015 (the issue's recommendation A), DRAFT: why a removal of usage panels, specs or tables failed, or how far it got. */
  cleanFailed: (what: string, v: { removed: number; failed: number; error: string }): string => {
    const why = v.error.replace(/\.$/, '');
    if (v.failed && v.removed) return `${v.removed} of ${v.removed + v.failed} ${what} removed. The rest couldn’t be: ${why}.`;
    if (v.removed) return `${v.removed} ${what} removed, then the file couldn’t be read: ${why}.`;
    return `Couldn’t remove these ${what}: ${why}. Nothing was changed.`;
  },
  cleanUncounted: (what: string, why: string): string => `Couldn’t read the ${what} in this file: ${why.replace(/\.$/, '')}.`,
  cleanWhat: { panels: 'usage sheets', specs: 'specs sheets', tables: 'style guides', earlier: 'earlier sheets', cover: 'cover' },
  /** #6010, DRAFT: nothing to remove, with what stays named under it. */
  cleanNothing: 'Nothing to remove.',
  /** #5198 slice 4 (the q5-cleanup and q5-cleanup-drill boards, approved as drawn by the owner, 2026-12-09): Clean up's
   *  checkbox list. The group labels, in `CLEAN_GROUPS` order. */
  cleanKind: { styles: 'Styles', variables: 'Variables', modes: 'Modes', furniture: 'Canvas labels and backdrops',
    panels: 'Usage', specs: 'Specs', tables: 'Style guides', earlier: 'Earlier docs', cover: 'Cover', pages: 'Pages' } as Record<CleanGroup, string>,
  styleKind: { paint: 'Color', text: 'Text', effect: 'Effect', grid: 'Grid' } as Record<string, string>,
  /** The master, its count (`countOf`) muted after it. */
  cleanMaster: 'Remove',
  /** Each row's second line (the board's), and its status word. */
  cleanStyleLine: (kind: string): string => `${kind} style · Prism3 no longer writes it`,
  /** DRAFT (#5198 slice 4): the singular, which the board does not draw. */
  cleanVarsLine: (n: number): string => (n === 1 ? '1 variable Prism3 no longer writes' : `${n} variables Prism3 no longer writes`),
  cleanStaleN: (n: number): string => `${n} stale`,
  cleanModeLine: (collection: string): string => `Mode in ${collection} · its value goes from every variable`,
  /** DRAFT (#5198 slice 4): the singular, which the board does not draw. */
  cleanLabelsLine: (n: number): string => (n === 1 ? '1 canvas label Prism3 no longer draws' : `${n} canvas labels Prism3 no longer draws`),
  cleanPanelLine: 'Usage sheet · set to None in Docs',
  /** #5411, DRAFT for the owner: a spec's second line, its status word (`cleanWord.specs`) and the note under the group. */
  cleanSpecLine: 'Specs sheet · set to None in Docs',
  /** DRAFT (#4488, Q4488.6 A). */
  cleanEarlierLine: 'Edited by hand, or Prism3 couldn’t tell, so it was kept when its sheet was drawn again.',
  cleanSpecsKeep: 'Sheets edited by hand stay, and so do ones Prism3 can’t tell about. Choosing components in Docs draws the rest back.',
  /** #5411, DRAFT for the owner: a table's second line with style guides on None, its status word (`cleanWord.guides`) and
   *  the note under the group. */
  cleanTableOffLine: 'Style guide · set to None in Docs',
  /** DRAFT (#5392): an empty former page's second line and status word, and the note under Pages. */
  /** #4882 (Q-DX9 A), DRAFT for the owner: the cover's second line. */
  cleanCoverLine: 'Cover · set to None in Docs',
  /** #6846. DRAFT, except `cleanPageLine` (approved by the owner, 2027-01-01). */
  cleanPageLine: 'Page left empty by a move · Prism3 can’t tell who made it',
  cleanPagesNote: 'A page is listed only while nothing else is on it, and removed only if that is still so.',
  cleanWord: { stale: 'Stale', panels: 'Set to None', specs: 'Set to None', guides: 'Set to None', cover: 'Set to None', retired: 'Retired', empty: 'Empty' },
  /** A held row's second line, in place of its own. */
  cleanHeld: 'Kept · stays for a later clean-up',
  /** The foot's line. DRAFT (#5198 slice 4): the singular, which the board does not draw. */
  cleanFoot: (k: number, n: number): string => `Removing ${k} of ${n} item${n === 1 ? '' : 's'}`,
  /** The collection slide-over (q5-cleanup-drill): its count, and its note. DRAFT (#5198 slice 4): the singular. */
  cleanSlideSum: (n: number): string => (n === 1 ? '1 stale variable' : `${n} stale variables`),
  cleanSlideNote: 'A collection is removed as a whole. Keep it with its checkbox.',
  /** DRAFT (#5198 slice 4): the chevron's accessible name, which the board draws as a bare chevron. */
  cleanSlideOpen: (collection: string): string => `Stale variables in ${collection}`,
  /** #1577: the styles admitted by their description alone, named under Styles (not on the board; asked on #5198). */
  cleanConsequence: 'Deleting a style or variable removes it from any layer that uses it.',
  remove: (n: number): string => `Remove ${n} item${n === 1 ? '' : 's'}`,
  /** #3711 (Q-UF2 A), DRAFT: the button while the update passes changes on to files that use the library, and the
   *  callout above it that names each one. */
  goLibrary: (n: number): string => `Update, including ${n} library change${n === 1 ? '' : 's'}`,
  /** #4481 (owner decision A, 2026-11-23; DRAFT for the owner's sign-off): the callout is one line, the changes counted
   *  by what they do to files that use the library, each kind naming its sets, then a control that shows the full list.
   *  Without the host's split (`kinds` null), the total alone. */
  librarySummary: (lib: { readonly count: number; readonly kinds: ChangeKinds | null; readonly setsBy: Readonly<Record<keyof ChangeKinds, readonly string[]>> }, nameOf: (id: string) => string = (id) => id): string => {
    const n = lib.count;
    const head = `${n} change${n === 1 ? '' : 's'} ${n === 1 ? 'reaches' : 'reach'} files that use this library`;
    if (!lib.kinds) return `${head}.`;
    const named = (k: keyof ChangeKinds): string => ` (${andList([...new Set(lib.setsBy[k].map(nameOf))])})`;
    const { breaks, retired, leaves } = lib.kinds;
    const parts = [
      breaks ? `${breaks} ${breaks === 1 ? 'breaks' : 'break'} their instances${named('breaks')}` : '',
      retired ? `${retired} ${retired === 1 ? 'is' : 'are'} retired${named('retired')}` : '',
      leaves ? `${leaves} ${leaves === 1 ? 'takes a set' : 'take sets'} out of the library${named('leaves')}` : '',
    ].filter(Boolean);
    return `${head}: ${parts.join(', ')}.`;
  },
  libraryShow: 'Show the changes',
  libraryHide: 'Hide the changes',
  /** The list's accessible name, as a region that scrolls. */
  libraryList: 'Changes that reach files that use this library',
} as const;

/** #3713: the sets a blocker line names (`icon/close`, `icon`), as Components names them: each set's id (the part before
 *  `/`) through `nameOf`, which the shell gives as `displayNameOf` over its catalog (owner decision Q392), once each. A
 *  trailing `and N more` from the plugin's cut list is kept as it reads. */
const setNames = (list: string, nameOf: (id: string) => string): string => {
  const parts = list.split(', ');
  const more = parts[parts.length - 1].match(/^and (\d+) more$/);
  const names = [...new Set((more ? parts.slice(0, -1) : parts).map((x) => nameOf(x.split('/')[0])))].join(', ');
  return more ? `${names}, and ${more[1]} more` : names;
};
/** How many items a plugin list names, counting its `and N more`. */
const listCount = (list: string): number => { const parts = list.split(', '); const more = parts[parts.length - 1].match(/^and (\d+) more$/); return more ? parts.length - 1 + Number(more[1]) : parts.length; };
const s_ = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** #3713: the blocker lines Theme's run clears (the variables and the text and effect styles it writes), matched by the
 *  same words `blockedWhy` reads them by. With Theme ticked they no longer block, so the row skips them. */
const THEME_CLEARS = /^(?:Waits for Theme: |\d+ variables? Prism3 binds (?:is|are) not in this file|(?:text|effect) styles? not in this file: )/;
/** #3713: one of the check's blocker lines (`update-plan.ts`, `fileBlockers` and `setRefusal`) in plain words, as the
 *  clause after "Can’t update yet —", with the step that clears it where Studio or Figma offers one. The words are the
 *  owner's (#3721, D3721.1–.6, 2026-11-12), except the unknown-shape line, which is DRAFT, and #5008's verb: since the
 *  Updates drawer (#4992) Theme and a set join the run by Add, not a tick, so the steps say Add (approved by the owner, 2026-12-07). A line of a shape not known
 *  here gets that one fixed line and Report a problem (`state/report.ts`), never the engine's words (D3721.1 b). The
 *  shapes are matched by their words, so a reworded blocker falls through to the fixed line, never to a wrong reason. */
export const blockedWhy = (line: string, nameOf: (id: string) => string = (id) => id): { readonly why: string; readonly next: string | null } => {
  let m: RegExpMatchArray | null;
  if ((m = line.match(/^Not in this file: (.+)\. Build (.+) first, then run Update file again$/)))
    return { why: `it needs ${setNames(m[2], nameOf)}, which this file doesn’t have.`, next: `Add ${setNames(m[2], nameOf)} on Components first.` };
  if ((m = line.match(/^(\d+) variables? Prism3 binds (?:is|are) not in this file/)))
    return { why: `it needs ${s_(Number(m[1]), 'variable', 'variables')} this file doesn’t have.`, next: 'Add Theme to this update to write them.' };
  if ((m = line.match(/^(text|effect) styles? not in this file: (.+)$/)))
    return { why: `it needs ${listCount(m[2]) === 1 ? `a ${m[1]} style` : `${m[1]} styles`} this file doesn’t have: ${m[2]}.`, next: 'Add Theme to this update to write them.' };
  if ((m = line.match(/^components? Prism3 swaps to (?:is|are) not in this file: (.+)$/)))
    return { why: `it swaps to ${setNames(m[1], nameOf)}, which this file doesn’t have.`, next: `Add ${setNames(m[1], nameOf)} on Components first.` };
  if ((m = line.match(/^fonts: (.+) will not load/)))
    return { why: `these fonts won’t load: ${m[1]}.`, next: 'Install or turn them on in Figma, then open this again.' };
  // #5011 (the words approved by the owner, 2026-12-07): the check refuses a def with two or more sets of its name (`update-plan.ts`), so it writes none of them.
  if ((m = line.match(/^(\d+) sets are named (.+)$/)))
    return { why: `${m[1]} sets in this file are named ${m[2]}.`, next: 'Rename or remove the extra one in Figma.' };
  if (/^an axis Prism3 removed would collapse variants/.test(line))
    return { why: 'a property it drops would merge variants into one.', next: null };
  // D3721.4: only the agent's Adopt clears this, and Studio has none; its write path is #3714.
  if ((m = line.match(/^the axes change, and (\d+) variants? not built by Prism3/)))
    return { why: `its properties change, and ${s_(Number(m[1]), 'variant', 'variants')} not built by Prism3 would be left behind.`, next: 'Remove the extra variants in Figma, or send it with Report a problem.' };
  if ((m = line.match(/^renaming (.+) would give it the name of another variant \((.+)\)$/)))
    return { why: `renaming ${m[1]} would clash with ${m[2]}.`, next: 'Rename or remove one of them in Figma.' };
  if ((m = line.match(/^(\d+) variants share the coordinate (.+?) \(/)))
    return { why: `${m[1]} variants share one name, ${m[2]}.`, next: 'Rename or remove the extra one in Figma.' };
  if (/^the variants disagree on the axis list/.test(line))
    return { why: 'its variants don’t all have the same properties.', next: 'Fix the variant names in Figma.' };
  // #6758: List item, Banner, or a set Prism3 couldn't read, waits. The plugin words these for a person (`item-edits.ts`,
  // `update-plan.ts`), with what clears it after, so they are said as they come.
  if ((m = line.replace("Prism3 couldn't", 'Prism3 couldn’t').match(/^It (waits(?:,| for )[\s\S]+?)(?:\. ((?:Reset|Copy) [\s\S]+))?$/)))
    return { why: `it ${m[1]}.`, next: m[2] ? `${m[2]}.` : null };
  // #6824, DRAFT: the rest of the plugin's list (`update-reasons.ts`), each read by `test-update-reasons.ts`.
  if ((m = line.match(/^the set has a variant property named "(.+)" that Prism3 didn't make/)))
    return { why: `it has a variant property named "${m[1]}" that Prism3 didn’t make, and an update would remove it.`, next: 'Remove that property in Figma, or turn this set’s updates off to keep it.' };
  if ((m = line.match(/^the set has a variant property named "(.+)", and Prism3's own "(.+)" is missing/)))
    return { why: `it has a variant property named "${m[1]}", and Prism3’s own "${m[2]}" is missing.`, next: 'If it was renamed, rename it back in Figma. Or turn this set’s updates off to keep it.' };
  if ((m = line.match(/^the set has a property named "(.+)" that Prism3 didn't make/)))
    return { why: `it has a property named "${m[1]}" that Prism3 didn’t make, and Prism3 uses that name.`, next: 'Rename yours in Figma.' };
  if ((m = line.match(/^Prism3 needs a property named "(.+)", and the set has one of another type/)))
    return { why: `it needs a property named "${m[1]}", and it has one of another type.`, next: 'Rename or delete that one in Figma.' };
  if (/^the set's property definitions could not be read/.test(line))
    return { why: 'Figma can’t read its properties.', next: 'Fix the variant names in Figma.' };
  if ((m = line.match(/^The set named (.+) isn't one Prism3 built/)))
    return { why: `Prism3 didn’t build the set named ${m[1]}.`, next: 'Rename that set to have Prism3 build its own.' };
  // #7086, DRAFT.
  if (/^After Theme ran, this update would break more/.test(line))
    return { why: 'after Theme ran, its update would break more in files that use this library than was listed before.', next: 'Open Update file again to see the changes and decide.' };
  if ((m = line.match(/^It changed in the file since the check( \(edited: .+\))?, so /)))
    return { why: `it changed in the file since the check${m[1] ?? ''}.`, next: 'Open Update file again to see what changes now.' };
  if (/^Waits for Theme: /.test(line))
    return { why: 'this file has no Arabic type yet.', next: 'Add Theme to this update to write it.' };
  if ((m = line.match(/^It nests (.+), which this file holds as an earlier component\./)))
    return { why: `it nests ${setNames(m[1], nameOf)}, which this file holds as an earlier component.`, next: `Update ${setNames(m[1], nameOf)} in the same run.` };
  if ((m = line.match(/^(.+) is part of this component now, and its updates are off/)))
    return { why: `${nameOf(m[1])} is part of it now, and its updates are off.`, next: `Turn ${nameOf(m[1])}’s updates on first.` };
  if (/^(?:Prism3 names a variant that is not|Prism3's properties for this set contradict|Prism3 couldn't follow its own|the engine could not plan it)/.test(line))
    return { why: 'Prism3 couldn’t plan its update. The fault is Prism3’s, not your file’s.', next: 'Report it with Report a problem.' };
  // DRAFT (D3721.1 b: the decision is the owner's, these words are not yet): Report a problem is the control's own name.
  return { why: 'the check gave a reason Studio doesn’t recognize.', next: 'Report it with Report a problem.' };
};
/** #3713: a blocked set's first reason in plain words, the step that clears it, and how many more; `lead` opens it. With
 *  Theme ticked (`theme`), the reasons Theme's run clears are skipped, so the row never asks for a step already taken and
 *  leads with what still blocks. DRAFT. */
const reasonText = (reasons: readonly string[] | undefined, theme: boolean, nameOf: ((id: string) => string) | undefined, lead: (why: string) => string): string => {
  if (!reasons?.length) return lead('the check gave no reason.');
  const left = theme ? reasons.filter((r) => !THEME_CLEARS.test(r)) : reasons;
  const shown = left.length ? left : reasons;
  const { why, next } = blockedWhy(shown[0], nameOf);
  return [lead(why), next, shown.length > 1 ? `${s_(shown.length - 1, 'more reason', 'more reasons')}.` : ''].filter(Boolean).join(' ');
};
/** #3713: a blocked set's line where it stands among the checked sets: "Can't update yet — …". DRAFT. */
export const blockedLine = (reasons: readonly string[] | undefined, theme = false, nameOf?: (id: string) => string): string =>
  reasonText(reasons, theme, nameOf, (why) => `Can’t update yet — ${why}`);
/** #3713 (2 of 4): its line under Can't update yet, whose title already says so: the reason as a sentence. DRAFT. */
export const blockedReason = (reasons: readonly string[] | undefined, theme = false, nameOf?: (id: string) => string): string =>
  reasonText(reasons, theme, nameOf, (why) => `${why.charAt(0).toUpperCase()}${why.slice(1)}`);

/** Each step's name in the checklist and in the run line. */
export const STEP_TITLE: Readonly<Record<StepKey, string>> = /* @__PURE__ */ ((c) => ({ setup: c.setup, theme: c.theme, update: c.updateStep, sets: c.toAdd, guides: c.guides, specs: c.specs, cover: c.coverStep }))(UPDATE_COPY);

/** #3711 (Q-UF2 A): the changes the update step would pass on to files that use the library, from the sets it runs
 *  (`updateDefsOf`), each named, and how many in all. The callout above the button lists the lines; the button carries
 *  the count, so the click is the acknowledgement. Empty when no set the update runs has any. */
export type LibraryChanges = {
  readonly count: number;
  readonly lines: readonly string[];
  /** #4481: the count split by kind, summed over the sets; null when a set the update runs came without its split. */
  readonly kinds: ChangeKinds | null;
  /** #4481: the sets with changes of each kind, in run order, for the summary to name. */
  readonly setsBy: Readonly<Record<keyof ChangeKinds, readonly string[]>>;
};
export const libraryChangesOf = (defs: readonly string[], check: { readonly sets: readonly CheckedSetView[] } | null): LibraryChanges => {
  const hit = defs.flatMap((id) => { const c = check?.sets.find((x) => x.def === id)?.changes; return c ? [{ id, c }] : []; });
  const split = hit.every(({ c }) => !!c.kinds);
  const sum = (k: keyof ChangeKinds): number => hit.reduce((t, { c }) => t + (c.kinds?.[k] ?? 0), 0);
  const ids = (k: keyof ChangeKinds): string[] => hit.filter(({ c }) => (c.kinds?.[k] ?? 0) > 0).map(({ id }) => id);
  return {
    count: hit.reduce((k, { c }) => k + c.count, 0), lines: hit.flatMap(({ c }) => c.lines),
    kinds: split ? { breaks: sum('breaks'), retired: sum('retired'), leaves: sum('leaves') } : null,
    setsBy: split ? { breaks: ids('breaks'), retired: ids('retired'), leaves: ids('leaves') } : { breaks: [], retired: [], leaves: [] },
  };
};

/** #4992 S1: how many items the Queue lists, the number its tab and Update file carry. Set up file, Theme, the Usage
 *  panels group and the Style guides row count one each; each queued set, each due set left in and each Kept edits set
 *  whose choice runs it, one each. */
export const queueItemsOf = (n: { readonly setup: boolean; readonly theme: boolean; readonly added: number; readonly due: number; readonly kept: number; readonly panels: boolean; readonly guides: boolean; readonly icons?: boolean; readonly sizes?: boolean; readonly specs?: boolean; readonly cover?: boolean }): number =>
  (n.setup ? 1 : 0) + (n.theme ? 1 : 0) + n.added + n.due + n.kept + (n.panels ? 1 : 0) + (n.guides ? 1 : 0) + (n.icons ? 1 : 0) + (n.sizes ? 1 : 0) + (n.specs ? 1 : 0) + (n.cover ? 1 : 0);

/** #5198 slice 4: what one Clean up row holds when its checkbox is cleared, as the host's delete names it: a style, a
 *  collection (its stale variables, or a stranded one whole), a mode of a collection, one set's canvas labels and
 *  backdrops (by the def they were drawn for), one set's usage panels (by the set's id), or a retired style-guide table
 *  (by its node id). Never a single variable. */
export type CleanHold =
  | { readonly kind: 'style'; readonly style: string; readonly name: string }
  | { readonly kind: 'collection'; readonly name: string }
  | { readonly kind: 'mode'; readonly collection: string; readonly mode: string }
  | { readonly kind: 'furniture'; readonly def: string }
  | { readonly kind: 'panel'; readonly set: string }
  /** #5411: a set's spec, with Docs › Specs on None. */
  | { readonly kind: 'spec'; readonly set: string }
  | { readonly kind: 'table'; readonly id: string }
  /** #4488 (Q4488.6 A): a usage drawing somebody edited, kept in its page's Earlier docs, by its layer. */
  | { readonly kind: 'earlier'; readonly id: string }
  /** #4882 (Q-DX9 A): the cover, with Docs › Cover on None. */
  | { readonly kind: 'cover' }
  | { readonly kind: 'page'; readonly name: string };
/** What a collection's values are, for its tile (#5381): a color, a number, a string or a boolean. */
export type CollectionKind = 'color' | 'number' | 'string' | 'boolean';
/** A row's tile: a style kind's, a collection's (by what it holds, #5381), a mode's, a component's own glyph (the set
 *  whose labels are stale), the Docs rows' drawings, or, for an empty former page (#5392), Set up file's. */
export type CleanTile = { readonly style: string } | { readonly collection: CollectionKind } | { readonly mode: true } | { readonly comp: string }
  | { readonly row: 'usage-panels' | 'style-guides' | 'setup' };
/**
 * #5198 slice 4 (the q5-cleanup board): one of Clean up's rows. `key` is its hold's identity; `n`, the items Remove takes
 * for it (a style, a mode, a table: 1; a collection: its stale variables; a set: its labels, or its panels); `line` and
 * `word`, its second line and status word; `vars`, a collection's stale variables for its read-only slide-over.
 */
export type CleanItem = { readonly key: string; readonly group: CleanGroup; readonly name: string; readonly line: string; readonly word: string;
  readonly n: number; readonly tile: CleanTile; readonly hold: CleanHold; readonly vars?: readonly string[];
  /** #6140 (Q-HE7 A): it starts unticked, and this says why. */
  readonly why?: PruneWhy['w'];
  /** #4882: it starts unticked, with no reason to badge: the cover, one frame and often the file's thumbnail. #7131: and a specs sheet,
   *  which somebody may have drawn by itself and kept. */
  readonly unticked?: true };

/**
 * #5198 slice 4: Clean up's rows, in `CLEAN_GROUPS` order: a style per row; a collection per row, plan-owned (its stale
 * variables) or stranded (whole, its variables as the host listed them); a mode per row; a set per row for its stale
 * canvas labels and backdrops, and for its usage panels (named by the host, `sets`); a retired table per row. A kind
 * with nothing to remove has no rows. An older host's panel count with no `sets` draws no panel rows.
 */
export const cleanItemsOf = (o: {
  readonly groups: PruneGroups | null;
  readonly panels: { readonly removable: number; readonly sets?: readonly { readonly set: string; readonly name: string; readonly n: number }[] } | null;
  /** #5411: the specs, counted as the usage panels are, while Docs › Specs is None. */
  readonly specs?: { readonly removable: number; readonly sets?: readonly { readonly set: string; readonly name: string; readonly n: number }[] } | null;
  /** #4488: the usage drawings in Earlier docs, whatever Docs is set to. */
  readonly earlier?: { readonly sets?: readonly { readonly set: string; readonly name: string; readonly n: number }[] } | null;
  readonly tables: readonly { readonly id: string; readonly name: string; readonly unrecorded?: true }[];
  /** #4882: the cover nobody changed, while Docs › Cover is None. */
  readonly cover?: { readonly removable: number } | null;
  /** #5411: with Docs' style guides on None, the drawn tables, and why one may hold somebody's work (Q-HE7 A). */
  readonly offTables?: readonly { readonly id: string; readonly name: string; readonly why?: 'edited' | 'unchecked' }[];
  readonly setName: (id: string) => string;
}): CleanItem[] => {
  const g = o.groups;
  const out: CleanItem[] = [];
  const W = UPDATE_COPY.cleanWord;
  if (g) {
    for (const s of g.styles) for (const name of s.names) out.push({ key: `style=${s.kind}/${name}`, group: 'styles', name, n: 1, word: W.stale,
      line: UPDATE_COPY.cleanStyleLine(UPDATE_COPY.styleKind[s.kind] ?? s.kind), tile: { style: s.kind }, hold: { kind: 'style', style: s.kind, name } });
    // #5381: a collection's kind, from the host's lists: color first, as before; then only strings, only booleans; any
    // other a number one. An older host sends no string or boolean list, so those draw the number tile, as they did.
    const color = new Set(g.colorCollections ?? []);
    const strings = new Set(g.stringCollections ?? []);
    const booleans = new Set(g.booleanCollections ?? []);
    const kindOf = (name: string): CollectionKind => (color.has(name) ? 'color' : strings.has(name) ? 'string' : booleans.has(name) ? 'boolean' : 'number');
    const col = (name: string, vars: readonly string[]): CleanItem => ({ key: `col=${name}`, group: 'variables', name, n: Math.max(vars.length, 1),
      line: UPDATE_COPY.cleanVarsLine(vars.length), word: UPDATE_COPY.cleanStaleN(vars.length), tile: { collection: kindOf(name) },
      hold: { kind: 'collection', name }, vars });
    for (const v of g.variables) if (v.names.length) out.push(col(v.collection, v.names));
    for (const c of g.collections) out.push(col(c, g.collectionVars?.find((x) => x.collection === c)?.names ?? []));
    for (const m of g.modes) for (const mode of m.names) out.push({ key: `mode=${m.collection}/${mode}`, group: 'modes', name: mode, n: 1, word: W.stale,
      line: UPDATE_COPY.cleanModeLine(m.collection), tile: { mode: true }, hold: { kind: 'mode', collection: m.collection, mode } });
    const by = new Map<string, number>();
    for (const def of g.furniture) by.set(def, (by.get(def) ?? 0) + 1);
    for (const [def, n] of by) out.push({ key: `furn=${def}`, group: 'furniture', name: o.setName(def), n, word: W.stale,
      line: UPDATE_COPY.cleanLabelsLine(n), tile: { comp: def }, hold: { kind: 'furniture', def } });
  }
  if (o.panels && o.panels.removable > 0) {
    for (const s of o.panels.sets ?? []) out.push({ key: `panel=${s.set}`, group: 'panels', name: s.name, n: s.n, word: W.panels,
      line: UPDATE_COPY.cleanPanelLine, tile: { row: 'usage-panels' }, hold: { kind: 'panel', set: s.set } });
  }
  for (const s of o.specs?.sets ?? []) out.push({ key: `spec=${s.set}`, group: 'specs', name: s.name, n: s.n, word: W.specs, unticked: true,
    line: UPDATE_COPY.cleanSpecLine, tile: { row: 'usage-panels' }, hold: { kind: 'spec', set: s.set } });
  // A run removes the tables nobody changed by itself, so one it still lists was edited, moved or copied, or can't be checked.
  const kept = o.tables.map((t) => ({ ...t, off: false, why: t.unrecorded ? 'unchecked' as const : 'edited' as const }));
  const off = (o.offTables ?? []).filter((t) => !o.tables.some((x) => x.id === t.id)).map((t) => ({ ...t, off: true }));
  for (const t of [...kept, ...off]) out.push({ key: `table=${t.id}`, group: 'tables', name: t.name, n: 1, word: t.off ? W.guides : W.retired,
    line: !t.why ? UPDATE_COPY.cleanTableOffLine : t.why === 'unchecked' ? UPDATE_COPY.cleanTableOld : UPDATE_COPY.cleanTableEdited, tile: { row: 'style-guides' }, hold: { kind: 'table', id: t.id },
    ...(t.why ? { why: t.why } : {}) });
  // Each holds somebody's own work, so it starts unticked.
  for (const s of o.earlier?.sets ?? []) out.push({ key: `earlier=${s.set}`, group: 'earlier', name: s.name, n: 1, word: W.retired, line: UPDATE_COPY.cleanEarlierLine, tile: { row: 'usage-panels' }, hold: { kind: 'earlier', id: s.set }, why: 'edited' });
  if (o.cover && o.cover.removable > 0) out.push({ key: 'cover', group: 'cover', name: UPDATE_COPY.cover, n: 1, word: W.cover,
    line: UPDATE_COPY.cleanCoverLine, tile: { row: 'setup' }, hold: { kind: 'cover' }, unticked: true });
  // #5392: an empty former page per row, named as the Pages panel names it (no "↳ "), held by its full name.
  for (const page of g?.pages ?? []) out.push({ key: `page=${page}`, group: 'pages', name: page.replace(/^↳ /, ''), n: 1, word: W.empty,
    line: UPDATE_COPY.cleanPageLine, tile: { row: 'setup' }, hold: { kind: 'page', name: page } });
  return out.map((x): CleanItem => {
    const y = g?.why && Object.prototype.hasOwnProperty.call(g.why, x.key) ? g.why[x.key] : null;
    return y ? { ...x, why: y.w, line: x.group === 'pages' ? x.line : UPDATE_COPY.cleanWhyLine(y, x.group === 'variables' ? x.n : null) } : x;
  });
};

/** #5198 slice 4: how many items Remove takes now (`k`, the rows not held) out of every item listed (`n`). */
export const cleanCountsOf = (items: readonly CleanItem[], held: ReadonlySet<string>): { readonly k: number; readonly n: number } =>
  ({ k: items.reduce((a, x) => a + (held.has(x.key) ? 0 : x.n), 0), n: items.reduce((a, x) => a + x.n, 0) });

/**
 * #5198 slice 4: what Remove sends for the rows held: the prune's `hold` (styles, collections, modes, sets' furniture),
 * the usage panels' held sets, and the retired tables and the drawings in Earlier docs to remove (the ones not held).
 * Each is null when every one of its rows is held, or it has none: that removal is not run at all.
 */
export const cleanRemovalOf = (items: readonly CleanItem[], held: ReadonlySet<string>): {
  readonly prune: PruneHold | null; readonly panels: readonly string[] | null; readonly specs: readonly string[] | null; readonly tables: readonly string[] | null; readonly earlier: readonly string[] | null; readonly cover: boolean } => {
  const of = (kinds: readonly CleanHold['kind'][]): CleanItem[] => items.filter((x) => kinds.includes(x.hold.kind));
  const pruneRows = of(['style', 'collection', 'mode', 'furniture', 'page']);
  const panelRows = of(['panel']);
  const specRows = of(['spec']);
  const tableRows = of(['table']);
  const earlierRows = of(['earlier']);
  const heldOf = (rows: readonly CleanItem[]): CleanHold[] => rows.filter((x) => held.has(x.key)).map((x) => x.hold);
  const ph = heldOf(pruneRows);
  const prune: PruneHold = {
    styles: ph.flatMap((h) => (h.kind === 'style' ? [{ kind: h.style, name: h.name }] : [])),
    collections: ph.flatMap((h) => (h.kind === 'collection' ? [h.name] : [])),
    modes: ph.flatMap((h) => (h.kind === 'mode' ? [{ collection: h.collection, mode: h.mode }] : [])),
    furniture: ph.flatMap((h) => (h.kind === 'furniture' ? [h.def] : [])),
    pages: ph.flatMap((h) => (h.kind === 'page' ? [h.name] : [])),
    also: pruneRows.filter((x) => x.why && !held.has(x.key)).map((x) => x.key),
  };
  return {
    prune: pruneRows.some((x) => !held.has(x.key)) ? prune : null,
    panels: panelRows.some((x) => !held.has(x.key)) ? heldOf(panelRows).flatMap((h) => (h.kind === 'panel' ? [h.set] : [])) : null,
    specs: specRows.some((x) => !held.has(x.key)) ? heldOf(specRows).flatMap((h) => (h.kind === 'spec' ? [h.set] : [])) : null,
    earlier: earlierRows.some((x) => !held.has(x.key)) ? earlierRows.flatMap((x) => (!held.has(x.key) && x.hold.kind === 'earlier' ? [x.hold.id] : [])) : null,
    cover: of(['cover']).some((x) => !held.has(x.key)),
    tables: tableRows.some((x) => !held.has(x.key)) ? tableRows.flatMap((x) => (!held.has(x.key) && x.hold.kind === 'table' ? [x.hold.id] : [])) : null,
  };
};

/** #4927 (owner decision (b), 2026-12-04): Clean up's consequence line speaks of styles and variables, so it shows only
 *  when a Styles or a Variables row does. */
export const cleanConsequenceOf = (items: readonly CleanItem[]): boolean => items.some((r) => r.group === 'styles' || r.group === 'variables');
