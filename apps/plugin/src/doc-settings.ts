/**
 * THE FILE'S DOCUMENTATION SETTINGS (#2909 IA v2, owner decisions Q667 A and Q2909.23 A; the cover switch is #2977).
 *
 * Documentation is the panel's area for everything Prism3 writes into the file for people to read: the style guides, the
 * usage panel beside each set, and the cover. It holds settings only, and Update file draws with them, so they must
 * outlive the session and travel with the file: they are kept in the file's root plugin data under one key, and every
 * person who opens the file sees the same ones.
 *
 * WHAT THE MAIN THREAD READS. `panels`: whether usage panels are ADDED in this file (#4809, owner decisions 2026-12-02 and
 * 2026-12-03): once added, a build or an update draws a usage panel beside each set it writes, and Update file lists each
 * set that has none. A new file starts with none added; Docs › Usage panels adds them, and nothing un-adds them. `cover`:
 * whether the library cover is ADDED (#5414, owner decisions 2026-12-04 and 2026-12-22): once added, Update file draws it,
 * keeps it current and sets the file thumbnail. A new file starts without one. `styleGuide` is the Style guides tab's
 * choices (what to draw, and every option), stored as the panel sent it: the panel turns it into the options a run
 * takes, so the main thread never reads inside it, and keeps it only if it is a plain object under `MAX_BYTES`.
 *
 * A RECORD FROM BEFORE #4809 (or none at all) holds no `panelsAdded`. Its `panels` was a switch, on unless set off, and
 * any save wrote it, so `panels: true` never meant someone chose panels. Such a record reads `'legacy'`
 * (`storedPanelsOf`): panels count as added only if the file already holds some (owner decision 2026-12-03, item 2), which
 * only the main thread can see (its panel census), so it hands that in (`readDocSettings`' `hasPanels`). A legacy
 * `panels: false` was a person's choice, and stays not added. A write keeps `panelsAdded`, and `panels` beside it with the
 * same value, so a plugin from before #4809 reads the same answer. The other way round, a save from a plugin from before
 * #4809 writes `{ panels, cover, styleGuide }` with no `panelsAdded`, so the record reads `'legacy'` again and the census
 * decides it once more: a file holding panels reads as added still, and its old `panels: false` as not added.
 *
 * `specs` (#4876, #5410): which components the file keeps a spec for (`output-choice.ts`). A record from before it holds none:
 * the specs the file already holds then stand as its Chosen list, which only the main thread can see, so it fills them in
 * (`docSettingsNow`). Until it has, `specs` is absent, and a save without it leaves what the record holds.
 *
 * THE COVER FOLLOWS THE SAME RULE (#5414). It was a switch, on unless set off, so a record with no `coverAdded` says only
 * "off" for certain. Any other reads `'legacy'` (`storedCoverOf`): the cover counts as added if the file holds one, so a
 * file set up before this keeps its cover and a new file draws none. `cover` is null in the panel's record until a read
 * has looked, and a save that carries null leaves the stored answer as it is, so a Docs save made before then never turns
 * a cover off. `false` in a save is always a person turning it off. A write keeps `cover` beside `coverAdded`, for an older plugin.
 *
 * THE STYLE GUIDES' FIELDS FOLLOW IT TOO (#5817). A save that is not the Style guides tab's carries no `styleGuide` (null), and
 * the tab's own carries only the fields, and of the options only those, that changed: the file keeps its own for the rest, so a
 * panel that has not heard the last change cannot put an old choice back. An add is laid over the file's own queue and list
 * (#5948, `addedOver`), so one panel's add never drops another's.
 *
 * NOTHING UN-ADDS PANELS, SO A DOCS SAVE NEVER LOWERS THE ADDED STATE (#4809 review must-fix 1, `saveDocSettings`). Docs
 * saves its whole record on any change (the Cover switch, a Style guides option, Style guides' add), and it may hold
 * `panels: false` only because the file's first read has not yet run the census, or because a build kept "added" since.
 * So a save adds panels when it says so, keeps them added when the record says so, and leaves a legacy record legacy for
 * the census to decide: it never writes "not added" over either.
 *
 * Pure: the root is passed in, so a Node test drives it on a fake.
 */
import { readRecord, writeRecord, type RecordNode } from './file-record';
import { stampBuild } from './build-stamp';
import { outputChoiceOf, type OutputChoice } from './output-choice';

/** The root plugin-data key. */
export const DOC_SETTINGS_KEY = 'prism3:docSettings';
/** The most the record may hold, as JSON. Plugin data is per node and Figma caps it; this stays far under. */
export const MAX_BYTES = 32_000;

export type DocSettings = {
  /** Usage panels are added in this file (#4809): draw one beside each set a build or an update writes (#846). */
  readonly panels: boolean;
  /** #5414: the library cover is added: draw it, keep it current, and set the file thumbnail while it is Figma's default
   *  (#2977). Null: a record from before the add, in a file not read yet. */
  readonly cover: boolean | null;
  /** The Style guides tab's choices, as the panel sent them; `null` until the panel saves some. */
  readonly styleGuide: Record<string, unknown> | null;
  /** #5410: which components the file keeps a spec for. Absent: a record from before the choice, in a file not read yet. */
  readonly specs?: OutputChoice;
  /** #5410: which components usage panels are kept for, once added. Absent: every one while `panels`, else none
   *  (`usageOf`). A save that carries it decides `panels`, so it is the one way to take panels off again (#5411). */
  readonly usage?: OutputChoice;
  /** #4365 (Q4365.4 A): a component's sheet leaves off the sections nobody has written, and says how many. Absent: shown. */
  readonly sheetLeaveOut?: boolean;
};

/** #4809 (owner decision 2026-12-03, item 1): a new file starts with no usage panels added. */
export const DEFAULT_DOC_SETTINGS: DocSettings = { panels: false, cover: null, styleGuide: null };

/** #5414: what a stored record says of the cover: added or not, or `'legacy'`, which the file's own cover decides. */
export const storedCoverOf = (v: unknown): boolean | 'legacy' =>
  isPlain(v) && typeof v.coverAdded === 'boolean' ? v.coverAdded : isPlain(v) && v.cover === false ? false : 'legacy';

/** #4154: kept in shared plugin data (`file-record.ts`), so the online and offline builds read one record. */
type DataRoot = RecordNode;

const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** #4809: what a stored record says about usage panels: added or not, or `'legacy'` (a record from before #4809, or
 *  none, whose panels were on): added only if the file holds panels, which the caller knows. */
export const storedPanelsOf = (v: unknown): boolean | 'legacy' =>
  isPlain(v) && typeof v.panelsAdded === 'boolean' ? v.panelsAdded : isPlain(v) && v.panels === false ? false : 'legacy';

/** The settings a parsed value holds: each field that is the right type, the default for every other. `v.panels` is the
 *  panel's own shape (`doc-settings-save`): the added state. A stored record is read by `storedDocSettingsOf`. */
export const docSettingsOf = (v: unknown): DocSettings => {
  if (!isPlain(v)) return DEFAULT_DOC_SETTINGS;
  const specs = outputChoiceOf(v.specs), usage = outputChoiceOf(v.usage);
  return {
    panels: typeof v.panels === 'boolean' ? v.panels : DEFAULT_DOC_SETTINGS.panels,
    cover: typeof v.cover === 'boolean' ? v.cover : DEFAULT_DOC_SETTINGS.cover,
    styleGuide: isPlain(v.styleGuide) && JSON.stringify(v.styleGuide).length <= MAX_BYTES ? v.styleGuide : null,
    ...(specs ? { specs } : {}), ...(usage ? { usage } : {}), ...(typeof v.sheetLeaveOut === 'boolean' ? { sheetLeaveOut: v.sheetLeaveOut } : {}),
  };
};

/** A stored record's settings: `docSettingsOf`, with `panels` from `storedPanelsOf`, a legacy record's from `hasPanels`. */
const storedDocSettingsOf = (v: unknown, hasPanels: boolean, hasCover: boolean | null): DocSettings => {
  const p = storedPanelsOf(v), c = storedCoverOf(v);
  return { ...docSettingsOf(v), panels: p === 'legacy' ? hasPanels : p, cover: c === 'legacy' ? hasCover : c };
};

/** The file's raw record, parsed; `undefined` when it is missing, unreadable or malformed. Never a throw. */
const rawOf = (root: DataRoot): unknown => {
  try { const raw = readRecord(root, DOC_SETTINGS_KEY); return raw ? JSON.parse(raw) : undefined; } catch { return undefined; }
};

/** #4809: whether the file's record says panels are added, are not, or is a legacy record the census decides. */
export const readStoredPanels = (root: DataRoot): boolean | 'legacy' => storedPanelsOf(rawOf(root));
/** #5414: the same for the cover. */
export const readStoredCover = (root: DataRoot): boolean | 'legacy' => storedCoverOf(rawOf(root));

/** The file's settings. A missing, unreadable or malformed record reads as the defaults, with `panels` decided as a legacy
 *  record's: by `hasPanels`, whether the file already holds usage panels (false when the caller does not know). `cover`
 *  likewise, by `hasCover`, whether it holds a cover (null when the caller does not know). */
export const readDocSettings = (root: DataRoot, hasPanels = false, hasCover: boolean | null = null): DocSettings => storedDocSettingsOf(rawOf(root), hasPanels, hasCover);

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** #5948: a Docs add over the file's own record. `over` is the queue and the list as the panel last knew them, so what leaves is
 *  what the add took off those, and never a table another panel added since. The ticked tables join both. A table the panel
 *  had not heard of stays ticked, so the next add doesn't read it as one taken off. The file's own All stays All, and its None
 *  starts the list again, as an add from None does. Null for a record from before the choice, which the panel read off the page. */
const addedOver = (own: Record<string, unknown> | null, sent: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> | null => {
  if (typeof own?.choice !== 'string') return null;
  const on = strings(sent.added), list = strings(sent.list);
  const lay = (has: unknown, was: unknown, now: string[]): string[] => [...strings(has).filter((k) => !on.includes(k) && (now.includes(k) || !strings(was).includes(k))), ...on];
  const added = lay(own.added, over.added, on);
  // #4882: a sheet picked in Docs queues nothing, so what the list gained is read off the list too, not off the queue alone.
  const gained = list.filter((k) => !strings(over.list).includes(k));
  if (own.choice === 'all' || sent.choice === 'all') return { added, choice: own.choice, list: own.list };
  const kept = own.choice === 'none' ? [...new Set([...on, ...gained])] : [...new Set([...lay(own.list, over.list, list), ...gained])], ticked = 'tables' in sent ? sent.tables : own.tables;
  return { added, choice: 'chosen', list: kept, tables: Array.isArray(ticked) ? [...new Set([...strings(ticked), ...kept.filter((k) => !list.includes(k))])] : ticked };
};

/** `s` with the record's own per-component choices where it says nothing of them, and its own style-guide fields (#5817): all of
 *  them for a save with no `styleGuide`, and each one the save leaves out, so an option changed says nothing of the choice.
 *  `drawn`: the save is a finished run's, which takes those tables off the file's own queue and changes nothing else.
 *  `over`: it is an add (`addedOver`). */
const keepChoices = (root: DataRoot, s: DocSettings, drawn: readonly unknown[] | null = null, over: Record<string, unknown> | null = null): DocSettings => {
  const was = docSettingsOf(rawOf(root)), own = was.styleGuide;
  const specs = s.specs ?? was.specs, usage = s.usage ?? was.usage, sheetLeaveOut = s.sheetLeaveOut ?? was.sheetLeaveOut;
  const guide = drawn && s.styleGuide ? { ...s.styleGuide, ...own } : s.styleGuide ? { ...own, ...s.styleGuide, ...(isPlain(own?.opt) && isPlain(s.styleGuide.opt) ? { opt: { ...own.opt, ...s.styleGuide.opt } } : {}), ...(over ? addedOver(own, s.styleGuide, over) : {}) } : own;
  const styleGuide = drawn && guide && Array.isArray(guide.added) ? { ...guide, added: guide.added.filter((k) => !drawn.includes(k)) } : guide;
  return { ...s, styleGuide, ...(specs ? { specs } : {}), ...(usage ? { usage } : {}), ...(sheetLeaveOut === undefined ? {} : { sheetLeaveOut }) };
};

/** #6013: the record's fields this build doesn't know, which a newer one wrote, kept as found by every write. */
const KNOWN = ['panels', 'panelsAdded', 'cover', 'coverAdded', 'styleGuide', 'specs', 'usage'];
const unknownFields = (root: DataRoot): Record<string, unknown> => { const was = rawOf(root); return isPlain(was) ? Object.fromEntries(Object.entries(was).filter(([k]) => !KNOWN.includes(k))) : {}; };
const keep = (root: DataRoot, record: Record<string, unknown>): void => {
  writeRecord(root, DOC_SETTINGS_KEY, JSON.stringify({ ...unknownFields(root), ...record }));
  stampBuild(root, ['docs']);
};

/** Keep `next` (the panel's shape: `panels` is the added state) in the file, normalized. Returns what was kept. A refused
 *  write throws, for the caller to report. */
export const writeDocSettings = (root: DataRoot, next: unknown): DocSettings => {
  const s = keepChoices(root, docSettingsOf(next));
  keep(root, { ...s, ...coverFields(root, s.cover), panelsAdded: s.panels });
  return s;
};
/** What a write keeps of the cover: the answer, or, with none (null), what the record says already, legacy as legacy. */
const coverFields = (root: DataRoot, cover: boolean | null): { cover: boolean; coverAdded?: boolean } => {
  const c = cover ?? readStoredCover(root);
  return c === 'legacy' ? { cover: true } : { cover: c, coverAdded: c };
};

/** #4809: keep Docs' save (`doc-settings-save`), which NEVER LOWERS the added state: panels are added if the save adds
 *  them or the record already holds them added. A save that does not add them to a legacy record keeps that record legacy
 *  (no `panelsAdded`, `panels` not `false`), so only the census decides it (`readDocSettings`' `hasPanels`), never a stale
 *  `false` Docs held before the file's first read finished. Returns what the file now says, a legacy record's `panels`
 *  from `hasPanels`. A refused write throws, for the caller to report. */
export const saveDocSettings = (root: DataRoot, next: unknown, hasPanels = false, hasCover: boolean | null = null): DocSettings => {
  const drawn = isPlain(next) && Array.isArray(next.guidesDrawn) ? next.guidesDrawn : null;
  const over = isPlain(next) && isPlain(next.guidesOver) ? next.guidesOver : null;
  const sent = drawn || over ? keepChoices(root, docSettingsOf(next), drawn, over) : docSettingsOf(next);
  // #5410: a save that names the usage panels' choice is a person's, None included.
  if (sent.usage) { writeDocSettings(root, { ...sent, panels: sent.usage.choice !== 'none' }); return readDocSettings(root, hasPanels, hasCover); }
  const s = keepChoices(root, sent);
  const stored = readStoredPanels(root);
  if (stored === 'legacy' && !s.panels) {
    keep(root, { ...s, ...coverFields(root, s.cover), panels: true });
    // #5411: panels set to None come back only by a save that names them, never by another panel's stale "added".
  } else writeDocSettings(root, { ...s, panels: stored === true || (s.panels && s.usage?.choice !== 'none') });
  return readDocSettings(root, hasPanels, hasCover);
};

/** The cover's outcome while none is added: nothing drawn, and the reason. DRAFT wording (#5414). */
export const COVER_OFF = 'not drawn, no cover is added in Docs';
/** #5415: and while one is, with its row held. DRAFT. */
export const COVER_HELD = 'not drawn, held for a later update';
