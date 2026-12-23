/**
 * Work not in the file yet, kept on this computer (Q5976.4.5), in Node.
 *
 *   npx tsx apps/plugin/test-kept-edits.ts
 *
 * First `src/kept-edits.ts` over a Map, one `createKeptEdits` per launch, then the real `main.ts`, launched twice over one
 * `clientStorage`, as Figma's is. EXPECTED is typed here: which sets each launch reads back, and what the file holds.
 * Mutations that fail here BY NAME: `sure` always true → `kept/duplicate`; the age filter dropped → `kept/age`; a set over
 * the limit written anyway → `kept/size`; `fileId(true)` in `main.ts` → `main/file untouched`; the `keep-edits` case
 * dropped → `main/offered`.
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
type Store = KeptStore & { map: Map<string, unknown>; full: boolean; dead: boolean };
const mapStore = (): Store => {
  const s: Store = { map: new Map(), full: false, dead: false,
    getAsync: async (k) => { if (s.dead) throw new Error('refused'); return structuredClone(s.map.get(k)); },
    setAsync: async (k, v) => { if (s.full) throw new Error('quota'); s.map.set(k, structuredClone(v)); },
    deleteAsync: async (k) => { s.map.delete(k); }, keysAsync: async () => [...s.map.keys()] };
  return s;
};
/** A launch in a file: its name, its id (null: Prism3 has written nothing to it), at a time. */
const open = (store: Store, name: string, id: string | null, now = 1000) => {
  const f = { name, id, now };
  return { f, k: createKeptEdits(store, { id: () => f.id, name: () => f.name, now: () => f.now }) };
};
const set = (file: string, at = 1000, more: object = {}) => ({ at, file, brand: { input: { id: `b${at}` } }, ...more });
const read = async (o: ReturnType<typeof open>): Promise<string> => JSON.stringify((await o.k.read()).sets.map((s) => [s.at, s.sure]));

console.log('the storage');
{
  const s = mapStore();
  await open(s, 'Shop', 'f1').k.keep([set('Shop')]);
  ok(await read(open(s, 'Shop', 'f1')) === '[[1000,true]]', 'kept/reopen: the file opened again is offered its own work');
  ok(await read(open(s, 'Blog', 'f2')) === '[]', 'kept/other file: another file is offered none of it');
  ok(await read(open(s, 'Shop (Copy)', 'f1')) === '[[1000,false]]', 'kept/duplicate: a duplicate, which carries the same id, reads it as made elsewhere');
  const again = open(s, 'Shop', 'f1');
  await again.k.read();
  await again.k.keep([]);
  ok(s.map.size === 0, `kept/cleared: with nothing unsaved, nothing stays (${[...s.map.keys()]})`);
}
{
  const s = mapStore();
  await open(s, 'Untitled', null).k.keep([set('Untitled')]);
  const b = open(s, 'Untitled', null, 2000);
  ok(await read(b) === '[[1000,false]]', 'kept/by name: a file with no id is known by its name, which another can have, so its work is not sure');
  // The file is written to, so it has an id now. Its own new work goes under the id; what was found under the name stays there.
  b.f.id = 'f9';
  await b.k.keep([set('Untitled', 2000), set('Untitled', 1000)]);
  ok(await read(open(s, 'Untitled', null)) === '[[1000,false]]' && await read(open(s, 'Untitled', 'f9')) === '[[2000,true],[1000,false]]',
    `kept/given an id: new work follows the id, and work that may be another file's stays under the name (${await read(open(s, 'Untitled', 'f9'))})`);
}
{
  const s = mapStore();
  await open(s, 'Old', 'f1').k.keep([set('Old')]);
  ok(await read(open(s, 'Old', 'f1', 1000 + 30 * DAY - 1)) === '[[1000,true]]', 'kept/age: work is offered up to 30 days after its last edit');
  await open(s, 'Else', 'f2', 1000 + 30 * DAY).k.read();
  ok(s.map.size === 0, 'kept/age: from 30 days on it is gone, whichever file is opened');
}
{
  const s = mapStore(), o = open(s, 'Big', 'f1');
  const review = { report: 'x'.repeat(KEEP_BYTES) };
  const kept = await o.k.keep([set('Big', 1000, { start: { paste: '---', review } })]);
  const back = (await open(s, 'Big', 'f1').k.read()).sets[0];
  ok(kept === 'no-review' && back?.start?.paste === '---' && !back.start.review && !!back.brand, `kept/size: over the limit the review's scan is left out, the rest is kept, and it says so (${kept})`);
  const none = await o.k.keep([set('Big', 1000, { brand: { input: 'x'.repeat(KEEP_BYTES) } })]);
  ok(none === 'none' && !JSON.stringify([...s.map]).includes('xxxx'), `kept/size: a brand over the limit is not kept, and it says so (${none})`);
}
{
  const s = mapStore(), o = open(s, 'Full', 'f1');
  s.full = true;
  const none = await o.k.keep([set('Full')]);
  s.full = false;
  const all = await o.k.keep([set('Full')]);
  ok(none === 'none' && all === 'all', `kept/full: a refused write reads as not kept, and the next one that works as kept (${none}, ${all})`);
  s.dead = true;
  ok((await open(s, 'Full', 'f1').k.read()).ok === false, 'kept/refused: storage that can\'t be read says so, rather than reading as nothing kept');
}
{
  const s = mapStore(), o = open(s, 'Fast', 'f1');
  await Promise.all([1, 2, 3].map((n) => o.k.keep([set('Fast', n)])));
  ok(await read(open(s, 'Fast', 'f1')) === '[[3,true]]', 'kept/order: of several at once, the newest is what stays');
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
  ok(JSON.stringify(a.got('kept-edits')) === '[{"type":"kept-edits","file":"Shop","sets":[]}]', `main/first: a first launch answers that nothing is kept (${JSON.stringify(a.got('kept-edits'))})`);
  await a.send({ type: 'keep-edits', sets: [set('Shop', Date.now())] });
  ok(!writes.some((k) => /file-id|kept/.test(k)), `main/file untouched: keeping work writes nothing to the file (${writes})`);
  const b = await launch('Shop', []);
  const sets = b.got('kept-edits')[0]?.sets as Array<{ file: string; sure: boolean }> | undefined;
  ok(sets?.length === 1 && sets[0]!.file === 'Shop' && sets[0]!.sure === false, `main/offered: the next launch is handed the work (${JSON.stringify(sets)})`);
}

console.log(`\n${executed - failed}/${executed} kept-edits assertions passed.`);
process.exit(failed ? 1 : 0);
