/**
 * A style guide table is replaced only once the new one is whole (#5940).
 *
 *   npx tsx apps/plugin/test-style-guide-refused.ts
 *
 *   refused/…   a redraw refused at any write leaves the page as it was, and a first draw leaves no loose layer; the run
 *               names the table, and the next run draws one whole table.
 *   closed/…    the plugin closed at any wait: the guide holds a whole table, and the next run leaves one table and nothing
 *               unfinished.
 *   typed/…     a title someone types while the rows are drawn, in the old rows or the new, is kept.
 *
 * INDEPENDENCE (docs/34): the file is `docs-shim.ts`'s, which imports nothing of the plugin and refuses what Figma refuses.
 * Each page is read here, every field and record of every layer, never through the plugin's own fingerprint. A write is
 * refused by counting the host's own writes, so no list of places to refuse can miss one. Closing is a wait that never ends,
 * since closing the plugin ends its code there and no `catch` runs.
 *
 * Mutations this fails by name, each in `src/style-guide.ts`:
 *   · the old rows removed before the new ones are drawn → `refused/a redraw…`, `closed/a redraw…`;
 *   · `takeBack` not called → `refused/a redraw…`;
 *   · unfinished rows from a stopped run left there → `closed/…the next run`;
 *   · `typedIn` finding nothing → `typed/in the new rows…`;
 *   · the old rows' titles not read again at the swap → `typed/in the old rows…`.
 */
import { readFileSync } from 'node:fs';
import { brandFile } from './docs-shim';
import { runStyleGuide } from './src/style-guide';
import { ensureStyleGuideCells } from './src/style-guide-cells';
import { ensureFileComponents } from './src/file-components';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      got: ${detail}` : ''}`); }
};

const PART = 'prism3-style-guide-part', NAME = 'prism3-style-guide-name', TABLE = 'prism3-style-guide';
const read = (n: Any, key: string): string => Object.entries(n._data as Record<string, string>).find(([k]) => k.endsWith(`/${key}`))?.[1] ?? '';
const under = (n: Any): Any[] => [n, ...((n._kids ?? []) as Any[]).flatMap(under)];
/** A layer as it stands: every field written to it, its records and its children. */
const look = (n: Any): unknown => [n.id, n.type, n._own, n._data, n.explicitVariableModes, n._kids.map(look)];
const canvas = (f: File): string => JSON.stringify(f.host.pages.map(look));

/** A file of one brand's corner radii, `rows` of them: one guide, on the primitives page. */
type File = { host: Any; page: Any; run(o?: { wait?: () => Promise<void> }): Promise<Any> };
const file = async (rows: number): Promise<File> => {
  const host: Any = brandFile((x) => JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/harbor/${x}`, import.meta.url), 'utf8')));
  let left = rows;
  host.vars.splice(0, host.vars.length, ...host.vars.filter((v: Any) => v.variableCollectionId.endsWith(':radius') && left-- > 0));
  const parts = host.page('↳ File Components'), page = host.page('↳ Primitive tokens');
  await ensureFileComponents(host.api, parts);
  await ensureStyleGuideCells(host.api, parts);
  host.current = page;
  const run = (o: { wait?: () => Promise<void> } = {}): Promise<Any> => runStyleGuide(host.api, null, { types: ['dimension'], titleCell: true } as Any, { yieldTo: o.wait ?? (async () => undefined) } as Any);
  return { host, page, run };
};
const guides = (f: File): Any[] => under(f.page).filter((n) => read(n, TABLE));
const rowsOf = (g: Any, part = 'table'): Any[] => (g._kids as Any[]).filter((c) => read(c, PART) === part);
const titles = (grid: Any): Any[] => under(grid).filter((n) => read(n, NAME) && read(n, NAME) !== '#header').map((c) => under(c).find((n) => n.type === 'TEXT'));
/** One guide with its header and one whole table of `rows`, nothing unfinished, and nothing loose on the page. */
const whole = (f: File, rows: number): boolean => {
  const [g, ...more] = guides(f);
  return !!g && !more.length && rowsOf(g).length === 1 && !rowsOf(g, 'filling').length && rowsOf(g, 'header').length === 1 && titles(rowsOf(g)[0]).length === rows
    && f.page._kids.every((n: Any) => n.type === 'FRAME' && under(n).includes(g));
};
/** A token renamed and its value changed, so a redraw has something to write everywhere. */
const change = (f: File): void => { const v = f.host.vars[0]; v.name = v.name.replace(/[^/]+$/, 'soft'); v.description = 'Changed'; };
/** Refuse the `at`th write from now, once. */
const refuseAt = (f: File, at: number): { count(): number; stop(): void } => {
  let n = 0, w = f.host.writes;
  Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
  return { count: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
};
const loose = (f: File): Any[] => f.host.pages.flatMap((p: Any) => p._kids).filter((n: Any) => n.type !== 'COMPONENT_SET' && !under(n).some((x) => read(x, TABLE)) && n.type !== 'COMPONENT');

const main = async (): Promise<void> => {
  const ROWS = 3;
  console.log('\na write Figma refuses');
  for (const redraw of [true, false]) {
    const name = redraw ? 'a redraw' : 'a first draw';
    const start = async (): Promise<File> => { const f = await file(ROWS); if (redraw) { await f.run(); change(f); } return f; };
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
        const swapped = guides(f).flatMap((g) => rowsOf(g)).flatMap(titles).some((t) => t.characters === 'Radius Soft');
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
  const LONG = 10;
  /** Run until the `at`th wait, for Figma or for a font, and end there. Gives the number of waits when it gets to the end. */
  const closeAt = async (f: File, at: number, then?: () => void): Promise<number | null> => {
    let n = 0, closed!: (v: null) => void;
    const over = new Promise<null>((r) => { closed = r; });
    const wait = (): Promise<void> => { if (++n !== at) return Promise.resolve(); then?.(); closed(null); return new Promise(() => undefined); };
    return Promise.race([over, f.run({ wait }).then(() => n)]);
  };
  for (const redraw of [true, false]) {
    const name = redraw ? 'a redraw' : 'a first draw';
    const start = async (): Promise<File> => { const f = await file(LONG); if (redraw) { await f.run(); change(f); } return f; };
    const waits = (await closeAt(await start(), -1))!;
    const none: number[] = [], next: number[] = [];
    for (let at = 1; at <= waits; at++) {
      const f = await start();
      await closeAt(f, at);
      const g = guides(f)[0];
      if (redraw && !(g && rowsOf(g).length === 1 && titles(rowsOf(g)[0]).length === LONG)) none.push(at);
      await f.run();
      if (!whole(f, LONG)) next.push(at);
    }
    if (redraw) ok(waits > 2 && !none.length, `closed/${name}: at any of ${waits} waits the guide holds a whole table`, `not at: ${none.join(', ') || 'none'}`);
    ok(waits > 2 && !next.length, `closed/${name}: closed at any of ${waits} waits, the next run leaves one whole table and nothing unfinished`, `not at: ${next.join(', ') || 'none'}`);
  }

  console.log('\na title typed meanwhile');
  const drawn = async (): Promise<File> => { const f = await file(LONG); await f.run(); change(f); return f; };
  /** The wait with part of the new rows in: after the first of them, before the last. */
  const partway = async (f: File, then: () => void, close: boolean): Promise<void> => {
    let done = false;
    const mid = (): boolean => { const g = guides(f)[0], n = g ? rowsOf(g, 'filling')[0] ?? null : null; return !done && !!n && titles(n).length > 0; };
    if (!close) { await f.run({ wait: async () => { if (mid()) { done = true; then(); } } }); return; }
    let closed!: () => void;
    const over = new Promise<void>((r) => { closed = r; });
    await Promise.race([over, f.run({ wait: () => { if (!mid()) return Promise.resolve(); done = true; then(); closed(); return new Promise(() => undefined); } })]);
  };
  const words = (f: File): string[] => titles(rowsOf(guides(f)[0])[0]).map((t) => t.characters);
  const type = (f: File, part: string, i: number, text: string) => () => { titles(rowsOf(guides(f)[0], part)[0])[i]._own.characters = text; };
  {
    const f = await drawn();
    await partway(f, type(f, 'table', 2, 'Cards'), false);
    ok(whole(f, LONG) && words(f)[2] === 'Cards', 'typed/in the old rows while the new ones are drawn: kept', words(f).join(', '));
    await f.run();
    ok(words(f)[2] === 'Cards', 'typed/and it stays on the run after', words(f)[2]);
  }
  {
    const f = await drawn();
    await partway(f, () => { type(f, 'table', 2, 'Cards')(); type(f, 'filling', 1, 'Chips')(); }, true);
    await f.run();
    ok(whole(f, LONG) && words(f)[2] === 'Cards' && words(f)[1] === 'Chips', 'typed/in the new rows, or the old, of a run that was closed: both kept by the next', words(f).join(', '));
  }
  {
    const f = await drawn();
    let r: Any = null;
    await partway(f, () => { type(f, 'filling', 1, 'Chips')(); r = refuseAt(f, 1); }, false);
    r.stop();
    await f.run();
    ok(whole(f, LONG) && words(f)[1] === 'Chips', 'typed/in the new rows of a run Figma then refuses: kept by the next', words(f).join(', '));
  }
  {
    const f = await drawn();
    const note = f.host.node('FRAME');
    note.name = 'A note';
    let r: Any = null;
    await partway(f, () => { rowsOf(guides(f)[0], 'filling')[0].appendChild(note); r = refuseAt(f, 1); }, false);
    r.stop();
    ok(!note.removed && under(f.page).includes(note), 'typed/a layer someone put in the new rows stays when Figma refuses them');
  }

  if (failed) { console.error(`\n${failed} refused style guide check(s) failed`); process.exit(1); }
  console.log(`\nrefused style guides: all checks pass — ${executed} assertions executed`);
};
void main();
