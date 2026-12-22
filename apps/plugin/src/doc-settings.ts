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
 * set that has none. A new file starts with none added; Docs › Usage panels adds them, and nothing un-adds them. `cover`
 * (draw and keep the library cover current, and set the file thumbnail) is on unless the file says off, so a file set up
 * before this record existed keeps drawing what it always drew. `styleGuide` is the Style guides tab's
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
 * NOTHING UN-ADDS PANELS, SO A DOCS SAVE NEVER LOWERS THE ADDED STATE (#4809 review must-fix 1, `saveDocSettings`). Docs
 * saves its whole record on any change (the Cover switch, a Style guides option, Style guides' add), and it may hold
 * `panels: false` only because the file's first read has not yet run the census, or because a build kept "added" since.
 * So a save adds panels when it says so, keeps them added when the record says so, and leaves a legacy record legacy for
 * the census to decide: it never writes "not added" over either.
 *
 * Pure: the root is passed in, so a Node test drives it on a fake.
 */
import { readRecord, writeRecord, type RecordNode } from './file-record';
import { outputChoiceOf, type OutputChoice } from './output-choice';

/** The root plugin-data key. */
export const DOC_SETTINGS_KEY = 'prism3:docSettings';
/** The most the record may hold, as JSON. Plugin data is per node and Figma caps it; this stays far under. */
export const MAX_BYTES = 32_000;

export type DocSettings = {
  /** Usage panels are added in this file (#4809): draw one beside each set a build or an update writes (#846). */
  readonly panels: boolean;
  /** Draw and keep the library cover current, and set the file thumbnail while it is Figma's default (#2977). */
  readonly cover: boolean;
  /** The Style guides tab's choices, as the panel sent them; `null` until the panel saves some. */
  readonly styleGuide: Record<string, unknown> | null;
  /** #5410: which components the file keeps a spec for. Absent: a record from before the choice, in a file not read yet. */
  readonly specs?: OutputChoice;
  /** #5410: which components usage panels are kept for, once added. Absent: every one while `panels`, else none
   *  (`usageOf`). A save that carries it decides `panels`, so it is the one way to take panels off again (#5411). */
  readonly usage?: OutputChoice;
};
/** Which components the file keeps a usage panel for. `panels` wins where the two disagree (an add, an older plugin's save). */
export const usageOf = (s: Pick<DocSettings, 'panels' | 'usage'>): OutputChoice =>
  s.usage && (s.usage.choice !== 'none') === s.panels ? s.usage : { choice: s.panels ? 'all' : 'none', list: s.usage?.list ?? [] };

/** #4809 (owner decision 2026-12-03, item 1): a new file starts with no usage panels added. */
export const DEFAULT_DOC_SETTINGS: DocSettings = { panels: false, cover: true, styleGuide: null };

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
    ...(specs ? { specs } : {}), ...(usage ? { usage } : {}),
  };
};

/** A stored record's settings: `docSettingsOf`, with `panels` from `storedPanelsOf`, a legacy record's from `hasPanels`. */
const storedDocSettingsOf = (v: unknown, hasPanels: boolean): DocSettings => {
  const p = storedPanelsOf(v);
  return { ...docSettingsOf(v), panels: p === 'legacy' ? hasPanels : p };
};

/** The file's raw record, parsed; `undefined` when it is missing, unreadable or malformed. Never a throw. */
const rawOf = (root: DataRoot): unknown => {
  try { const raw = readRecord(root, DOC_SETTINGS_KEY); return raw ? JSON.parse(raw) : undefined; } catch { return undefined; }
};

/** #4809: whether the file's record says panels are added, are not, or is a legacy record the census decides. */
export const readStoredPanels = (root: DataRoot): boolean | 'legacy' => storedPanelsOf(rawOf(root));

/** The file's settings. A missing, unreadable or malformed record reads as the defaults, with `panels` decided as a legacy
 *  record's: by `hasPanels`, whether the file already holds usage panels (false when the caller does not know). */
export const readDocSettings = (root: DataRoot, hasPanels = false): DocSettings => storedDocSettingsOf(rawOf(root), hasPanels);

/** `s` with the record's own per-component choices where it says nothing of them. */
const keepChoices = (root: DataRoot, s: DocSettings): DocSettings => {
  const was = docSettingsOf(rawOf(root));
  const specs = s.specs ?? was.specs, usage = s.usage ?? was.usage;
  return { ...s, ...(specs ? { specs } : {}), ...(usage ? { usage } : {}) };
};

/** Keep `next` (the panel's shape: `panels` is the added state) in the file, normalized. Returns what was kept. A refused
 *  write throws, for the caller to report. */
export const writeDocSettings = (root: DataRoot, next: unknown): DocSettings => {
  const s = keepChoices(root, docSettingsOf(next));
  writeRecord(root, DOC_SETTINGS_KEY, JSON.stringify({ ...s, panelsAdded: s.panels }));
  return s;
};

/** #4809: keep Docs' save (`doc-settings-save`), which NEVER LOWERS the added state: panels are added if the save adds
 *  them or the record already holds them added. A save that does not add them to a legacy record keeps that record legacy
 *  (no `panelsAdded`, `panels` not `false`), so only the census decides it (`readDocSettings`' `hasPanels`), never a stale
 *  `false` Docs held before the file's first read finished. Returns what the file now says, a legacy record's `panels`
 *  from `hasPanels`. A refused write throws, for the caller to report. */
export const saveDocSettings = (root: DataRoot, next: unknown, hasPanels = false): DocSettings => {
  const sent = docSettingsOf(next);
  // #5410: a save that names the usage panels' choice is a person's, None included.
  if (sent.usage) return writeDocSettings(root, { ...sent, panels: sent.usage.choice !== 'none' });
  const s = keepChoices(root, sent);
  const stored = readStoredPanels(root);
  if (stored === 'legacy' && !s.panels) {
    writeRecord(root, DOC_SETTINGS_KEY, JSON.stringify({ ...s, panels: true }));
    return { ...s, panels: hasPanels };
  }
  return writeDocSettings(root, { ...s, panels: s.panels || stored === true });
};

/** The cover's outcome when the switch is off: nothing drawn, and the reason. DRAFT wording (#2909 Q2909.10 A). */
export const COVER_OFF = 'not drawn, the cover is off in Docs';
