/**
 * Work not in the file yet, kept on this computer (Q5976.4.5), in Node.
 *
 *   npx tsx apps/plugin/test-kept-edits.ts
 *
 * First `src/kept-edits.ts` over a Map, one `createKeptEdits` per opening, then the real `main.ts`, launched twice over one
 * `clientStorage`, as Figma's is. EXPECTED is typed here: which work each opening reads back, and what the file holds.
 * Mutations that fail here BY NAME: every session writing under one key → `windows/…`; `keep` deleting an entry whose `at`
 * moved → `windows/answered late`; an unsure entry deleted by an answer → `answer/another file`; `sure` always true →
 * `kept/duplicate`; the age check dropped → `kept/age`; an entry over the limit written anyway → `kept/size`; `ok` always
 * true → `kept/refused`; `fileId(true)` in `main.ts` → `main/file untouched`; the `keep-edits` case dropped → `main/offered`; Remap's
 * unapplied matches (#5563) kept under the theme edits' keys, or by a release → `main/remap`.
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { createKeptEdits, KEEP_BYTES, type KeptStore } from './src/kept-edits';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const DAY = 86_400_000;
type Store = KeptStore & { map: Map<string, unknown>; full: boolean; fails: number };
const mapStore = (): Store => {
  const s: Store = { map: new Map(), full: false, fails: 0,
    getAsync: async (k) => { if (s.fails > 0) { s.fails--; throw new Error('refused'); } return structuredClone(s.map.get(k)); },
    setAsync: async (k, v) => { if (s.full) throw new Error('quota'); s.map.set(k, structuredClone(v)); },
    deleteAsync: async (k) => { s.map.delete(k); }, keysAsync: async () => [...s.map.keys()] };
  return s;
};
let n = 0;
/** An opening of the plugin in a file: its name and its id (null: Prism3 has written nothing to it), at a time. */
const open = (store: Store, name: string, id: string | null, now = 1000) => {
  const f = { name, id, now }, me = `s${++n}.`;
  const k = createKeptEdits(store, { id: () => f.id, name: () => f.name, now: () => f.now }, me);
  /** Keep `what`, made at `at`; none: nothing unsaved. */
  const keep = (what: string | null, at = f.now, gone: string[] = [], more: object = {}) => k.keep(what === null ? {} : { [me]: { v: 1, at, file: f.name, brand: { input: { id: what } }, ...more } }, gone);
  return { f, k, me, keep };
};
type Read = { key: string; sure: boolean; brand?: { input: { id: string } }; start?: { paste?: string; review?: unknown } };
const reads = async (o: ReturnType<typeof open>): Promise<Read[]> => (await o.k.read()).sets as unknown as Read[];
/** What an opening is offered: each work's name, with `?` when it may be another file's. */
const seen = async (store: Store, name: string, id: string | null, now = 2000): Promise<string> => (await reads(open(store, name, id, now))).map((s) => `${s.brand?.input.id}${s.sure ? '' : '?'}`).join(' ');

console.log('one opening after another');
{
  const s = mapStore();
  await open(s, 'Shop', 'f1').keep('A');
  ok(await seen(s, 'Shop', 'f1') === 'A', 'kept/reopen: the file opened again is offered its own work');
  ok(await seen(s, 'Blog', 'f2') === '' && await seen(s, 'Shop', 'f2') === '', 'kept/other file: another file is offered none of it, even one of the same name');
  ok(await seen(s, 'Shop (Copy)', 'f1') === 'A?', 'kept/duplicate: a duplicate, which carries the same id, reads it as made elsewhere');
  const again = open(s, 'Shop', 'f1');
  await reads(again); await again.keep(null);
  ok(await seen(s, 'Shop', 'f1') === 'A', 'kept/no edits: opening the file and changing nothing leaves it');
  await again.keep('B', 1500); await again.keep(null);
  ok(await seen(s, 'Shop', 'f1') === 'A', 'kept/own cleared: a session\'s own work goes when there is none, and no other');
}
console.log('two windows at once');
{
  const s = mapStore(), one = open(s, 'Shop', 'f1', 1000), two = open(s, 'Shop', 'f1', 1001);
  await reads(one); await reads(two);
  await one.keep('A'); await two.keep('B');
  ok(await seen(s, 'Shop', 'f1') === 'B A', 'windows/one file: both windows\' work is kept');
  await two.keep(null);
  ok(await seen(s, 'Shop', 'f1') === 'A', 'windows/an empty keep: a window with nothing to keep leaves the other\'s');
  const u = mapStore(), a = open(u, 'Untitled', null, 1000), b = open(u, 'Untitled', null, 1001);
  await reads(a); await reads(b);
  await a.keep('first'); await b.keep('second');
  ok(await seen(u, 'Untitled', null) === 'second? first?', 'windows/two files of one name: both are kept, and neither is sure');
  // A window still open saves on after another was offered its work. The answer is about what was offered, not what came since.
  const c = mapStore(), live = open(c, 'Shop', 'f1', 1000), late = open(c, 'Shop', 'f1', 1500);
  await live.keep('old'); const key = (await reads(late))[0]!.key;
  await live.keep('new', 1600); await late.keep(null, 0, [key]);
  ok(await seen(c, 'Shop', 'f1') === 'new', 'windows/answered late: work saved since the offer stays');
}
console.log('an offer answered');
{
  const s = mapStore();
  await open(s, 'Shop', 'f1').keep('A');
  const o = open(s, 'Shop', 'f1', 1500), key = (await reads(o))[0]!.key;
  await o.keep(null, 0, [key]);
  const gone = await seen(s, 'Shop', 'f1');
  await o.keep(null, 0, []);
  ok(gone === '' && await seen(s, 'Shop', 'f1') === 'A', `answer/undone: an answered offer goes, and comes back when the answer is taken back (${gone})`);
  const copy = open(s, 'Shop (Copy)', 'f1', 1500), k2 = (await reads(copy))[0]!.key;
  await copy.keep(null, 0, [k2]);
  ok(await seen(s, 'Shop (Copy)', 'f1') === '' && await seen(s, 'Shop', 'f1') === 'A', 'answer/another file: answered in a duplicate, it is not offered there again, and the first file still has it');
  const u = mapStore();
  await open(u, 'Untitled', null).keep('A');
  const w = open(u, 'Untitled', null, 1500), k3 = (await reads(w))[0]!.key;
  await w.keep(null, 0, [k3]);
  const noId = await seen(u, 'Untitled', null);
  w.f.id = 'f9'; await w.keep(null, 0, [k3]);
  ok(noId === 'A?' && await seen(u, 'Untitled', 'f9') === '' && await seen(u, 'Untitled', null) === 'A?', 'answer/one name: written into a file that has an id now, it is finished with there, and kept for the other of its name');
  s.full = true;
  const f = open(s, 'Shop', 'f1', 1500), k4 = (await reads(f))[0]!.key;
  const said = await f.keep('B', 1500, [k4]); s.full = false;
  const big = await f.keep('x'.repeat(KEEP_BYTES), 1500, [k4]);
  ok(said === 'none' && big === 'none' && await seen(s, 'Shop', 'f1') === 'A', 'answer/not safe yet: an offer is not let go while the work that holds it can\'t be kept');
}
console.log('limits, and a storage that refuses');
{
  const s = mapStore();
  await open(s, 'Old', 'f1').keep('A');
  ok(await seen(s, 'Old', 'f1', 1000 + 30 * DAY - 1) === 'A', 'kept/age: work is offered up to 30 days after its last edit');
  s.map.set('prism3:kept-edits:later', { v: 2, at: 1000 + 20 * DAY, file: 'Old', id: 'f1', shape: 'newer' });
  await reads(open(s, 'Else', 'f2', 1000 + 30 * DAY));
  ok(s.map.size === 1 && s.map.has('prism3:kept-edits:later'), 'kept/age: from 30 days on it is gone, whichever file is opened, and one in another form keeps its own days');
}
{
  const s = mapStore(), review = { report: 'x'.repeat(KEEP_BYTES * 0.6) };
  await open(s, 'Big', 'f1').keep('A', 1000, [], { start: { review } });
  const o = open(s, 'Big', 'f1', 1500); await reads(o);
  const two = await o.keep('B', 1500, [], { start: { review } });
  ok(two === 'all' && (await reads(open(s, 'Big', 'f1'))).every((x) => !!x.start?.review), 'kept/size: a new review leaves an older one its scan');
  const some = await o.keep('B', 1500, [], { start: { paste: '---', review: { report: 'x'.repeat(KEEP_BYTES) } } });
  const back = (await reads(open(s, 'Big', 'f1')))[0]!;
  ok(some === 'no-review' && back.start?.paste === '---' && !back.start.review && !!back.brand, `kept/size: over the limit the review's scan is left out, the rest is kept, and it says so (${some})`);
  const none = await o.keep('x'.repeat(KEEP_BYTES));
  ok(none === 'none' && !JSON.stringify([...s.map]).includes('"id":"xxxx'), `kept/size: a brand over the limit is not kept, and it says so (${none})`);
}
{
  const s = mapStore(), o = open(s, 'Full', 'f1');
  s.full = true; const none = await o.keep('A'); s.full = false; const all = await o.keep('A');
  ok(none === 'none' && all === 'all', `kept/full: a refused write reads as not kept, and the next one that works as kept (${none}, ${all})`);
  s.fails = 1;
  ok(await seen(s, 'Full', 'f1') === 'A', 'kept/refused: a read that fails once is tried again');
  s.fails = 2;
  const bad = open(s, 'Full', 'f1', 1500), got = await bad.k.read();
  await bad.keep(null); await bad.keep('B', 1500);
  ok(!got.ok && got.sets.length === 0 && await seen(s, 'Full', 'f1') === 'B A', 'kept/refused: work that can\'t be read says so, and nothing this session keeps touches it');
}
{
  const s = mapStore(), o = open(s, 'Fast', 'f1');
  await Promise.all(['1', '2', '3'].map((x) => o.keep(x)));
  ok(await seen(s, 'Fast', 'f1') === '3', 'kept/order: of several at once, the newest is what stays');
}

console.log('the real main thread');
{
  const store = new Map<string, unknown>();
  const HERE = dirname(fileURLToPath(import.meta.url));
  const MAIN = pathToFileURL(resolve(HERE, 'src/main.ts')).href;
  const g = globalThis as Record<string, unknown>;
  g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
  g.setTimeout = ((fn: () => void, ms?: number) => { if (!ms) setImmediate(fn); return 1; }) as unknown as typeof setTimeout;
  const settle = async (): Promise<void> => { for (let i = 0; i < 40; i++) await new Promise<void>((r) => setImmediate(r)); };
  let launches = 0;
  const launch = async (name: string, writes: string[]) => {
    const posted: Array<Record<string, unknown>> = [];
    const empty = async (): Promise<unknown[]> => [];
    const host = {
      showUI: () => undefined,
      ui: { postMessage: (m: Record<string, unknown>) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
      clientStorage: { getAsync: async (k: string) => store.get(k), setAsync: async (k: string, v: unknown) => { store.set(k, structuredClone(v)); }, deleteAsync: async (k: string) => { store.delete(k); }, keysAsync: async () => [...store.keys()] },
      on: () => undefined, notify: () => ({ cancel: () => undefined }),
      root: { name, type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], getSharedPluginData: () => '', getSharedPluginDataKeys: () => [], getPluginData: () => '',
        setSharedPluginData: (_: string, k: string) => { writes.push(k); }, setPluginData: (k: string) => { writes.push(k); } },
      currentPage: { name: 'Page 1', children: [] },
      variables: { getLocalVariableCollectionsAsync: empty, getLocalVariablesAsync: empty },
      getLocalTextStylesAsync: empty, getLocalEffectStylesAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
      listAvailableFontsAsync: empty, loadAllPagesAsync: async () => undefined,
    };
    g.figma = host;
    await import(`${MAIN}?kept=${++launches}`);
    const send = async (m: unknown): Promise<void> => { host.ui.onmessage!(m); await settle(); };
    await send({ type: 'ui-ready' });
    return { send, got: (t: string) => posted.filter((m) => m.type === t) };
  };
  const writes: string[] = [];
  const a = await launch('Shop', writes);
  const first = a.got('kept-edits')[0] as { file: string; ok: boolean; sets: unknown[]; session: string } | undefined;
  ok(first?.file === 'Shop' && first.ok && first.sets.length === 0 && first.session.length > 8, `main/first: a first launch answers that nothing is kept (${JSON.stringify(a.got('kept-edits'))})`);
  await a.send({ type: 'keep-edits', own: { [first!.session]: { v: 1, at: Date.now(), file: 'Shop', brand: { input: { id: 'A' } } } }, gone: [] });
  ok(!writes.some((k) => /file-id|kept/.test(k)), `main/file untouched: keeping work writes nothing to the file (${writes})`);
  const b = await launch('Shop', []);
  const sets = b.got('kept-edits')[0]?.sets as Array<{ file: string; sure: boolean }> | undefined;
  ok(sets?.length === 1 && sets[0]!.file === 'Shop' && sets[0]!.sure === false, `main/offered: the next launch is handed the work (${JSON.stringify(sets)})`);
  // #5563 (R5 A): Remap's unapplied matches, under keys of their own. A release has no Remap to keep them for.
  const mine = (o: typeof b): Array<{ sets: unknown[]; session: string }> => o.got('remap-left') as unknown as Array<{ sets: unknown[]; session: string }>;
  await b.send({ type: 'remap-saved-read' });
  await b.send({ type: 'remap-keep', own: { [`${first!.session}.1`]: { v: 1, at: Date.now(), file: 'Shop', name: 'Cart' } }, gone: [] });
  ok(mine(b).length === 0 && ![...store.keys()].some((k) => k.includes('remap-left')), 'main/remap: a release reads and keeps none');
  g.PRISM3_DEV = true;
  const wrote: string[] = [];
  const c = await launch('Shop', wrote);
  await c.send({ type: 'remap-saved-read' }); await c.send({ type: 'remap-saved-read' });
  ok(mine(c).length === 1 && mine(c)[0]!.sets.length === 0, `main/remap: a first launch is told once that there are none, and the theme edits kept are not among them (${JSON.stringify(mine(c))})`);
  const session = mine(c)[0]!.session;
  await c.send({ type: 'remap-keep', own: { [`${session}.1`]: { v: 1, at: Date.now(), file: 'Shop', name: 'Cart' } }, gone: [] });
  ok(!wrote.some((k) => /file-id|remap/.test(k)), `main/remap: keeping them writes nothing to the file (${wrote})`);
  const d = await launch('Shop', []);
  await d.send({ type: 'remap-saved-read' });
  const had = mine(d)[0]?.sets as Array<{ key: string; name: string }> | undefined;
  ok(had?.length === 1 && had[0]!.name === 'Cart' && had[0]!.key === `${session}.1` && (d.got('kept-edits')[0]!.sets as unknown[]).length === 1, `main/remap: the next launch is handed them, apart from the theme edits (${JSON.stringify(had)})`);
}

console.log(`\n${executed - failed}/${executed} kept-edits assertions passed.`);
process.exit(failed ? 1 : 0);
