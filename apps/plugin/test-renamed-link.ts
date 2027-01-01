/**
 * A PROPERTY PRISM3 RENAMED SINCE A VARIANT'S RECORD IS NOBODY'S EDIT (#6968).
 *
 *   npx tsx apps/plugin/test-renamed-link.ts
 *
 * A record names the property each layer is linked to. #5577 renamed `value` to `entered text`, and a size turned off isn't
 * recorded again, so Search field's large size read as edited on 12 variants nobody had touched, and all 28 were kept.
 *
 * INDEPENDENCE (docs/34): both names and the counts (28 variants a size, 12 of them showing the entered text) are typed here,
 * the record is taken by the shipped writer under the old name, and what is removed is read off the page.
 *
 * Mutations this fails by name:
 *   · no earlier name tried (`was` empty in `linkedLate`) → `turned off/offered`, `turned off/removed`, `kept size/not edited`;
 *   · a link read as Prism3's whether or not the plan makes it (the `want` filter out of `linkedLate`) → `person/added`.
 */
import { componentDefs } from '@prism3/engine/components';
import { prebuildDependencies } from './src/build-deps';
import { BASELINE_KEY, writeBaseline } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { recordKeepsNow } from './src/update-plan';
import { COMPONENT_RENAMES } from '@prism3/engine';
import { coordKey, planComponentName } from '@prism3/engine/components';
import { check, finish, flat, j, keep, make, ofSize, ok, project, set, update, w } from './size-removal-world';

const ID = 'search-field', IDS = [ID];
const def = componentDefs.find((x) => x.id === ID)!;
await prebuildDependencies(def, { defs: componentDefs, project, host: w.shim as never, build: make as never });
await make(def);
await update(await check(IDS), null, IDS);

const key = (bare: string): string => Object.keys(set(ID).componentPropertyDefinitions).find((k) => k.startsWith(`${bare}#`))!;
const linked = (c: any): any[] => flat(c).filter((n: any) => String(n.componentPropertyReferences?.characters ?? '').startsWith('entered text#'));
/** Each variant of `size` recorded while the property had its earlier name, as a build before #5577 left it. */
const recordedAsValue = async (size: string): Promise<void> => {
  set(ID).editComponentProperty(key('entered text'), { name: 'value' });
  for (const c of ofSize(ID, size)) await writeBaseline(c);
  set(ID).editComponentProperty(key('value'), { name: 'entered text' });
};
const large = (): any[] => ofSize(ID, 'large');
ok(large().length === 28 && large().filter((c) => linked(c).length).length === 12, `premise: 12 of the 28 large variants show the entered text (${large().filter((c) => linked(c).length).length} of ${large().length})`);

await recordedAsValue('large');
await recordedAsValue('medium');
{
  const c = await check(IDS), s = c.sets[0];
  ok(s.handEdited === 0, `kept size/not edited: a variant of a size that stays, recorded under the old name, is not read as edited (${s.handEdited})`);
}
keep(['small', 'medium'], IDS);

/* A person's own link, and their own color, each still count. */
const relinked = large().filter((c) => linked(c).length)[0], layer = linked(relinked)[0], was = layer.componentPropertyReferences;
layer.componentPropertyReferences = { ...was, characters: key('placeholder') };
{
  const c = await check(IDS);
  ok(j(c.sizes?.kept) === j(['search-field large kept (28 variants): edited by hand (1 variant).']), `person/relinked: a text a person linked to another property keeps the size, for that variant alone (${j(c.sizes?.kept)})`);
}
/* A link the plan makes on no layer: the value text shown and hidden by the message's switch. */
layer.componentPropertyReferences = { ...was, visible: key('message') };
{
  const c = await check(IDS);
  ok(j(c.sizes?.kept) === j(['search-field large kept (28 variants): edited by hand (1 variant).']), `person/added: and a link a person added, which Prism3 makes on no such layer (${j(c.sizes?.kept)})`);
}
layer.componentPropertyReferences = was;
const other = large().filter((c) => linked(c).length)[1], fills = other.fills;
other.fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
{
  const c = await check(IDS);
  ok(j(c.sizes?.kept) === j(['search-field large kept (28 variants): edited by hand (1 variant).']), `person/recolored: and one they recolored (${j(c.sizes?.kept)})`);
}
other.fills = fills;

/* A record marked as one a person changed keeps that through a change of the record's format. */
{
  const x = large().filter((c) => linked(c).length)[2];
  await recordedAsValue('large');
  const was = x.getSharedPluginData(NS, BASELINE_KEY);
  x.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify({ ...JSON.parse(was), asNamed: 1, fv: 0 }));
  const c = await check(IDS);
  ok(j(c.sizes?.kept) === j(['search-field large kept (28 variants): edited by hand (1 variant).']), `format/marked: an older format's upgrade carries the mark (${j(c.sizes?.kept)})`);
  x.setSharedPluginData(NS, BASELINE_KEY, was);
}
/* A property Prism3 renamed twice: a record under the first name of all is still nobody's edit. */
{
  const x = large().filter((c) => linked(c).length)[3], was = x.getSharedPluginData(NS, BASELINE_KEY);
  set(ID).editComponentProperty(key('entered text'), { name: 'typed' });
  await writeBaseline(x);
  set(ID).editComponentProperty(key('typed'), { name: 'entered text' });
  const ledger = [{ def: ID, kind: 'property-rename' as const, from: 'typed', to: 'value', issue: 6968 }, ...COMPONENT_RENAMES];
  const t = { def: ID, sizes: { off: new Map(project(def).map((p) => [coordKey(planComponentName(p))!, p])) } };
  const why = await recordKeepsNow(x, x.name, t as never, ledger);
  ok(why === null, `twice renamed: a record under a name two renames back is read as recorded (${why})`);
  x.setSharedPluginData(NS, BASELINE_KEY, was);
}
{
  const c = await check(IDS);
  ok(j(c.sizes?.offer) === j([{ def: ID, sizes: ['large'], variants: 28 }]) && !c.sizes?.kept?.length, `turned off/offered: a size nobody edited is offered, though 12 records name the property \`value\` (${j(c.sizes)})`);
  const u = await update(c, IDS, IDS);
  ok(large().length === 0, `turned off/removed: and the removal reads it the same way (${large().length} left; ${u.headline})`);
}

finish();
