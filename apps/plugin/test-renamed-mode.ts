/**
 * A MODE SOMEBODY RENAMED (#7104), AND A VARIABLE SOMEBODY MADE UNDER A NAME THEME WRITES (#7105), over the file shim, through `runApplyTheme`.
 *
 *   npx tsx apps/plugin/test-renamed-mode.ts
 *
 * INDEPENDENCE (docs/34): the names are typed here, and what the file should hold is read off a second file nobody touched, under that.
 *
 * Mutations: `hostAsWritten` giving the host as it is (`written-modes.ts`) → `renamed/…`; the record not left → the same; `renameMode` passed through → `renamed/then Prism3
 * renames it`; another mode under the old name read as it is → `renamed/and another made`; `lostModesOf` giving none → `older/said`; `aPersons` always false
 * (`preflight.ts`) → `theirs/…`; the stamp not asked → `theirs/cleared`; the second one recorded (`second` false) → `renamed/a second one added since`.
 */
import { readFigmaVariables } from './src/read-figma';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { ownedModeIds } from './src/write-figma';
import { staleModesOf } from './src/prune-figma';
import { usageModes } from './src/doc-panel';
import { asWritten, lostModesNote, renamedModesNote } from './src/written-modes';
import { FileShim } from './file-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;   // eslint-disable-line @typescript-eslint/no-explicit-any
const js = (x: unknown): string => JSON.stringify(x);

const BRAND = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora!;
const hue = (by: number): BrandInput => ({ ...BRAND, brandColors: BRAND.brandColors!.map((c: Any, i: number) => (i ? c : { ...c, oklch: { ...c.oklch, h: c.oklch.h + by } })) } as BrandInput);
const run = async (f: FileShim, brand = BRAND, choices?: Any): Promise<Any> => (await runApplyTheme(brand, f as Any, undefined, undefined, choices)).guarded;
const themed = async (brand = BRAND): Promise<FileShim> => {
  const f = new FileShim();
  f.faces = themePlans(brand).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
  const g = await run(f, brand);
  if (!g.ok) throw new Error(`premise: Theme runs (${js(g)})`);
  for (const s of f.styles.text) Object.defineProperty(s, 'getSharedPluginData', { enumerable: false, configurable: true, writable: true, value: () => '1' });
  return f;
};
const cols = (f: FileShim): Any[] => f.collections as Any[];
const col = (f: FileShim, name = 'color'): Any => cols(f).find((c) => c.name === name);
const modeId = (c: Any, name: string): string => c.modes.find((m: Any) => m.name === name)?.modeId;
const names = (c: Any): string[] => c.modes.map((m: Any) => m.name);
/** What one mode of a collection holds, by variable, links by the name they point at. */
const held = (f: FileShim, c: Any, id: string): string => js(f.vars.filter((v) => v.variableCollectionId === c.id).map((v) => {
  const named = (x: Any): Any => (x?.type === 'VARIABLE_ALIAS' ? f.vars.find((y) => y.id === x.id)?.name : x?.color ? [named(x.color), named(x.opacity)] : x);
  return [v.name, named(v.valuesByMode[id])];
}).sort());

console.log('A mode somebody renamed (#7104)');
{
  const f = await themed(), c = col(f), id = modeId(c, 'dark'), was = names(c), before = held(f, c, id);
  c.renameMode(id, 'Night');
  const next = hue(40), g = await run(f, next), fresh = await themed(next);
  ok(g.ok && js(names(c)) === js(was.map((n) => (n === 'dark' ? 'Night' : n))) && modeId(c, 'Night') === id, `renamed/no second mode: it keeps its id and the new name, and no dark is added (${js(names(c))})`);
  ok(held(f, c, id) === held(fresh, col(fresh), modeId(col(fresh), 'dark')) && held(f, c, id) !== before, 'renamed/updated: it holds what a new file with that brand holds in dark');
  ok(renamedModesNote(g.result.renamedModes) === 'Updated a mode somebody renamed, and kept the new name: Night, which Prism3 wrote as dark, on color', `renamed/said: ${renamedModesNote(g.result.renamedModes)}`);
  const again = await run(f, hue(80)), third = await themed(hue(80));
  ok(again.ok && names(c).length === was.length && held(f, c, id) === held(third, col(third), modeId(col(third), 'dark')), 'renamed/again: the next Theme finds it too');
  const planned = themePlans(BRAND).colorPlan.color.modes;
  ok(staleModesOf(asWritten(c).modes, planned, ownedModeIds(c)).length === 0 && staleModesOf(c.modes, planned, ownedModeIds(c)).length === 1, 'renamed/Clean up: read as written it is offered for no removal, where by its name alone it would be');
  const u = await usageModes({ variables: f } as Any);
  ok(u.pin.get('dark')?.modeId === id && u.pin.get('dark')?.collection === c, `renamed/usage sheets: their dark is that mode, and the pin takes Figma's own collection (${[...u.pin.keys()].join()})`);
}
{
  // THE READ-BACK, at open and after a Theme: each mode under the name Prism3 wrote it under, also where two have each other's names. It skips the record only where the names are the planned ones,
  // in order. Mutations in `read-figma.ts`: the collections as Figma has them → both; a collection skipped where its names are the planned ones in any order → `read back/swapped`.
  const f = await themed(), c = col(f), read = async (): Promise<string> => { const s = await readFigmaVariables(f as Any); return js([s.collections, s.color]); }, was = await read();
  c.renameMode(modeId(c, 'dark'), 'Night');
  ok(was.includes('"dark"') && await read() === was, 'read back/renamed: it reads as it did');
  const light = modeId(c, 'light');
  c.renameMode(light, 'aside'); c.renameMode(modeId(c, 'Night'), 'light'); c.renameMode(light, 'dark');
  ok(await read() === was, `read back/swapped: so do two modes with each other's names (${js(names(c))})`);
}
{
  // Somebody renamed dark and made a dark of their own.
  const f = await themed(), c = col(f), id = modeId(c, 'dark');
  c.renameMode(id, 'Night');
  const mine = c.addMode('dark');
  c.modes.unshift(c.modes.pop());   // and moved it first, where a search by name meets it before the other
  const before = held(f, c, mine), g = await run(f, hue(40)), fresh = await themed(hue(40));
  ok(g.ok && modeId(c, 'dark') === mine && modeId(c, 'Night') === id && held(f, c, mine) === before && held(f, c, id) === held(fresh, col(fresh), modeId(col(fresh), 'dark')),
    `renamed/and another made: theirs under the old name keeps its name and its values, and the renamed one is updated (${js(names(c))})`);
}
{
  // A second dark that an earlier version, or its paste, added beside the renamed one: Prism3's, by its stamp, and no mode of this Theme's.
  const f = await themed(), c = col(f), id = modeId(c, 'dark');
  c.renameMode(id, 'Night');
  const second = c.addMode('dark');
  c.setSharedPluginData('prism3', 'modes:owned', js([...ownedModeIds(c), second]));
  const g = await run(f, hue(40)), h = await run(f, hue(80)), planned = themePlans(BRAND).colorPlan.color.modes, stale = staleModesOf(asWritten(c, new Set(planned)).modes, planned, ownedModeIds(c));
  ok(g.ok && h.ok && renamedModesNote(h.result.renamedModes) === 'Updated a mode somebody renamed, and kept the new name: Night, which Prism3 wrote as dark, on color' && !JSON.parse(c.getSharedPluginData('prism3', 'modes:names')).includes(second),
    `renamed/a second one added since: only the renamed one is updated and named, at each Theme (${renamedModesNote(h.result.renamedModes)})`);
  ok(stale.length === 1 && stale[0]!.modeId === second && stale[0]!.name === 'dark (added since)', `renamed/a second one added since, in Clean up: it is the one offered (${js(stale)})`);
}
{
  const f = await themed(), g = await run(f);
  ok(g.ok && !g.result.renamedModes.length && !g.result.lostModes.length && !cols(f).some((c) => asWritten(c) !== c), 'renamed/untouched: nothing is said, and every collection is read as it is');
}
{
  // Prism3's own rename of a mode (#5828) over one somebody renamed: theirs stays.
  const f = await themed(), c = col(f), id = modeId(c, 'dark');
  c.renameMode(id, 'Night');
  const view = asWritten(c);
  view.renameMode(id, 'evening');
  ok(modeId(c, 'Night') === id && modeId(view, 'evening') === id, `renamed/then Prism3 renames it: the record moves, and the name in Figma is still theirs (${js(names(c))}; ${js(names(view))})`);
}
{
  // A file last written before the record.
  const f = await themed(), c = col(f);
  for (const x of cols(f)) x.setSharedPluginData('prism3', 'modes:names', '');
  c.renameMode(modeId(c, 'dark'), 'Night');
  const g = await run(f, hue(40)), line = lostModesNote(g.result.lostModes);
  ok(g.ok && names(c).includes('dark') && names(c).includes('Night') && line === 'Added dark on color again, since no mode there has that name. If you renamed it (Night), layers set to yours stay on it and it no longer updates. From now on a mode you rename keeps updating', `older/said: with no record the mode is added as before, and the result says so (${line})`);
  c.renameMode(modeId(c, 'dark'), 'Dusk');
  const n = names(c).length, h = await run(f);
  ok(h.ok && names(c).length === n && names(c).includes('Dusk') && !h.result.lostModes.length, `older/then known: the next rename is followed (${js(names(c))})`);
}
{
  const f = await themed();
  for (const x of cols(f)) x.setSharedPluginData('prism3', 'modes:names', '');
  const g = await run(f);
  ok(g.ok && !g.result.lostModes.length && !g.result.renamedModes.length, 'older/untouched: nothing is said');
}

{
  // A mode of Prism3's the brand no longer has, which somebody renamed: Clean up shows the name it has in Figma.
  const f = await themed(), c = col(f), id = modeId(c, 'hc-dark'), less = { ...BRAND, modes: ['light', 'dark', 'hc-light'] } as BrandInput;
  const planned = new Set(themePlans(less).colorPlan.color.modes);
  await run(f, less);
  c.renameMode(id, 'Wide');
  const stale = staleModesOf(asWritten(c, planned).modes, [...planned], ownedModeIds(c)).map((m) => m.name);
  const gone = await run(f, less);
  ok(gone.ok && !gone.result.renamedModes.length && !gone.result.lostModes.length, `renamed/no longer used, said: a mode this run didn't write isn't called updated (${renamedModesNote(gone.result.renamedModes)})`);
  const back = await run(f);
  ok(!planned.has('hc-dark') && js(stale) === '["Wide"]' && back.ok && modeId(c, 'Wide') === id && names(c).length === 4, `renamed/no longer used: it is offered under the name it has, and a brand that has it again finds it (${js(stale)}; ${js(names(c))})`);
}

console.log('A mode somebody renames where no record names it, or while Theme runs (#7104)');
{
  const less = { ...BRAND, modes: ['light', 'dark', 'hc-light'] } as BrandInput, said = 'Added hc-dark on color again, since no mode there has that name. If you renamed it (Wide), layers set to yours stay on it and it no longer updates. From now on a mode you rename keeps updating';
  {
    // An agent's paste made the mode: its stamps are there, and no name is kept, which only Theme does.
    const f = await themed(less), c = col(f), id = c.addMode('hc-dark');
    c.setSharedPluginData('prism3', 'modes:owned', js([...ownedModeIds(c), id])); c.setSharedPluginData('prism3', 'modes:planned', js(['light', 'dark', 'hc-light', 'hc-dark']));
    c.renameMode(id, 'Wide');
    const g = await run(f), again = await run(f);
    ok(g.ok && lostModesNote(g.result.lostModes) === said && !again.result.lostModes.length, `unnamed/after a paste: the result says the mode was added again, once (${lostModesNote(g.result.lostModes)}; ${js(again.result.lostModes)})`);
  }
  {
    // A Theme that stopped once it had made the mode.
    const f = await themed(less), c = col(f);
    let stopped = false;
    await runApplyTheme(BRAND, f as Any, undefined, { check: () => undefined, tick: async () => undefined, stage: async (x) => { if (x === 'styles') throw new Error('stopped'); } }).catch(() => { stopped = true; });
    if (!stopped || !modeId(c, 'hc-dark')) throw new Error(`premise: it stopped with the mode made (${js(names(c))})`);
    c.renameMode(modeId(c, 'hc-dark'), 'Wide');
    const g = await run(f);
    ok(g.ok && lostModesNote(g.result.lostModes) === said, `unnamed/after a Theme that stopped: so it does here (${lostModesNote(g.result.lostModes)})`);
  }
  {
    // While the version saves. Mutation: the host not read again → this.
    const f = await themed(), c = col(f), id = modeId(c, 'dark'), n = names(c).length;
    const g = (await runApplyTheme(hue(40), f as Any, async () => { c.renameMode(id, 'Night'); })).guarded as Any, fresh = await themed(hue(40));
    ok(g.ok && names(c).length === n && held(f, c, id) === held(fresh, col(fresh), modeId(col(fresh), 'dark')) && g.result.renamedModes.length === 1, `during/as the version saves: it is updated, and no second one is added (${js(names(c))})`);
  }
  {
    // Later on, once its collection is written. Mutation: the record taking any name the mode has → this.
    const f = await themed(), c = col(f), id = modeId(c, 'dark'), n = names(c).length;
    await runApplyTheme(hue(40), f as Any, undefined, { check: () => undefined, tick: async () => undefined, stage: async (x) => { if (x === 'motion') c.renameMode(id, 'Night'); } });
    const g = await run(f, hue(80)), fresh = await themed(hue(80));
    ok(g.ok && names(c).length === n && held(f, c, id) === held(fresh, col(fresh), modeId(col(fresh), 'dark')) && renamedModesNote(g.result.renamedModes).includes('Night, which Prism3 wrote as dark'), `during/late in the run: the next Theme knows it, and adds none (${js(names(c))}; ${renamedModesNote(g.result.renamedModes)})`);
  }
  {
    // A variable Theme makes, in a collection with a renamed mode: Figma takes its own collection and no stand-in.
    const f = await themed(), c = col(f), v = f.vars.filter((x) => x.variableCollectionId === c.id).slice(-1)[0] as Any, name = v.name;
    c.renameMode(modeId(c, 'dark'), 'Night');
    v.remove();
    const g = await run(f);
    ok(g.ok && f.vars.some((x) => !x.removed && x.name === name), `renamed/a variable made there: Theme makes it (${js(g.ok)})`);
  }
  const line = (n: number): string => renamedModesNote(Array.from({ length: n }, (_, i) => ({ collection: `c${i + 1}`, from: 'Default', to: 'Mine' }))).replace(/.*wrote as /, '');
  ok(js([line(1), line(2), line(3), line(13)]) === js(['Default, on c1', 'Default, on c1 and c2', 'Default, on c1, c2 and c3', 'Default, on c1, c2 and 11 more collections']), `renamed/on many collections: the line names up to three (${js([line(1), line(2), line(3), line(13)])})`);
}

console.log('A variable somebody made under a name Theme writes (#7105)');
{
  const rows = themePlans(BRAND).colorPlan.color.create, name = rows[3]!.name, key = `variable:color:${name}`;
  const mine = { r: 1, g: 0, b: 0, a: 1 };
  /** A file Theme wrote before it used `name`, with a person's variable there. */
  const without = (): ReturnType<typeof themePlans> => {
    const plans = themePlans(BRAND);
    plans.colorPlan.color.create = plans.colorPlan.color.create.filter((r) => r.name !== name);
    plans.colorPlan.color.aliases = plans.colorPlan.color.aliases.filter((r) => r.name !== name);
    return plans;
  };
  const fresh = async (edit?: (v: Any) => void): Promise<{ f: FileShim; v: Any }> => {
    const plans = without();
    const f = new FileShim();
    f.faces = plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
    await runApplyTheme(BRAND, f as Any, undefined, undefined, undefined, undefined, plans);
    for (const s of f.styles.text) Object.defineProperty(s, 'getSharedPluginData', { enumerable: false, configurable: true, writable: true, value: () => '1' });
    const c = col(f), v = f.createVariable(name, c, 'COLOR') as Any;
    for (const m of c.modes) v.setValueForMode(m.modeId, mine);
    edit?.(v);
    return { f, v };
  };
  const theirs = (v: Any): boolean => Object.values(v.valuesByMode).every((x) => js(x) === js(mine));
  {
    const { f, v } = await fresh(), g = await run(f);
    ok(!g.ok && js(g.conflicts) === js([{ kind: 'variable', name, detail: 'already in this file, not created by Prism3', collection: 'color' }]) && theirs(v), `theirs/asked: Theme stops, names it, and writes nothing (${js(g.conflicts ?? g.ok)})`);
  }
  {
    const { f, v } = await fresh(), g = await run(f, BRAND, { [key]: 'rename' }), own = f.vars.find((x) => x.name === `${name} (Prism3)`);
    ok(g.ok && theirs(v) && v.name === name && !!own, `theirs/rename: theirs stays as it was, and Prism3's is written beside it (${own?.name})`);
  }
  {
    const { f, v } = await fresh(), g = await run(f, BRAND, { [key]: 'skip' });
    ok(g.ok && theirs(v) && f.vars.filter((x) => x.name.startsWith(name)).length === 1, 'theirs/skip: theirs stays as it was, and none is written');
  }
  {
    // Theme run after Theme: no answer is kept, so each asks. Mutation: `heldIds` taking every variable in the stamp (`held-ids.ts`) → these three.
    const { f, v } = await fresh(), one = await run(f), two = await run(f), skip = await run(f, BRAND, { [key]: 'skip' }), after = await run(f);
    ok(!one.ok && !two.ok && skip.ok && !after.ok && theirs(v), `theirs/after Skip: the next Theme asks again, and theirs stays (${js([one.ok, two.ok, skip.ok, after.ok])})`);
    const w = await fresh(), beside = await run(w.f, BRAND, { [key]: 'rename' }), next = await run(w.f);
    ok(beside.ok && !next.ok && theirs(w.v), `theirs/after Rename: so it does here (${js([beside.ok, next.ok])})`);
  }
  {
    const { f, v } = await fresh(), sat = (await runApplyTheme(BRAND, f as Any, undefined, undefined, undefined, undefined, without())).guarded, g = await run(f);
    ok(sat.ok && !g.ok && theirs(v), `theirs/there through a Theme: one made before Prism3 used the name is asked about when it does (${js([sat.ok, g.ok])})`);
  }
  {
    // The stamp an earlier version left: every variable in the collection, and no word on whose. Mutation: one with no list taken as all Theme's (`held-ids.ts`) → this.
    const { f, v } = await fresh(), at = (k: string): string => f.root.getSharedPluginData('prism3', k), ix = JSON.parse(at('themeHeld'));
    let text = ''; for (let i = 0; i < ix.parts; i++) text += at(`themeHeld.${i}`);
    const all = JSON.parse(text); all.r[v.id] = Object.values(all.r)[0]; delete all.o;
    f.root.setSharedPluginData('prism3', 'themeHeld.0', js(all)); f.root.setSharedPluginData('prism3', 'themeHeld', js({ ...ix, parts: 1 }));
    const g = await run(f);
    ok(!g.ok && theirs(v), `theirs/an earlier version's stamp: it says nothing of whose, so Theme asks (${js(g.ok)})`);
  }
  {
    // One of Prism3's own with both cleared by hand is still Prism3's: the last Theme left it.
    const f = await themed(), v = f.vars.find((x) => x.name === name) as Any;
    v.description = ''; Object.defineProperty(v, 'codeSyntax', { configurable: true, enumerable: true, value: {} });
    if (Object.keys((f.vars.find((x) => x.name === name) as Any).codeSyntax).length) throw new Error('premise: its code name is gone');
    const g = await run(f), h = await run(f);
    ok(g.ok && h.ok, `theirs/cleared: one of Prism3's with no description or code name is no conflict, at this Theme or the next (${js(g.conflicts ?? h.conflicts ?? 'none')})`);
  }
  {
    // No stamp, as in a file from before it: nobody can say, and Theme runs as it did.
    const { f } = await fresh();
    f.root.setSharedPluginData('prism3', 'themeHeld', '');
    const g = await run(f);
    ok(g.ok, 'theirs/no stamp: a file that can\'t say isn\'t stopped');
  }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
