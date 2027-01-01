/**
 * THE LIST OF EDITS A SET'S ROW OPENS (#5484, Q-HE3 A; `edit-list.ts`): which variant, which layer, what differs, theirs beside Prism3's.
 *
 *   npx tsx apps/plugin/test-edit-list.ts
 *
 * INDEPENDENCE (docs/34): what a person does, the words the list says for it and the value it had before are typed here, or read off the layer
 * before the edit, never off the list's own code. The file is the executor's own build of Tag on the shim.
 *
 * WHAT IT HOLDS: every edit the check counts is in the list, past any cap; "Prism3's" is what Overwrite then writes, for each kind of edit; a variant
 * with a layer added or removed says it is left whole, and it is, on Overwrite too; an id finds the layer on the canvas; and only the panel's own check makes it.
 *
 * Mutations this fails by name:
 *   · the added and removed layers left out of the list (`...top.map` dropped in `editList`) → `layer added`, `layer removed`, `renamed`, `never short`;
 *   · `left` said of the added layer alone → `renamed`;
 *   · an opacity said to go back to nothing (`BARE.opacity` = 'None') → `faded`;
 *   · the list made whether or not it is asked for → `only for the panel`;
 *   · `zeroOpacity` not read → `shown where Prism3 keeps it invisible`;
 *   · an edit with nothing to say of it dropped (`UNSURE` returned as no fields) → `an older record`, `an older record, beside an added layer`;
 *   · each variable's name asked of Figma again → `names`;
 *   · `unlist` not read by `plan` (`update-apply.ts`) → `stop listing`; recorded for every variant → the same; `heldOf` counting those → `stop listing and Kept edits`;
 *   · what an earlier run held back carried whole (`listed` not read by `ledgerAfter`) → `after an earlier Keep mine`; `unlist` read whatever the choice → `goes with Keep mine alone`;
 *   · `whole` not marked → `kept whole`; marked on every variant → `kept whole, only there`;
 *   · a layer Figma won't read let through (`idAt`'s catch dropped) → `deleted meanwhile`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { causeSink, checkedSetOf, previewUpdate, type UpdateTarget } from './src/update-plan';
import { variantWords } from './src/edit-list';
import { BASELINE_KEY, UNPROVEN_KEY } from './src/member-baseline';
import { applyUpdate, applyVerdict, ledgerAfter, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
causeSink.log = () => {};
type PlanNode = AnatomyPlan['root'];
const comps = (n: PlanNode): string[] => [n.swapTarget, n.nestTarget, ...(n.children ?? []).flatMap(comps)].filter((x): x is string => !!x);
const world = async (id: string) => {
  const plans = figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }), page: Page = { children: [] };
  const api = makeShim({ vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'space/999'])], styles: [...new Set(['mine/label', ...plans.flatMap((p) => planTextStyles(p.root))])],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'icon/checkmark', ...plans.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural
  await applyComponentPlan(plans, api);
  const sets = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT_SET');
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? sets() : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets: UpdateTarget[] = [{ def: id, plans }];
  const check = async (lists = true, on: readonly UpdateTarget[] = targets) => previewUpdate(host, on, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, lists);
  return { api, host, plans, members: sets()[0]!.children as Node[], check,
    list: async (on?: AnatomyPlan[]) => checkedSetOf((await check(true, on ? [{ def: id, plans: on }] : targets)).sets[0]!, id).list ?? [],
    run: async (handEdits: 'keep' | 'overwrite') => applyUpdate(host, api, targets, previewHashOf(await check(false)), { choices: { handEdits } }) };
};
type W = Awaited<ReturnType<typeof world>>;
const kid = (n: Node, path: string): any => (path === '.' ? n : path.split('/').reduce((a, s) => (a.children as Node[]).find((c) => c.name === s)!, n)); // eslint-disable-line @typescript-eslint/no-explicit-any
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0.1, b: 0.1 } }];
const MEMBER = 'type=select, selection=unselected, size=medium, state=rest', SAID = 'select · unselected · medium · rest';
const at = (w: W, name = MEMBER): Node => w.members.find((m) => m.name === name)!;
const L = 'content/labelCheck/label', B = 'content/labelCheck';
const varOf = (n: any, f: string): string | undefined => { const b = n.boundVariables?.[f]; return (Array.isArray(b) ? b[0] : b)?.id; }; // eslint-disable-line @typescript-eslint/no-explicit-any
const paintVar = (n: any, f: string): string | null => n[f]?.[0]?.boundVariables?.color?.id ?? null; // eslint-disable-line @typescript-eslint/no-explicit-any

/** What is done, on which layer, the words the list says, and what that setting reads as on the layer, to compare before the edit and after Overwrite. */
type Kind = { kind: string; def?: string; member?: string; said?: string; path: string; edit: (n: any, w: W) => void | Promise<void>; what: string; yours?: string; prism3?: string; read: (n: any) => unknown }; // eslint-disable-line @typescript-eslint/no-explicit-any
const PENDING = 'appearance=filled, surface=default, inset=default, size=medium, state=pending, leading icon=false, trailing icon=false';
const KINDS: Kind[] = [
  { kind: 'recolored words', path: L, edit: (n) => { n.fills = RED; }, what: 'Color', yours: '#CC1A1A', prism3: 'color/interactive/neutral/text/rest', read: (n) => paintVar(n, 'fills') },
  { kind: 'a fill where there was none', path: B, edit: (n) => { n.fills = RED; }, what: 'Color', yours: '#CC1A1A', prism3: 'None', read: (n) => (n.fills ?? []).length },
  { kind: 'a border', path: B, edit: (n) => { n.strokes = RED; }, what: 'Border color', yours: '#CC1A1A', prism3: 'None', read: (n) => (n.strokes ?? []).length },
  { kind: 'faded', path: B, edit: (n) => { n.opacity = 0.4; }, what: 'Opacity', yours: '40%', prism3: '100%', read: (n) => n.opacity ?? 1 },
  { kind: 'hidden', path: B, edit: (n) => { n.visible = false; }, what: 'Visibility', yours: 'Hidden', prism3: 'Shown', read: (n) => n.visible ?? true },
  { kind: 'another gap', path: 'content', edit: async (n, w) => { n.setBoundVariable('itemSpacing', (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith('/space/999'))); }, what: 'Gap', yours: 'space/999', prism3: 'space/100', read: (n) => varOf(n, 'itemSpacing') },
  { kind: 'its own type size', path: L, edit: (n) => { n.textStyleId = ''; n.fontSize = 31; }, what: 'Text style', yours: 'None', prism3: 'label/md/emphasis', read: (n) => n.textStyleId },
  { kind: 'a shadow', path: B, edit: (n) => { n.effects = [{ type: 'DROP_SHADOW', visible: true, radius: 4 }]; }, what: 'Effect', yours: 'Its own', prism3: 'None', read: (n) => (n.effects ?? []).length },
  { kind: 'another text style', path: L, edit: async (n, w) => { n.textStyleId = (await w.api.getLocalTextStylesAsync()).find((x: { name: string }) => x.name.endsWith('mine/label')).id; }, what: 'Text style', yours: 'mine/label', prism3: 'label/md/emphasis', read: (n) => n.textStyleId },
  { kind: 'another icon', member: 'type=select, selection=selected, size=medium, state=rest', said: 'select · selected · medium · rest', path: 'content/labelCheck/checkGlyph', edit: (n, w) => { n.swapComponent((w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[]).find((c) => c.name === 'icon/checkmark')); }, what: 'Component', yours: 'icon/checkmark', prism3: 'icon/check', read: (n) => n.mainComponent?.name },
  // The label under a pending button's spinner is kept for its room, and never seen.
  { kind: 'shown where Prism3 keeps it invisible', def: 'button', member: PENDING, path: 'label', edit: (n) => { n.opacity = 0.5; }, what: 'Opacity', yours: '50%', prism3: '0%', read: (n) => n.opacity },
  { kind: 'aligned', path: 'content', edit: (n) => { n.primaryAxisAlignItems = 'MAX'; }, what: 'Alignment', read: (n) => n.primaryAxisAlignItems },
];
console.log('the list of edits a set\'s row opens (#5484)');
await Promise.all(KINDS.map(async (k) => {
  const w = await world(k.def ?? 'tag'), n = kid(at(w, k.member), k.path), was = JSON.stringify(k.read(n));
  await k.edit(n, w);
  const l = await w.list(), e = l[0], f = e?.fields[0], name = k.path.split('/').pop();
  await w.run('overwrite');
  ok(l.length === 1 && e?.variant === (k.said ?? (k.member ? variantWords(k.member) : SAID)) && e.layer === name && e.id === n.id && !e.did && !e.left && e.fields.length === 1 && f?.what === k.what && f.yours === k.yours && f.prism3 === k.prism3 && JSON.stringify(k.read(kid(at(w, k.member), k.path))) === was,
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
  const r = (await w.check()).sets[0]!, l = checkedSetOf(r, 'button').list ?? [];
  ok(new Set(l.map((e) => `${e.id}`)).size === 1152 && l.length === 1152 && l.filter((e) => e.did === 'added').length === 576 && l.filter((e) => e.fields[0]?.what === 'Opacity').length === 576, `#5484 never short: two edits on each of Button's 576 variants, all 1,152 in the list (${l.length})`);
  const agents = (await w.check(false)).sets[0]!;
  ok(!('editList' in agents) && !('list' in checkedSetOf(agents, 'button')) && agents.previewHash === r.previewHash, '#5484 only for the panel: a check that doesn\'t ask, an agent\'s or a run\'s own, makes no list, and its hash is the same');
}
/** What the two choices do in the file (#5484, Q-HE2 A): a run with `choices` on a new version that recolors every label, beside two recolored by hand. */
const A = 'type=select, selection=unselected, size=medium, state=rest', B2 = 'type=select, selection=unselected, size=medium, state=hover', BLUE = 'color/interactive/primary/indicator/rest';
const look = (n: any): unknown => [n.name, n.fills, n.strokes, n.opacity, n.boundVariables, n.primaryAxisAlignItems, n.textStyleId, (n.children ?? []).map(look)]; // eslint-disable-line @typescript-eslint/no-explicit-any
const chosen = async (pick: { handEdits: 'keep' | 'overwrite'; unlist?: string[] }, change: (q: AnatomyPlan, w: W) => void = (q) => { const t = kid(q.root as unknown as Node, L); if (t) t.paints = { ...t.paints, fills: BLUE }; }) => {
  const w = await world('tag'), next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; change(q, w); return q; }), on = [{ def: 'tag', plans: next }];
  for (const m of [A, B2]) kid(at(w, m), L).fills = RED;
  const before = await w.list(next);
  const res = await applyUpdate(w.host, w.api, on, previewHashOf(await w.check(false, on)), { choices: { sets: { tag: pick } } });
  return { before, after: await w.list(next), tree: JSON.stringify(w.members.map(look)), records: JSON.stringify(w.members.map((m) => [BASELINE_KEY, UNPROVEN_KEY].map((k) => (m as any).getSharedPluginData('prism3', k)))), /* eslint-disable-line @typescript-eslint/no-explicit-any */ out: res.outcomes[0]!, line: applyVerdict(res).lines.join(' / ') };
};
{
  const [keep, one, all, odd] = await Promise.all([chosen({ handEdits: 'keep' }), chosen({ handEdits: 'keep', unlist: [A] }), chosen({ handEdits: 'keep', unlist: [A, B2] }), chosen({ handEdits: 'keep', unlist: ['no such variant'] })]);
  const names = (x: { after: { member: string }[] }): string => JSON.stringify(x.after.map((e) => e.member).sort());
  ok(JSON.stringify(keep.before.map((e) => e.member).sort()) === JSON.stringify([A, B2].sort()) && names(keep) === JSON.stringify([A, B2].sort()) && names(one) === JSON.stringify([B2]) && names(all) === '[]',
    `#5484 stop listing: the variant it was chosen on is no longer listed, and the other still is; on both, neither is; with none, both are (${names(keep)}; ${names(one)}; ${names(all)})`);
  ok(keep.tree.includes('"r":0.8') && one.tree === keep.tree && all.tree === keep.tree && odd.tree === keep.tree, '#5484 stop listing writes nothing else: every layer of every variant is as Keep mine leaves it');
  ok(keep.out.held?.members.length === 2 && one.out.held?.members.length === 1 && all.out.held === undefined && names(odd) === names(keep) && odd.out.held?.members.length === 2,
    `#5484 stop listing and Kept edits: what the set holds back is counted without it, and a name no variant has changes nothing (${JSON.stringify([keep.out.held, one.out.held, all.out.held])})`);
  ok(/2 hand edits kept(?!,)/.test(keep.line) && /2 hand edits kept, 1 of them no longer listed/.test(one.line) && /2 hand edits kept, no longer listed/.test(all.line), `#5484 stop listing said: the result counts the edits that stopped being listed (${one.line})`);
}
{
  // The usual way there: an earlier Keep mine run put the set under Kept edits, and its members hold today's plan, so this run finds no conflict of its own.
  const w = await world('tag'), on = [{ def: 'tag', plans: w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan, t = kid(q.root as unknown as Node, L); if (t) t.paints = { ...t.paints, fills: BLUE }; return q; }) }];
  for (const m of [A, B2]) kid(at(w, m), L).fills = RED;
  let was: Parameters<typeof ledgerAfter>[2] = {};
  const go = async (unlist: string[]): Promise<number | null> => {
    const res = await applyUpdate(w.host, w.api, on, previewHashOf(await w.check(false, on)), { choices: { sets: { tag: { handEdits: 'keep', ...(unlist.length ? { unlist } : {}) } } } });
    was = ledgerAfter(res.outcomes, () => ({ def: 'd', rev: 1, engine: 'e' }), was);
    return was!.tag?.held?.members ?? null;
  };
  const got = [await go([]), await go([]), await go([A]), await go([B2])];
  ok(JSON.stringify(got) === '[2,2,1,null]' && was!.tag !== undefined, `#5484 stop listing after an earlier Keep mine: two variants held back, still two after another Keep mine, one once the first stops being listed, and with the last the set leaves Kept edits (${JSON.stringify(got)})`);
  const all = await chosen({ handEdits: 'overwrite' }), named = await chosen({ handEdits: 'overwrite', unlist: [A] });
  ok(named.tree === all.tree && named.records === all.records && named.out.unlisted === undefined && !named.tree.includes('"r":0.8'), '#5484 stop listing goes with Keep mine alone: under Use Prism3\'s a name is ignored, and what is written and recorded is the same');
}
{
  const add = (q: AnatomyPlan): void => { kid(q.root as unknown as Node, 'content').children.push({ name: 'extra', type: 'FRAME', bound: {}, children: [] }); };
  const keep = await chosen({ handEdits: 'keep' }, add), un = await chosen({ handEdits: 'keep', unlist: [A] }, add);
  ok(keep.before.length === 2 && keep.before.every((e) => e.whole === true) && un.tree === keep.tree && un.after.some((e) => e.member === A), `#5484 kept whole: where the update adds a layer, each edit says Keep mine leaves its variant whole, and it does, with its edits still listed (${JSON.stringify(keep.before.map((e) => e.whole))})`);
  const w = await world('tag'); kid(at(w, A), L).fills = RED;
  const plain = await w.list();
  ok(plain.length === 1 && !plain[0]!.whole, '#5484 kept whole, only there: where no layer comes or goes, nothing says so');
}
/** The record as one from before #5266 left it: no fields. */
const aged = (m: Node): void => { const n = m as any, b = JSON.parse(n.getSharedPluginData('prism3', BASELINE_KEY)); delete b.fields; delete b.fv; n.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b)); }; // eslint-disable-line @typescript-eslint/no-explicit-any
const UNSURE = [{ what: 'Prism3 can’t tell which setting' }];
for (const newer of [false, true]) {
  // A new version recolors the same layer. The color in the file is then Prism3's own earlier one, never "yours".
  const w = await world('tag'), m = at(w), l = kid(m, L);
  aged(m); l.textAlignHorizontal = 'RIGHT';
  const next = w.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const t = kid(q.root as unknown as Node, L); if (newer && t) t.paints = { fills: 'color/interactive/primary/text/rest' }; return q; });
  const got = await w.list(next);
  ok(got.length === 1 && got[0]!.id === l.id && got[0]!.layer === 'label' && JSON.stringify(got[0]!.fields) === JSON.stringify(UNSURE), `#5484 an older record${newer ? ', and a new version' : ''}: the layer is listed, and what moved on it is said to be unknown, never guessed (${JSON.stringify(got)})`);
}
{
  const w = await world('tag'), m = at(w), f = w.api.createFrame() as Node;
  aged(m); f.name = 'note'; kid(m, 'content').appendChild(f); kid(m, 'content').primaryAxisAlignItems = 'MAX';
  const l = await w.list(), handEdits = (await w.check()).sets[0]!.handEdits.map((h) => h.path).sort();
  ok(JSON.stringify(handEdits) === '["content","content/note"]' && l.length === 2 && l[0]!.layer === 'note' && l[1]!.layer === 'content' && JSON.stringify(l[1]!.fields) === JSON.stringify(UNSURE), `#5484 an older record, beside an added layer: the box around it is listed too, since nothing shows that only its layers moved (${JSON.stringify(l)})`);
}
{
  // Reading a variable's name is a call into Figma. The check reads each once for the file, so the list has to add none.
  const w = await world('button'), vars = await w.api.variables.getLocalVariablesAsync() as { name: string }[];
  let names = 0;
  for (const v of vars) { const name = v.name; Object.defineProperty(v, 'name', { configurable: true, get: () => { names++; return name; } }); }
  w.api.variables.getLocalVariablesAsync = async () => vars;
  for (const m of w.members) kid(m, 'label').fills = RED;
  names = 0; await w.check(false); const without = names;
  names = 0; const l = checkedSetOf((await w.check()).sets[0]!, 'button').list ?? [], withIt = names;
  ok(without > 0 && l.length === 576 && l.every((e) => e.fields[0]?.prism3Color) && withIt === without, `#5484 names: 576 recolored labels listed, each with Prism3's color, with no variable's name asked for again (${without} without the list, ${withIt} with it)`);
}
{
  // Figma throws on any read of a deleted layer. The check has read this one by the time it lists the edits, and hands the thread back in between.
  const w = await world('tag'), m = at(w), l = kid(m, L), gone = (): never => { throw new Error(`in get_id: The node with id "${l.id}" does not exist`); };
  l.fills = RED;
  const read = (await w.check(false)).sets[0]!, was = l.id;
  let listed = false;
  const id = Object.getOwnPropertyDescriptor(l, 'id');
  Object.defineProperty(l, 'id', { configurable: true, get: () => (/edit-list/.test(new Error().stack ?? '') ? (listed = true, gone()) : was) });
  const r = await w.check(), s = r.sets[0], got = s ? checkedSetOf(s, 'tag').list ?? [] : [];
  if (id) Object.defineProperty(l, 'id', id);
  ok(listed && !r.refused.length && s?.previewHash === read.previewHash && got.length === 1 && got[0]!.id === m.id && got[0]!.fields[0]?.yours === '#CC1A1A', `#5484 deleted meanwhile: a layer Figma won't read as the list is made is still listed, shown as its variant, and the set is checked as it was (${JSON.stringify(r.refused)}; ${JSON.stringify(got)})`);
}
{
  const w = await world('tag');
  ok((await w.list()).length === 0 && !('list' in checkedSetOf((await w.check()).sets[0]!, 'tag')), '#5484 untouched: a set nobody edited has no list');
}
console.log(`\n${executed - failed}/${executed} assertions passed`);
if (failed) process.exit(1);
