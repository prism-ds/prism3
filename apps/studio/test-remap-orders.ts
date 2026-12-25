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
 * WHAT THE FRAMES VARY is each field a kept match carries. The value and group: two categories, two rows of one mode. The answer: a value
 * that is a row on light and another on dark. What the role gave: a value no role is near, one row over light and dark, with the dark
 * layer read or not, first or last, hidden or shown, and a menu that offers other roles for it.
 * THREE CASES LET THROUGH, by name, each with an arm that says it still happens:
 *   · `Q3`: a run lets go of matches it read in an unticked category, or on hidden layers left out again. That is the owner's open
 *     question on #6549. If the answer is that they stay, delete `letGo`.
 *   · `#6561`: Scan again leaves a match only the file holds off a row it hadn't read before. The file still has it. Fixed there, delete `inFileOnly`.
 *   · `late`: a match first made on a stopped list goes when a layer is read where its role is something else, as a saved match does.
 *
 * INDEPENDENCE (docs/34). The rule is the PR's description, not the code: `want` is a ledger the test keeps itself, from the answers it
 * gives and the layers it lets each scan read, and rows are told by their layers. `at` does what `shell/remap.ts` does with a scan, an
 * answer and a run; that file's own wiring is held by Chrome section 2075. Orders that come to the same place are followed
 * once, until none comes anywhere new: that is every order, of any length.
 * Not tried: Auto match, a scan of a frame afresh while its entry waits (Q1), a brand that changed, two frames, locked layers (they go by the
 * same code as hidden ones), a text or effect style, a run that is refused.
 *
 * Mutations this fails by name (`state/remap-left.ts`): a stopped scan filled in from every match (`from`) → `gained/…`; a match counted as back on another
 * row after a stopped scan → `kept/…`; `unread` or the rows only `wide` has left out of `decidedOf` → `kept/…`. A row over two modes: `had` left out of
 * `keepOf` (`state/remap.ts`), of what a run saves, or of a tick (`hadNow`) → `kept/one row …`; a hidden layer's row taken for the row reached
 * (`listed`), a role looked for among the offered only → `told/one row, its …`.
 */
import { keepMatches, readMatches } from '../plugin/src/remap-saved';
import { keepOf, matchRows, rowNow, savedPicks, type LayerScan, type MatchRow, type MatchTargets } from './src/state/remap';
import { WIDE, allOf, createLeftBook, decidedOf, hadNow, leftBack, leftOf, unreached, type Left } from './src/state/remap-left';

/** Far past where every frame runs out of new places (15). Reaching it means they no longer do. */
const STEPS = 30;
let failed = 0, executed = 0;
const ok = (good: boolean, label: string, why = ''): void => { executed++; if (good) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}${why}`); } };

const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });
const color = (name: string, light: string, dark: string): MatchTargets['variables'][number] => ({ id: `V:${name}`, name: `b/color/${name}`, resolvedType: 'COLOR', variableCollectionId: 'c', scopes: ['FRAME_FILL', 'SHAPE_FILL'], valuesByMode: { l: rgb(light), d: rgb(dark) } });
const plainBrand: MatchTargets = {
  root: 'b', collections: [{ id: 'c', defaultModeId: 'l', modes: [{ modeId: 'l', name: 'light' }, { modeId: 'd', name: 'dark' }] }, { id: 's', defaultModeId: 'o', modes: [{ modeId: 'o', name: 'one' }] }], textStyles: [], effectStyles: [],
  variables: [color('background/primary', '#ffffff', '#101010'), color('background/inverse', '#fafafa', '#fafafa'), { id: 'V:space/200', name: 'b/space/200', resolvedType: 'FLOAT', variableCollectionId: 's', scopes: ['GAP'], valuesByMode: { o: 16 } }],
};
/** Four roles between pink and violet: beside the two above, more than the menu offers, and in another order by closeness on light than on dark. */
const wideBrand: MatchTargets = { ...plainBrand, variables: [...plainBrand.variables, color('background/a', '#cc0066', '#00ff00'), color('background/b', '#bb0077', '#00ee22'), color('background/c', '#aa0088', '#00dd44'), color('background/d', '#990099', '#00cc66'), color('background/e', '#00ff00', '#cc0066')] };
const own = new Set(wideBrand.variables.map((v) => v.id));
const nameOf = (id: string): string => wideBrand.variables.find((v) => v.id === id)!.name;
const hexOf = (c: unknown): string => { const { r, g, b } = c as { r: number; g: number; b: number }; return `#${[r, g, b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`; };
/** What a role is on a layer, by the brand typed above. */
const looks = (name: string, l: Layer): string => { const v = wideBrand.variables.find((x) => x.name === name)!.valuesByMode as Record<string, unknown>; return 'o' in v ? String(v.o) : hexOf(v[l.dark ? 'd' : 'l']); };

/** One layer: the row it belongs to, as a person tells rows apart, and what it holds. */
type Layer = { row: string; value: string | number; dark?: true; hidden?: true };
const LIGHT: Layer = { row: 'light', value: '#ffffff' }, DARK: Layer = { row: 'dark', value: '#ffffff', dark: true }, GAP: Layer = { row: 'gap', value: 16 };
/** No role is near it, so its light and dark layers are one row. */
const RED: Layer = { row: 'red', value: '#ff0055' }, RED_DARK: Layer = { ...RED, dark: true };
const INVERSE = 'V:background/inverse', PRIMARY = 'V:background/primary', SPACE = 'V:space/200', FAR = 'V:background/e';
/** The layers in the order a scan reads them, the answers given by hand, and a match the file holds. */
type Frame = { name: string; layers: Layer[]; picks: [string, string][]; file?: [string, string]; brand?: MatchTargets };
const frames: Frame[] = [
  { name: 'dark read before light', layers: [DARK, LIGHT], picks: [['light', INVERSE], ['light', PRIMARY], ['dark', INVERSE]] },
  { name: 'light read before dark, a match in the file', layers: [LIGHT, DARK], picks: [['light', INVERSE], ['dark', INVERSE], ['dark', PRIMARY]], file: ['light', INVERSE] },
  { name: 'two categories', layers: [GAP, DARK, LIGHT], picks: [['gap', SPACE], ['light', INVERSE]] },
  { name: 'two categories, a match in the file', layers: [LIGHT, GAP], picks: [['gap', SPACE], ['light', PRIMARY]], file: ['gap', SPACE] },
  { name: 'a hidden layer of its own value', layers: [LIGHT, { row: 'hidden', value: '#f0f0f0', hidden: true }], picks: [['hidden', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden dark layer of the same value', layers: [{ ...DARK, hidden: true }, LIGHT], picks: [['dark', INVERSE], ['light', INVERSE]] },
  { name: 'a hidden layer on the same row', layers: [LIGHT, { ...LIGHT, hidden: true }, GAP], picks: [['light', INVERSE], ['gap', SPACE]] },
  { name: 'one row over two modes', layers: [RED, RED_DARK], picks: [['red', PRIMARY]] },
  { name: 'one row over two modes, its match in the file', layers: [RED, RED_DARK], picks: [['red', PRIMARY]], file: ['red', PRIMARY] },
  { name: 'one row over two modes, and two roles', layers: [RED_DARK, RED], picks: [['red', PRIMARY], ['red', INVERSE]] },
  { name: 'two rows that share a mode', layers: [RED, RED_DARK, LIGHT], picks: [['red', PRIMARY], ['light', INVERSE]] },
  { name: 'one row, its dark layer hidden and read first', layers: [{ ...RED_DARK, hidden: true }, RED], picks: [['red', PRIMARY]] },
  { name: 'one row, its dark layer hidden and read last', layers: [RED, { ...RED_DARK, hidden: true }], picks: [['red', PRIMARY]] },
  { name: 'one row, its hidden layer first, more roles than the menu offers', layers: [{ ...RED_DARK, hidden: true }, RED], picks: [['red', FAR]], brand: wideBrand },
];

type Found = Parameters<typeof leftOf>[0] & { read: number; key: string | null; lost: number };
type Book = ReturnType<typeof createLeftBook>;
/** A match owed: its role, and the layers it was on the list for. */
type Owed = { readonly role: string; readonly on: ReadonlySet<number> };
/** Where an order has come to. `late` is the rows of matches let go because they were first made on a stopped list. `want` is every match owed, `skipped` the rows somebody skipped; `applied` is what each layer was changed to. */
type At = { path: readonly string[]; found: Found | null; ops: readonly ((b: Book) => void)[]; file: string; applied: readonly (string | null)[]; want: ReadonlyMap<string, Owed>; skipped: ReadonlySet<string>; late: ReadonlySet<string> };

let letGo = 0, inFileOnly = 0, madeLate = 0;
const taken = new Set<string>();
const walk = (f: Frame): { places: number; steps: number; wrong: Map<string, string> } => {
  const layers = f.layers, brand = f.brand ?? plainBrand, wrong = new Map<string, string>();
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
  type Said = { group: string; value: unknown; answer: string; role: string; gave: readonly string[] };
  const rowIn = (m: Said): string => rowOfKey.get(`${m.group}|${JSON.stringify(m.value)}|${m.answer}`)!;
  const said = (ms: readonly Said[]): Map<string, string> => new Map(ms.map((m) => [rowIn(m), m.role]));
  const valueOf = (row: string): unknown => layers.find((l) => l.row === row)!.value;
  const bookOf = (ops: At['ops']): Book => { const b = createLeftBook(); for (const op of ops) op(b); return b; };
  const entry = (at: Pick<At, 'ops'>): { key: string; left: Left } | null => bookOf(at.ops).list()[0] ?? null;

  /** An answer, and the entry kept with it, as the page's `set` does. */
  const answer = (at: At, step: string, over: Partial<Found>, more: Partial<At> = {}): At => {
    const now = { ...at.found!, ...over }, next = { ...now, unread: unreached(now) }, left = leftOf(next, 1), was = next.key;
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
    return { ...at, path, skipped, found: { asked: { scope: 'selection', name: 'Cart' }, scan: sc, include, rows, wide, off: new Set(left?.off), picks: back.picks, had: [...(left?.matches ?? []), ...saved], auto: false, unread: { ...back.unread, held: !key }, key, lost: back.lost, read } };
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
  /** The ledger after a step: a match on the list is for every layer its row shows. One first made on a stopped list, whose role is something
   *  else on a layer read since, may go, as a saved match does: nobody saw it there. */
  const settled = (at: At): At => {
    if (!at.found) return at;
    const on = pickedOn(at.found, at.found.rows), want = new Map(at.want), late = new Set(at.late), waiting = said(at.found.unread.matches);
    for (const [row, w] of at.want) {
      const shown = shownOf(at, row);
      if (on.get(row) === w.role) want.set(row, { ...w, on: new Set([...w.on, ...shown]) });
      else if (waiting.get(row) !== w.role && shown.some((i) => ![...w.on].some((o) => looks(w.role, layers[o]!) === looks(w.role, layers[i]!)))) { want.delete(row); late.add(row); madeLate++; }
    }
    return { ...at, want, late };
  };

  const next = (at: At): At[] => {
    const s = at.found, reads = [...layers.keys(), layers.length];
    if (!s) return reads.map((n) => settled(scan(at, n, entry(at) ? 'continue' : 'afresh')));
    const out: At[] = reads.map((n) => scan(at, n, 'again')), shown = s.rows.filter((r) => !s.off.has(r.category));
    for (const r of shown) {
      const row = nameRow(r), was = at.want.get(row), without = new Map(at.want), late = new Set(at.late); without.delete(row); late.delete(row);
      for (const [to, role] of f.picks) if (to === row && r.options.some((o) => o.id === role)) out.push(answer(at, `match ${row} to ${role.slice(2)}`, { picks: new Map([...s.picks, [r.key, role]]) }, { late, want: new Map([...without, [row, { role: nameOf(role), on: new Set([...(was?.role === nameOf(role) ? was.on : []), ...shownOf(at, row)]) }]]), skipped: new Set([...at.skipped].filter((x) => x !== row)) }));
      if (s.picks.get(r.key)) out.push(answer(at, `skip ${row}`, { picks: new Map([...s.picks, [r.key, null]]) }, { late, want: without, skipped: new Set([...at.skipped, row]) }));
    }
    const seen = readRows(at);
    if (s.picks.size) out.push(answer(at, 'clear', { picks: new Map() }, { want: new Map([...at.want].filter(([row]) => !seen.has(row))), skipped: new Set([...at.skipped].filter((row) => !seen.has(row))) }));
    for (const c of new Set(s.rows.map((r) => r.category))) { const off = new Set(s.off), had = off.delete(c); if (!had) off.add(c); out.push(answer(at, `${had ? 'tick' : 'untick'} ${c}`, { off })); }
    if (layers.slice(0, s.read).some((l) => l.hidden)) {
      const include = { hidden: !s.include.hidden, locked: false }, rows = matchRows(s.scan, own, brand, include, readMatches(at.file).matches);
      out.push(answer(at, `${include.hidden ? 'tick' : 'untick'} hidden layers`, { include, rows, picks: savedPicks(rows, s.picks, s.rows), had: hadNow(s) }));
    }
    const going = pickedOn(s, shown);
    if (going.size) {
      const left = leftOf({ ...s, rows: [], wide: [], picks: new Map() }, 1), key = s.key, want = new Map(at.want);
      const applied = layers.map((l, i) => { const r = shown.find((x) => x.layers.includes(i)); return (r && rowNow(r, s.picks, false).picked?.id) ?? at.applied[i] ?? null; });
      // A match is owed still on the layers of its row that the scan never read.
      for (const row of going.keys()) { const w = want.get(row), on = new Set([...(w?.on ?? [])].filter((i) => i >= s.read)); if (w && on.size) want.set(row, { ...w, on }); else want.delete(row); }
      // Q3, the one case let through: read by this scan, and in an unticked category or on hidden layers left out again.
      for (const row of [...want.keys()]) if (seen.has(row) && !going.has(row)) { want.delete(row); letGo++; }
      out.push({ ...at, path: [...at.path, 'run'], found: null, ops: [...at.ops, (b) => { b.keep(key, left); }], want, applied, skipped: new Set([...at.skipped].filter((row) => !seen.has(row))), file: keepMatches(at.file, { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, keepOf(shown, s.picks, false, s.had)) });
    }
    // Change: back to the first page, in the same session.
    out.push({ ...at, path: [...at.path, 'change'], found: null, skipped: entry(at) ? at.skipped : new Set() });
    // The plugin closed, and opened in a new session with what this one had asked to be kept.
    const e = entry(at), sets = e ? [JSON.parse(JSON.stringify({ ...e.left, key: 's0.1', sure: true }))] : [];
    out.push({ ...at, path: [...at.path, 'close and return'], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's1', sets }); }], skipped: e ? at.skipped : new Set() });
    return out.map(settled);
  };

  const check = (at: At, was: At | null): void => {
    const fail = (rule: string, what: string): void => { if (!wrong.has(rule)) wrong.set(rule, `\n      after: ${at.path.join(' → ')}\n      ${what}`); };
    const s = at.found, all = bookOf(at.ops).list(), left = all[0]?.left, inEntry = said(left?.matches ?? []), inFile = said(readMatches(at.file).matches);
    if (all.length > 1 || (left && left.count !== left.matches.length)) fail('told', `${all.length} entries, and a count of ${left?.count} for ${left?.matches.length}`);
    for (const [row, w] of at.want) if (inEntry.get(row) !== w.role && !fileGives(at.file, row, w)) fail('kept', `${row} on ${w.role} isn't kept`);
    if (!s) return;
    const seen = readRows(at), listed = new Set(s.rows.map(nameRow)), on = pickedOn(s, s.rows), unread = said(s.unread.matches);
    for (const [row, w] of at.want) if (unread.get(row) === w.role && [...w.on].some((i) => i >= s.read)) continue;
    else if (seen.has(row) && listed.has(row) && !on.has(row) && !inEntry.has(row) && !at.skipped.has(row) && fileGives(at.file, row, w)) inFileOnly++;
    else if (seen.has(row) ? listed.has(row) && on.get(row) !== w.role : unread.get(row) !== w.role && !fileGives(at.file, row, w)) fail('told', `${row} on ${w.role} is ${seen.has(row) ? 'not on the list' : "not among what wasn't reached"}`);
    if ([...unread.keys()].some((row) => { const w = at.want.get(row); return w ? [...w.on].every((i) => i < s.read) : layers.every((l, i) => l.row !== row || i < s.read); })) fail('told', 'a row that was read is said to be unreached');
    if (!was || was.found?.scan === s.scan) return;
    if (s.lost > at.late.size) fail('told', `${s.lost} said to no longer fit, and nothing changed`);
    const before = new Map([...inFileAs(was), ...said((was.found ? decidedOf(was.found) : entry(was)?.left)?.matches ?? [])]);
    for (const [row, role] of pickedOn(s, allOf(s.rows, s.wide))) {
      if (at.skipped.has(row)) fail('gained', `${row} was skipped, and is on ${role}`);
      if (before.get(row) !== role && ![...before].some(([r, to]) => to === role && valueOf(r) === valueOf(row) && (seen.has(r) || inFile.get(r) === role))) fail('gained', `${row} is on ${role}, from a row that wasn't read`);
    }
  };
  const inFileAs = (at: At): Map<string, string> => said(readMatches(at.file).matches);

  const held = f.file ? keepOf(everyRow, new Map([[everyRow.find((r) => nameRow(r) === f.file![0])!.key, f.file[1]]]), false, []) : [];
  const start: At = { path: [], found: null, ops: [(b) => { b.hear({ file: 'Shop', session: 's0', sets: [] }); }], file: held.length ? keepMatches('', { name: 'Cart', changed: 1, at: '2026-12-01T00:00:00Z' }, held) : '', applied: [], want: new Map(), skipped: new Set(), late: new Set() };
  /** Everything the steps after this one can depend on. */
  const place = (at: At): string => {
    const s = at.found, e = entry(at), sorted = (m: Iterable<unknown>): unknown[] => [...m].map((x) => JSON.stringify(x)).sort();
    return JSON.stringify([s && [s.read, s.include, sorted(s.off), sorted(s.picks), s.unread, sorted(s.had), s.lost, s.key !== null, s.key === e?.key], e && [e.left.include, sorted(e.left.off), sorted(e.left.matches), sorted(e.left.skips), e.key.startsWith('s')], readMatches(at.file).matches, at.applied, sorted([...at.want].map(([row, w]) => [row, w.role, ...w.on])), sorted(at.skipped), sorted(at.late)]);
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
ok(madeLate > 0, "#5563 first made on a stopped list/a match may go once a layer is read where its role is something else, as a saved match does: allowed by name, since nobody saw it there");
ok(letGo > 0, '#5563 Q3/a run lets go of what it read and was told to leave out: allowed by name while the owner decides');
ok(inFileOnly > 0, "#5563 #6561/Scan again doesn't list a match only the file holds, on a row it hadn't read: allowed by name until that issue is fixed");
const kinds = ['change', 'clear', 'close and return', 'continue', 'continue, stopped', 'match', 'run', 'scan', 'scan again', 'scan again, stopped', 'scan, stopped', 'skip', 'tick', 'untick'];
ok(steps < STEPS, '#5563 orders/each is followed until none comes anywhere new', ` ${steps} steps`);
ok(kinds.every((k) => taken.has(k)) && taken.size === kinds.length, '#5563 orders/every kind of step was taken', ` ${[...taken].sort().join(' | ')}`);
console.log(`\n${executed - failed}/${executed} passed: ${places.toLocaleString('en-US')} different places, up to ${steps} steps after a scan, in ${((Date.now() - began) / 1000).toFixed(1)} s`);
if (failed) process.exit(1);
