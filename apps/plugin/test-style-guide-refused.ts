/**
 * A style guide table is replaced only once the new one is whole (#5940).
 *
 *   npx tsx apps/plugin/test-style-guide-refused.ts
 *
 *   refused/…   a redraw refused at any write leaves the page as it was, and a first draw leaves no loose layer; the run
 *               names the table, and the next run draws one whole table.
 *   closed/…    the plugin closed at any wait: the guide holds a whole table, and the next run leaves one table and nothing
 *               unfinished.
 *   typed/…     a layer someone puts in the new rows while they are drawn stays when Figma refuses them.
 *
 * Each for a table of each kind of section (#4488): shapes on a stage, bars, a palette's strip, and samples of type.
 *
 * INDEPENDENCE (docs/34): the file is `docs-shim.ts`'s, which imports nothing of the plugin and refuses what Figma refuses.
 * Each page is read here, every field and record of every layer, never through the plugin's own fingerprint. A write is
 * refused by counting the host's own writes, so no list of places to refuse can miss one. Closing is a wait that never ends,
 * since closing the plugin ends its code there and no `catch` runs.
 *
 * Mutations this fails by name:
 *   · the old rows removed before the new ones are drawn (`style-guide-sheet.ts`) → `refused/a redraw…`, `closed/a redraw…`;
 *   · `takeBack` not called (`style-guide.ts`) → `refused/a first draw…`;
 *   · a detached stage or example not noted as this table's → `refused/a first draw…`;
 *   · unfinished rows from a stopped run left there → `closed/…the next run`.
 */
import { readFileSync } from 'node:fs';
import { wholeFile } from './docs-shim';
import { runStyleGuide } from './src/style-guide';
import { ensureDocsParts, examplePart, headerPart, rowPart, sectionPart, specimenPart, stagePart, stripPart, textPart } from './src/docs-parts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      got: ${detail}` : ''}`); }
};

const PART = 'prism3-style-guide-part', TABLE = 'prism3-style-guide';
const read = (n: Any, key: string): string => Object.entries(n._data as Record<string, string>).find(([k]) => k.endsWith(`/${key}`))?.[1] ?? '';
const under = (n: Any): Any[] => [n, ...((n._kids ?? []) as Any[]).flatMap(under)];
/** A layer as it stands: every field written to it, its records and its children. */
const look = (n: Any): unknown => [n.id, n.type, n._own, n._data, n.explicitVariableModes, n._kids.map(look)];
const canvas = (f: File): string => JSON.stringify(f.host.pages.map(look));

/** A kind of section: the collection its one table is in, the table's rows, and what of each row is a row's own on the sheet. */
interface Kind { what: string; collection: string; type: string; rows: RegExp; page: string; count(section: Any): number }
const KINDS: Kind[] = [
  { what: 'shapes', collection: 'radius', type: 'dimension', rows: /\/radius\//, page: '↳ Semantic tokens', count: (s) => under(s).filter((n) => read(n, PART) === 'example').length },
  { what: 'bars', collection: 'space', type: 'dimension', rows: /\/space\//, page: '↳ Semantic tokens', count: (s) => under(s).filter((n) => n.type === 'INSTANCE' && /\/space\//.test(n._own.name)).length },
  { what: 'a strip', collection: 'core', type: 'color', rows: /\/palette\/primary\//, page: '↳ Primitive tokens', count: (s) => under(s).filter((n) => /^Show /.test(n._own.name) && n._own.visible !== false).length },
  { what: 'samples', collection: 'core', type: 'fontWeight', rows: /\/font\/weight\//, page: '↳ Primitive tokens', count: (s) => under(s).filter((n) => n.type === 'INSTANCE' && /\/weight\//.test(n._own.name)).length },
];
/** A file of one brand with one table of `rows` rows. */
type File = { host: Any; page: Any; kind: Kind; run(o?: { wait?: () => Promise<void> }): Promise<Any> };
const file = async (kind: Kind, rows: number): Promise<File> => {
  const host: Any = wholeFile((x) => JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/harbor/${x}`, import.meta.url), 'utf8')));
  let left = rows;
  const other = (v: Any): boolean => v.variableCollectionId.endsWith(`:${kind.collection}`) && !/\/core\/dimension\//.test(v.name);
  host.vars.splice(0, host.vars.length, ...host.vars.filter((v: Any) => (kind.rows.test(v.name) ? left-- > 0 : !other(v))));
  const parts = host.page('↳ File Components');
  for (const p of ['↳ Primitive tokens', '↳ Semantic tokens']) host.page(p);
  const page = host.pages.find((p: Any) => p._own.name === kind.page);
  host.current = page;
  // The parts are there before the run, so what is refused is the sheet's.
  const run = (o: { wait?: () => Promise<void> } = {}): Promise<Any> => runStyleGuide(host.api, null, { types: [kind.type], collections: [kind.collection] } as Any, { yieldTo: o.wait ?? (async () => undefined), parts: (want: Any) => ensureDocsParts(host.api, parts, want) } as Any);
  await ensureDocsParts(host.api, parts, [headerPart, sectionPart, textPart, rowPart, specimenPart, stripPart, stagePart, examplePart]);
  return { host, page, kind, run };
};
const guides = (f: File): Any[] => under(f.page).filter((n) => read(n, TABLE));
const rowsOf = (g: Any, part = 'table'): Any[] => (g._kids as Any[]).filter((c) => read(c, PART) === part);
/** The card before the semantic sheets (#3928), with every text it has where the file has no colors. */
const isCard = (n: Any): boolean => read(n, 'prism3-style-guide-card').endsWith(`|${n.id}`) && n._kids.length === 3;
/** One section with one whole block of `rows`, its heading, nothing unfinished, and nothing loose on the page: a card on the semantic one, and one. */
const whole = (f: File, rows: number): boolean => {
  const [g, ...more] = guides(f);
  return !!g && !more.length && rowsOf(g).length === 1 && !rowsOf(g, 'filling').length && rowsOf(rowsOf(g)[0], 'header').length === 1 && f.kind.count(g) === rows
    && f.page._kids.every((n: Any) => n.type === 'FRAME' && (isCard(n) || under(n).includes(g))) && f.page._kids.filter(isCard).length === (f.kind.page === '↳ Semantic tokens' ? 1 : 0);
};
/** A token renamed, so a redraw has something to write. */
const change = (f: File): void => { const v = f.host.vars.find((x: Any) => f.kind.rows.test(x.name)); v.name = v.name.replace(/[^/]+$/, '77'); };
const changed = (f: File): boolean => guides(f).flatMap((g) => rowsOf(g)).flatMap(under).some((n) => /^77\b/.test(String(n._own.characters ?? '')));
/** Refuse the `at`th write from now, once. */
const refuseAt = (f: File, at: number): { count(): number; stop(): void } => {
  let n = 0, w = f.host.writes;
  Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
  return { count: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
};
const loose = (f: File): Any[] => f.host.pages.flatMap((p: Any) => p._kids).filter((n: Any) => n.type !== 'COMPONENT_SET' && !isCard(n) && !under(n).some((x) => read(x, TABLE)) && n.type !== 'COMPONENT');

const main = async (): Promise<void> => {
  const ROWS = 3;
  console.log('\na write Figma refuses');
  for (const kind of KINDS) for (const redraw of [true, false]) {
    const name = `${redraw ? 'a redraw' : 'a first draw'} of ${kind.what}`;
    const start = async (): Promise<File> => { const f = await file(kind, ROWS); if (redraw) { await f.run(); change(f); } return f; };
    const all = await start(), counted = refuseAt(all, -1);
    await all.run();
    const writes = counted.count();
    counted.stop();
    ok(whole(all, ROWS), `refused/${name}, control: with nothing refused, one whole table`);
    const left: number[] = [], unnamed: number[] = [], next: number[] = [];
    let refused = 0;
    for (let at = 1; at <= writes; at++) {
      const f = await start(), before = canvas(f), r = refuseAt(f, at);
      const out = await f.run().catch(() => null);
      r.stop();
      const bad = !out || out.tables[0]?.status === 'failed';
      if (bad) {
        refused++;
        // Once the new rows are the table, a refused record leaves that whole table in place of the old one.
        const swapped = changed(f);
        if (redraw ? (swapped ? !whole(f, ROWS) : canvas(f) !== before) : loose(f).length) left.push(at);
      } else if (!out.misses.length && !out.unbound && !whole(f, ROWS)) unnamed.push(at);
      await f.run();
      if (!whole(f, ROWS)) next.push(at);
    }
    ok(refused > writes / 3 && !left.length, `refused/${name}: at any of ${writes} writes, ${redraw ? 'the guide keeps its table and nothing extra' : 'nothing loose is left on the page'}`, `${refused} refused; not at: ${left.slice(0, 6).join(', ') || 'none'}`);
    ok(!unnamed.length, `refused/${name}: a run that says it drew the table did`, `not at: ${unnamed.slice(0, 6).join(', ') || 'none'}`);
    ok(!next.length, `refused/${name}: the next run leaves one whole table`, `not at: ${next.slice(0, 6).join(', ') || 'none'}`);
  }

  console.log('\nthe plugin closed partway');
  /** Run until the `at`th wait, for Figma or for a font, and end there. Gives the number of waits when it gets to the end. */
  const closeAt = async (f: File, at: number, then?: () => void): Promise<number | null> => {
    let n = 0, closed!: (v: null) => void;
    const over = new Promise<null>((r) => { closed = r; });
    const wait = (): Promise<void> => { if (++n !== at) return Promise.resolve(); then?.(); closed(null); return new Promise(() => undefined); };
    return Promise.race([over, f.run({ wait }).then(() => n)]);
  };
  for (const kind of KINDS) for (const redraw of [true, false]) {
    const name = `${redraw ? 'a redraw' : 'a first draw'} of ${kind.what}`, LONG = kind.what === 'samples' ? 5 : 10;
    const start = async (): Promise<File> => { const f = await file(kind, LONG); if (redraw) { await f.run(); change(f); } return f; };
    const waits = (await closeAt(await start(), -1))!;
    const none: number[] = [], next: number[] = [];
    for (let at = 1; at <= waits; at++) {
      const f = await start();
      await closeAt(f, at);
      const g = guides(f)[0];
      if (redraw && !(g && rowsOf(g).length === 1 && kind.count(rowsOf(g)[0]) === LONG)) none.push(at);
      await f.run();
      if (!whole(f, LONG)) next.push(at);
    }
    if (redraw) ok(waits > 0 && !none.length, `closed/${name}: at any of ${waits} waits the guide holds a whole table`, `not at: ${none.join(', ') || 'none'}`);
    ok(waits > 0 && !next.length, `closed/${name}: closed at any of ${waits} waits, the next run leaves one whole table and nothing unfinished`, `not at: ${next.join(', ') || 'none'}`);
  }

  console.log('\na layer put in meanwhile');
  {
    const f = await file(KINDS[1], 10);
    await f.run();
    change(f);
    const note = f.host.node('FRAME');
    note.name = 'A note';
    let r: Any = null, done = false;
    await f.run({ wait: async () => { const g = guides(f)[0], n = g ? rowsOf(g, 'filling')[0] : null; if (done || !n) return; done = true; n.appendChild(note); r = refuseAt(f, 1); } });
    r.stop();
    ok(done && !note.removed && under(f.page).includes(note), 'typed/a layer someone put in the new rows stays when Figma refuses them');
  }

  if (failed) { console.error(`\n${failed} refused style guide check(s) failed`); process.exit(1); }
  console.log(`\nrefused style guides: all checks pass — ${executed} assertions executed`);
};
void main();
