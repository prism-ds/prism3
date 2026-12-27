/**
 * Remap keeps every match somebody made, in whatever order they work (#5563, R5 A): small frames, and every order of match, skip,
 * clear, untick, tick, scan again, stop a scan, run, and close and come back.
 *
 *   npx tsx apps/studio/test-remap-orders.ts
 *
 * THE RULE, checked after every step. An answer is kept from when somebody matches or skips a row. Only another answer for that row, Clear, or a run
 * that applied it takes it out (Discard has its arms in `test-remap-left.ts`).
 *   · `kept`: every match owed is in this computer's entry, unless the file gives that row that role already.
 *   · `told`: on a found list it is in one place, and that place is true. On its row. Or among what wasn't reached, and a layer it was made for wasn't
 *     read. Or among what no longer fits, and a layer its row shows can't take the role, or shows it as something nobody saw. Or its row is
 *     only on layers left out, and the entry's count has it: a layer it was made for may still be unread then, and where one that was read can't take
 *     the role, that must be said. And there is no entry until somebody has answered something: a scan or a tick starts none.
 *   · `gained`: a scan gives no row a match from a row it didn't read, none to a row somebody skipped, and none where the role is
 *     something nobody saw.
 *   · `waits`: a scan of a frame afresh, while an entry for it waits under "Not applied yet", leaves that entry as it is, through every step after it and
 *     somebody else's run changing the file. Only Continue, Discard, or a match made on the fresh list by somebody or Auto match takes it.
 * WHAT THE FRAMES VARY is each field a kept match carries. The value and group: two categories, two rows of one mode. The answer: a value
 * that is a row on light and another on dark. What the role gave: a value no role is near, one row over light and dark, with the dark
 * layer read or not, first or last, hidden or shown, a menu that offers other roles for it, and two roles that trade values between light and
 * dark. Whether the role can go there: a hidden layer that can't take it, by what it is or by its mode. Auto match. And, in the frames where
 * `waits` is set, what the file held as the fresh scan landed: a match seen on light only, two, one that another run gives another role, or nothing.
 * TWO CASES LET THROUGH, by name, each with an arm that says it still happens:
 *   · `Q3`: a run lets go of a match that was on the list in an unticked category, or, after a whole scan, only on hidden layers left out. That
 *     is the owner's open question on #6549. If the answer is that they stay, delete `letGo`.
 *   · `#6561`: Scan again leaves a match only the file holds, and the record doesn't, off its row. The file still has it. Fixed there, delete `inFileOnly`.
 *
 * INDEPENDENCE (docs/34). The rule is the PR's description, not the code: `want` is a ledger the test keeps itself, from the answers it
 * gives and the layers it lets each scan read, and rows are told by their layers. What a role is on a layer, and whether it can go there, is
 * typed here (`looks`, `takes`). `at` does what `shell/remap.ts` does with a scan, an answer and a run; that file's own wiring is held
 * by Chrome section 2075. Orders that come to the same place are followed once, until none comes anywhere new: that is every order, of any length.
 * Not tried: a fresh scan beside an entry that has something ticked (a fresh list reads none of that), a brand that changed, layers edited by hand in
 * between, two frames, locked layers (they go by the same code as hidden ones), a text or effect style, a run that is refused.
 *
 * Mutations this fails by name (`state/remap-left.ts`): a match off the list left out of the record as a scan lands or at a tick → `kept/…`; a stopped scan
 * filled in from every match (`from`) → `gained/…`; what isn't on the list not counted (`lost`, `unread`) → `told/…`; a run that keeps only what wasn't
 * reached → `kept/a shape …`; a match that doesn't say it came from the file (`by`), or an entry that takes another's place with none made on its list (`fresh`)
 * → `waits/…`. In `state/remap.ts`: what the match `gave` before left out of `keepOf` → `kept/one row …`, and what another role gave put in
 * → `gained/one row, two roles that trade …`.
 */
import { keepMatches, readMatches as readRecord } from '../plugin/src/remap-saved';
import { keepOf, matchRows, rowNow, type LayerScan, type MatchRow, type MatchTargets } from './src/state/remap';
import { WIDE, afterRun, answered, createLeftBook, drawn, grew, landed, leftOf, ticked, type Drawn, type Left } from './src/state/remap-left';

/** Far past where every frame runs out of new places (25). Reaching it means they no longer do. */
const STEPS = 50;
let failed = 0, executed = 0;
const ok = (good: boolean, label: string, why = ''): void => { executed++; if (good) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}${why}`); } };

const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255, ...(hex.length > 7 ? { a: parseInt(hex.slice(7), 16) / 255 } : {}) });
const color = (name: string, light: string, dark: string): MatchTargets['variables'][number] => ({ id: `V:${name}`, name: `b/color/${name}`, resolvedType: 'COLOR', variableCollectionId: 'c', scopes: ['FRAME_FILL', 'SHAPE_FILL'], valuesByMode: { l: rgb(light), d: rgb(dark) } });
const plainBrand: MatchTargets = {
  root: 'b', collections: [{ id: 'c', defaultModeId: 'l', modes: [{ modeId: 'l', name: 'light' }, { modeId: 'd', name: 'dark' }] }, { id: 's', defaultModeId: 'o', modes: [{ modeId: 'o', name: 'one' }] }], textStyles: [], effectStyles: [],
  variables: [color('background/primary', '#ffffff', '#101010'), color('background/inverse', '#fafafa', '#fafafa'), { id: 'V:space/200', name: 'b/space/200', resolvedType: 'FLOAT', variableCollectionId: 's', scopes: ['GAP'], valuesByMode: { o: 16 } }],
};
/** Four roles between pink and violet: beside the two above, more than the menu offers, and in another order by closeness on light than on dark. */
const wideBrand: MatchTargets = { ...plainBrand, variables: [...plainBrand.variables, color('background/a', '#cc0066', '#00ff00'), color('background/b', '#bb0077', '#00ee22'), color('background/c', '#aa0088', '#00dd44'), color('background/d', '#990099', '#00cc66'), color('background/e', '#00ff00', '#cc0066')] };
/** An icon's role, which a shape can take and a frame can't, and one that is solid on light and see-through on dark. */
const pickyBrand: MatchTargets = { ...plainBrand, variables: [...plainBrand.variables, color('icon/brand', '#dd0044', '#dd0044'), color('background/veil', '#cc0066', '#cc006680')] };
const every = [...wideBrand.variables, ...pickyBrand.variables], own = new Set(every.map((v) => v.id));
const nameOf = (id: string): string => every.find((v) => v.id === id)!.name;
const hexOf = (c: unknown): string => { const { r, g, b, a } = c as { r: number; g: number; b: number; a?: number }; return `#${[r, g, b, ...(a === undefined ? [] : [a])].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`; };
/** What a role is on a layer, by the brand typed above. */
const looks = (name: string, l: Layer): string => { const v = every.find((x) => x.name === name)!.valuesByMode as Record<string, unknown>; return 'o' in v ? String(v.o) : hexOf(v[l.dark ? 'd' : 'l']); };

/** One layer: the row it belongs to, as a person tells rows apart, and what it holds. */
type Layer = { row: string; value: string | number; dark?: true; hidden?: true; shape?: true };
/** Whether a role can go on a layer: an icon's on a shape alone, and a see-through color on no solid one. */
const takes = (name: string, l: Layer): boolean => (!name.includes('/icon/') || !!l.shape) && !(typeof l.value === 'string' && looks(name, l).length > 7);
const LIGHT: Layer = { row: 'light', value: '#ffffff' }, DARK: Layer = { row: 'dark', value: '#ffffff', dark: true }, GAP: Layer = { row: 'gap', value: 16 };
/** No role is near it, so its light and dark layers are one row. */
const RED: Layer = { row: 'red', value: '#ff0055' }, RED_DARK: Layer = { ...RED, dark: true };
const INVERSE = 'V:background/inverse', PRIMARY = 'V:background/primary', SPACE = 'V:space/200', FAR = 'V:background/e', TRADE = 'V:background/a', ICON = 'V:icon/brand', VEIL = 'V:background/veil';
/** The layers in the order a scan reads them, the answers given by hand, a match the file holds, and what Auto match gives each row, where it is pressed. */
type Frame = {
  name: string; layers: Layer[]; picks: [string, string][]; file?: [string, string]; brand?: MatchTargets; auto?: Record<string, string>;
  /** Scanned afresh too while an entry waits. `saw`: how many layers the run that filled the file had read. `theirs`: what somebody else's run puts in the file. */
  waits?: true; saw?: number; also?: [string, string]; theirs?: [string, string];
};
const frames: Frame[] = [
  { name: 'dark read before light', layers: [DARK, LIGHT], picks: [['light', INVERSE], ['light', PRIMARY], ['dark', INVERSE]] },
  { name: 'light read before dark, a match in the file', layers: [LIGHT, DARK], picks: [['light', INVERSE], ['dark', INVERSE], ['dark', PRIMARY]], file: ['light', INVERSE] },
  { name: 'two categories', layers: [GAP, DARK, LIGHT], picks: [['gap', SPACE], ['light', INVERSE]] },
  { name: 'two categories, a match in the file', layers: [LIGHT, GAP], picks: [['gap', SPACE], ['light', PRIMARY]], file: ['gap', SPACE] },
  { name: 'a hidden layer of its own value', layers: [LIGHT, { row: 'hidden', value: '#f0f0f0', hidden: true }], picks: [['hidden', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden dark layer of the same value', layers: [{ ...DARK, hidden: true }, LIGHT], picks: [['dark', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden layer on the same row', layers: [LIGHT, { ...LIGHT, hidden: true }, GAP], picks: [['light', INVERSE], ['gap', SPACE]] },
  { name: 'a hidden layer read before the shown one of its row', layers: [{ ...LIGHT, hidden: true }, GAP, LIGHT], picks: [['light', INVERSE], ['gap', SPACE]] },
  { name: 'one row over two modes', layers: [RED, RED_DARK], picks: [['red', PRIMARY]] },
  { name: 'one row over two modes, its match in the file', layers: [RED, RED_DARK], picks: [['red', PRIMARY]], file: ['red', PRIMARY] },
  { name: 'one row over two modes, and two roles', layers: [RED_DARK, RED], picks: [['red', PRIMARY], ['red', INVERSE]] },
  { name: 'two rows that share a mode', layers: [RED, RED_DARK, LIGHT], picks: [['red', PRIMARY], ['light', INVERSE]] },
  { name: 'one row, its dark layer hidden and read first', layers: [{ ...RED_DARK, hidden: true }, RED], picks: [['red', PRIMARY]] },
  { name: 'one row, its dark layer hidden and read last', layers: [RED, { ...RED_DARK, hidden: true }], picks: [['red', PRIMARY]] },
  { name: 'one row, its hidden layer first, more roles than the menu offers', layers: [{ ...RED_DARK, hidden: true }, RED], picks: [['red', FAR]], brand: wideBrand },
  { name: 'one row, two roles that trade values between light and dark', layers: [RED, RED_DARK], picks: [['red', TRADE], ['red', FAR]], brand: wideBrand },
  { name: "a shape, and a hidden frame its role can't go on", layers: [{ ...RED, shape: true }, { ...RED, hidden: true }, GAP], picks: [['red', ICON], ['gap', SPACE]], brand: pickyBrand },
  { name: "a shape, and a hidden frame read first its role can't go on", layers: [{ ...RED, hidden: true }, { ...RED, shape: true }], picks: [['red', ICON], ['red', INVERSE]], brand: pickyBrand },
  { name: 'a light frame, and a hidden dark one its role is see-through on', layers: [RED, { ...RED_DARK, hidden: true }], picks: [['red', VEIL], ['red', PRIMARY]], brand: pickyBrand },
  { name: 'Auto match, with a hidden layer', layers: [LIGHT, { ...DARK, hidden: true }, GAP], picks: [['light', INVERSE]], auto: { light: PRIMARY, gap: SPACE } },
  { name: 'an entry waits, and the file saw a row on light only', waits: true, layers: [LIGHT, RED, { ...RED_DARK, hidden: true }], picks: [['light', INVERSE]], file: ['red', PRIMARY], saw: 2 },
  { name: "an entry waits, and somebody else's run gives a value another role", waits: true, layers: [GAP, RED], picks: [['gap', SPACE], ['red', PRIMARY]], file: ['red', PRIMARY], theirs: ['red', INVERSE] },
  { name: 'an entry waits, and the file holds two matches', waits: true, layers: [GAP, { ...RED, hidden: true }], picks: [['gap', SPACE]], file: ['gap', SPACE], also: ['red', PRIMARY] },
  { name: 'an entry waits, and a light and a dark row share a value', waits: true, layers: [DARK, LIGHT], picks: [['light', INVERSE]], file: ['light', INVERSE], theirs: ['light', PRIMARY] },
  { name: 'an entry waits, with Auto match', waits: true, layers: [RED, { ...LIGHT, hidden: true }], picks: [['red', INVERSE]], file: ['red', PRIMARY], auto: { light: PRIMARY } },
  { name: 'an entry waits, and the file holds nothing', waits: true, layers: [LIGHT, { ...GAP, hidden: true }], picks: [['light', INVERSE], ['gap', SPACE]] },
];

type Found = Parameters<typeof leftOf>[0] & Drawn & { read: number; key: string | null };
type Book = ReturnType<typeof createLeftBook>;
/** A match owed: its role, and the layers it was on the list for. */
type Owed = { readonly role: string; readonly on: ReadonlySet<number> };
/** An entry a fresh scan left waiting: what is owed in it, and what it said. */
type Waiting = { readonly want: ReadonlyMap<string, Owed>; readonly skipped: ReadonlySet<string>; readonly text: string };
/** Where an order has come to. `want` is every match owed, `skipped` the rows somebody skipped; `applied` is what each layer was changed to. */
type At = { path: readonly string[]; found: Found | null; ops: readonly ((b: Book) => void)[]; file: string; applied: readonly (string | null)[]; want: ReadonlyMap<string, Owed>; skipped: ReadonlySet<string>; waiting: Waiting | null; theirs?: true };

/** The same question asked again gets the answer it had: most orders come back to the same few files, lists and entries. */
const once = <T>(made: Map<string, T>, key: string, make: () => T): T => { let x = made.get(key); if (x === undefined) made.set(key, (x = make())); return x; };
const records = new Map<string, ReturnType<typeof readRecord>>();
const readMatches = (file: string): ReturnType<typeof readRecord> => once(records, file, () => readRecord(file));

let letGo = 0, inFileOnly = 0;
const taken = new Set<string>();
const walk = (f: Frame): { places: number; steps: number; wrong: Map<string, string> } => {
  const layers = f.layers, brand = f.brand ?? plainBrand, wrong = new Map<string, string>();
  const scanOf = (read: number, applied: At['applied']): LayerScan => {
    const values: LayerScan['values'] = [];
    layers.slice(0, read).forEach((l, i) => {
      const on = applied[i], space = typeof l.value === 'number';
      values.push({ category: space ? 'space' : 'color', use: space ? 'gap' : l.shape ? 'shape' : 'frame', value: l.value, layers: 1, refs: [{ layer: i, fields: ['x'] }], binding: on ? { kind: 'variable', id: on, name: nameOf(on), remote: false } : { kind: 'raw' } } as LayerScan['values'][number]);
    });
    return {
      scope: { from: 'selection', ids: ['1:1'] }, partial: read < layers.length, unreadable: [], unreadPages: [], values,
      coverage: { pages: 1, pagesRead: 1, layers: read, open: read, marks: { instance: 0, hidden: 0, locked: 0, original: 0, final: 0 } },
      places: layers.map((l) => ({ page: 'p', modes: { c: l.dark ? 'd' : 'l' }, marks: l.hidden ? ['hidden'] : [] })), layers: layers.map((_, i) => ({ id: `n${i}`, place: i })),
    };
  };
  const lists = new Map<string, MatchRow[]>();
  const rowsOf = (sc: LayerScan, read: number, applied: At['applied'], include: typeof WIDE, file: ReturnType<typeof readRecord>['matches']): MatchRow[] => once(lists, JSON.stringify([read, applied, include, file]), () => matchRows(sc, own, brand, include, file));
  const nameRow = (r: MatchRow): string => layers[r.layers[0]!]!.row;
  const everyRow = matchRows(scanOf(layers.length, []), new Set(), brand, WIDE), rowOfKey = new Map(everyRow.map((r) => [r.key, nameRow(r)]));
  type Said = { group: string; value: unknown; answer: string; role: string; gave: readonly string[] };
  const rowIn = (m: Said): string => rowOfKey.get(`${m.group}|${JSON.stringify(m.value)}|${m.answer}`)!;
  const said = (ms: readonly Said[]): Map<string, string> => new Map(ms.map((m) => [rowIn(m), m.role]));
  const valueOf = (row: string): unknown => layers.find((l) => l.row === row)!.value;
  const bookOf = (ops: At['ops']): Book => { const b = createLeftBook(); for (const op of ops) op(b); return b; };
  const books = new WeakMap<At['ops'], ReturnType<Book['list']>>();
  const listOf = ({ ops }: Pick<At, 'ops'>): ReturnType<Book['list']> => { let l = books.get(ops); if (!l) books.set(ops, (l = bookOf(ops).list())); return l; };
  const entry = (at: Pick<At, 'ops'>): { key: string; left: Left } | null => listOf(at)[0] ?? null;
  /** What an entry had ticked is nothing to a fresh list, so one is scanned beside entries with nothing ticked alone. */
  const plainEntry = (l: Left): boolean => !l.include.hidden && !l.off.length && !l.auto;
  const textOf = (l: Left | undefined): string => JSON.stringify(l && [l.matches.map((m) => [m.group, m.value, m.answer, m.role, m.gave]), l.skips, l.include, l.off, l.auto]);

  /** An answer, and the entry kept with it, as the page's `set` does. */
  const answer = (at: At, step: string, over: Partial<Found>, more: Partial<At> = {}): At => {
    const now = { ...at.found!, ...over }, next = { ...now, ...drawn(now) }, left = leftOf(next, 1), was = next.key;
    const ops = [...at.ops, (b: Book) => { b.keep(was, left); }];
    return { ...at, ...more, path: [...at.path, step], ops, found: { ...next, key: bookOf(at.ops).keep(was, left) } };
  };
  /** A scan that reads the first `read` layers: afresh, from the list on screen, or from the entry (Continue). */
  const scan = (at: At, read: number, from: 'afresh' | 'again' | 'continue'): At => {
    const word = `${{ afresh: 'scan', again: 'scan again', continue: 'continue' }[from]}${read < layers.length ? `, stopped after ${read}` : ''}`, path = [...at.path, word];
    const kept = from === 'continue' ? entry(at)! : null, left = kept ? kept.left : from === 'again' ? { ...at.found!.kept, include: at.found!.include, off: at.found!.off, auto: at.found!.auto } : null, key = kept ? kept.key : from === 'again' ? at.found!.key : null;
    const there = from === 'afresh' ? entry(at) : null, has = there && said(there.left.matches);
    const waiting = there ? at.waiting ?? { want: new Map([...at.want].filter(([row, w]) => has!.get(row) === w.role)), skipped: at.skipped, text: textOf(there.left) } : null;
    if (from === 'continue' && at.waiting) at = { ...at, want: at.waiting.want, skipped: at.waiting.skipped, waiting: null };
    // A fresh list starts from the file: what waits is owed by its entry, not by the list.
    if (there) at = { ...at, want: new Map(), waiting };
    const skipped = from === 'afresh' ? new Set<string>() : at.skipped;
    if (!read) return { ...at, path, found: null, skipped };
    const sc = scanOf(read, at.applied), saved = readMatches(at.file).matches, include = left?.include ?? { hidden: false, locked: false };
    const rows = rowsOf(sc, read, at.applied, include, saved), wide = rowsOf(sc, read, at.applied, WIDE, saved);
    const list = { scan: sc, rows, wide, file: saved, auto: left?.auto ?? false };
    const now: Found = { asked: { scope: 'selection', name: 'Cart' }, include, off: new Set(left?.off), ...list, ...drawn({ ...list, kept: landed(left, list) }), key, read };
    if (!left || !grew(left, now)) return { ...at, path, skipped, found: now };
    const keep = leftOf(now, 1);
    return { ...at, path, skipped, ops: [...at.ops, (b) => { b.keep(key, keep); }], found: { ...now, key: bookOf(at.ops).keep(key, keep) } };
  };
  const pickedOn = (s: Found, rows: readonly MatchRow[]): Map<string, string> => new Map(rows.flatMap((r) => { const p = rowNow(r, s.picks, false).picked; return p ? [[nameRow(r), p.name] as const] : []; }));
  /** The rows a scan read a layer of; one a run has changed is on no row. */
  const readRows = (at: At): Set<string> => new Set(layers.filter((_, i) => i < at.found!.read && !at.applied[i]).map((l) => l.row));
  /** The layers of a row that are on the list. */
  const shownOf = (at: At, row: string): number[] => (!at.found!.rows.some((r) => nameRow(r) === row) ? [] : [...layers.keys()].filter((i) => i < at.found!.read && !at.applied[i] && layers[i]!.row === row && (!layers[i]!.hidden || at.found!.include.hidden)));
  /** Whether the file gives a row this role by itself, on each layer the match was for: its own match there, or, with none, the one role its value has. */
  const fileGives = (file: string, row: string, { role, on }: Owed): boolean => {
    const all = readMatches(file).matches as readonly Said[], here = all.filter((m) => rowIn(m) === row), from = here.length ? here : all.filter((m) => valueOf(rowIn(m)) === valueOf(row));
    return from.length > 0 && from.every((m) => m.role === role) && [...on].every((i) => from.some((m) => m.gave.includes(looks(role, layers[i]!))));
  };
  /** Whether a layer its row shows can't take a match's role, or shows it as something it wasn't on any layer it was made for. */
  const misfits = (at: At, row: string, { role, on }: Owed): boolean => shownOf(at, row).some((i) => !takes(role, layers[i]!) || ![...on].some((o) => looks(role, layers[o]!) === looks(role, layers[i]!)));
  /** The ledger after a step: Auto match answers each row on the list that has no answer, and a match on the list is for every layer its row shows. */
  const settled = (at: At): At => {
    if (!at.found) return at;
    const want = new Map(at.want), on = pickedOn(at.found, at.found.rows);
    if (at.found.auto) for (const [row, id] of Object.entries(f.auto!)) if (shownOf(at, row).length && !want.has(row) && !at.skipped.has(row) && !said(at.found.kept.matches.filter((m) => m.role !== nameOf(id))).has(row)) want.set(row, { role: nameOf(id), on: new Set() });
    for (const [row, w] of want) if (on.get(row) === w.role) want.set(row, { ...w, on: new Set([...w.on, ...shownOf(at, row)]) });
    // Auto match made one, so what waited has been replaced.
    return { ...at, want, waiting: want.size > at.want.size ? null : at.waiting };
  };

  /** The file after a run of the first `saw` layers gave one row a role. */
  const ran = (file: string, [row, id]: [string, string], saw = layers.length): string => {
    const all = matchRows(scanOf(saw, []), new Set(), brand, WIDE);
    return keepMatches(file, { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, keepOf(all, new Map([[all.find((r) => nameRow(r) === row)!.key, id]]), false, []));
  };

  const next = (at: At): At[] => {
    const s = at.found, reads = [...layers.keys(), layers.length];
    if (!s) return reads.flatMap((n) => [...(entry(at) ? ['continue' as const] : []), ...(!entry(at) || (f.waits && plainEntry(entry(at)!.left)) ? ['afresh' as const] : [])].map((from) => settled(scan(at, n, from))));
    const out: At[] = reads.map((n) => scan(at, n, 'again')), shown = s.rows.filter((r) => !s.off.has(r.category));
    for (const r of shown) {
      const row = nameRow(r), was = at.want.get(row), without = new Map(at.want); without.delete(row);
      for (const [to, role] of f.picks) if (to === row && r.role(role)) out.push(answer(at, `match ${row} to ${role.slice(2)}`, { kept: answered(s, r, role) }, { want: new Map([...without, [row, { role: nameOf(role), on: new Set([...(was?.role === nameOf(role) ? was.on : []), ...shownOf(at, row)]) }]]), skipped: new Set([...at.skipped].filter((x) => x !== row)), waiting: null }));
      if (s.picks.get(r.key) || was) out.push(answer(at, `skip ${row}`, { kept: answered(s, r, null) }, { want: without, skipped: new Set([...at.skipped, row]) }));
    }
    const seen = readRows(at);
    if (f.theirs && !at.theirs) out.push({ ...at, path: [...at.path, "somebody else's run"], file: ran(at.file, f.theirs), theirs: true });
    const waiting = said(s.unread.matches), gone = said(s.lost);
    if (f.auto && !s.auto) out.push(answer(at, 'auto match', { auto: true }));
    if (s.kept.matches.length + s.kept.skips.length) out.push(answer(at, 'clear', { kept: s.unread, auto: false }, { want: new Map([...at.want].filter(([row]) => waiting.has(row) || (!seen.has(row) && s.read < layers.length))), skipped: new Set([...at.skipped].filter((row) => !seen.has(row))) }));
    for (const c of new Set(s.rows.map((r) => r.category))) { const off = new Set(s.off), had = off.delete(c); if (!had) off.add(c); out.push(answer(at, `${had ? 'tick' : 'untick'} ${c}`, { off })); }
    if (layers.slice(0, s.read).some((l) => l.hidden)) {
      const include = { hidden: !s.include.hidden, locked: false }, rows = rowsOf(s.scan, s.read, at.applied, include, s.file);
      out.push(answer(at, `${include.hidden ? 'tick' : 'untick'} hidden layers`, { include, rows, kept: ticked(s, rows) }));
    }
    const going = pickedOn(s, shown), listed = pickedOn(s, s.rows);
    if (going.size) {
      const left = leftOf({ ...s, rows: [], wide: [], kept: afterRun(s, shown.filter((r) => going.has(nameRow(r)))) }, 1), key = s.key, want = new Map(at.want);
      const applied = layers.map((l, i) => { const r = shown.find((x) => x.layers.includes(i)); return (r && rowNow(r, s.picks, false).picked?.id) ?? at.applied[i] ?? null; });
      // A match is owed still on the layers of its row that the scan never read.
      for (const row of going.keys()) { const w = want.get(row), on = new Set([...(w?.on ?? [])].filter((i) => i >= s.read)); if (w && on.size) want.set(row, { ...w, on }); else want.delete(row); }
      for (const [row, w] of [...want]) if (standsIn(at, row, w.role)) want.delete(row);
      // Q3, the one case let through: on the list in an unticked category, or, after a whole scan, only on hidden layers left out.
      for (const row of [...want.keys()]) if (!going.has(row) && !gone.has(row) && !waiting.has(row) && (listed.has(row) || (seen.has(row) && s.read === layers.length))) { want.delete(row); letGo++; }
      out.push({ ...at, path: [...at.path, 'run'], found: null, ops: [...at.ops, (b) => { b.keep(key, left); }], want, applied, skipped: new Set([...at.skipped].filter((row) => !seen.has(row))), file: keepMatches(at.file, { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, keepOf(shown, s.picks, s.auto, [...s.kept.matches, ...s.file])) });
    }
    // Change: back to the first page, in the same session.
    out.push({ ...at, path: [...at.path, 'change'], found: null, skipped: entry(at) ? at.skipped : new Set() });
    // The plugin closed, and opened in a new session with what this one had asked to be kept.
    const e = entry(at), sets = e ? [JSON.parse(JSON.stringify({ ...e.left, key: 's0.1', sure: true }))] : [];
    out.push({ ...at, path: [...at.path, 'close and return'], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's1', sets }); }], skipped: e ? at.skipped : new Set() });
    return out.map(settled);
  };

  /** A run of a fresh list changed every layer of a row an entry was waiting to go on. */
  const changed = (at: At, row: string): boolean => layers.every((l, i) => l.row !== row || !!at.applied[i]);
  /** Such a row's match, with its role on another row of its value: said once, and applied with that one. */
  const standsIn = (at: At, row: string, role: string): boolean => changed(at, row) && at.found!.read === layers.length && [...pickedOn(at.found!, at.found!.rows)].some(([r, to]) => r !== row && to === role && valueOf(r) === valueOf(row));

  const check = (at: At, was: At | null): void => {
    const fail = (rule: string, what: string): void => { if (!wrong.has(rule)) wrong.set(rule, `\n      after: ${at.path.join(' → ')}\n      ${what}`); };
    const s = at.found, all = listOf(at), left = all[0]?.left, inEntry = said(left?.matches ?? []), inFile = said(readMatches(at.file).matches);
    // The count is from when the entry was last saved, so a match said once with another of its role can be in it or not.
    const twice = [...inEntry].filter(([row, role]) => changed(at, row) && [...inEntry].some(([r, to]) => r !== row && to === role && valueOf(r) === valueOf(row))).length;
    if (all.length > 1 || (left && (left.count > left.matches.length || left.count < Math.max(1, left.matches.length - twice)))) fail('told', `${all.length} entries, and a count of ${left?.count} for ${left?.matches.length}`);
    if (at.waiting && textOf(left) !== at.waiting.text) fail('waits', left ? `what waited was ${at.waiting.text}, and is ${textOf(left)}` : 'what waited is gone');
    if (left && !at.path.some((p) => /^(match|skip|auto)/.test(p))) fail('told', `an entry of ${left.matches.length}, and nobody has matched or skipped anything`);
    for (const [row, w] of at.want) if (inEntry.get(row) !== w.role && !fileGives(at.file, row, w)) fail('kept', `${row} on ${w.role} isn't kept`);
    if (!s) return;
    const seen = readRows(at), listed = new Set(s.rows.map(nameRow)), on = pickedOn(s, s.rows), unread = said(s.unread.matches), lost = said(s.lost), record = said(s.kept.matches);
    for (const [row, w] of at.want) {
      const places = [on.get(row) === w.role && 'on its row', unread.get(row) === w.role && 'not reached', lost.get(row) === w.role && 'no longer fits'].filter(Boolean);
      if (places.length > 1) fail('told', `${row} on ${w.role} is ${places.join(' and ')}`);
      if (places.length || standsIn(at, row, w.role)) continue;
      if (seen.has(row) && listed.has(row) && !on.has(row) && !record.has(row) && !at.skipped.has(row) && fileGives(at.file, row, w)) inFileOnly++;
      else if ((seen.has(row) && (listed.has(row) || record.get(row) === w.role ? listed.has(row) : !fileGives(at.file, row, w))) || (!seen.has(row) && !fileGives(at.file, row, w))) fail('told', `${row} on ${w.role} is ${seen.has(row) ? 'neither on the list nor counted' : "not among what wasn't reached"}`);
    }
    // Left out, and said nowhere: only where what was read of its row doesn't show that the layers it was made for are still to come.
    for (const [row, w] of at.want) if (seen.has(row) && !listed.has(row) && !unread.has(row) && [...w.on].some((i) => i >= s.read) && layers.some((l, i) => i < s.read && !at.applied[i] && l.row === row && !takes(w.role, l))) fail('told', `${row} on ${w.role} wasn't reached, and nothing says so`);
    for (const row of unread.keys()) { const w = at.want.get(row); if (w ? [...w.on].every((i) => i < s.read && !at.applied[i]) : layers.every((l, i) => l.row !== row || (i < s.read && !at.applied[i]))) fail('told', `${row} was read, and is said to be unreached`); }
    // An entry can bring a match only the file gave: it was for the layers that run had read.
    for (const [row, role] of lost) if (!changed(at, row) && !misfits(at, row, at.want.get(row) ?? { role, on: new Set([...layers.keys()].filter((i) => i < (f.saw ?? layers.length))) })) fail('told', `${row} is said to no longer fit, and nothing changed`);
    if (s.auto) for (const [row, id] of Object.entries(f.auto!)) if (listed.has(row) && !at.skipped.has(row) && !at.want.has(row)) fail('told', `Auto match left ${row} off ${id}`);
    if (!was || was.found?.scan === s.scan) return;
    const before = new Map([...inFileAs(was), ...said((was.found ? was.found.kept : at.waiting ? undefined : entry(was)?.left)?.matches ?? [])]);
    for (const [row, role] of on) {
      const w = was.found || !at.waiting ? (was.waiting ?? was).want.get(row) : undefined;
      if (at.skipped.has(row)) fail('gained', `${row} was skipped, and is on ${role}`);
      if (w?.role === role && w.on.size && misfits(at, row, w) && !fileGives(was.file, row, { role, on: new Set(shownOf(at, row)) })) fail('gained', `${row} is on ${role}, which is something nobody saw there`);
      if (!s.auto && before.get(row) !== role && ![...before].some(([r, to]) => to === role && valueOf(r) === valueOf(row) && (seen.has(r) || s.read === layers.length || inFile.get(r) === role))) fail('gained', `${row} is on ${role}, from a row that wasn't read`);
    }
  };
  const inFileAs = (at: At): Map<string, string> => said(readMatches(at.file).matches);

  const start: At = { path: [], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's0', sets: [] }); }], file: [f.file, f.also].reduce((file, m) => (m ? ran(file, m, f.saw) : file), ''), applied: [], want: new Map(), skipped: new Set(), waiting: null };
  /** Everything the steps after this one can depend on. */
  const place = (at: At): string => {
    const s = at.found, e = entry(at), sorted = (m: Iterable<unknown>): unknown[] => [...m].map((x) => JSON.stringify(x)).sort();
    return JSON.stringify([s && [s.read, s.include, sorted(s.off), s.auto, sorted(s.kept.matches), sorted(s.kept.skips), sorted(s.file), s.key !== null, s.key === e?.key], e && [e.left.include, e.left.auto, sorted(e.left.off), sorted(e.left.matches), sorted(e.left.skips), e.key.startsWith('s')], readMatches(at.file).matches, at.applied, at.theirs, at.waiting && [at.waiting.text, sorted(at.waiting.skipped), sorted([...at.waiting.want].map(([row, w]) => [row, w.role, ...w.on]))], sorted([...at.want].map(([row, w]) => [row, w.role, ...w.on])), sorted(at.skipped)]);
  };
  const been = new Set<string>();
  let edge = [scan(start, layers.length, 'afresh'), ...layers.keys()].map((x) => (typeof x === 'number' ? scan(start, x, 'afresh') : x));
  for (const at of edge) check(at, start);
  let step = 0;
  for (; edge.length && step < STEPS; step++) {
    const after: At[] = [];
    for (const at of edge) for (const to of next(at)) {
      taken.add(to.path[to.path.length - 1]!.replace(/^(match|skip|(?:un)?tick) .*/, '$1').replace(/ after.*/, ''));
      check(to, at);
      const p = place(to);
      if (!been.has(p)) { been.add(p); after.push(to); }
    }
    edge = after;
  }
  return { places: been.size, steps: step, wrong };
};

const SAYS = { kept: 'a match somebody made is kept until it is applied, answered again or cleared', told: "it is on its row, or in the count that is true of it", waits: 'what waits under "Not applied yet" stays as it was until somebody, or Auto match, makes a match', gained: "no row gains a match from a row that wasn't read, after a skip, or where its role is something nobody saw" } as const;
const began = Date.now();
let places = 0, steps = 0;
for (const f of frames) {
  const got = walk(f);
  places += got.places;
  steps = Math.max(steps, got.steps);
  for (const rule of ['kept', 'told', 'gained', ...(f.waits ? ['waits' as const] : [])] as const) ok(!got.wrong.has(rule), `#5563 ${rule}/${f.name}: ${SAYS[rule]}`, got.wrong.get(rule));
}
ok(letGo > 0, '#5563 Q3/a run lets go of what was on the list in an unticked category, or only on hidden layers left out: allowed by name while the owner decides');
ok(inFileOnly > 0, "#5563 #6561/Scan again doesn't list a match only the file holds: allowed by name until that issue is fixed");
const kinds = ['auto match', 'change', 'clear', 'close and return', 'continue', 'continue, stopped', 'match', 'run', 'scan', 'scan again', 'scan again, stopped', 'scan, stopped', 'skip', "somebody else's run", 'tick', 'untick'];
ok(steps < STEPS, '#5563 orders/each is followed until none comes anywhere new', ` ${steps} steps`);
ok(kinds.every((k) => taken.has(k)) && taken.size === kinds.length, '#5563 orders/every kind of step was taken', ` ${[...taken].sort().join(' | ')}`);
console.log(`\n${executed - failed}/${executed} passed: ${places.toLocaleString('en-US')} different places, up to ${steps} steps after a scan, in ${((Date.now() - began) / 1000).toFixed(1)} s`);
if (failed) process.exit(1);
