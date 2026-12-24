/**
 * Whether this browser is keeping the brand (#6055, #6060), in Node: two savers over one store, as two tabs are.
 *
 *   npx tsx apps/studio/test-saving.ts
 *
 * `src/saving.ts` is the web entry's one way to the browser's storage. EXPECTED is typed here: which text the store holds
 * after each step, and the state each tab reads. Mutations that fail here BY NAME: `save` writing whatever another tab
 * stored (`others()` false) → `#6055 an edit in the older tab …`; `persistInput` returning true whatever failed →
 * `#6060 a full store …`; `restoreSession` reading an unknown version as absence → `#6060 another version …`.
 */
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { BRAND_KEY, ORIGIN_KEY, REMOVED_KEY, type LocalStore, type Removed } from './src/persist-local';
import { createSaver, readSaved, savedFile } from './src/saving';
import { provenanceOf } from './src/provenance';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
/** A store on a Map. `full`: the keys whose writes throw, as a browser with no space left does. */
const mapStore = (full: Set<string> = new Set()): LocalStore & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, removeItem: (k) => { map.delete(k); },
    setItem: (k, v) => { if (full.has(k)) throw new Error('QuotaExceededError'); map.set(k, v); } };
};
const brand = (name: string): BrandInput => ({ ...structuredClone((exampleBrands as Record<string, BrandInput>).harbor!), name });
const loaded = brand('Loaded');
const prov = provenanceOf({ kind: 'example', id: 'harbor' }, loaded);
const nameIn = (s: LocalStore): string | undefined => JSON.parse(s.getItem(BRAND_KEY) ?? '{}').input?.name;

console.log('#6055 two tabs');
{
  const store = mapStore();
  createSaver(store, () => {}).save(loaded, prov);
  let toldA = 0, toldB = 0;
  const a = createSaver(store, () => { toldA++; }), b = createSaver(store, () => { toldB++; });
  b.save(brand('B edits'), prov);
  ok(nameIn(store) === 'B edits' && b.state() === 'on', '#6055 the newer tab saves');
  a.save(brand('A edit'), prov);
  ok(nameIn(store) === 'B edits' && a.state() === 'other-tab' && toldA === 1, `#6055 an edit in the older tab does not replace the newer one's work, and it is told once (stored ${nameIn(store)}, ${a.state()}, ${toldA})`);
  a.save(brand('A edit 2'), prov);
  ok(nameIn(store) === 'B edits' && toldA === 1, '#6055 the older tab goes on not saving until someone chooses');
  const other = a.takeOther();
  ok(other.kind === 'brand' && other.input.name === 'B edits' && other.origin.kind === 'example' && other.baseline.name === 'Loaded' && a.state() === 'on',
    '#6055 opening the newer brand gives it with its origin and baseline, and this tab saves after it');
  a.save(brand('A after'), prov); b.heard();
  ok(nameIn(store) === 'A after' && b.state() === 'other-tab' && toldB === 1, '#6055 the other tab then hears of it');
  b.keepMine(brand('B kept'), prov); a.heard();
  ok(nameIn(store) === 'B kept' && b.state() === 'on' && a.state() === 'other-tab', '#6055 keeping this one writes it, and the other tab hears of it');
  // The store comes back to what this tab holds: nothing was at odds after all, and the save it held back is made.
  const back = mapStore();
  const c = createSaver(back, () => {}); c.save(loaded, prov);
  const mine = back.getItem(BRAND_KEY)!;
  back.setItem(BRAND_KEY, JSON.stringify({ v: 3, input: brand('D') })); c.save(brand('C edit'), prov);
  back.setItem(BRAND_KEY, mine); c.heard();
  ok(c.state() === 'on' && nameIn(back) === 'C edit', `#6055 a save held back is made once the store holds this tab's brand again (${c.state()}, ${nameIn(back)})`);
  const same = createSaver(store, () => {}); store.setItem(BRAND_KEY, JSON.stringify({ v: 3, input: brand('Same') })); same.save(brand('Same'), prov);
  ok(same.state() === 'on', '#6055 two tabs holding the same brand are not at odds');
  // Clear saved brand, on a notice left open in an older tab. MUTATION: `clear` without `others()` → this arm, by name.
  const older = createSaver(store, () => {});
  store.setItem(BRAND_KEY, JSON.stringify({ v: 3, input: brand('Newer') })); older.clear(); older.save(brand('Older'), prov);
  ok(nameIn(store) === 'Newer' && older.state() === 'other-tab', `#6055 Clear in an older tab leaves the brand a newer tab saved, and its next save asks (stored ${nameIn(store)}, ${older.state()})`);
  older.keepMine(brand('Mine'), prov); older.clear();
  ok(store.getItem(BRAND_KEY) === null && store.getItem(ORIGIN_KEY) === null, '#6055 Clear removes the brand this tab holds');
  store.map.clear(); same.save(brand('After clear'), prov);
  ok(same.state() === 'on' && nameIn(store) === 'After clear', '#6055 a cleared store holds nothing to replace');
}

console.log('#4472 the brand a removal took, in two tabs');
{
  // Each tab removes a brand, so each has its own copy to offer back; the store has one place for it. Mutations, by name:
  // `keepUndo` writing whatever another tab saved → `… is left alone …`; `write` without `putUndo` → `… is stored once …`;
  // `putUndo` removing any entry → `… ends, and the newer tab's copy stays …`.
  const store = mapStore();
  createSaver(store, () => {}).save(loaded, prov);
  const removal = (name: string, after: BrandInput): Removed => ({ input: brand(`Before ${name}`), provenance: prov, lastGood: loaded, after, name, by: 'remove' });
  const keptName = (): string | undefined => JSON.parse(store.getItem(REMOVED_KEY) ?? '{}').name;
  const a = createSaver(store, () => {}), b = createSaver(store, () => {});
  b.save(brand('B now'), prov); b.keepUndo(removal('B gone', brand('B now')));
  ok(keptName() === 'B gone' && createSaver(store, () => {}).takeUndo()?.input.name === 'Before B gone', '#4472 a removal is kept, and a tab opened later offers it back');
  a.save(brand('A now'), prov); a.keepUndo(removal('A gone', brand('A now')));
  ok(keptName() === 'B gone' && nameIn(store) === 'B now', `#4472 the newer tab's copy is left alone by a removal in a tab that isn't saving (stored ${keptName()})`);
  a.keepMine(brand('A now'), prov);
  ok(keptName() === 'A gone' && nameIn(store) === 'A now', `#4472 that tab's own copy is stored once its brand is (stored ${keptName()})`);
  b.keepUndo(null);
  ok(keptName() === 'A gone', '#4472 an offer that ends in the older tab leaves the copy beside the newer brand');
  // Opening the newer brand puts this tab's own work on offer in place of its removal, and the newer tab's copy stays.
  b.takeOther(); b.keepUndo(null);
  ok(keptName() === 'A gone' && b.state() === 'on', `#4472 this tab's offer ends, and the newer tab's copy stays with the brand it opened (stored ${keptName()})`);
  a.keepUndo(null);
  ok(store.getItem(REMOVED_KEY) === null, '#4472 the tab whose copy it is takes it away when the offer ends');
}

console.log('#6060 storage that fails');
{
  const none = createSaver(null, () => {});
  ok(none.state() === 'on' && readSaved(null).kind === 'none', '#6060 with site data blocked there is no saved brand, and nothing is said before a brand is chosen');
  none.save(loaded, prov);
  ok(none.state() === 'off', '#6060 with site data blocked, a save is not kept, and says so');
  for (const key of [BRAND_KEY, ORIGIN_KEY]) {
    const full = new Set([key]);
    const store = mapStore(full);
    const s = createSaver(store, () => {});
    s.save(loaded, prov);
    ok(s.state() === 'off', `#6060 a full store, with no room for ${key}, says the save was not kept (${s.state()})`);
    full.clear(); s.save(loaded, prov);
    ok(s.state() === 'on' && readSaved(store).kind === 'brand', `#6060 once ${key} fits, saving is on again`);
  }
  const throws: LocalStore = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
  const t = createSaver(throws, () => {}); t.save(loaded, prov); t.heard(); t.clear();
  ok(t.state() === 'off' && readSaved(throws).kind === 'none', '#6060 a store whose every call throws never throws here');
}

console.log('#6060 a saved entry this build cannot read');
{
  const store = mapStore();
  for (const [name, text] of [['another version', '{"v":1,"input":{"name":"Old"}}'], ['a damaged entry', '{"v":3,"inp']] as const) {
    store.setItem(BRAND_KEY, text);
    const s = readSaved(store);
    ok(s.kind === 'unreadable' && s.text === text, `#6060 ${name} comes back as its own text, never as a first visit (${s.kind})`);
    ok(s.kind === 'unreadable' && savedFile(s)[0] === 'saved-brand.json' && savedFile(s)[1] === text, `#6060 ${name} downloads as its own text`);
  }
}

console.log(`\n${executed - failed}/${executed} saving assertions passed.`);
if (failed) process.exit(1);
