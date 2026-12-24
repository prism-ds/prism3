/**
 * WHETHER A COMPONENT MATCHES ITS DEFINITION, AND WHETHER A SHEET OF IT IS OUT OF DATE (#4365 PR 2). Pure, and run in the
 * panel. Two questions with two answers:
 *
 * THE STATUS lays what was read (`component-read.ts`) against the definition resolved for the file's own brand
 * (`componentSpec` of the materialized definition), and lays that against what Prism3's records say
 * (`component-records.ts`). Neither is enough alone: a comparison finds the exact old and new value and can't say who
 * changed it; a record says a layer was edited and can't say from what.
 *   · `edited` needs a record that differs. A value that differs with no record is never put down to a person.
 *   · `older` needs a stamp from another plan.
 *   · `matches` needs all of it: every variant stamped, recorded and unedited, none older or missing, and no value read
 *     that differs. Anything short of that is `unknown`, with why.
 * A component can be edited AND older, so the answer is a list.
 *
 * THE FINGERPRINT is one hash for each block of what was read. A sheet keeps the ones it was drawn from; a block that
 * reads differently now is out of date, for any component, with no definition. Ids and where the component was read from
 * are left out, so a sheet in another file agrees with the library's own reading.
 *
 * THE WORDS are only here: `STATUS_WORDS`. The five statuses are the owner's (Q4365.6 A); the reasons are DRAFT.
 */
import { figmaTextStyleName, figmaVarName, type ComponentSpec } from '@prism3/engine/components';
import { coordinate } from './component-facts-model';
import { trimNum } from './format-px';
import type { RecordFacts } from './component-records-model';
import { ROOT, type ReadPaint, type ReadSpec, type ReadValue } from './component-read';

/** One value that isn't the definition's. `got` is empty where the file has nothing there. */
export interface Difference { part: string; what: string; want: string; got: string; members: number }
export type UnknownReason = 'library' | 'unnamed' | 'renamed' | 'unrecorded' | 'nameOnly' | 'damaged' | 'partWay' | 'absent' | 'differs' | 'notCompared';
export type Status =
  | { is: 'matches'; retained?: number } | { is: 'none' }
  | { is: 'edited'; members: number; parts: { part: string; members: number }[]; byHand: string[]; values: Difference[] }
  | { is: 'older'; members: number; values: Difference[] }
  | { is: 'unknown'; why: UnknownReason; count: number; values: Difference[] };

/** WHETHER A PUBLISHED COMPONENT CARRIES PRISM3'S RECORDS INTO ANOTHER FILE. Not measured: the live check on #4365 asks. While
 *  it is false, a library component with no record says "can't tell", never "no definition". */
export const RECORDS_TRAVEL = false;

/** Every word a status shows, in one place. The five statuses are approved (Q4365.6 A). */
export const STATUS_WORDS = {
  matches: 'Matches the definition',
  edited: 'Edited by hand: these parts differ',
  older: 'Older than the definition',
  none: 'No definition',
  unknown: "Can't tell from this file",
  /** DRAFT. */
  why: {
    library: 'The brand settings it was built with are in the library file.',
    unnamed: 'It comes from a library and carries no Prism3 record here.',
    renamed: 'Prism3 built it, and no definition has this name.',
    unrecorded: 'No full record of how Prism3 built it.',
    nameOnly: "It has a Prism3 component's name, and no record of who built it.",
    damaged: 'Some variants draw differently from what they are set to, or link to one that is gone. An update repairs them.',
    partWay: 'An update stopped before it finished.',
    absent: 'Variants in the definition are missing here.',
    differs: "Values differ, and no record says why.",
    notCompared: "This file's brand settings can't be read.",
  } satisfies Record<UnknownReason, string>,
  /** DRAFT. The line under a status. A component built with another brand's settings reads as older too, and nothing in it tells
   *  the two apart (asked of the owner on #4365). */
  under: {
    matches: "What a read leaves out isn't checked, such as a layer's rotation or blend mode.",
    older: 'Built before the definition changed, or with other brand settings.',
    retained: (n: number): string => `${n} variant${n === 1 ? '' : 's'} the definition no longer has ${n === 1 ? 'is' : 'are'} kept and marked deprecated.`,
  },
} as const;

const same = (file: string, token: string): boolean => file === token || file.endsWith(`/${token}`);
/** What a paint's own opacity adds to its name. */
export const seeThrough = (o: number | undefined): string => (o === undefined ? '' : ` at ${trimNum(o * 100, 0)}%`);
export const valueText = (v: ReadValue | ReadPaint | undefined): string => (v === undefined ? '' : 'variable' in v ? v.variable + seeThrough(v.opacity) : 'style' in v ? v.style
  : 'raw' in v ? v.raw : 'held' in v ? v.held : 'gradient' in v ? v.stops.map((s) => valueText(s.color)).join(' → ') + seeThrough(v.opacity) : 'not readable');
/** A definition's path below its root, as the reader writes it. */
const below = (path: string): string => path.split('/').slice(1).join('/') || ROOT;

/**
 * Every value that isn't the definition's, one line for each part, property and pair of values, with how many variants.
 * `spec` is the definition's for the file's brand. Only what the definition states is compared: a value the file holds and
 * the definition is silent on is no difference here (a focus ring's baked corner is one), and the record is what catches
 * one a person added. `skip`: variants the definition no longer has, which it says nothing of. A rule's number is compared; a number Prism3 works out in the file is not, since the definition
 * holds only its rule.
 */
export const compareToDefinition = (spec: ComponentSpec, read: ReadSpec, skip: readonly string[] = []): Difference[] => {
  const out = new Map<string, Difference>();
  const add = (part: string, what: string, want: string, got: string): void => {
    const k = JSON.stringify([part, what, want, got]), was = out.get(k);
    if (was) was.members++; else out.set(k, { part, what, want, got, members: 1 });
  };
  const code = new Map(spec.axes.map((a) => [a.figmaName, a.name]));
  const covers = (where: Record<string, string>, c: Record<string, string>): boolean => Object.entries(where).every(([a, v]) => c[a] === v);
  const known = new Set(spec.anatomy.map((p) => below(p.part)));
  const lone = spec.axes[0]?.name, value = read.name.split('/').slice(1).join('/');
  for (const m of read.variants) {
    if (skip.includes(m.name)) continue;
    const file = read.kind === 'set' ? coordinate(m.name) : {};
    const def: Record<string, string> = read.kind === 'set' ? Object.fromEntries(Object.entries(file).map(([k, v]) => [code.get(k) ?? k, v])) : lone ? { [lone]: value } : {};
    const has = new Set(m.parts), got = new Map<string, readonly (ReadValue | ReadPaint)[]>();
    for (const r of read.redlines) if (covers(r.where, file)) for (const p of r.parts) for (const [k, v] of Object.entries(p.values)) got.set(`${p.part}|${k}`, [v]);
    for (const r of read.type) if (covers(r.where, file)) for (const p of r.parts) got.set(`${p.part}|type`, [p.type]);
    for (const r of read.colors) if (covers(r.where, file)) for (const p of r.parts) for (const [k, v] of Object.entries(p.roles)) got.set(`${p.part}|${k}`, v);
    const ask = (path: string, what: string, want: string, ok: (v: ReadValue | ReadPaint) => boolean, key = what): void => {
      const part = below(path);
      if (!has.has(part)) return;
      // Every paint a role has, since a drawing's outlines each have one and any of them can differ.
      const v = got.get(`${part}|${key}`), off = v?.find((x) => !ok(x));
      if (!v?.length || off) add(part, what, want, valueText(off));
    };
    const token = (path: string, what: string, t: string): void => ask(path, what, figmaVarName(t), (v) => 'variable' in v && v.opacity === undefined && same(v.variable, figmaVarName(t)));
    for (const r of spec.redlines) if (covers(r.where, def)) for (const p of r.parts) for (const [k, v] of Object.entries(p.values)) {
      if ('token' in v) token(p.part, k, v.token);
      else if ('px' in v) ask(p.part, k, String(v.px), (x) => 'raw' in x && x.px === v.px, k === 'buildWidth' ? 'width' : k === 'buildHeight' ? 'height' : k);
    }
    for (const r of spec.type) if (covers(r.where, def)) for (const p of r.parts) ask(p.part, 'type', figmaTextStyleName(p.textStyle), (v) => 'style' in v && v.style === figmaTextStyleName(p.textStyle));
    for (const r of spec.colors) if (covers(r.where, def)) for (const p of r.parts) {
      for (const k of ['fill', 'stroke', 'ink', 'icon'] as const) if (p[k]) token(p.part, k, p[k]!);
      const g = p.gradient?.map(figmaVarName);
      if (g) ask(p.part, 'fill', g.join(' → '), (v) => 'gradient' in v && v.opacity === undefined && v.stops.length === g.length && v.stops.every((s, i) => 'variable' in s.color && same(s.color.variable, g[i])));
    }
    for (const p of spec.anatomy) if (p.members === spec.members && !has.has(below(p.part))) add(below(p.part), 'part', 'present', '');
    for (const p of has) if (!known.has(p)) add(p, 'part', 'not there', 'present');
    for (const [part, set] of Object.entries(m.inside ?? {})) for (const x of set) add(part, 'inside it', 'as its own component has it', x);
  }
  for (const n of spec.nesting) {
    const got = read.nesting.find((x) => x.part === below(n.part));
    if (n.kind === 'slot' || n.kind === 'swap' || got?.kind !== 'instance') continue;
    const want = n.kind === 'fixed' ? n.components : [n.component];
    for (const c of got.components) if (!want.some((w) => c.name === w || c.name.startsWith(`${w}/`))) add(below(n.part), 'component', want.join(' or '), c.name);
  }
  for (const p of spec.properties) {
    const got = read.properties.find((x) => x.name === p.name);
    if (!got) add(ROOT, `property ${p.name}`, p.type.toLowerCase().replace('_', ' '), '');
    else if (got.type !== p.type) add(ROOT, `property ${p.name}`, p.type.toLowerCase().replace('_', ' '), got.type.toLowerCase().replace('_', ' '));
    else if ((p.type === 'TEXT' || p.type === 'BOOLEAN') && got.default !== p.default) add(ROOT, `property ${p.name}, default`, String(p.default), String(got.default));
  }
  for (const p of read.properties) if (!spec.properties.some((x) => x.name === p.name)) add(ROOT, `property ${p.name}`, 'not there', p.type.toLowerCase().replace('_', ' '));
  return [...out.values()];
};

/** A record's layer path as the reader writes one: `.` is the root, `a#2` the second `a`. */
const partOf = (path: string): string => (path === '.' ? ROOT : path.replace(/[\\[(]/g, '\\$&').replace(/#(\d+)(?=\/|$)/g, ' [$1]'));

/** What a component's status is. `differences` null where the definition could not be laid against it. */
export const statusOf = (r: RecordFacts, differences: Difference[] | null): Status[] => {
  if (!r.def && !r.stamped) return r.remote && !RECORDS_TRAVEL ? [{ is: 'unknown', why: 'unnamed', count: r.members, values: [] }] : [{ is: 'none' }];
  const out: Status[] = [], values = r.remote ? [] : differences ?? [];
  const parts = new Map<string, number>();
  for (const e of r.edits) parts.set(partOf(e.part), Math.max(parts.get(partOf(e.part)) ?? 0, e.members));
  const older = r.plan ? r.plan.older + r.plan.dropped.length : 0;
  // A layer taken away or added is an edit of the layer that held it too, so a value under an edited layer is that edit's.
  const theirs = (d: Difference): boolean => [...parts.keys()].some((p) => d.part === p || d.part.startsWith(`${p}/`) || (d.what === 'part' && (p === ROOT || p.startsWith(d.part))));
  if (parts.size || r.byHand.length) out.push({ is: 'edited', members: r.edited, parts: [...parts].map(([part, members]) => ({ part, members })), byHand: r.byHand, values: values.filter(theirs) });
  if (older) out.push({ is: 'older', members: older, values: values.filter((d) => !theirs(d)) });
  const cannot = (why: UnknownReason, count: number, v: Difference[] = []): void => { out.push({ is: 'unknown', why, count, values: v }); };
  if (!r.def) cannot('renamed', r.members);
  else if (r.remote) cannot(r.stamped ? 'library' : 'unnamed', r.members);
  else {
    if (r.partWay) cannot('partWay', r.partWay);
    if (r.damaged) cannot('damaged', r.damaged);
    const short = r.stamped - Math.min(r.recorded, r.stamped) + r.unproven;
    if (!r.stamped || short) cannot(r.stamped ? 'unrecorded' : 'nameOnly', r.stamped ? short : r.members, older ? [] : values.filter((d) => !theirs(d)));
    else if (!older && values.some((d) => !theirs(d))) cannot('differs', values.filter((d) => !theirs(d)).length, values.filter((d) => !theirs(d)));
    if (r.plan?.absent.length && !older) cannot('absent', r.plan.absent.length);
    if (!r.plan || !differences) cannot('notCompared', r.members);
  }
  return out.length ? out : [{ is: 'matches', ...(r.retained.length ? { retained: r.retained.length } : {}) }];
};

/** A status as the lines a sheet shows: the words, then what they are about. */
export const statusLines = (s: Status, of: number): string[] => {
  const count = (n: number): string => `${n} of ${of} variant${of === 1 ? '' : 's'}`;
  const changed = (d: Difference): string => `${d.part === ROOT ? '' : `${d.part} `}${d.what}: ${d.want} → ${d.got || 'nothing'}`;
  const { under } = STATUS_WORDS;
  if (s.is === 'none') return [STATUS_WORDS.none];
  if (s.is === 'matches') return [STATUS_WORDS.matches, under.matches, ...(s.retained ? [under.retained(s.retained)] : [])];
  if (s.is === 'older') return [STATUS_WORDS.older, under.older, count(s.members), ...s.values.map(changed)];
  if (s.is === 'unknown') return [STATUS_WORDS.unknown, STATUS_WORDS.why[s.why], ...s.values.map(changed)];
  return [STATUS_WORDS.edited, ...s.parts.map((p) => `${p.part}, ${count(p.members)}`), ...s.byHand.map((n) => `${n}, added by hand`), ...s.values.map(changed)];
};

/* ── the fingerprint ───────────────────────────────────────────────────────────────────────────────────── */

export const BLOCKS = ['properties', 'anatomy', 'spacing', 'type', 'color', 'effects', 'nesting'] as const;
export type Block = (typeof BLOCKS)[number];
export type Fingerprint = Record<Block, string>;
/** Raise when what a block hashes changes with no component changing, so an earlier print reads as unknown, not as stale. */
export const PRINT_V = 1;

/** FNV-1a in two halves, as the plugin's other records are hashed. */
const hash = (s: string): string => {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x811c9dc5) >>> 0; }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
};
/** Ids differ between a library and a file that uses it, and so does whether a thing is from a library. */
const print = (v: unknown): string => hash(JSON.stringify(v, (k, x: unknown) => (k === 'id' || k === 'remote' ? undefined : x)));

export const fingerprintOf = (r: ReadSpec): Fingerprint => ({
  // A swap's default is a component a file looks up, and one that isn't here has no name to compare.
  properties: print([r.name, r.axes, r.properties.map((p) => (p.type === 'INSTANCE_SWAP' ? { ...p, default: undefined, unread: undefined } : p))]), anatomy: print([r.members, r.anatomy]),
  spacing: print([r.redlineKey, r.redlines]), type: print([r.typeKey, r.type]), color: print([r.colorKey, r.colors]),
  effects: print([r.effectKey, r.effects]), nesting: print(r.nesting),
});
export const printText = (p: Fingerprint): string => JSON.stringify({ v: PRINT_V, ...p });
/** The blocks that read differently now than when `kept` was written. Null: `kept` is no print this build can read. */
export const outOfDate = (kept: string, now: Fingerprint): Block[] | null => {
  let was: Record<string, unknown>;
  try { was = JSON.parse(kept) as Record<string, unknown>; } catch { return null; }
  if (!was || was.v !== PRINT_V || BLOCKS.some((b) => typeof was[b] !== 'string')) return null;
  return BLOCKS.filter((b) => was[b] !== now[b]);
};
