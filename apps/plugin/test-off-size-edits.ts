/**
 * WHAT A PERSON CHANGED ON A VARIANT AN UPDATE DOESN'T WRITE STAYS, AND THE NEXT CHECK STILL SEES IT (#7225), through the real `main.ts`.
 *
 *   npx tsx apps/plugin/test-off-size-edits.ts
 *
 * The brand turns a size off. Somebody had cut a link on one of its variants, or pointed it at another property, so the size is kept. The update never
 * writes those variants, but it links every layer of the set to its property, and did so on theirs: the edit was gone, the next check found none, and the
 * next update removed the size with the words they typed.
 *
 * INDEPENDENCE (docs/34): EXPECTED is each layer as the person left it, read before the first update. ACTUAL is the same layer after each of two updates with the
 * removal ticked, the variants on the page, and what the plugin's own read of a turned-off variant says keeps it.
 *
 * Mutations this fails by name:
 *   · the layers not told to the executor (`left`), which is `main` before #7225 → `turned off/alone`, `turned off/<set>, …`, `not written/…`;
 *   · a variant with no record not asked → `not written/their own variant`; an accepted edit not asked → `not written/accepted`;
 *   · a property the run adds not linked there at all → `control/deleted property`.
 */
import { componentDefs } from '@prism3/engine/components';
import { NS } from './src/persist-figma';
import { BASELINE_KEY } from './src/member-baseline';
import { STAMP_KEY } from './src/write-components';
import { prebuildDependencies } from './src/build-deps';
import { recordKeepsNow } from './src/update-plan';
import { check, finish, flat, j, keep, make, ofSize, ok, project, send, set, update, w } from './size-removal-world';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim stands for `figma`, as in the suites beside this one
const T = ['tag', 'tag-group'], SEARCH = ['search-field'];
const at = (m: Any, field: string): Any => flat(m).find((n: Any) => n.componentPropertyReferences?.[field]);
const link = (n: Any, field: string, to?: string): void => { const { [field]: _, ...rest } = n.componentPropertyReferences; n.componentPropertyReferences = to ? { ...rest, [field]: to } : rest; };
const key = (def: string, name: string): string => Object.keys(set(def).componentPropertyDefinitions).find((k) => k.split('#')[0] === name)!;
const says = (n: Any): string => `${n.characters ?? n.mainComponent?.name ?? ''}|${n.visible !== false}|${j(Object.entries(n.componentPropertyReferences ?? {}).map(([f, k]) => `${f}:${String(k).split('#')[0]}`).sort())}`;

/** One variant each: what somebody did to a layer of it. Each size goes whole, so what keeps each variant is asked of it alone. */
type Case = { how: string; field: string; do(n: Any, own: string): void };
const TEXTS: Case[] = [
  { how: 'a cut text link', field: 'characters', do: (n) => link(n, 'characters') },
  { how: 'a cut text link, and words', field: 'characters', do: (n) => { link(n, 'characters'); n.characters = 'Theirs'; } },
  { how: 'a text linked to their own property', field: 'characters', do: (n, own) => link(n, 'characters', own) },
];
const run = async (def: string, defs: string[], cases: Case[], sizes: string[]): Promise<void> => {
  const large = ofSize(def, 'large'), own = set(def).addComponentProperty('Mine', 'TEXT', 'Theirs');
  const made = cases.map((c, i) => { const n = at(large[i], c.field); c.do(n, own); return { ...c, m: large[i], n, was: says(n) }; });
  const rest = large[cases.length], untouched = at(rest, 'characters'), before = says(untouched);
  keep(sizes, defs);
  const after: string[][] = made.map(() => []), seen: string[][] = made.map(() => []);
  for (const _ of [1, 2]) {
    await update(await check(defs), defs, defs);
    for (const [i, c] of made.entries()) { after[i].push(says(c.n)); seen[i].push(String(await recordKeepsNow(c.m, c.m.name, { def }))); }
  }
  for (const [i, c] of made.entries()) ok(after[i].every((x) => x === c.was) && seen[i].every((x) => x === 'edited by hand'), `turned off/${def}, ${c.how} #7225: it stays through two updates, and the check still sees it (${c.was} → ${after[i].join(' → ')}; ${seen[i].join()})`);
  ok(ofSize(def, 'large').length === large.length, `turned off/${def}: the size is whole after the second update (${ofSize(def, 'large').length} of ${large.length})`);
  ok(says(untouched) === before, `control/${def}: a layer nobody changed on that size keeps its link (${says(untouched)})`);
};

console.log('A size the brand turned off, with a link somebody changed');
{
  // The report's own road: one cut link, and nothing else on the size.
  const small = ofSize('tag', 'small'), n = at(small[3], 'characters');
  link(n, 'characters');
  keep(['medium', 'large'], T);
  const u: string[] = [];
  for (const _ of [1, 2]) u.push((await update(await check(T), T, T)).lines.find((l: string) => l.startsWith('tag small')) ?? 'not named');
  ok(ofSize('tag', 'small').length === 15 && !n.componentPropertyReferences.characters, `turned off/alone #7225: one cut link keeps the size through the second update (${ofSize('tag', 'small').length} of 15; ${u.join(' | ')})`);
}
await run('tag', T, [
  ...TEXTS,
  { how: 'a cut showing link', field: 'visible', do: (n) => link(n, 'visible') },
  { how: 'a cut icon link', field: 'mainComponent', do: (n) => link(n, 'mainComponent') },
  { how: "a showing linked to another of Prism3's", field: 'visible', do: (n) => link(n, 'visible', key('tag', 'check icon')) },
], ['small', 'medium']);
{
  const d = componentDefs.find((x) => x.id === 'search-field')!;
  await prebuildDependencies(d, { defs: componentDefs, project, host: w.shim as never, build: make as never });
  await make(d); w.arm();
  await run('search-field', SEARCH, TEXTS, ['small', 'medium']);
}

console.log("Other variants an update doesn't write");
{
  keep(undefined, [...T, ...SEARCH]);
  await update(await check(T), null, T);
  const medium = ofSize('tag', 'medium'), stale = (m: Any): void => m.setSharedPluginData(NS, STAMP_KEY, `old${m.getSharedPluginData(NS, STAMP_KEY)}`);
  const send1 = async (handEdits: string): Promise<Any> => { const c = await check(T), r = await send({ type: 'update-sets', defs: T, previewHash: c.previewHash, handEdits, noBaseline: 'skip' }, 'component-update-result'); w.arm(); return r; };
  const accepted = at(medium[0], 'characters'), theirs = at(medium[2], 'characters'), noRecord = at(ofSize('tag', 'large')[12], 'characters');
  link(accepted, 'characters');
  await send1('accept');
  for (const n of [noRecord, theirs]) link(n, 'characters');
  for (const k of [BASELINE_KEY, STAMP_KEY]) medium[2].setSharedPluginData(NS, k, '');
  ofSize('tag', 'large')[12].setSharedPluginData(NS, BASELINE_KEY, '');
  keep(['small', 'medium'], T);
  const was = [accepted, theirs, noRecord].map(says);
  stale(medium[3]);
  const r = await send1('keep'), now = [accepted, theirs, noRecord].map(says);
  for (const [i, how] of ['accepted', 'their own variant', 'a turned-off one with no record'].entries()) ok(now[i] === was[i] && was[i].endsWith('|[]') && r.ok && !r.lines[0].includes('not updated'), `not written/${how}: the link somebody cut stays cut while another variant is updated (${was[i]} → ${now[i]}; ${r.lines[0]})`);
}
{
  // Somebody deleted the property itself. Prism3 puts it back, and links the layers of a turned-off size that still show what it shows, as it does elsewhere (#7171).
  keep(['small', 'medium'], SEARCH);
  // A switch: a text is left unlinked there, which is its own issue.
  const shown = key('search-field', 'leading icon'), layers = ofSize('search-field', 'large').flatMap((m) => flat(m).filter((x: Any) => x.componentPropertyReferences?.visible === shown)) as Any[], was = layers.map(says);
  set('search-field').deleteComponentProperty(shown);
  const cut = layers.every((n) => !n.componentPropertyReferences?.visible);
  await update(await check(SEARCH), null, SEARCH);
  ok(cut && layers.length === 28 && j(layers.map(says)) === j(was), `control/deleted property: each layer nobody changed on that size is linked to it again (${layers.length}: ${says(layers[0])})`);
}
finish();
