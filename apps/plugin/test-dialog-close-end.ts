/**
 * DIALOG'S CLOSE BUTTON AT THE END EDGE (#6676), in a file that already holds the Dialog as it was. Against the shim.
 *
 *   npx tsx apps/plugin/test-dialog-close-end.ts
 *
 * THE FILE. Today's definition with its header packed at the start, as every build before #6676 drew it. It is updated
 * through `previewUpdate` and `applyUpdate`, as `main.ts` runs them.
 *
 * WHAT IS MEASURED. The space between the close button and each side of the header's padding box, read off the shim's nodes:
 * how the row packs, and whether a child fills it. EXPECTED is typed: none on the right, at all four `title` values.
 *
 * Mutations, each failing by name:
 *   · the definition's header packed at the start again → `update/none`, `fresh/none`;
 *   · the executor not writing how a row packs → `update/none`, `overwrite`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

const def = componentDefs.find((d) => d.id === 'dialog')!;
const plansOf = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
const parts = def.anatomy!.parts as Record<string, any>;
const was = { ...def, anatomy: { ...def.anatomy!, parts: { ...parts, header: { ...parts.header, layout: { ...parts.header.layout, justify: 'start' } } } } } as unknown as ComponentDef;
const OLD = plansOf(was), NOW = plansOf(def);
const TITLES = ['title', 'both', 'description', 'none'];

/** The shim's stand-in for a nested set has no icon property, so the button's own icon swap misses, as in `test-roundtrip.ts`. */
const SHIM_ICON = /close\.nestOverrides(?: ->|:) swap icon/;

type PN = AnatomyPlan['root'];
const nested = (n: PN): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...n.children.flatMap(nested)];
const world = async (from: AnatomyPlan[]) => {
  const all = [...OLD, ...NOW], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => nested(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(from, api);
  const misses = built.misses.filter((m) => !SHIM_ICON.test(m));
  if (misses.length) throw new Error(`premise: ${misses[0]}`);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets = [{ def: 'dialog', plans: NOW }];
  return {
    members: () => page.children.find((n) => n.type === 'COMPONENT_SET')!.children as Node[],
    check: async () => (await previewUpdate(host, targets)).sets[0],
    update: async (choices?: UpdateChoices) => { const pre = await previewUpdate(host, targets); return { set: pre.sets[0], res: await applyUpdate(host, api, targets, previewHashOf(pre), (choices ? { choices } : {}) as never) }; },
  };
};

const kids = (n: Node): Node[] => (n.children as Node[] | undefined) ?? [];
const kid = (n: Node, name: string): Node => kids(n).find((c) => c.name === name)!;
/** Which edge of the header the close button sits at. */
const edge = (m: Node): string => {
  const h = kid(m, 'header'), row = kids(h).filter((c) => c.visible !== false), i = row.findIndex((c) => c.name === 'close');
  if (i !== row.length - 1) return `child ${i} of ${row.length}`;
  if (row.some((c) => c.layoutGrow === 1)) return 'right';
  return h.primaryAxisAlignItems === 'MAX' ? 'right' : h.primaryAxisAlignItems === 'CENTER' ? 'middle' : 'left';
};
const titleOf = (m: Node): string => /title=(\w+)/.exec(String(m.name))![1];
const at = (ms: Node[], title: string): string => [...new Set(ms.filter((m) => titleOf(m) === title).map(edge))].join();
const idsOf = (n: Node): string[] => [String(n.id), ...(n.type === 'INSTANCE' ? [] : kids(n).flatMap(idsOf))];

const fresh = await world(NOW), w = await world(OLD);
ok(w.members().length === 64 && TITLES.map((t) => at(w.members(), t)).join(' ') === 'right right right left', `#6676 premise: the file holds 64 variants, with the close button at the left at title=none only (${TITLES.map((t) => at(w.members(), t)).join(' ')})`);
const ids = w.members().map(idsOf);
const run = await w.update();
const o = run.res.outcomes[0], left = [...o.misses, ...o.content].filter((m) => !SHIM_ICON.test(m));
ok(run.set.counts.update === 64 && run.set.handEdits.length === 0 && o.updated.length === 64 && o.skipped.length === 0 && left.length === 0, `#6676 verdict: ${o.updated.length} variants updated in place, and nothing else left to check (${left[0] ?? 'none'})`);
for (const t of TITLES) {
  ok(at(fresh.members(), t) === 'right', `#6676 fresh/${t}: a new Dialog has its close button at the right (${at(fresh.members(), t)})`);
  ok(at(w.members(), t) === 'right', `#6676 update/${t}: an unedited Dialog has it there on its next update (${at(w.members(), t)})`);
}
ok(JSON.stringify(w.members().map(idsOf)) === JSON.stringify(ids), '#6676 kept: every layer keeps its id');
const again = await w.check();
ok(again.counts.current === 64 && again.counts.update === 0, `#6676 current: a second run finds all 64 up to date (${JSON.stringify(again.counts)})`);

/* ── a header changed by hand ──────────────────────────────────────────────────────────────────────────── */
for (const handEdits of ['keep', 'overwrite'] as const) {
  const x = await world(OLD);
  const none = x.members().filter((m) => titleOf(m) === 'none'), mine = String(none[0].name), hid = String(none[1].name);
  kid(none[0], 'header').primaryAxisAlignItems = 'CENTER';
  kid(kid(none[1], 'header'), 'close').visible = false;
  const r = await x.update({ handEdits });
  const now = (name: string): Node => x.members().find((m) => m.name === name)!;
  const others = x.members().filter((m) => m.name !== mine && m.name !== hid);
  ok(r.set.handEdits.some((h) => h.member === mine) && r.set.handEdits.some((h) => h.member === hid), `#6676 ${handEdits}/named: the preview names both variants changed by hand (${r.set.handEdits.length} edits)`);
  ok(others.length === 62 && others.every((m) => edge(m) === 'right'), `#6676 ${handEdits}/others: the other 62 have the close button at the right`);
  if (handEdits === 'keep') ok(edge(now(mine)) === 'middle' && kid(kid(now(hid), 'header'), 'close').visible === false, `#6676 keep: a header centered by hand stays centered, and a close button hidden by hand stays hidden (${edge(now(mine))})`);
  else ok(edge(now(mine)) === 'right', `#6676 overwrite: chosen, the centered one goes to the right too (${edge(now(mine))})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
