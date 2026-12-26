/**
 * "Add a color" (#5534 step 3): the Studio's writes for extra pins, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-add-a-color.ts
 *
 * Five arms, each a named claim that fails under a mutation (the PR body names them):
 *   adding    addPin puts one pin in the palette, and the engine builds it at a step
 *   removing  removePin takes it out, and a palette with none holds no `pins` key at all
 *   the cap   a palette takes three extra pins and addPin refuses a fourth; the engine's own refusal agrees
 *   a refusal a pin the engine cannot place goes back (#6053), `lastError` carries the engine's words, `pinRefusal` finds them
 *   an added brand  its grays take a pin and its status colors take none (#4472)
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every count is a literal typed here from the owner's decisions (cap 3, 2026-12-18);
 * the engine's refusal is read from `store.lastError`, the engine's own throw, not from the Studio's `PIN_CAP`.
 */
import { addBrandAsModes, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as P from './src/state/palette-input';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const load = (): void => {
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).harbor), { kind: 'example', id: 'harbor' });
  store.rebuild();
};

console.log('\n1. adding: Add a color puts one pin in the palette, and the engine builds it at a step');
for (const palette of ['primary', 'neutral']) {
  load();
  ok(P.pinsOf(palette).length === 0, `${palette}: starts with no extra pins`);
  ok(P.addPin(palette) === true, `${palette}: addPin takes the first pin`);
  store.rebuild();
  const at = P.pinStepFor(palette, 0);
  ok(P.pinsOf(palette).length === 1 && store.lastError === null && at !== null && at >= 25 && at <= 950, `${palette}: one pin, no refusal, landed at step ${at}`);
}
load();
store.brandState.brandColors = [...(store.brandState.brandColors ?? []), { name: 'accent1', oklch: { l: 0.55, c: 0.15, h: 235 } }];
store.rebuild();
ok(P.addPin('accent1') === true && P.pinsOf('accent1').length === 1, 'a brand color takes a pin too, in its own list');

console.log('\n2. removing: removePin takes it out, and a palette with none holds no `pins` key');
load();
P.addPin('primary'); P.addPin('primary'); store.rebuild();
ok(P.pinsOf('primary').length === 2, 'two pins to start from');
P.removePin("primary", 0); ok(true, "removePin takes the first");
store.rebuild();
ok(P.pinsOf('primary').length === 1 && store.lastError === null, 'one pin left, no refusal');
P.removePin('primary', 0); store.rebuild();
ok(!('primaryPins' in store.brandState), 'the last pin out deletes the key: the brand is as it was');
ok(JSON.stringify(store.brandState) === JSON.stringify((exampleBrands as Record<string, BrandInput>).harbor), 'the brand is byte-identical to the example it came from');

console.log('\n3. the cap: three extra pins, and a fourth is refused');
load();
const added = [P.addPin('primary'), P.addPin('primary'), P.addPin('primary')];
store.rebuild();
ok(added.every(Boolean) && P.pinsOf('primary').length === 3 && store.lastError === null, `three pins are taken (${added.join(', ')}), no refusal`);
ok(P.addPin('primary') === false && P.pinsOf('primary').length === 3, 'a fourth is refused and the brand keeps its three');
// The engine agrees: a hand-written fourth is refused by the engine itself, in its words (read from lastError, not from PIN_CAP).
store.brandState.primaryPins = [...P.pinsOf('primary'), { ...P.pinsOf('primary')[0]! }];
store.rebuild();
ok(/at most 3 beside its base/.test(store.lastError ?? ''), `the engine's own refusal of a fourth says at most 3 (${store.lastError})`);

console.log('\n4. a refusal: a pin the engine cannot place goes back, and the engine says why');
load();
P.addPin('primary'); store.rebuild();
const prim = P.hexOf(store.brandState.primary), placed = P.hexOf(P.pinsOf('primary')[0]!);
const opposite = '#' + [1, 3, 5].map((i) => (255 - parseInt(prim.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join('');
P.setPin('primary', 0, opposite); store.rebuild();
ok(store.lastError !== null && P.pinsOf('primary').length === 1 && P.hexOf(P.pinsOf('primary')[0]!) === placed, `#6053 the pin is back at the color it had (${placed})`);
const why = P.pinRefusal('primary', store.lastError);
ok(why !== null && why.startsWith('primary: ') && why.includes(opposite.toUpperCase()), `pinRefusal returns the engine's words, naming the palette and the color (${why})`);
ok(P.pinRefusal('neutral', store.lastError) === null, "another palette's pin list is not marked by it");
ok(P.pinStepFor('primary', 0) !== null, 'the pin put back still says its step');
P.removePin('primary', 0); store.rebuild();
ok(store.lastError === null && P.pinRefusal('primary', store.lastError) === null, 'removing it clears the refusal');

// Harbor, added to prism3, brings `harbor-neutral`, the warm gray its page is on (#5976) and three status colors (#4472). The names and which take a pin are
// typed here. Mutation: the engine's `pins` check dropped, or `takesPins` true for every color.
console.log('\n5. an added brand: its grays take a pin, its status colors take none');
{
  const ex = exampleBrands as Record<string, BrandInput>;
  store.initSession(addBrandAsModes(structuredClone(ex.prism3!), structuredClone(ex.harbor!)).input, { kind: 'example', id: 'prism3' });
  store.rebuild();
  const taking = (store.brandState.brandColors ?? []).filter((c) => c.name.startsWith('harbor-') && P.takesPins(c.ramp)).map((c) => c.name).join(' ');
  ok(taking === 'harbor-primary harbor-sand harbor-neutral', `#4472 only harbor's primary and its two grays offer Add a color (${taking})`);
  for (const name of ['harbor-success', 'harbor-warning', 'harbor-danger']) {
    const before = JSON.stringify(store.brandState);
    ok(P.addPin(name) === false && JSON.stringify(store.brandState) === before, `#4472 ${name}: the engine refuses a pin, and nothing is saved`);
  }
  ok(P.addPin('harbor-neutral') === true && P.pinsOf('harbor-neutral').length === 1, '#4472 harbor-neutral takes one');
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
