/**
 * A COMPONENT'S STATUS AND ITS FINGERPRINT (#4365 PR 2). Components are built by the plugin's own executor in the stand-in,
 * under the house brand, then edited by hand here; every expected status and value is typed.
 *
 *   npx tsx apps/plugin/test-component-status.ts
 *
 * Mutations, each failing the line named:
 *   resolve the definition with no brand                      → `brand/an unedited Button under the house brand matches`
 *   lay a library's component against this file's brand      → `library/unedited`
 *   say a value differs because someone edited it             → `unexplained/`
 *   count a variant with no record as matching               → `unrecorded/`
 *   keep ids in the fingerprint                              → `print/the same from another file`
 *   call a library component with no record "no definition"  → `library/no record`
 */
import './fast-yield';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs, componentSpec, figmaAnatomySet, figmaVarName, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { materializerFor } from './src/brand-def';
import { SWAP_TARGET } from './src/build-deps';
import { readFacts } from './src/component-facts';
import type { ComponentFacts } from './src/component-facts-model';
import { specOfFacts } from './src/component-read';
import { readRecords } from './src/component-records';
import type { RecordFacts } from './src/component-records-model';
import { compareToDefinition, fingerprintOf, outOfDate, printText, statusLines, statusOf, STATUS_WORDS, type Status } from './src/component-status';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY, UNPROVEN_KEY, UPDATING_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { hostOf } from './read-compare';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4365 ${label}`); else { failed++; console.error(`  ✗ #4365 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${g.slice(0, 900)}`); };

const HOUSE = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).prism3;
const house = materializerFor(HOUSE), plain = materializerFor(null);
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const plansOf = (id: string, m: (d: ComponentDef) => ComponentDef): AnatomyPlan[] => figmaAnatomySet(m(defOf(id)), { swapTarget: SWAP_TARGET });
const names = (p: AnatomyPlan['root']): string[] => [...(p.swapTarget ? [p.swapTarget] : []), ...(p.nestTarget ? [p.nestTarget] : []), ...p.children.flatMap(names)];
type Built = { set: Node; shim: unknown };
const build = async (id: string, m: (d: ComponentDef) => ComponentDef): Promise<Built> => {
  const plans = plansOf(id, m), page: Page = { children: [] };
  const shim = makeShim({ vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set(plans.flatMap((p) => names(p.root)))], identities: true, page });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(plans, shim as any, {});
  return { set: page.children.find((c) => c.type === 'COMPONENT_SET')!, shim };
};
type Read = { records: RecordFacts; status: Status[]; facts: ComponentFacts };
/** What a sheet would say of `set`, in a file whose brand resolves definitions with `m`. */
const say = async (b: Built, m: (d: ComponentDef) => ComponentDef, set: unknown = b.set): Promise<Read> => {
  const facts = await readFacts(set, await hostOf(b.shim)), records = await readRecords(set, (id) => plansOf(id, m));
  const def = records.def && !records.remote ? defOf(records.def) : null;
  return { facts, records, status: statusOf(records, def ? compareToDefinition(componentSpec(def, { def: m(def) }), specOfFacts(facts)) : null) };
};
const member = (b: Built, name: string): Node => (b.set.children as Node[]).find((c) => c.name === name)!;
/** The same set as a file that only uses the library sees it, with or without Prism3's records. */
const asLibrary = (set: Node, records: boolean): unknown => {
  const cut = (n: Node): unknown => new Proxy(n, { get: (t, k) => (k === 'getSharedPluginData' && !records ? () => '' : k === 'remote' ? true : k === 'children' && t === set ? (t.children as Node[]).map(cut) : Reflect.get(t, k, t)) });
  return cut(set);
};
const kinds = (r: Read): string[] => r.status.map((s) => (s.is === 'unknown' ? `unknown ${s.why}` : s.is));

console.log('the status of a component, and whether a sheet of it is out of date\n');

// THE BRAND. The house brand changes 16 definitions, Button among them.
const btn = await build('button', house);
const clean = await say(btn, house);
is(clean.status, [{ is: 'matches' }], 'brand/an unedited Button under the house brand matches, compared with the house brand\'s settings');
is([clean.records.members, clean.records.stamped, clean.records.recorded], [576, 576, 576], 'brand/all 576 variants carry a stamp and a record');
const wrongBrand = compareToDefinition(componentSpec(defOf('button'), { def: plain(defOf('button')) }), specOfFacts(clean.facts));
ok(wrongBrand.length > 0, `brand/against the plain definition the same Button differs (${wrongBrand.length} values), so a comparison with no brand would be false`);

// TWO EDITS ON ONE VARIANT, as in the spike: a padding and a label's color.
const NAME = 'appearance=filled, surface=default, inset=default, size=medium, state=rest, leading icon=false, trailing icon=false';
const v = member(btn, NAME), label = (v.children as Node[]).find((c) => c.name === 'label')!;
const bound = v.boundVariables as Record<string, unknown>, keepBound = bound.paddingLeft, keepPad = v.paddingLeft, keepFills = label.fills;
delete bound.paddingLeft; v.paddingLeft = 30;
label.fills = [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 1, g: 0, b: 0 } }];
const edited = await say(btn, house);
is(kinds(edited), ['edited'], 'edited/two edits on one variant of 576 read as edited by hand, and nothing else');
const e = edited.status[0] as Extract<Status, { is: 'edited' }>;
is([e.members, e.parts], [1, [{ part: 'root', members: 1 }, { part: 'label', members: 1 }]], 'edited/the variant and both layers are named');
is(e.values.map((d) => [d.part, d.what, d.got, d.members]), [['root', 'paddingLeft', '30', 1], ['label', 'ink', '#FF0000', 1]], 'edited/each value now');
is(e.values.map((d) => d.want), ['space/200', 'color/interactive/primary/on-fill'], 'edited/and what the definition says each was');
is(statusLines(e, 576).slice(0, 3), [STATUS_WORDS.edited, 'root, 1 of 576 variants', 'label, 1 of 576 variants'], 'edited/the lines a sheet shows');

// A color the layer sees through is not the definition's, though the variable is; and an added layer keeps its own name.
bound.paddingLeft = keepBound; v.paddingLeft = keepPad;
const held = (keepFills as { boundVariables: unknown }[])[0];
label.fills = keepFills; label.fills = [{ ...held, opacity: 0.5 }]; label.name = 'label (old)';
const seen = await say(btn, house), seenEdit = seen.status[0] as Extract<Status, { is: 'edited' }>;
is([seenEdit.parts.map((p) => p.part).sort(), seenEdit.parts.every((p) => p.part === 'root' || p.part === 'label' || specOfFacts(seen.facts).anatomy.some((a) => a.part === p.part))],
  [['label', 'label \\(old)', 'root'], true], 'edited/a layer with a bracket in its name is named as the reader names it');
label.name = 'label';
const faded = await say(btn, house), f = faded.status[0] as Extract<Status, { is: 'unknown' }>;
is([kinds(faded), f.values?.map((d) => [d.part, d.what, d.want, d.got.split('/').slice(1).join('/')])],
  [['unknown differs'], [['label', 'ink', 'color/interactive/primary/on-fill', 'color/interactive/primary/on-fill at 50%']]], 'differs/the right variable at half strength is not the definition\'s color, and its record leaves a paint\'s opacity out');
delete bound.paddingLeft; v.paddingLeft = 30;
label.fills = [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 1, g: 0, b: 0 } }];

// FROM ANOTHER FILE. This file's brand is not the library's, so it is never asked.
const away = async (set: unknown): Promise<Read> => say(btn, plain, set);
is(kinds(await away(asLibrary(btn.set, true))), ['edited', 'unknown library'], 'library/edited: its records name the edit, and its age can\'t be told');
is(kinds(await away(asLibrary(btn.set, false))), ['unknown unnamed'], 'library/no record: can\'t tell, never "no definition" or "edited"');
bound.paddingLeft = keepBound; v.paddingLeft = keepPad; label.fills = keepFills;
const lib = await away(asLibrary(btn.set, true));
is([kinds(lib), lib.records.plan], [['unknown library'], null], 'library/unedited: can\'t tell, and it is never laid against this file\'s brand');

// THE FINGERPRINT.
const at = fingerprintOf(specOfFacts(clean.facts)), kept = printText(at);
is(outOfDate(kept, fingerprintOf(specOfFacts(edited.facts))), ['spacing', 'color'], 'print/an edit moves the blocks it touches and no other');
const renamedIds = JSON.parse(JSON.stringify(lib.facts).replace(/"V:/g, '"VariableID:abc/')) as ComponentFacts;
ok(lib.facts.remote && JSON.stringify(renamedIds) !== JSON.stringify(lib.facts), 'print/the premise: from another file the ids differ');
is(outOfDate(kept, fingerprintOf(specOfFacts(renamedIds))), [], 'print/the same from another file: nothing is out of date');
is([outOfDate('', at), outOfDate('{"v":0}', at), outOfDate('null', at)], [null, null, null], 'print/one this build can\'t read says nothing, not "out of date"');

// OLDER: built under other settings than the file has now.
const old = await build('badge', plain);
is(kinds(await say(old, plain)), ['matches'], 'older/the premise: Badge matches the settings it was built with');
const later = (d: ComponentDef): ComponentDef => JSON.parse(JSON.stringify(plain(d)).replace(/"space\.150"/g, '"space.300"')) as ComponentDef;
const was = await say(old, later);
const o = was.status[0] as Extract<Status, { is: 'older' }>;
ok(kinds(was).join() === 'older' && o.members > 0 && o.values.some((d) => d.want === 'space/300' && d.got.endsWith('space/150')), `older/a definition that moved since, with both values (${kinds(was)}; ${o.members} variants, ${o.values?.length} values)`);
const first = (old.set.children as Node[])[0];
first.opacity = 0.5;
is(kinds(await say(old, later)), ['edited', 'older'], 'older/a component can be both');

// WHAT CAN'T BE TOLD, each with its reason.
const spare = async (change: (b: Built, m: Node) => void): Promise<string[]> => { const b = await build('badge', plain); change(b, (b.set.children as Node[])[0]); return kinds(await say(b, plain)); };
const put = (m: Node, k: string, x: string): void => (m.setSharedPluginData as (n: string, k: string, v: string) => void)(NS, k, x);
is(await spare((_, m) => put(m, BASELINE_KEY, '')), ['unknown unrecorded'], 'unrecorded/one variant with no record is enough');
is(await spare((_, m) => put(m, UNPROVEN_KEY, '1')), ['unknown unrecorded'], 'unrecorded/a record taken as the variant stood proves nothing');
is(await spare((b) => { for (const m of b.set.children as Node[]) { put(m, STAMP_KEY, ''); put(m, BASELINE_KEY, ''); } }), ['unknown unrecorded'], 'unrecorded/a component named as ours with no stamp');
is(await spare((b, m) => { for (const x of b.set.children as Node[]) if (x === m) put(x, STAMP_KEY, ''); }), ['edited'], 'edited/one variant with no stamp among ours was added by hand');
is(await spare((_, m) => put(m, UPDATING_KEY, '[]')), ['unknown partWay'], 'partWay/an update that stopped');
is(await spare((b) => { (b.set.children as Node[]).pop(); }), ['unknown absent'], 'absent/a variant gone, which a person or a newer definition explains');
is(await spare((b) => { b.set.name = 'My badge'; }), ['unknown renamed'], 'renamed/ours under a name no definition has');
{
  // An edit an update accepted: the stamp and the record both say nothing is wrong, and the value isn't the definition's.
  const b = await build('badge', plain), r = await say(b, plain);
  const d = compareToDefinition(componentSpec(defOf('badge'), { def: later(defOf('badge')) }), specOfFacts(r.facts));
  const s = statusOf(r.records, d);
  ok(s.length === 1 && s[0].is === 'unknown' && s[0].why === 'differs' && s[0].values.length === d.length, `unexplained/a value that differs with no record saying why is not put down to anyone (${s.map((x) => x.is)})`);
  is(statusOf(r.records, null).map((x) => x.is === 'unknown' && x.why), ['notCompared'], 'notCompared/no brand to compare with is no match');
}

// SOMEONE ELSE'S.
const theirs = { ...clean.records, def: null, stamped: 0, recorded: 0 };
is(statusOf(theirs, null), [{ is: 'none' }], 'none/a component of this file that Prism3 didn\'t make has no definition');
is(statusOf({ ...theirs, remote: true }, null).map((x) => x.is === 'unknown' && x.why), ['unnamed'], 'library/no record and no name of ours: still can\'t tell, since nobody has measured whether records travel');
is(Object.keys(STATUS_WORDS).length + Object.keys(STATUS_WORDS.why).length, 14, 'the words are all in one place: five statuses and eight reasons');

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
