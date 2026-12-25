/**
 * Remap keeps every match somebody made, in whatever order they work (#5563, R5 A): small frames, and every order of match, skip,
 * clear, untick, tick, scan again, stop a scan, run, and close and come back.
 *
 *   npx tsx apps/studio/test-remap-orders.ts
 *
 * THE RULE, checked after every step:
 *   · `kept`: a match made and not applied, skipped or cleared is kept in this computer's entry, unless the file gives that row that role already.
 *   · `told`: on a found list it is on its own row; or that row wasn't read, and it is in the count of matches not reached, or in the
 *     file; or its row is on a layer that is left out, and the entry's count has it. Nobody edits these frames, so none no longer fits.
 *   · `gained`: a scan gives no row a match from a row it didn't read, and none to a row somebody skipped.
 * TWO CASES LET THROUGH, by name, each with an arm that says it still happens:
 *   · `Q3`: a run lets go of matches it read in an unticked category, or on hidden layers left out again. That is the owner's open
 *     question on #6549. If the answer is that they stay, delete `letGo`.
 *   · `#6561`: Scan again leaves a match only the file holds off a row it hadn't read before. The file still has it. Fixed there, delete `inFileOnly`.
 *
 * INDEPENDENCE (docs/34). The rule is the PR's description, not the code: `want` is a ledger the test keeps itself, from the answers it
 * gives and the layers it lets each scan read, and rows are told by their layers. `at` does what `shell/remap.ts` does with a scan, an
 * answer and a run; that file's own wiring is held by Chrome section 2075. Orders that come to the same place are followed
 * once, until none comes anywhere new: that is every order, of any length.
 * Not tried: Auto match, a scan of a frame afresh while its entry waits (Q1), a brand that changed, two frames.
 *
 * Mutations this fails by name (`state/remap-left.ts`): a stopped scan filled in from every match (`from`) → `gained/…`; a match counted as back on another
 * row after a stopped scan → `kept/…`; `unread` or the rows only `wide` has left out of `decidedOf` → `kept/…`.
 */
import { keepMatches, readMatches } from '../plugin/src/remap-saved';
import { keepOf, matchRows, rowNow, savedPicks, type LayerScan, type MatchRow, type MatchTargets } from './src/state/remap';
import { WIDE, allOf, createLeftBook, decidedOf, leftBack, leftOf, type Left } from './src/state/remap-left';

/** Far past where every frame runs out of new places (12). Reaching it means they no longer do. */
const STEPS = 30;
let failed = 0, executed = 0;
const ok = (good: boolean, label: string, why = ''): void => { executed++; if (good) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}${why}`); } };

const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });
const color = (name: string, light: string, dark: string): MatchTargets['variables'][number] => ({ id: `V:${name}`, name: `b/color/${name}`, resolvedType: 'COLOR', variableCollectionId: 'c', scopes: ['FRAME_FILL', 'SHAPE_FILL'], valuesByMode: { l: rgb(light), d: rgb(dark) } });
const brand: MatchTargets = {
  root: 'b', collections: [{ id: 'c', defaultModeId: 'l', modes: [{ modeId: 'l', name: 'light' }, { modeId: 'd', name: 'dark' }] }, { id: 's', defaultModeId: 'o', modes: [{ modeId: 'o', name: 'one' }] }], textStyles: [], effectStyles: [],
  variables: [color('background/primary', '#ffffff', '#101010'), color('background/inverse', '#fafafa', '#fafafa'), { id: 'V:space/200', name: 'b/space/200', resolvedType: 'FLOAT', variableCollectionId: 's', scopes: ['GAP'], valuesByMode: { o: 16 } }],
};
const own = new Set(brand.variables.map((v) => v.id));
const nameOf = (id: string): string => brand.variables.find((v) => v.id === id)!.name;

/** One layer: the row it belongs to, as a person tells rows apart, and what it holds. */
type Layer = { row: string; value: string | number; dark?: true; hidden?: true };
const LIGHT: Layer = { row: 'light', value: '#ffffff' }, DARK: Layer = { row: 'dark', value: '#ffffff', dark: true }, GAP: Layer = { row: 'gap', value: 16 };
const INVERSE = 'V:background/inverse', PRIMARY = 'V:background/primary', SPACE = 'V:space/200';
/** The layers in the order a scan reads them, the answers given by hand, and a match the file holds. */
type Frame = { name: string; layers: Layer[]; picks: [string, string][]; file?: [string, string] };
const frames: Frame[] = [
  { name: 'dark read before light', layers: [DARK, LIGHT], picks: [['light', INVERSE], ['light', PRIMARY], ['dark', INVERSE]] },
  { name: 'light read before dark, a match in the file', layers: [LIGHT, DARK], picks: [['light', INVERSE], ['dark', INVERSE], ['dark', PRIMARY]], file: ['light', INVERSE] },
  { name: 'two categories', layers: [GAP, DARK, LIGHT], picks: [['gap', SPACE], ['light', INVERSE]] },
  { name: 'two categories, a match in the file', layers: [LIGHT, GAP], picks: [['gap', SPACE], ['light', PRIMARY]], file: ['gap', SPACE] },
  { name: 'a hidden layer of its own value', layers: [LIGHT, { row: 'hidden', value: '#f0f0f0', hidden: true }], picks: [['hidden', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden dark layer of the same value', layers: [{ ...DARK, hidden: true }, LIGHT], picks: [['dark', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden layer on the same row', layers: [LIGHT, { ...LIGHT, hidden: true }, GAP], picks: [['light', INVERSE], ['gap', SPACE]] },
];

type Found = Parameters<typeof leftOf>[0] & { read: number; key: string | null; lost: number };
type Book = ReturnType<typeof createLeftBook>;
/** Where an order has come to. `want` is every match owed, `skipped` the rows somebody skipped; `applied` is what each layer was changed to. */
type At = { path: readonly string[]; found: Found | null; ops: readonly ((b: Book) => void)[]; file: string; applied: readonly (string | null)[]; want: ReadonlyMap<string, string>; skipped: ReadonlySet<string> };

let letGo = 0, inFileOnly = 0;
const taken = new Set<string>();
const walk = (f: Frame): { places: number; steps: number; wrong: Map<string, string> } => {
  const layers = f.layers, wrong = new Map<string, string>();
  const scanOf = (read: number, applied: At['applied']): LayerScan => {
    const values: LayerScan['values'] = [];
    layers.slice(0, read).forEach((l, i) => {
      const on = applied[i], space = typeof l.value === 'number';
      values.push({ category: space ? 'space' : 'color', use: space ? 'gap' : 'frame', value: l.value, layers: 1, refs: [{ layer: i, fields: ['x'] }], binding: on ? { kind: 'variable', id: on, name: nameOf(on), remote: false } : { kind: 'raw' } } as LayerScan['values'][number]);
    });
    return {
      scope: { from: 'selection', ids: ['1:1'] }, partial: read < layers.length, unreadable: [], unreadPages: [], values,
      coverage: { pages: 1, pagesRead: 1, layers: read, open: read, marks: { instance: 0, hidden: 0, locked: 0, original: 0, final: 0 } },
      places: layers.map((l) => ({ page: 'p', modes: { c: l.dark ? 'd' : 'l' }, marks: l.hidden ? ['hidden'] : [] })), layers: layers.map((_, i) => ({ id: `n${i}`, place: i })),
    };
  };
  const nameRow = (r: MatchRow): string => layers[r.layers[0]!]!.row;
  const everyRow = matchRows(scanOf(layers.length, []), new Set(), brand, WIDE), rowOfKey = new Map(everyRow.map((r) => [r.key, nameRow(r)]));
  const said = (ms: readonly { group: string; value: unknown; answer: string; role: string }[]): Map<string, string> => new Map(ms.map((m) => [rowOfKey.get(`${m.group}|${JSON.stringify(m.value)}|${m.answer}`)!, m.role]));
  const valueOf = (row: string): unknown => layers.find((l) => l.row === row)!.value;
  const bookOf = (ops: At['ops']): Book => { const b = createLeftBook(); for (const op of ops) op(b); return b; };
  const entry = (at: Pick<At, 'ops'>): { key: string; left: Left } | null => bookOf(at.ops).list()[0] ?? null;

  /** An answer, and the entry kept with it, as the page's `set` does. */
  const answer = (at: At, step: string, over: Partial<Found>, more: Partial<At> = {}): At => {
    const next = { ...at.found!, ...over }, left = leftOf(next, 1), was = next.key;
    const ops = [...at.ops, (b: Book) => { b.keep(was, left); }];
    return { ...at, ...more, path: [...at.path, step], ops, found: { ...next, key: bookOf(at.ops).keep(was, left) } };
  };
  /** A scan that reads the first `read` layers: afresh, from the list on screen, or from the entry (Continue). */
  const scan = (at: At, read: number, from: 'afresh' | 'again' | 'continue'): At => {
    const word = `${{ afresh: 'scan', again: 'scan again', continue: 'continue' }[from]}${read < layers.length ? `, stopped after ${read}` : ''}`, path = [...at.path, word];
    const kept = from === 'continue' ? entry(at)! : null, left = kept ? kept.left : from === 'again' ? decidedOf(at.found!) : null, key = kept ? kept.key : from === 'again' ? at.found!.key : null;
    const skipped = from === 'afresh' ? new Set<string>() : at.skipped;
    if (!read) return { ...at, path, found: null, skipped };
    const sc = scanOf(read, at.applied), saved = readMatches(at.file).matches, include = left?.include ?? { hidden: false, locked: false };
    const rows = matchRows(sc, own, brand, include, saved), wide = matchRows(sc, own, brand, WIDE, saved);
    const back = left ? leftBack(left, sc, own, brand, allOf(rows, wide)) : { picks: savedPicks(rows), lost: 0, unread: { matches: [], skips: [] } };
    return { ...at, path, skipped, found: { asked: { scope: 'selection', name: 'Cart' }, scan: sc, include, rows, wide, off: new Set(left?.off), picks: back.picks, auto: false, unread: { ...back.unread, held: !key }, key, lost: back.lost, read } };
  };
  const pickedOn = (s: Found, rows: readonly MatchRow[]): Map<string, string> => new Map(rows.flatMap((r) => { const p = rowNow(r, s.picks, false).picked; return p ? [[nameRow(r), p.name] as const] : []; }));
  /** The rows a scan read a layer of; one a run has changed is on no row. */
  const readRows = (at: At): Set<string> => new Set(layers.filter((_, i) => i < at.found!.read && !at.applied[i]).map((l) => l.row));
  /** Whether the file gives a row this role by itself: its own match there, or, with none, the one role its value has. */
  const fileGives = (inFile: ReadonlyMap<string, string>, row: string, role: string): boolean => (inFile.has(row) ? inFile.get(row) === role : [...inFile].some(([r]) => valueOf(r) === valueOf(row)) && [...inFile].every(([r, to]) => valueOf(r) !== valueOf(row) || to === role));

  const next = (at: At): At[] => {
    const s = at.found, reads = [...layers.keys(), layers.length];
    if (!s) return reads.map((n) => scan(at, n, entry(at) ? 'continue' : 'afresh'));
    const out: At[] = reads.map((n) => scan(at, n, 'again')), shown = s.rows.filter((r) => !s.off.has(r.category));
    for (const r of shown) {
      const row = nameRow(r), without = new Map(at.want); without.delete(row);
      for (const [to, role] of f.picks) if (to === row) out.push(answer(at, `match ${row} to ${role.slice(2)}`, { picks: new Map([...s.picks, [r.key, role]]) }, { want: new Map([...without, [row, nameOf(role)]]), skipped: new Set([...at.skipped].filter((x) => x !== row)) }));
      if (s.picks.get(r.key)) out.push(answer(at, `skip ${row}`, { picks: new Map([...s.picks, [r.key, null]]) }, { want: without, skipped: new Set([...at.skipped, row]) }));
    }
    const seen = readRows(at);
    if (s.picks.size) out.push(answer(at, 'clear', { picks: new Map() }, { want: new Map([...at.want].filter(([row]) => !seen.has(row))), skipped: new Set([...at.skipped].filter((row) => !seen.has(row))) }));
    for (const c of new Set(s.rows.map((r) => r.category))) { const off = new Set(s.off), had = off.delete(c); if (!had) off.add(c); out.push(answer(at, `${had ? 'tick' : 'untick'} ${c}`, { off })); }
    if (layers.slice(0, s.read).some((l) => l.hidden)) {
      const include = { hidden: !s.include.hidden, locked: false }, rows = matchRows(s.scan, own, brand, include, readMatches(at.file).matches);
      out.push(answer(at, `${include.hidden ? 'tick' : 'untick'} hidden layers`, { include, rows, picks: savedPicks(rows, s.picks, s.rows) }));
    }
    const going = pickedOn(s, shown);
    if (going.size) {
      const left = leftOf({ ...s, rows: [], wide: [], picks: new Map() }, 1), key = s.key, want = new Map(at.want);
      for (const row of going.keys()) want.delete(row);
      // Q3, the one case let through: read by this scan, and in an unticked category or on hidden layers left out again.
      for (const row of [...want.keys()]) if (seen.has(row)) { want.delete(row); letGo++; }
      const applied = layers.map((l, i) => { const r = shown.find((x) => x.layers.includes(i)); return (r && rowNow(r, s.picks, false).picked?.id) ?? at.applied[i] ?? null; });
      out.push({ path: [...at.path, 'run'], found: null, ops: [...at.ops, (b) => { b.keep(key, left); }], want, applied, skipped: new Set([...at.skipped].filter((row) => !seen.has(row))), file: keepMatches(at.file, { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, keepOf(shown, s.picks, false)) });
    }
    // The plugin closed, and opened in a new session with what this one had asked to be kept.
    const e = entry(at), sets = e ? [JSON.parse(JSON.stringify({ ...e.left, key: 's0.1', sure: true }))] : [];
    out.push({ ...at, path: [...at.path, 'close and return'], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's1', sets }); }], skipped: e ? at.skipped : new Set() });
    return out;
  };

  const check = (at: At, was: At | null): void => {
    const fail = (rule: string, what: string): void => { if (!wrong.has(rule)) wrong.set(rule, `\n      after: ${at.path.join(' → ')}\n      ${what}`); };
    const s = at.found, all = bookOf(at.ops).list(), left = all[0]?.left, inEntry = said(left?.matches ?? []), inFile = said(readMatches(at.file).matches);
    if (all.length > 1 || (left && left.count !== left.matches.length)) fail('told', `${all.length} entries, and a count of ${left?.count} for ${left?.matches.length}`);
    for (const [row, role] of at.want) if (inEntry.get(row) !== role && !fileGives(inFile, row, role)) fail('kept', `${row} on ${role} isn't kept`);
    if (!s) return;
    const seen = readRows(at), listed = new Set(s.rows.map(nameRow)), on = pickedOn(s, s.rows), unread = said(s.unread.matches);
    if (s.lost) fail('told', `${s.lost} said to no longer fit, and nothing changed`);
    for (const [row, role] of at.want) if (seen.has(row) && listed.has(row) && !on.has(row) && !inEntry.has(row) && !at.skipped.has(row) && fileGives(inFile, row, role)) inFileOnly++;
    else if (seen.has(row) ? listed.has(row) && on.get(row) !== role : unread.get(row) !== role && !fileGives(inFile, row, role)) fail('told', `${row} on ${role} is ${seen.has(row) ? 'not on the list' : "not among what wasn't reached"}`);
    if ([...unread.keys()].some((row) => seen.has(row))) fail('told', 'a row that was read is said to be unreached');
    if (!was || was.found?.scan === s.scan) return;
    const before = new Map([...inFileAs(was), ...said((was.found ? decidedOf(was.found) : entry(was)?.left)?.matches ?? [])]);
    for (const [row, role] of pickedOn(s, allOf(s.rows, s.wide))) {
      if (at.skipped.has(row)) fail('gained', `${row} was skipped, and is on ${role}`);
      if (before.get(row) !== role && ![...before].some(([r, to]) => to === role && valueOf(r) === valueOf(row) && (seen.has(r) || inFile.get(r) === role))) fail('gained', `${row} is on ${role}, from a row that wasn't read`);
    }
  };
  const inFileAs = (at: At): Map<string, string> => said(readMatches(at.file).matches);

  const held = f.file ? keepOf(everyRow, new Map([[everyRow.find((r) => nameRow(r) === f.file![0])!.key, f.file[1]]]), false) : [];
  const start: At = { path: [], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's0', sets: [] }); }], file: held.length ? keepMatches('', { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, held) : '', applied: [], want: new Map(), skipped: new Set() };
  /** Everything the steps after this one can depend on. */
  const place = (at: At): string => {
    const s = at.found, e = entry(at), sorted = (m: Iterable<unknown>): unknown[] => [...m].map((x) => JSON.stringify(x)).sort();
    return JSON.stringify([s && [s.read, s.include, sorted(s.off), sorted(s.picks), s.unread, s.lost, s.key !== null, s.key === e?.key], e && [e.left.include, sorted(e.left.off), sorted(e.left.matches), sorted(e.left.skips), e.key.startsWith('s')], readMatches(at.file).matches, at.applied, sorted(at.want), sorted(at.skipped)]);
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

const SAYS = { kept: 'a match somebody made is kept until it is applied, skipped or cleared', told: "it is on its row, or in a count of what wasn't reached or is kept", gained: "no row gains a match from a row that wasn't read, or after a skip" } as const;
const began = Date.now();
let places = 0, steps = 0;
for (const f of frames) {
  const got = walk(f);
  places += got.places;
  steps = Math.max(steps, got.steps);
  for (const rule of ['kept', 'told', 'gained'] as const) ok(!got.wrong.has(rule), `#5563 ${rule}/${f.name}: ${SAYS[rule]}`, got.wrong.get(rule));
}
ok(letGo > 0, '#5563 Q3/a run lets go of what it read and was told to leave out: allowed by name while the owner decides');
ok(inFileOnly > 0, "#5563 #6561/Scan again doesn't list a match only the file holds, on a row it hadn't read: allowed by name until that issue is fixed");
const kinds = ['clear', 'close and return', 'continue', 'continue, stopped', 'match', 'run', 'scan', 'scan again', 'scan again, stopped', 'scan, stopped', 'skip', 'tick', 'untick'];
ok(steps < STEPS, '#5563 orders/each is followed until none comes anywhere new', ` ${steps} steps`);
ok(kinds.every((k) => taken.has(k)) && taken.size === kinds.length, '#5563 orders/every kind of step was taken', ` ${[...taken].sort().join(' | ')}`);
console.log(`\n${executed - failed}/${executed} passed: ${places.toLocaleString('en-US')} different places, up to ${steps} steps after a scan, in ${((Date.now() - began) / 1000).toFixed(1)} s`);
if (failed) process.exit(1);
