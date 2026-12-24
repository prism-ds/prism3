/**
 * A CUSTOM MODE RENAMED IN STUDIO KEEPS ITS FIGMA MODE (#5828, owner decision A, 2026-12-24).
 *
 * Drives the real Apply Theme against the file model, with the ledger the panel sends (`apps/studio/src/state/mode-names.ts`,
 * the real one). EXPECTED is typed: which mode id carries which name. A layer is set to a mode by its id, so an id that keeps
 * its place under the new name is a layer that keeps its mode.
 *
 * MUTATIONS, each failing by name: `modeNameMoves` ignoring `names` → `rename`; the aside dropped → `told apart`; `renameAtOnce`
 * renaming in order → `swap`; `beforeMoves` returning the plan → `limit`; `stampMoved` dropped → `stopped`; `modesPosted`
 * keeping the old ledger → `ledger …`; `fillKeptModes` dropped → `told apart: each of …`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme } from './src/apply-theme';
import { modeNameMoves } from './src/rename-modes';
import { ownedModeIds } from './src/write-figma';
import { keepModeNames, modeAdded, modeNamesOf, modeRemoved, modeRenamed, modesPosted, type ModeNames } from '../studio/src/state/mode-names';
import { provenanceOf } from '../studio/src/provenance';

let ran = 0, failed = 0;
const ok = (c: boolean, label: string): void => { ran++; if (!c) failed++; console.log(`  ${c ? '✓' : '✗'} ${label}`); };
const J = JSON.stringify;
const base = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor);
const RADIUS: Record<string, number> = { a: 0.5, b: 1.5, c: 2 };
/** harbor with these custom modes, `name: settings`. */
const withModes = (m: Record<string, string>): BrandInput => ({ ...structuredClone(base), customModes: Object.keys(m).map((name) => ({ name, base: 'light' })),
  modeLevers: Object.fromEntries(Object.entries(m).map(([name, k]) => [name, { radius: RADIUS[k] }])) }) as unknown as BrandInput;

const REG = ['Regular', 'Italic', 'Medium', 'Medium Italic', 'Semi Bold', 'SemiBold', 'Semi Bold Italic', 'SemiBold Italic', 'Bold', 'Bold Italic', 'Light', 'Light Italic', 'Black', 'Black Italic', 'Extra Bold', 'ExtraBold'];
const fresh = (): FileShim => { const f = new FileShim(); f.faces = ['Playfair Display', 'Inter', 'JetBrains Mono', 'DM Sans', ...Object.values(base.typography?.families ?? {}).map(String)].flatMap((family) => REG.map((style) => ({ family, style }))) as never; return f; };
const apply = (input: BrandInput, f: FileShim, names?: ModeNames) => runApplyTheme(input, f as never, undefined, undefined, undefined, names);
const brand = (f: FileShim): any => f.collections.find((c: any) => c.name === 'brand');
/** The `brand` collection's modes, by id: what a layer is set to. */
const modes = (f: FileShim): Record<string, string> => Object.fromEntries(brand(f).modes.map((m: any) => [m.modeId, m.name]));
const idOf = (f: FileShim, name: string): string => brand(f).modes.find((m: any) => m.name === name)?.modeId;
/** Every value a mode holds, to tell whether it is the one it was. */
const values = (f: FileShim, id: string): string => J(f.vars.filter((v: any) => v.variableCollectionId === brand(f).id).map((v: any) => [v.id, v.valuesByMode[id]]));
const file = async (m: Record<string, string>): Promise<FileShim> => { const f = fresh(); const { guarded } = await apply(withModes(m), f); if (!guarded.ok) throw new Error(J(guarded)); return f; };

{
  const f = await file({ promo: 'a' }), id = idOf(f, 'promo'), was = values(f, id), n = brand(f).modes.length;
  await apply(withModes({ sale: 'a' }), f, { sale: 'promo' });
  ok(!!id && modes(f)[id] === 'sale' && brand(f).modes.length === n && values(f, id) === was, `#5828 rename: promo is sale under its own id, with its values, and no mode is added (${J(modes(f))})`);
  await apply(withModes({ sale: 'a' }), f);
  ok(modes(f)[id] === 'sale' && brand(f).modes.length === n, '#5828 rename: the next apply changes nothing');
}
{
  const f = await file({ promo: 'a' }), id = idOf(f, 'promo');
  await apply(withModes({ sale: 'a' }), f);
  ok(modes(f)[id] === 'promo' && !!idOf(f, 'sale'), '#5828 no record (an agent, or a brand just loaded): found by name, as before');
}
{
  const f = await file({ promo: 'a' }), id = idOf(f, 'promo');
  await apply(withModes({ sale: 'a', promo: 'b' }), f, { sale: 'promo', promo: null });
  const p = idOf(f, 'promo');
  ok(modes(f)[id] === 'sale' && !!p && p !== id && values(f, p) !== values(f, id), `#5828 renamed, then another added as promo: the old id is sale, and promo is new (${J(modes(f))})`);
}
{
  const f = await file({ promo: 'a', sale: 'b' }), [p, q] = [idOf(f, 'promo'), idOf(f, 'sale')];
  // Never two modes by one name, even between two renames.
  const c = brand(f), rename = c.renameMode.bind(c);
  let doubled = 0;
  c.renameMode = (id: string, name: string) => { if (c.modes.some((m: any) => m.name === name && m.modeId !== id)) doubled++; rename(id, name); };
  await apply(withModes({ sale: 'a', promo: 'b' }), f, { sale: 'promo', promo: 'sale' });
  ok(modes(f)[p] === 'sale' && modes(f)[q] === 'promo' && doubled === 0 && new Set(Object.values(modes(f))).size === brand(f).modes.length, `#5828 swap: two names trade places, each under its own id, no name ever held twice (${doubled}; ${J(modes(f))})`);
}
{
  const f = await file({ promo: 'a' }), id = idOf(f, 'promo'), was = values(f, id);
  const had = new Set(f.vars.map((v: any) => v.id));
  await apply(withModes({ promo: 'b' }), f, { promo: null });
  const added = f.vars.filter((v: any) => !had.has(v.id) && v.variableCollectionId === brand(f).id);
  ok(modes(f)[id] === 'promo-2' && J((JSON.parse(values(f, id)) as [string, unknown][]).filter(([v]) => had.has(v))) === was && idOf(f, 'promo') !== id, `#5828 told apart: removed, and another added as promo: the old one steps aside with its values (${J(modes(f))})`);
  ok(ownedModeIds(brand(f)).includes(id), '#5828 told apart: it is still marked as Prism3\'s, so Clean up can offer it');
  // A variable this run made: the old mode read the file's own brand there until now, so it still does.
  ok(added.length > 0 && added.every((v: any) => J(v.valuesByMode[id]) === J(v.valuesByMode[idOf(f, 'harbor')])), `#5828 told apart: each of the ${added.length} variables this run made holds the file's own brand's value on it, never a blank`);
}
{
  const f = await file({ promo: 'a' }), id = idOf(f, 'promo');
  brand(f).addMode('sale');   // a designer's own, by the name promo is about to take
  const theirs = idOf(f, 'sale');
  await apply(withModes({ sale: 'a' }), f, { sale: 'promo' });
  ok(modes(f)[id] === 'promo' && modes(f)[theirs] === 'sale', '#5828 a mode already has the new name: nothing is renamed, and no two are merged');
}
{
  // A plan with room for the modes the file has and no more.
  const f = await file({ promo: 'a' }), c = brand(f), most = Math.max(...f.collections.map((x: any) => x.modes.length)), make = f.createVariableCollection.bind(f);
  while (c.modes.length < most) c.addMode(`designer-${c.modes.length}`);
  const n = c.modes.length, id = idOf(f, 'promo');
  const cap = (x: any): any => { const add = x.addMode.bind(x); x.addMode = (name: string) => { if (x.modes.length >= most) throw new Error(`in addMode: Limited to ${most} modes only`); return add(name); }; return x; };
  cap(c);
  f.createVariableCollection = (name: string) => cap(make(name));
  const r = await apply(withModes({ sale: 'a' }), f, { sale: 'promo' }).then((x) => x.guarded.ok, (e) => (e as Error).message);
  ok(r === true && modes(f)[id] === 'sale' && c.modes.length === n, `#5828 limit: a rename fits a file at its plan's mode limit (${J(r)})`);
}
{
  // Stopped after the renames and before the brand is stored: the next run finds each mode under the name it has now.
  const f = await file({ promo: 'a', sale: 'b' }), [p, q] = [idOf(f, 'promo'), idOf(f, 'sale')], next = withModes({ sale: 'a', promo: 'b' }), names = { sale: 'promo', promo: 'sale' };
  const root = (f as any).root, set = root.setSharedPluginData;
  root.setSharedPluginData = (ns: string, k: string, v: string) => { if (k === 'brandInput') throw new Error('closed'); set(ns, k, v); };
  Object.defineProperty(f, 'root', { value: root });
  const stopped = await apply(next, f, names).then(() => 'ran', () => 'stopped');
  root.setSharedPluginData = set;
  const mid = modes(f), left = modeNameMoves((f as any).root, next, names).length;
  await apply(next, f, names);
  ok(stopped === 'stopped' && mid[p] === 'sale' && left === 0 && modes(f)[p] === 'sale' && modes(f)[q] === 'promo', `#5828 stopped: a run that ends before the brand is stored doesn't swap the names back on the next (${J([mid, left, modes(f)])})`);
}

console.log('the ledger');
{
  const at = () => provenanceOf({ kind: 'file' }, base);
  let p = at();
  modeRenamed(p, 'promo', 'x'); modeRenamed(p, 'x', 'sale');
  ok(J(modeNamesOf(p)) === J({ sale: 'promo' }), `#5828 ledger: renamed twice, it is still the file's promo (${J(modeNamesOf(p))})`);
  modeRenamed(p, 'sale', 'promo');
  ok(modeNamesOf(p) === undefined, '#5828 ledger: renamed back, nothing differs');
  modeRemoved(p, 'promo'); modeAdded(p, 'custom-1'); modeRenamed(p, 'custom-1', 'promo');
  ok(J(modeNamesOf(p)) === J({ promo: null }), '#5828 ledger: another mode under a removed one\'s name is new');
  p = at(); modeRenamed(p, 'promo', 'sale');
  let done = modesPosted(p); modeRenamed(p, 'sale', 'summer'); done(true);
  ok(J(modeNamesOf(p)) === J({ summer: 'sale' }), `#5828 ledger: renamed while the apply ran, it is measured from what the file took (${J(modeNamesOf(p))})`);
  done = modesPosted(p); modeRenamed(p, 'summer', 'fall'); done(false);
  ok(J(modeNamesOf(p)) === J({ fall: 'sale' }), '#5828 ledger: a refused apply leaves the file\'s names standing');
  ok(modeNamesOf(at()) === undefined, '#5828 ledger: another load has its own');
  p = at(); keepModeNames(p, { sale: 'promo', bad: 3 });
  ok(J(modeNamesOf(p)) === J({ sale: 'promo' }), '#5828 ledger: kept work brings it back, and anything unreadable is dropped');
}

console.log(`\n${ran - failed}/${ran} passed.`);
if (failed) process.exit(1);
