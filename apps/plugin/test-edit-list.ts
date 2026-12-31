/**
 * THE LIST OF EDITS A SET'S ROW OPENS (#5484, Q-HE3 A; `edit-list.ts`): which variant, which layer, what differs, theirs beside Prism3's.
 *
 *   npx tsx apps/plugin/test-edit-list.ts
 *
 * INDEPENDENCE (docs/34): what a person does, the words the list says for it and the value it had before are typed here, or read off the layer
 * before the edit, never off the list's own code. The file is the executor's own build of Tag on the shim.
 *
 * WHAT IT HOLDS: every edit the check counts is in the list, past any cap; "Prism3's" is what Overwrite then writes, for each kind of edit; a variant
 * with a layer added or removed says it is left whole, and it is, on Overwrite too; an id finds the layer on the canvas; and no agent is sent the list.
 *
 * Mutations this fails by name:
 *   · the added and removed layers left out of the list (`...top.map` dropped in `editList`) → `layer added`, `layer removed`, `renamed`, `never short`;
 *   · `left` said of the added layer alone → `renamed`;
 *   · an opacity said to go back to nothing (`BARE.opacity` = 'None') → `faded`;
 *   · the list left in what an agent is sent (`sentOf`) → `an agent`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { causeSink, checkedSetOf, previewUpdate, sentOf, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
causeSink.log = () => {};
type PlanNode = AnatomyPlan['root'];
const comps = (n: PlanNode): string[] => [n.swapTarget, n.nestTarget, ...(n.children ?? []).flatMap(comps)].filter((x): x is string => !!x);
const world = async (id: string) => {
  const plans = figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }), page: Page = { children: [] };
  const api = makeShim({ vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'space/999'])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'icon/checkmark', ...plans.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural
  await applyComponentPlan(plans, api);
  const sets = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT_SET');
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? sets() : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets: UpdateTarget[] = [{ def: id, plans }];
  const check = async () => previewUpdate(host, targets);
  return { api, members: sets()[0]!.children as Node[], check,
    list: async () => checkedSetOf((await check()).sets[0]!, id).list ?? [],
    run: async (handEdits: 'keep' | 'overwrite') => applyUpdate(host, api, targets, previewHashOf(await check()), { choices: { handEdits } }) };
};
type W = Awaited<ReturnType<typeof world>>;
const kid = (n: Node, path: string): any => (path === '.' ? n : path.split('/').reduce((a, s) => (a.children as Node[]).find((c) => c.name === s)!, n)); // eslint-disable-line @typescript-eslint/no-explicit-any
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0.1, b: 0.1 } }];
const MEMBER = 'type=select, selection=unselected, size=medium, state=rest', SAID = 'select · unselected · medium · rest';
const at = (w: W): Node => w.members.find((m) => m.name === MEMBER)!;
const L = 'content/labelCheck/label', B = 'content/labelCheck';
const varOf = (n: any, f: string): string | undefined => { const b = n.boundVariables?.[f]; return (Array.isArray(b) ? b[0] : b)?.id; }; // eslint-disable-line @typescript-eslint/no-explicit-any
const paintVar = (n: any, f: string): string | null => n[f]?.[0]?.boundVariables?.color?.id ?? null; // eslint-disable-line @typescript-eslint/no-explicit-any

/** What is done, on which layer, the words the list says, and what that setting reads as on the layer, to compare before the edit and after Overwrite. */
type Kind = { kind: string; path: string; edit: (n: any, w: W) => void | Promise<void>; what: string; yours?: string; prism3?: string; read: (n: any) => unknown }; // eslint-disable-line @typescript-eslint/no-explicit-any
const KINDS: Kind[] = [
  { kind: 'recolored words', path: L, edit: (n) => { n.fills = RED; }, what: 'Color', yours: '#CC1A1A', prism3: 'color/interactive/neutral/text/rest', read: (n) => paintVar(n, 'fills') },
  { kind: 'a fill where there was none', path: B, edit: (n) => { n.fills = RED; }, what: 'Color', yours: '#CC1A1A', prism3: 'None', read: (n) => (n.fills ?? []).length },
  { kind: 'a border', path: B, edit: (n) => { n.strokes = RED; }, what: 'Border color', yours: '#CC1A1A', prism3: 'None', read: (n) => (n.strokes ?? []).length },
  { kind: 'faded', path: B, edit: (n) => { n.opacity = 0.4; }, what: 'Opacity', yours: '40%', prism3: '100%', read: (n) => n.opacity ?? 1 },
  { kind: 'hidden', path: B, edit: (n) => { n.visible = false; }, what: 'Visibility', yours: 'Hidden', prism3: 'Shown', read: (n) => n.visible ?? true },
  { kind: 'another gap', path: 'content', edit: async (n, w) => { n.setBoundVariable('itemSpacing', (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/999'))); }, what: 'Gap', yours: 'space/999', prism3: 'space/100', read: (n) => varOf(n, 'itemSpacing') },
  { kind: 'its own type size', path: L, edit: (n) => { n.textStyleId = ''; n.fontSize = 31; }, what: 'Text style', yours: 'None', prism3: 'label/md/emphasis', read: (n) => n.textStyleId },
  { kind: 'a shadow', path: B, edit: (n) => { n.effects = [{ type: 'DROP_SHADOW', visible: true, radius: 4 }]; }, what: 'Effect', yours: 'Its own', prism3: 'None', read: (n) => (n.effects ?? []).length },
  { kind: 'aligned', path: 'content', edit: (n) => { n.primaryAxisAlignItems = 'MAX'; }, what: 'Alignment', read: (n) => n.primaryAxisAlignItems },
];
console.log('the list of edits a set\'s row opens (#5484)');
await Promise.all(KINDS.map(async (k) => {
  const w = await world('tag'), n = kid(at(w), k.path), was = JSON.stringify(k.read(n));
  await k.edit(n, w);
  const l = await w.list(), e = l[0], f = e?.fields[0], name = k.path.split('/').pop();
  await w.run('overwrite');
  ok(l.length === 1 && e?.variant === SAID && e.layer === name && e.id === n.id && !e.did && !e.left && e.fields.length === 1 && f?.what === k.what && f.yours === k.yours && f.prism3 === k.prism3 && JSON.stringify(k.read(kid(at(w), k.path))) === was,
    `#5484 ${k.kind}: listed once, by variant, layer, setting and both values, and Overwrite puts the setting back (${JSON.stringify(l)})`);
}));
{
  const w = await world('tag'), m = at(w);
  (m as any).fills = RED; // eslint-disable-line @typescript-eslint/no-explicit-any
  const l = await w.list();
  ok(l.length === 1 && l[0]!.layer === undefined && l[0]!.id === m.id && l[0]!.fields[0]?.yours === '#CC1A1A' && l[0]!.fields[0]?.yoursColor === '#CC1A1A', `#5484 the variant's own box: listed with no layer name, and shown as the variant (${JSON.stringify(l)})`);
}
{
  const w = await world('tag'), m = at(w), f = w.api.createFrame() as Node;
  f.name = 'note'; kid(m, 'content').appendChild(f);
  const l = await w.list();
  await w.run('overwrite');
  ok(l.length === 1 && l[0]!.left === true && l[0]!.did === 'added' && l[0]!.layer === 'note' && l[0]!.id === f.id && (kid(m, 'content').children as Node[]).includes(f), `#5484 layer added: listed alone, not the box around it, as one that stays, and Overwrite leaves it (${JSON.stringify(l)})`);
}
{
  const w = await world('tag'), m = at(w);
  kid(m, 'content/leadingVisual').remove();
  const l = await w.list();
  await w.run('overwrite');
  ok(l.length === 1 && l[0]!.left === true && l[0]!.did === 'removed' && l[0]!.layer === 'leadingVisual' && l[0]!.id === m.id && (kid(m, 'content').children as Node[]).length === 1, `#5484 layer removed: listed as one that stays, shown as the variant it was in, and Overwrite doesn't bring it back (${JSON.stringify(l)})`);
}
{
  const w = await world('tag'), m = at(w);
  kid(m, B).name = 'mine'; kid(m, 'content').primaryAxisAlignItems = 'MAX';
  const l = await w.list();
  await w.run('overwrite');
  ok(l.length === 3 && l.every((e) => e.left) && kid(m, 'content').primaryAxisAlignItems === 'MAX' && l.some((e) => e.did === 'added' && e.layer === 'mine') && l.some((e) => e.did === 'removed' && e.layer === 'labelCheck') && l.some((e) => e.layer === 'content' && e.fields.length === 1 && e.fields[0]!.what === 'Alignment'),
    `#5484 renamed, beside an edit on the box around it: the new layer, the one that went, and the box's own edit are each listed, all as left whatever is chosen, and Overwrite leaves them (${JSON.stringify(l)})`);
}
{
  // 576 is Button's, typed. A list cut short would let an update write over an edit nobody was shown.
  const w = await world('button');
  for (const m of w.members as any[]) { m.opacity = 0.5; const f = w.api.createFrame() as Node; f.name = 'my note'; m.appendChild(f); } // eslint-disable-line @typescript-eslint/no-explicit-any
  const r = (await w.check()).sets[0]!, l = checkedSetOf(r, 'button').list ?? [], sent = sentOf(r);
  ok(new Set(l.map((e) => `${e.id}`)).size === 1152 && l.length === 1152 && l.filter((e) => e.did === 'added').length === 576 && l.filter((e) => e.fields[0]?.what === 'Opacity').length === 576, `#5484 never short: two edits on each of Button's 576 variants, all 1,152 in the list (${l.length})`);
  ok(!JSON.stringify(sent).includes('editList') && sent.handEdits.length === 500 && !('editList' in sentOf({ ...r, handEdits: r.handEdits.slice(0, 3) })), '#5484 an agent: what it is sent holds no list, whether its own lists are cut or not');
}
{
  const w = await world('tag');
  ok((await w.list()).length === 0 && !('list' in checkedSetOf((await w.check()).sets[0]!, 'tag')), '#5484 untouched: a set nobody edited has no list');
}
console.log(`\n${executed - failed}/${executed} assertions passed`);
if (failed) process.exit(1);
