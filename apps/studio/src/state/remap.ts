/**
 * REMAP, WITH NO DOM (#5563, owner decisions 2026-12-23): what a layer scan found, which role each value could be, and what has
 * been chosen so far. The page is `shell/remap.ts`; every count it shows is worked out here, so a Node test holds them
 * (`test-remap-found.ts`, `test-remap-rows.ts`). The roles come from the engine's matcher (`matchValue`).
 *
 * LAYERS ARE COUNTED ONCE. A layer holds several values (a fill, a stroke, four paddings), so adding up each value's layers
 * gives more layers than the frame has: the drawing's "355 layers" of 212. Here "layers" is always a number of different
 * layers, never more than were read, and the sum over values is called "uses": one value on one layer, however many ways the layer uses it.
 *
 * WHAT IS LEFT OUT, and always said: layers in instances, in an "Original ·" copy and on a FINAL page; hidden and locked
 * ones too, unless somebody ticks them in.
 *
 * Every word is a DRAFT for the owner (#5563), but what is marked approved.
 */
import { MATCH_SETTINGS, matchValue, roleGives, type Candidate, type FoundValue, type MatchTargets, type Modes } from '@prism3/engine';
import type { LayerRef, LayerScan, Mark, RemapEdit, RemapSaved, RemapShown, SavedMatch, TextValue, ValueCategory, ValueRow } from '../../../plugin/src/layer-scan-types';
import type { Scope } from './scan-scope';
export type { Candidate, LayerScan, MatchTargets, RemapEdit, RemapSaved, RemapShown, SavedMatch };

/** The categories of the list, in the order they are drawn (Start's overview order, then what it doesn't read). */
export const FOUND_KEYS = ['color', 'text', 'space', 'radius', 'stroke-width', 'effect'] as const satisfies readonly ValueCategory[];
export type FoundKey = (typeof FOUND_KEYS)[number];
/** The groups of the match list, in the order they are drawn. Colors are apart by what they paint, because a border's roles are
 *  not a text's. */
export const GROUPS = ['fill', 'ink', 'line', 'icon', 'text', 'space', 'radius', 'stroke-width', 'effect'] as const;
export type GroupId = (typeof GROUPS)[number];
const groupOf = (r: ValueRow): GroupId => (r.category !== 'color' ? r.category as Exclude<FoundKey, 'color'> : r.use === 'text' ? 'ink' : r.use === 'stroke' ? 'line' : r.use === 'icon' ? 'icon' : 'fill');
/** The marks somebody can let in. The other three always stay out. */
export type Include = { readonly hidden: boolean; readonly locked: boolean };

/**
 * ONE ROW OF THE MATCH LIST: a value, in one group, with one answer. A value whose layers need different roles, frames and
 * buttons or a light and a dark screen, is a row for each, and `note` says which layers it is. Found, Match and Preview all count
 * these, so their numbers agree.
 */
export type MatchRow = {
  readonly key: string; readonly group: GroupId; readonly category: FoundKey; readonly value: ValueRow['value'];
  /** The different layers that hold it, by index in the scan: each is one use. */
  readonly layers: readonly number[];
  /** Where on those layers, and the variable or style each was on: what Apply is told. */
  readonly refs: readonly HeldRef[];
  /** Some of them take it from another library. */
  readonly library: boolean;
  readonly state: 'exact' | 'choose' | 'near' | 'none';
  /** What can be chosen, best first. Each is one every layer of the row can take; how far off is the furthest of them. */
  readonly options: readonly Candidate[];
  readonly note: string | null;
  /** The role an earlier run gave this value here, by id: one of `options`. */
  readonly saved: string | null;
  /** Any role every layer of the row can take, by id, offered or not: other layers of the row can bring other roles to the menu. */
  readonly role: (id: string) => Candidate | null;
  /** What a role is on these layers: one thing for each different value it has among them. */
  readonly gives: (id: string) => string[];
  /** The role kept matches give this row, if it can take it and it is still what it was (`savedFor`). */
  readonly fits: (from: readonly SavedMatch[]) => Candidate | null;
  /** Whether these layers show all a match's role was: with one missing, some layer it was made for isn't among them. */
  readonly shows: (m: SavedMatch) => boolean;
};
/** One layer's hold on a row's value, and the variable or style behind it: null when it was typed in. */
type HeldRef = LayerRef & { readonly was: string | null };
/** How many roles the menu offers when none has the value: the drawing's four. Every role that has it is offered. */
const OFFERED = 4;

const outOf = (include: Include) => (m: Mark): boolean => !(m === 'hidden' && include.hidden) && !(m === 'locked' && include.locked);
const isOwnRow = (r: ValueRow, own: ReadonlySet<string>): boolean => r.binding.kind !== 'raw' && own.has(r.binding.id);

const limitOf = (category: ValueCategory): number => (category === 'color' ? MATCH_SETTINGS.colorLimit : MATCH_SETTINGS.sizeLimit);
type Part = { found: FoundValue; modes: Modes; layers: Set<number>; refs: HeldRef[]; library: boolean };
export const matchRows = (scan: LayerScan, own: ReadonlySet<string>, targets: MatchTargets | null, include: Include, saved: readonly SavedMatch[] = []): MatchRow[] => {
  const shut = scan.places.map((p) => p.marks.some(outOf(include)));
  const reach = (targets?.collections ?? []).filter((c) => c.modes.length > 1).map((c) => c.id);
  type Join = { group: GroupId; r: ValueRow; state: MatchRow['state']; options: Map<string, Candidate>; parts: Part[] };
  const byValue = new Map<string, Map<string, Join>>();
  for (const r of scan.values) {
    if (r.category === 'paint' || isOwnRow(r, own)) continue;
    // The same value is asked once for each set of modes that can change the answer.
    const parts = new Map<string, Part>();
    const was = r.binding.kind === 'raw' ? null : r.binding.id;
    for (const ref of r.refs) {
      const { layer } = ref;
      const place = scan.layers[layer]!.place;
      if (shut[place]) continue;
      const modes = scan.places[place]!.modes;
      const at = reach.map((c) => modes[c] ?? '').join('|');
      const part = parts.get(at) ?? { modes, layers: new Set<number>(), refs: [], library: r.binding.kind !== 'raw' && r.binding.remote,
        found: { category: r.category, use: r.use, value: r.value as FoundValue['value'], ...(r.binding.kind === 'raw' ? {} : { was: { id: r.binding.id, name: r.binding.name } }) } };
      part.layers.add(layer);
      part.refs.push({ ...ref, was });
      parts.set(at, part);
    }
    const group = groupOf(r), same = `${group}|${JSON.stringify(r.value)}`;
    for (const part of parts.values()) {
      // Past the limits first, for the menu and for "Closest is": a person may still want the nearest one. Asked again within them
      // only when something is.
      const all = targets ? matchValue(part.found, part.modes, targets, { ...MATCH_SETTINGS, colorLimit: Infinity, sizeLimit: Infinity }).candidates : [];
      const match = targets && all.some((c) => c.difference <= limitOf(r.category)) ? matchValue(part.found, part.modes, targets) : null;
      const state = !match || match.state === 'bound' ? 'none' : match.state;
      const list = state === 'none' ? all : [...match!.candidates, ...all.filter((c) => !match!.candidates.some((x) => x.id === c.id))];
      // Layers that must choose between different roles are not one row, though the first of them is the same. With nothing
      // close there is no answer to differ by, so those layers are one row however far off each one's nearest role is.
      const answer = `${state}|${state === 'none' ? '' : state === 'choose' ? match!.candidates.filter((c) => c.exact).map((c) => c.id).sort().join(' ') : list[0]?.id ?? ''}`;
      const joins = byValue.get(same) ?? new Map<string, Join>();
      byValue.set(same, joins);
      const had = joins.get(answer);
      if (!had) { joins.set(answer, { group, r, state, options: new Map(list.map((c) => [c.id, c])), parts: [part] }); continue; }
      had.parts.push(part);
      const now = new Map(list.map((c) => [c.id, c]));
      for (const [id, c] of had.options) {
        const also = now.get(id);
        if (!also) had.options.delete(id);
        else if (also.difference > c.difference) had.options.set(id, { ...also, exact: c.exact && also.exact });
      }
    }
  }
  const rows: MatchRow[] = [];
  const kept = new Map<string, SavedMatch[]>(), ids = new Map([...(targets?.variables ?? []), ...(targets?.textStyles ?? []), ...(targets?.effectStyles ?? [])].map((t) => [t.name, t.id]));
  for (const m of saved) { const k = valueOf(m); kept.set(k, [...(kept.get(k) ?? []), m]); }
  for (const [same, joins] of byValue) for (const [answer, j] of joins) {
    const options = [...j.options.values()], exact = options.filter((c) => c.exact), listed = j.state === 'choose' ? exact : options.slice(0, OFFERED);
    const gives = (id: string): string[] => (targets ? [...new Set(j.parts.map((p) => roleGives(id, p.modes, targets)))] : []);
    const fits = (from: readonly SavedMatch[]): Candidate | null => savedFor(from.filter((m) => valueOf(m) === same), answer, options, gives), before = fits(kept.get(same) ?? []);
    rows.push({
      key: `${same}|${answer}`, group: j.group, category: j.r.category as FoundKey, value: j.r.value, state: j.state, library: j.parts.some((p) => p.library),
      layers: [...new Set(j.parts.flatMap((p) => [...p.layers]))], refs: j.parts.flatMap((p) => p.refs), options: before && !listed.includes(before) ? [...listed, before] : listed, saved: before?.id ?? null, role: (id) => j.options.get(id) ?? null, gives, fits,
      shows: (m) => { const id = ids.get(m.role), now = id === undefined ? m.gave : gives(id); return m.gave.every((v) => now.includes(v)); },
      note: joins.size > 1 ? noteOf(j.parts, [...joins.values()].filter((x) => x !== j).flatMap((x) => x.parts), targets) : null,
    });
  }
  return rows.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || b.layers.length - a.layers.length);
};
/** The role an earlier run gave a value: in the same place, what it was given there; elsewhere, the one role it has had, if it has
 *  had only one and no other role has the value there. Null when the role is gone, when this row can't take it, or when it is now
 *  something else than it was when somebody matched it: that is a change nobody agreed to (questions 1 A and 5 A). */
const savedFor = (had: readonly SavedMatch[], answer: string, options: readonly Candidate[], gives: MatchRow['gives']): Candidate | null => {
  const here = had.filter((m) => m.answer === answer), from = here.length ? here : had;
  const role = options.find((c) => c.name === from[0]?.role);
  if (!role || from.some((m) => m.role !== role.name)) return null;
  if (!here.length && !role.exact && options.some((c) => c.exact)) return null;
  return gives(role.id).every((v) => from.some((m) => m.gave.includes(v))) ? role : null;
};
/** The value a match was made for, and the row (`MatchRow.key`). */
export const valueOf = (m: SavedMatch): string => `${m.group}|${JSON.stringify(m.value)}`;
export const rowOf = (m: SavedMatch): string => `${valueOf(m)}|${m.answer}`;
/** Each matched row as a match to keep: its role, and what that is there. `had` is the matches kept before, and one on the same row with
 *  the same role keeps what it `gave`: a stopped scan, or layers left out, show only some of the layers it was made for. This is the
 *  one place `gave` is made. */
export const keepOf = (rows: readonly MatchRow[], picks: Picks, auto: boolean, had: readonly SavedMatch[]): SavedMatch[] => {
  const id = (row: string, role: string): string => `${row}|${role}`, gave = new Map<string, readonly string[]>();
  for (const m of had) { const k = id(rowOf(m), m.role); gave.set(k, [...(gave.get(k) ?? []), ...m.gave]); }
  return rows.flatMap((r) => {
    const to = rowNow(r, picks, auto).picked;
    return to ? [{ group: r.group, value: r.value, answer: r.key.slice(`${r.group}|${JSON.stringify(r.value)}|`.length), role: to.name, gave: [...new Set([...r.gives(to.id), ...(gave.get(id(r.key, to.name)) ?? [])])] }] : [];
  });
};
/** What sets a row's layers apart from the other rows of its value: what they are, else the mode they are in, else the variable
 *  they were on. DRAFT words. */
const USE_NAME: Partial<Record<ValueRow['use'], string>> = { frame: 'frames', button: 'buttons', shape: 'shapes', gap: 'gaps', 'wrap-gap': 'gaps between rows', padding: 'padding', shadow: 'shadows', blur: 'blurs' };
const noteOf = (mine: readonly Part[], others: readonly Part[], targets: MatchTargets | null): string | null => {
  const said = (of: (p: Part) => string | undefined): string | null => {
    const [a, b] = [mine, others].map((ps) => [...new Set(ps.map(of))]);
    return a!.every((x) => x && !b!.includes(x)) ? a!.join(a!.some((x) => x!.includes(', ')) ? '; ' : ', ') : null;
  };
  const inMode = (targets?.collections ?? []).filter((c) => c.modes.length > 1).map((c) => (p: Part): string | undefined => c.modes.find((m) => m.modeId === (p.modes[c.id] ?? c.defaultModeId))?.name);
  const use = (p: Part): string | undefined => USE_NAME[p.found.use];
  // Neither the use nor the mode need set them apart alone: "frames, dark" beside "frames, light" and "buttons, dark".
  const both = inMode.map((mode) => (p: Part): string | undefined => (use(p) && mode(p) ? `${use(p)}, ${mode(p)}` : undefined));
  return [use, ...inMode, ...both, (p: Part) => p.found.was?.name ?? undefined].reduce<string | null>((got, of) => got ?? said(of), null);
};

/** What somebody has decided: a role's id for a row, or null for one they skipped. A row not in it has had no answer. */
export type Picks = ReadonlyMap<string, string | null>;
export type RowNow = {
  /** The role it will change to. */
  readonly picked: Candidate | null;
  /** A close one that waits for Use. */
  readonly suggested: Candidate | null;
  /** Auto match left it to a person: a close one to accept, or several to choose from. */
  readonly needs: boolean;
};
/** A row under the picks made, and Auto match when it has been pressed: a value one role has is matched, and nothing else is
 *  without being asked (questions 1 A and 5 A). */
export const rowNow = (r: MatchRow, picks: Picks, auto: boolean): RowNow => {
  const said = picks.get(r.key);
  if (said !== undefined) return { picked: said === null ? null : r.role(said), suggested: null, needs: false };
  if (!auto || r.state === 'none') return { picked: null, suggested: null, needs: false };
  return r.state === 'exact' ? { picked: r.options[0]!, suggested: null, needs: false } : { picked: null, suggested: r.state === 'near' ? r.options[0]! : null, needs: true };
};
export type Tally = { readonly matched: MatchRow[]; readonly needs: MatchRow[]; readonly skipped: MatchRow[]; readonly different: MatchRow[]; readonly alike: MatchRow[]; readonly left: MatchRow[]; readonly changed: number };
/** Every row in its place: matched, needing somebody or skipped; and what a run would do to it. `changed` counts each layer once. */
export const tallyOf = (rows: readonly MatchRow[], picks: Picks, auto: boolean): Tally => {
  const t = { matched: [] as MatchRow[], needs: [] as MatchRow[], skipped: [] as MatchRow[], different: [] as MatchRow[], alike: [] as MatchRow[], left: [] as MatchRow[] };
  const changed = new Set<number>();
  for (const r of rows) {
    const { picked, needs } = rowNow(r, picks, auto);
    (picked ? t.matched : needs ? t.needs : t.skipped).push(r);
    (!picked ? t.left : picked.exact ? t.alike : t.different).push(r);
    if (picked) for (const l of r.layers) changed.add(l);
  }
  return { ...t, changed: changed.size };
};
/** What Apply is asked to write: each matched row's role, on the layers and fields that hold its value. Layers that were on
 *  different variables are asked for apart, so each is checked against its own. */
export const editsOf = (scan: LayerScan, rows: readonly MatchRow[], picks: Picks, auto: boolean): RemapEdit[] => rows.flatMap((r) => {
  const to = rowNow(r, picks, auto).picked?.id;
  if (!to) return [];
  const edits = new Map<string | null, RemapEdit>();
  for (const { layer, fields, at, was } of r.refs) {
    const edit = edits.get(was) ?? { category: r.category, value: r.value, was, to, refs: [] };
    edit.refs.push({ id: scan.layers[layer]!.id, fields, ...(at ? { at } : {}) });
    edits.set(was, edit);
  }
  return [...edits.values()];
});
export const usesOf = (rows: readonly MatchRow[]): number => rows.reduce((t, r) => t + r.layers.length, 0);

export type FoundGroup = { key: FoundKey; values: number; uses: number };
export type Found = {
  /** Layers read, of which `open` are not left out, and `toMatch` hold at least one value that isn't this brand's, in a
   *  category that is ticked. */
  read: number; open: number; toMatch: number;
  /** Values: not this brand's, this brand's already, and, of the first, the ones another library holds. */
  other: number; own: number; libraries: number;
  /** This brand's share of every use, as a whole percent: 100 only when every use is, 0 only when none is, and null when
   *  there is no use to take a share of. */
  ownShare: number | null;
  /** Uses of this brand's own values. */
  ownUses: number;
  /** The values that aren't this brand's, by category; one with none is left out. */
  groups: FoundGroup[];
  /** Images, gradients, video and patterns, which a remap can't match. */
  paints: number;
  left: Record<Mark, number>;
  /** The layers each tick can bring in: not the hidden or locked ones that stay out for another reason, as in an instance. */
  canJoin: Record<'hidden' | 'locked', number>;
  /** The marks that keep out the layers holding values: why a list can be empty when the layers aren't. */
  shutBy: Mark[];
};

export const foundIn = (scan: LayerScan, own: ReadonlySet<string>, include: Include, rows: readonly MatchRow[], off: ReadonlySet<FoundKey> = new Set()): Found => {
  const out = outOf(include);
  const shut = scan.places.map((p) => p.marks.some(out));
  const isOpen = (layer: number): boolean => !shut[scan.layers[layer]!.place];
  const [mine, paints, shutBy] = [new Map<string, Set<number>>(), new Set<number>(), new Set<Mark>()];
  for (const r of scan.values) {
    if (r.category !== 'paint') for (const x of r.refs) for (const m of scan.places[scan.layers[x.layer]!.place]!.marks) if (out(m)) shutBy.add(m);
    const on = r.refs.map((x) => x.layer).filter(isOpen);
    if (r.category === 'paint') for (const l of on) paints.add(l);
    else if (on.length && isOwnRow(r, own)) { const k = `${groupOf(r)}|${JSON.stringify(r.value)}`; mine.set(k, new Set([...(mine.get(k) ?? []), ...on])); }
  }
  const ownUses = [...mine.values()].reduce((t, s) => t + s.size, 0), allUses = ownUses + usesOf(rows);
  const joins = (mark: Mark): number => scan.layers.filter((l) => { const { marks } = scan.places[l.place]!; return marks.includes(mark) && marks.every((m) => m === 'hidden' || m === 'locked'); }).length;
  const share = Math.round((100 * ownUses) / allUses);
  const groups = FOUND_KEYS.flatMap((key) => { const of = rows.filter((r) => r.category === key); return of.length ? [{ key, values: of.length, uses: usesOf(of) }] : []; });
  const ticked = rows.filter((r) => !off.has(r.category));
  return {
    read: scan.coverage.layers, open: scan.layers.filter((_, i) => isOpen(i)).length, toMatch: new Set(ticked.flatMap((r) => r.layers)).size,
    other: rows.length, own: mine.size, libraries: ticked.filter((r) => r.library).length,
    ownShare: !allUses ? null : ownUses === 0 || ownUses === allUses ? share : Math.min(99, Math.max(1, share)),
    ownUses, groups, paints: paints.size, left: scan.coverage.marks, canJoin: { hidden: joins('hidden'), locked: joins('locked') }, shutBy: (Object.keys(SHUT) as Mark[]).filter((m) => shutBy.has(m)),
  };
};

const n = (x: number): string => x.toLocaleString('en-US');
const plural = (x: number, one: string, many: string): string => `${n(x)} ${x === 1 ? one : many}`;
const layers = (x: number): string => plural(x, 'layer', 'layers');

/** Why a layer is left out, in the order the reasons are said. */
const SHUT = { instance: 'inside an instance', hidden: 'hidden', locked: 'locked', original: 'in an Original copy', final: 'on a FINAL page' } satisfies Record<Mark, string>;
const orList = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** DRAFT (#5563): every word the page shows. */
export const REMAP_COPY = {
  title: 'Remap',
  // Approved (S4 C, 2026-12-23): what Remap does.
  about: "Swaps colors, sizes and text styles for your brand's. Nothing changes until you press Apply.",
  choose: 'What to read',
  found: 'Found',
  change: 'Change',
  again: 'Scan again',
  startOver: 'Start over',
  steps: { wide: ['Choose', 'Match and preview', 'Result'], one: ['Choose', 'Found', 'Match', 'Preview', 'Result'] },
  step: (at: number, of: number): string => `step ${at} of ${of}`,
  match: 'Match',
  matched: (m: number, of: number): string => `${n(m)} of ${n(of)} matched`,
  auto: 'Auto match',
  clear: 'Clear matches',
  filter: { all: (x: number): string => `All ${n(x)}`, needs: (x: number): string => `Needs you ${n(x)}`, skipped: (x: number): string => `Skipped ${n(x)}` },
  filterName: 'Show',
  filterNone: { needs: 'Nothing needs you.', skipped: 'Nothing is skipped.' },
  noneTicked: 'Every category is off. Tick one under Found to match its values.',
  groupName: { fill: 'Colors · fills', ink: 'Colors · text', line: 'Colors · borders', icon: 'Colors · icons', text: 'Text styles', space: 'Spacing', radius: 'Corner radius', 'stroke-width': 'Stroke width', effect: 'Shadows and blurs' } satisfies Record<GroupId, string>,
  uses: (x: number): string => plural(x, 'use', 'uses'),
  skip: 'Skip · leave as is',
  use: 'Use',
  closest: 'Closest',
  onCanvas: (x: number): string => (x === 1 ? 'Show the layer on the canvas' : `Show the ${n(x)} layers on the canvas`),
  preview: 'Preview',
  unchanged: 'Nothing has changed yet',
  will: { different: 'Will look different', alike: 'Will look the same', left: 'Left as they are' },
  willNone: { different: 'None. Every match so far has the same value.', alike: 'None.', left: 'None. Every value is matched.' },
  valuesUses: (rows: readonly MatchRow[]): string => `${plural(rows.length, 'value', 'values')} · ${plural(usesOf(rows), 'use', 'uses')}`,
  nothingYet: 'Nothing matched yet',
  willChange: (m: number, changed: number, read: number): string => `${plural(m, 'match', 'matches')} ${m === 1 ? 'changes' : 'change'} ${n(changed)} of ${layers(read)}`,
  back: 'Back',
  toMatchStep: 'Match values',
  toPreview: (m: number): string => (m ? `Preview ${plural(m, 'match', 'matches')}` : 'Preview'),
  reading: 'Reading this file',
  noTheme: 'This file has no Prism3 variables yet',
  noThemeWhy: "Remap puts layers on this brand's variables and styles, so they have to be in the file first. Updates adds them.",
  openUpdates: 'Open Updates',
  applyThem: (m: number): string => `Apply ${plural(m, 'match', 'matches')}`,
  safe: 'A version is saved first. Nothing is detached.',
  starting: 'Saving a version',
  changing: (done: number, total: number): string => `Changing ${n(done)} of ${layers(total)}`,
  saved: (version: string): string => `Saved the version “${version}”.`,
  stopKeeps: 'Stop keeps what has changed so far. One undo takes the whole run back.',
  applied: (name: string): string => `Applied to ${name}`,
  stopped: (name: string): string => `Stopped on ${name}`,
  notRun: 'Nothing was changed',
  toMatches: 'Back to matches',
  changed: 'Layers changed',
  leftAlone: 'Left as they are',
  notChanged: 'Not changed',
  /** What the tiles can't say by themselves. */
  ran: (r: RemapShown): string[] => [
    r.stopped ? `You stopped this run before it reached ${layers(r.notReached)}.` : '',
    r.partly ? `${layers(r.partly)} changed in part.` : '',
    r.version ? `One undo takes the whole run back. The version “${r.version}” is in the file’s history.` : '',
  ].filter(Boolean),
  why: 'Not changed, and why',
  after: 'Scanned again',
  afterReading: 'Scanning again',
  afterFailed: "The second scan didn't finish.",
  was: (now: number, before: number): [string, string] => [n(now), ` · was ${n(before)}`],
  usesLeft: 'Uses to match',
  usesOwn: 'Uses already on this brand',
  valuesLibrary: 'Values from other libraries',
  next: 'Next frame',
  inFile: 'In this file',
  savedLine: (s: RemapSaved): string => `${plural(s.matches.length, 'saved match', 'saved matches')} from ${plural(s.count, 'earlier run', 'earlier runs')}. ${s.matches.length === 1 ? 'It is' : 'They are'} filled in when the same value turns up.`,
  runLine: (changed: number, day: string): string => `${layers(changed)} changed · ${day}`,
  openHistory: 'Open History',
  notApplied: 'Not applied yet',
  // The days are `KEEP_DAYS` (`apps/plugin/src/kept-edits.ts`), typed here so the website's build doesn't take that file in; a test holds them equal.
  leftHint: 'Kept on this computer for 30 days. Continue scans the same layers again first.',
  leftLine: (count: number, day: string, from: { file: string; same: boolean } | null): string => [plural(count, 'match', 'matches'), day, !from ? '' : from.same ? `may be from another file named “${from.file}”` : `made in “${from.file}”`].filter(Boolean).join(' · '),
  resume: 'Continue',
  discard: 'Discard',
  discarded: 'Discarded',
  // One that may be another file's is only put aside: it is never deleted from this one.
  later: 'Not now',
  aside: 'Put aside',
  undo: 'Undo',
  /** A button named with the frame it is for, for a screen reader. */
  forName: (act: string, name: string): string => `${act}, ${name}`,
  sinceScan: 'Changed since the scan. Your matches stay.',
  lost: (x: number): string => `${plural(x, 'match no longer fits', 'matches no longer fit')} these layers, so ${x === 1 ? 'it was' : 'they were'} left out.`,
  unread: (x: number): string => `${plural(x, "match wasn't", "matches weren't")} reached before the scan stopped, so ${x === 1 ? "it's" : "they're"} still kept.`,
  kept: (x: number): string => `${plural(x, 'match', 'matches')} saved in this file for the next frame`,
  other: 'To match',
  own: 'This brand',
  libraries: 'Other libraries',
  bar: 'Values to match, by category',
  none: 'Nothing to match: every value here is on this brand.',
  empty: 'No values here: these layers hold no color, text, size or shadow.',
  // The second round's drawing; the owner keeps it (2026-12-23).
  useIs: 'A use is one value on one layer, so a layer can count more than once.',
  hidden: 'Include hidden layers',
  locked: 'Include locked layers',
  partial: 'You stopped this scan, so only what it had read is here.',
  failed: (why: string): string => (why ? `The scan stopped: ${why}` : 'The scan stopped'),
  group: { color: 'Colors', text: 'Text styles', space: 'Spacing', radius: 'Corner radius', 'stroke-width': 'Stroke width', effect: 'Shadows and blurs' } satisfies Record<FoundKey, string>,
  meta: (g: FoundGroup): string => `${plural(g.values, 'value', 'values')} · ${plural(g.uses, 'use', 'uses')}`,
  read: (f: Found): string => `${layers(f.read)} read${f.ownShare === null ? '' : ` · ${f.ownShare}% already on this brand`}`,
  /** Every value is on a layer that is left out, so the line says why. */
  allLeft: (why: readonly Mark[]): string => `Nothing here can be remapped: every value is ${orList(why.map((m) => SHUT[m]))}.`,
  toMatch: (f: Found): string => `${layers(f.toMatch)} ${f.toMatch === 1 ? 'holds' : 'hold'} a value to match`,
  layers,
} as const;

/** What the list says when it has nothing to match. */
export const nothingLine = (f: Found): string => (f.own ? REMAP_COPY.none : f.shutBy.length ? REMAP_COPY.allLeft(f.shutBy) : REMAP_COPY.empty);
/** What a scan left out, in words, or null when it left nothing out. Hidden and locked have ticks of their own. */
export const leftOutLine = (f: Found): string | null => {
  const parts = [
    f.left.instance ? `${layers(f.left.instance)} inside instances` : '',
    f.left.original ? `${layers(f.left.original)} in Original copies` : '',
    f.left.final ? `${layers(f.left.final)} on FINAL pages` : '',
    f.paints ? `images and gradients on ${layers(f.paints)}` : '',
  ].filter(Boolean);
  return parts.length ? `Left out: ${parts.join(', ')}.` : null;
};
/** What could not be read, or null. */
export const unreadLine = (scan: LayerScan): string | null => {
  const parts = [scan.unreadable.length ? layers(scan.unreadable.length) : '', scan.unreadPages.length ? plural(scan.unreadPages.length, 'page', 'pages') : ''].filter(Boolean);
  return parts.length ? `Figma couldn't open ${parts.join(' and ')}.` : null;
};

/** The line while a scan runs. A whole file is read a page at a time, so it names the page. */
export const readingLine = (scope: Scope, at: { pages: number; page: number; layers: number } | null): string => {
  const what = { selection: 'Reading the selection', page: 'Reading this page', file: 'Reading the whole file' }[scope];
  return !at ? what : `${what}: ${at.pages > 1 ? `page ${n(at.page)} of ${n(at.pages)}, ` : ''}${layers(at.layers)}`;
};

/** A length, to two places at most: `16px`, `12.5px`. */
const px = (x: number): string => `${x.toLocaleString('en-US', { maximumFractionDigits: 2 })}px`;
/** A value as its row names it: `#ffffff`, `#000000 60%`, `16px`, `Inter Bold 24 / 32`, `2 shadows`. */
export const valueText = (r: Pick<MatchRow, 'category' | 'value'>): string => {
  const v = r.value;
  if (typeof v === 'string') return v.length === 9 ? `${v.slice(0, 7)} ${Math.round(parseInt(v.slice(7), 16) / 2.55)}%` : v;
  if (typeof v === 'number') return px(v);
  if (Array.isArray(v)) return v.every((e) => e.type.endsWith('SHADOW')) ? plural(v.length, 'shadow', 'shadows') : v.every((e) => e.type.endsWith('BLUR')) ? plural(v.length, 'blur', 'blurs') : plural(v.length, 'effect', 'effects');
  const { family, style, size, lineHeight } = v as TextValue;
  return `${family} ${style} ${size}${lineHeight && lineHeight !== 'AUTO' ? ` / ${lineHeight.replace(/px$/, '')}` : ''}`;
};
/** A role as its row names it, without the brand's root or the word every color has: `background/primary`, `space/200`. */
export const roleText = (c: Candidate): string => (c.value === null ? c.name : c.name.split('/').slice(1).join('/').replace(/^color\//, ''));
/** How far a role is from the value: ΔE for a color (S2 C), px for a length. A style differs in several ways at once, so no one
 *  number says how far, and it has none. */
const farText = (r: MatchRow, c: Candidate): string => (r.category === 'color' ? `ΔE ${c.difference.toFixed(1)}` : c.value === null ? '' : px(c.difference));
const isClose = (r: MatchRow, c: Candidate): boolean => c.difference <= limitOf(r.category);
/** The words at a row's end: how the role it has compares, or, with none, what there is to choose from. */
export const closeness = (r: MatchRow, now: RowNow): string => {
  const c = now.picked ?? r.options[0];
  if (!c) return 'Nothing close';
  const far = farText(r, c);
  if (now.picked && now.picked.id === r.saved) return 'Saved';
  if (now.picked) return c.exact ? 'Same value' : [isClose(r, c) ? 'Close' : 'Different', far].filter(Boolean).join(' · ');
  if (r.state === 'exact') return 'Same value';
  if (r.state === 'choose') return `${now.needs ? 'Choose one · ' : ''}${n(r.options.length)} share it`;
  if (r.state === 'near') return ['Close', far].filter(Boolean).join(' · ');
  return far ? `Closest is ${far}` : 'Nothing close';
};
