/**
 * HISTORY, KEPT IN THE FILE (#5176; owner decision A, 2026-12-14). The Updates drawer's History held only the runs of the
 * session that showed them (#4992 S4), so a finished run was gone once the plugin closed. History now keeps the file's
 * last `HISTORY_KEEP` runs in the file itself, on the document, so the next session, and another person who opens the
 * file, sees the same History. Each kept run names who ran it.
 *
 * WHERE. Shared plugin data on `figma.root`, under `HISTORY_KEY`, through `file-record.ts`, so both plugin builds ("Prism3
 * Studio" and "Prism3 Studio Offline", two plugin ids) read one History (#4154). Never `clientStorage`: that is per
 * person and per machine, which is option B, not the owner's A.
 *
 * WHAT A RUN IS. The panel decides: History's rows post a run when its result lands (`shell/activity.ts`), so what is kept
 * is what the drawer drew. The main thread stamps who ran it (`runnerName`) and the engine version, and keeps it here.
 *
 * BOUNDED. At most `HISTORY_KEEP` runs, newest first. Each text is clipped at `TEXT_MAX` characters, each list at its
 * own cap (the dropped rest counted, in `capReasons`' words), and the whole record at `RECORD_MAX` UTF-8 bytes (Figma's limit is
 * in bytes, and a non-Latin name is up to three per character): the oldest runs go first until it fits, so a write never
 * throws for size.
 *
 * SAFE TO READ. A record that does not parse, or is not this format (`HISTORY_FORMAT`), reads as empty, and the next run
 * kept replaces it: History starts fresh rather than failing. A run in it that does not read as one is dropped alone.
 *
 * Pure: no `figma`. `test-history-kept.ts` drives it through `main.ts` and a host model.
 */
import type { Cause } from './messages';
import { causesIn, stepsIn, type ActivityOp, type ActivityStep } from './activity-log';
import { bytesOf, PART_BUDGET } from './as-built-ledger';

/** The record's key in the `prism3` shared namespace (`file-record.ts`). */
export const HISTORY_KEY = 'run-history';
/** The record's format. A record of any other format is dropped (`readHistory`). */
export const HISTORY_FORMAT = 1;
/** How many runs the file keeps, newest first (owner decision A, 2026-12-14). */
export const HISTORY_KEEP = 20;
/** The longest a kept text runs before it is clipped. */
export const TEXT_MAX = 400;
/** How many lines, causes, reasons and steps one run keeps before it counts the rest. */
export const LINES_MAX = 30;
export const CAUSES_MAX = 20;
export const REASONS_MAX = 10;
export const STEPS_MAX = 16;
/** The whole record's size, in UTF-8 bytes: the ledger's budget for one plugin-data value, under Figma's 100 kB limit on
 *  an entry (plugin id, key and value together). */
export const RECORD_MAX = PART_BUDGET;
/** The longest runner name kept. */
export const NAME_MAX = 80;

/** Who ran a run when Figma names nobody. */
export const SOMEONE = 'Someone';

/** The operations History keeps (owner decision (a) on #5335): every write History shows a result for. Read-back is not
 *  one: the boot read-back runs at every open, so keeping it would push the file's real runs out of the 20. Every
 *  operation is listed, kept or not, so a new one fails typecheck here until it is placed. */
const KEEPS: Readonly<Record<ActivityOp, boolean>> = {
  apply: true, components: true, filesetup: true, styleguide: true, prune: true, specs: true, update: true, override: true,
  readback: false, layeredits: true, remap: true,
};
export const KEPT_OPS: readonly ActivityOp[] = (Object.keys(KEEPS) as ActivityOp[]).filter((op) => KEEPS[op]);

export type KeptKind = 'ok' | 'warn' | 'bad';
/** One kept run: what History's row drew, who ran it, and with which engine. */
export type KeptRun = {
  readonly op: ActivityOp;
  /** The row's kind: clean, a warning or a failure (`Kind` in `shell/activity.ts`). */
  readonly kind: KeptKind;
  /** The row's verdict, as the host headlined it. */
  readonly verdict: string;
  /** When the run started, ISO 8601. */
  readonly at: string;
  /** Update file's elapsed time, m:ss; `null` for every other run. */
  readonly took: string | null;
  /** An agent ran it (question (b) on #5335, as recommended: kept, with its Agent tag). */
  readonly agent: boolean;
  /** Who ran it: the Figma user's name, or `SOMEONE`. */
  readonly by: string;
  readonly summary: string | null;
  readonly lines: readonly string[];
  readonly causes: readonly Cause[];
  /** Update file's steps, the receipt's results; empty for every other run. */
  readonly steps: readonly ActivityStep[];
  readonly publish: string | null;
  /** How many things the run reported failed (`OpReading.failed`). */
  readonly failed: number;
  /** The engine version that ran it, for the receipt's head (#5198); `null` when not known. */
  readonly engine: string | null;
  /** #5198 slice 5: the brand the run wrote for, as the brand switcher named it, for the receipt's head; `null` when not
   *  known (a run kept before slice 5). */
  readonly brand: string | null;
  /** #5198 slice 5: Update file's rows as its receipt draws them, in the Queue's groups, each with how it went, a held row
   *  and a set it could not update among them; empty for every other run, and for a run kept before slice 5. */
  readonly rows: readonly KeptRow[];
  /** #6419: Update file's first saved version, by its title in Figma, and how many of a person's edits it kept. Absent when
   *  there was none, and for a run kept before #6419. */
  readonly version?: string;
  readonly edits?: number;
  /** #6883: how many pages' canvas color it set. */
  readonly canvas?: number;
  /** #7203: a person stopped it and nothing else went wrong, so its row reads Stopped. */
  readonly halted?: true;
};
/** #5198 slice 5: one row of Update file's receipt. `tone`: how it went (`skip`: never reached; `held`: held for a later
 *  update; `blocked`: a set the run could not update). `tile`: the Queue's tile, a component's (`comp`), a row's own
 *  (`row`) or a stand-in glyph (`stand`), drawn by the panel, which checks the names it knows. */
export type KeptRowTone = 'ok' | 'warn' | 'bad' | 'skip' | 'held' | 'blocked';
export type KeptRow = { readonly group: string; readonly name: string; readonly word: string; readonly tone: KeptRowTone;
  /** #6419: the line under the name, its kept edits. */
  readonly note?: string;
  readonly tile: { readonly comp: string } | { readonly row: string } | { readonly stand: string } };
/** How many receipt rows one run keeps. */
export const ROWS_MAX = 60;
const ROW_TONES: readonly string[] = ['ok', 'warn', 'bad', 'skip', 'held', 'blocked'];

const str = (x: unknown): x is string => typeof x === 'string';
/** `s` clipped to `n` characters, the cut marked. */
const clip = (s: string, n = TEXT_MAX): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
/** A list capped at `n`, the rest counted in `capReasons`' words (`activity-log.ts`). */
const capList = (xs: readonly string[], n: number): string[] =>
  (xs.length > n ? [...xs.slice(0, n), `…and ${xs.length - n} more`] : [...xs]).map((x) => clip(x));
const clipCause = (c: Cause): Cause => ({ kind: c.kind, subject: c.subject === null ? null : clip(c.subject), what: clip(c.what), reasons: capList(c.reasons, REASONS_MAX),
  ...(c.step ? { step: clip(c.step) } : {}), ...(c.why ? { why: clip(c.why) } : {}), ...(c.stays ? { stays: clip(c.stays) } : {}), ...(c.todo ? { todo: clip(c.todo) } : {}) });
const clipStep = (s: ActivityStep): ActivityStep => ({ title: clip(s.title), op: s.op, state: s.state, words: clip(s.words), lines: capList(s.lines, LINES_MAX),
  causes: s.causes.slice(0, CAUSES_MAX).map(clipCause), publish: s.publish === null ? null : clip(s.publish, TEXT_MAX * 4) });
/** `x` as receipt rows (#5198 slice 5), each that does not read as one dropped alone, at most `ROWS_MAX`. */
const rowsIn = (x: unknown): KeptRow[] => (Array.isArray(x) ? x : []).flatMap((r): KeptRow[] => {
  if (!r || typeof r !== 'object') return [];
  const o = r as Record<string, unknown>;
  if (!str(o.group) || !str(o.name) || !str(o.word) || !str(o.tone) || !ROW_TONES.includes(o.tone)) return [];
  const t = o.tile && typeof o.tile === 'object' ? o.tile as Record<string, unknown> : {};
  const tile = str(t.comp) ? { comp: clip(t.comp, 64) } : str(t.row) ? { row: clip(t.row, 64) } : { stand: str(t.stand) ? clip(t.stand, 64) : 'diamonds' };
  return [{ group: clip(o.group, 80), name: clip(o.name, 120), word: clip(o.word, 60), tone: o.tone as KeptRowTone, tile, ...(str(o.note) && o.note ? { note: clip(o.note, 120) } : {}) }];
}).slice(0, ROWS_MAX);

/** The runner's name: Figma's user, trimmed and clipped, or `SOMEONE` when Figma names nobody (no user, an empty name,
 *  or a read that throws, as it does without the `currentuser` permission). */
export const runnerName = (user: () => unknown): string => {
  let u: unknown;
  try { u = user(); } catch { return SOMEONE; }
  const n = u && typeof u === 'object' ? (u as { name?: unknown }).name : null;
  return str(n) && n.trim() ? clip(n.trim(), NAME_MAX) : SOMEONE;
};

/** `x` as a kept run, bounded, or `null` when it does not read as one. `by` and `engine`, when given, replace its own. */
export const keptRunIn = (x: unknown, stamp?: { readonly by: string; readonly engine: string | null }): KeptRun | null => {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!str(o.op) || !(KEPT_OPS as readonly string[]).includes(o.op)) return null;
  if (o.kind !== 'ok' && o.kind !== 'warn' && o.kind !== 'bad') return null;
  if (!str(o.verdict) || !str(o.at) || Number.isNaN(Date.parse(o.at))) return null;
  const by = stamp ? stamp.by : o.by;
  if (!str(by) || !by) return null;
  const failed = typeof o.failed === 'number' && Number.isInteger(o.failed) && o.failed >= 0 ? o.failed : 0;
  const engine = stamp ? stamp.engine : str(o.engine) ? o.engine : null;
  return {
    op: o.op as ActivityOp, kind: o.kind, verdict: clip(o.verdict), at: new Date(o.at).toISOString(), took: str(o.took) ? clip(o.took, 16) : null,
    agent: o.agent === true, by: clip(by, NAME_MAX), summary: str(o.summary) ? clip(o.summary) : null,
    lines: capList(Array.isArray(o.lines) ? o.lines.filter(str) : [], LINES_MAX), causes: causesIn(o.causes).slice(0, CAUSES_MAX).map(clipCause),
    steps: stepsIn(o.steps).slice(0, STEPS_MAX).map(clipStep), publish: str(o.publish) ? clip(o.publish, TEXT_MAX * 4) : null, failed,
    engine: engine === null ? null : clip(engine, 32),
    brand: str(o.brand) && o.brand.trim() ? clip(o.brand.trim(), NAME_MAX) : null, rows: rowsIn(o.rows),
    ...(str(o.version) && o.version ? { version: clip(o.version, 200) } : {}), ...(typeof o.edits === 'number' && Number.isInteger(o.edits) && o.edits > 0 ? { edits: o.edits } : {}), ...(typeof o.canvas === 'number' && Number.isInteger(o.canvas) && o.canvas > 0 ? { canvas: o.canvas } : {}), ...(o.halted === true ? { halted: true as const } : {}),
  };
};

/** The runs a record holds, newest first. Empty when there is none, when it does not parse, or when it is another format
 *  (an old or unknown record is dropped, and History starts fresh). A run that does not read as one is dropped alone. */
export const readHistory = (raw: string): KeptRun[] => {
  if (!raw) return [];
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return []; }
  if (!v || typeof v !== 'object' || (v as { v?: unknown }).v !== HISTORY_FORMAT || !Array.isArray((v as { runs?: unknown }).runs)) return [];
  return ((v as { runs: unknown[] }).runs).flatMap((r) => { const k = keptRunIn(r); return k ? [k] : []; }).slice(0, HISTORY_KEEP);
};

/** The record with `runs`, newest first: at most `HISTORY_KEEP`, and the oldest dropped until it fits `RECORD_MAX` bytes. */
export const historyValue = (runs: readonly KeptRun[]): string => {
  const json = (kept: readonly KeptRun[]): string => JSON.stringify({ v: HISTORY_FORMAT, runs: kept });
  let kept = runs.slice(0, HISTORY_KEEP);
  let value = json(kept);
  while (bytesOf(value) > RECORD_MAX && kept.length > 1) {
    kept = kept.slice(0, -1);
    value = json(kept);
  }
  // One run too long alone: its lists go to their first lines, so the newest run is still kept.
  if (bytesOf(value) > RECORD_MAX && kept.length === 1) {
    const r = kept[0];
    value = json([{ ...r, lines: capList(r.lines, 3), causes: r.causes.slice(0, 3),
      steps: r.steps.map((s) => ({ ...s, lines: capList(s.lines, 3), causes: s.causes.slice(0, 3), publish: null })), publish: null, rows: r.rows.slice(0, 3) }]);
  }
  // Still too long (cannot happen at the caps above): keep no run rather than write a value Figma refuses.
  return bytesOf(value) > RECORD_MAX ? json([]) : value;
};

/** Keep `run`, stamped with who ran it and the engine, at the head of the record `raw`. `null` when `run` does not read as
 *  one, so nothing is written. */
export const keepRun = (raw: string, run: unknown, by: string, engine: string | null): string | null => {
  const k = keptRunIn(run, { by, engine });
  return k ? historyValue([k, ...readHistory(raw)]) : null;
};
