/**
 * AN EDIT ON A SHAPE INSIDE AN ICON PRISM3 DRAWS STAYS (#7139), against the shim. The check listed it, and the update wrote Prism3's values back over it
 * with Keep chosen, then said the edit was kept.
 *
 *   npx tsx apps/plugin/test-drawn-shape-edits.ts
 *
 * Spinner's ring is two shapes, Tooltip's arrow is one, and an icon is a component of its own with the drawing as its root. Each is built by the real
 * executor, edited on one variant, and updated to plans that give every drawing another color, or another outline too. EXPECTED is typed: the edit,
 * and the new color on the shape beside it. ACTUAL is the shapes and the next check.
 *
 * Mutations, in `write-components.ts`, each failing by name:
 *   · the kept shapes not looked for (`mine` empty) → every `…, keep` and `…, accept`; looked for under a path with no root of its own → `icon/…`;
 *   · the color written over one → `…/a color, …`; the defaults → `…/an opacity, …`, `…/a shape hidden, …`, `…/a shadow, …`; the pinning → `…/its pinning, …`;
 *   · its drawing replaced all the same → `…, drawn again/…`; every shape of the drawing left, not the one alone → `beside it`; an
 *     edited shape not counted before it is passed over, so the next takes its opacity → `beside it`.
 */
import './fast-yield';
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type P = AnatomyPlan['root'];
type Any = any;
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }], SHADOW = [{ type: 'DROP_SHADOW', visible: true, radius: 4, color: { r: 0, g: 0, b: 0, a: 1 }, offset: { x: 0, y: 1 }, blendMode: 'NORMAL' }];
const nodesOf = (n: P): P[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** The same plans with every drawing in another color, so every variant is due; `drawn`: with every drawing changed too. */
const next = (l: AnatomyPlan[], drawn: boolean): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of nodesOf(q.root)) if (n.type === 'GLYPH') { if (n.descendantFills) n.descendantFills = 'color/keep/changed'; if (drawn) n.glyphSvg = n.glyphSvg!.replace(/ d="[^"]*"/g, ' d="M0 0L12 0L12 6L0 6Z"'); } return q; });
const world = async (id: string, plans: AnatomyPlan[]) => {
  const single = id === 'icon';
  const page: Page = { children: [] }, all = plans.flatMap((p) => nodesOf(p.root));
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'color/keep/changed'])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: single ? [] : [...new Set([SWAP_TARGET, ...all.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c), ...(single ? { liveComponents: true } : {}), page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  await applyComponentPlan(plans, api, single ? { emitAsComponents: true } : {});
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (single ? page.children.filter((n) => c.types.includes(String(n.type))) : c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (single ? page.children.filter((n: Any) => n.getSharedPluginData?.('prism3', 'memberStamp')) : (page.children.find((n) => n.type === 'COMPONENT_SET') as Any).children) as Any[];
  const glyph = (m: Any): Any => { const f = (n: Any): Any[] => (n.children ?? []).flatMap((c: Any) => [...(c.type === 'FRAME' && /Glyph$/.test(c.name) ? [c] : []), ...(c.type === 'INSTANCE' ? [] : f(c))]); return f(m)[0] ?? m; };
  const check = async (to: AnatomyPlan[]) => (await previewUpdate(host, [{ def: id, plans: to, ...(single ? { single: true as const } : {}) }])).sets[0]!;
  const run = async (to: AnatomyPlan[], handEdits: 'keep' | 'overwrite' | 'accept' = 'keep') => { const t = [{ def: id, plans: to, ...(single ? { single: true as const } : {}) }], pre = await previewUpdate(host, t), r = await applyUpdate(host, api, t, previewHashOf(pre), { choices: { handEdits } }); return { listed: pre.sets[0]!.handEdits.map((h) => `${h.member} ${h.path}`), o: r.outcomes[0]!, lines: applyVerdict(r).lines }; };
  return { members, glyph, check, run };
};

/** What a person set on a shape, and what it reads as after. */
const EDITS: [string, string, unknown][] = [['a color', 'fills', RED], ['an opacity', 'opacity', 0.4], ['a shape hidden', 'visible', false], ['a shadow', 'effects', SHADOW], ['its pinning', 'constraints', { horizontal: 'MIN', vertical: 'MAX' }]];
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const CHANGED = 'color/keep/changed', inkOf = (c: Any): string => String(c.fills?.[0]?.boundVariables?.color?.id ?? '').replace(/^V:/, '');

for (const [id, drawn] of [['spinner', false], ['tooltip', false], ['icon', false], ['spinner', true], ['icon', true]] as const) for (const [what, field, value] of EDITS) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
  const plans = plansOf(id).slice(0, 5), w = await world(id, plans), [m, ...rest] = w.members, c = w.glyph(m).children[0], others = rest.map((x) => w.glyph(x).children[0]), now = next(plans, drawn);
  c[field] = value;
  const r = await w.run(now, choice), kept = w.glyph(m).children.includes(c) && same(c[field], value), took = rest.every((x) => w.glyph(x).children.every((s: Any) => inkOf(s) === CHANGED)), redrawn = rest.filter((x, i) => w.glyph(x).children[0] !== others[i]).length;
  ok(r.listed.length === 1 && r.listed[0]!.startsWith(`${String(m.name).replace('icon/', 'name=')} `) && kept === (choice !== 'overwrite') && took && redrawn === (drawn ? rest.length : 0) && r.o.updated.length === plans.length,
    `#7139 ${id}${drawn ? ', drawn again' : ''}/${what}, ${choice}: ${choice === 'overwrite' ? 'Prism3\'s is put back' : 'it stays'}, and the other variants take the new drawing (${r.listed.join()}; ${kept ? 'there' : 'gone'}; ${took ? 'took it' : 'not'}; ${redrawn} redrawn; ${r.o.updated.length} updated)`);
  if (choice === 'overwrite') continue;
  // The update after that one. An edit accepted is listed again too where its set is due, which is how the update knows to keep it (#6969).
  const list = (await w.check(plans)).handEdits.length, two = await w.run(plans);
  ok(list === 1 && same(c[field], value) && two.o.updated.length === plans.length, `#7139 ${id}${drawn ? ', drawn again' : ''}/${what}, ${choice}, next update: it still stays (${list} listed; ${same(c[field], value) ? 'there' : 'gone'}; ${two.o.updated.length} updated)`);
}
{
  const plans = plansOf('spinner'), w = await world('spinner', plans), g = w.glyph(w.members[0]);
  g.children[0].opacity = 0.4;
  await w.run(next(plans, false));
  ok(g.children.length === 2 && g.children[0].opacity === 0.4 && inkOf(g.children[1]) === CHANGED && g.children[1].opacity === 1, `#7139 beside it: the ring's other shape takes the new color, and keeps the opacity its own path declares (${inkOf(g.children[1])}; ${g.children[1].opacity})`);
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
