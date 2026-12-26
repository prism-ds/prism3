/**
 * A TRIAL FOR #2456, NOT A SUITE AND NOT FOR MERGE. What Update does to a file built from main's Toast when its text layer
 * becomes a nested Title. The plans beside it are the projector's output: main's Toast, the trial, and main's Toast with
 * only its `message` property gone. Runs on the offline stand-in, not in Figma.
 *
 *   npx tsx apps/plugin/trial-2456/probe.ts nested|no-record|no-property|control
 *
 * nested: as a PR would ship it, with the ledger entry the renames lint demands. no-record: a set with no record of which
 * properties Prism3 made, and no entry, so the update does rebuild the text. control: an ordinary update of main's Toast.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENT_RENAMES } from '@prism3/engine';
import { readFileSync } from 'node:fs';
import { makeShim, type Node, type Page } from '../component-shim';
import { planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { recordMade } from '../src/made-properties';
import { SWAP_TARGET } from '../src/build-deps';
import { applyComponentPlan } from '../src/write-components';
import { previewUpdate, previewVerdict, type UpdateTarget } from '../src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from '../src/update-apply';
const HERE = dirname(fileURLToPath(import.meta.url));
const read = (f: string): AnatomyPlan[] => JSON.parse(readFileSync(join(HERE, f), 'utf8'));
const MODE = process.argv[2] ?? 'nested';
const old = read('toast-main.json');
const next = MODE === 'control' ? read('toast-main.json').map((p) => { p.root.paints = { ...p.root.paints, fills: 'color/keep/changed' }; return p; }) : read(MODE === 'no-property' ? 'toast-no-property.json' : 'toast-nested.json');
const log = console.log; console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };
const comps = (n: any): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget && n.nestTarget !== 'title' ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o: any) => o.type === 'INSTANCE_SWAP').map((o: any) => o.value), ...(n.children ?? []).flatMap(comps)];
const all = [...old, ...next], u = <T,>(x: T[]) => [...new Set(x)];
const LEDGER = [...COMPONENT_RENAMES, ...(MODE === 'control' || MODE === 'no-record' ? [] : [{ def: 'toast', kind: 'property', property: 'message', issue: 2456 }])] as any;
const RED = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1, visible: true }];
const TITLE = 'ramp=body, size=small, weight=regular, surface=inverse';
const world = async () => {
  const page: Page = { children: [] };
  const api = makeShim({ vars: u(['space/0', ...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])]), styles: u(all.flatMap((p) => planTextStyles(p.root))), effects: u(all.flatMap((p) => planEffectStyles(p.root))),
    comps: u([SWAP_TARGET, ...all.flatMap((p) => comps(p.root))]), fileNodes: [{ name: 'title', type: 'COMPONENT_SET', variants: [TITLE] }], componentProps: { 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: '73:1' } } }, compTexts: { title: { 'title text': 'Title' }, button: { label: 'Button' } }, page, liveRoot: true, identities: true } as any) as any;
  const b = await applyComponentPlan(old, api); log('  build misses', b.misses.length, b.misses.slice(0, 3));
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as any; if (MODE !== 'no-record') recordMade(set, old, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: any) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const m = (i: string) => set.children.find((c: any) => c.name === `intent=${i}`);
  // Placed copies: property values held by the property's id, layer changes held by the main's own layer node.
  const placed = new Map<any, any[]>();
  const place = (intent: string, props: Record<string, unknown> = {}, layer: Record<string, unknown> = {}) => {
    const main = m(intent), idOf = (k: string) => k.slice(k.lastIndexOf('#')), own: Record<string, unknown> = {}, over = new Map<any, any>();
    const defs = () => set.componentPropertyDefinitions as Record<string, any>;
    for (const [k, v] of Object.entries(props)) own[idOf(Object.keys(defs()).find((x) => x.split('#')[0] === k)!)] = v;
    const text = find(main, 'message'); if (Object.keys(layer).length) over.set(text, layer);
    const i: any = { type: 'INSTANCE', id: `I:${Math.random()}`, name: 'toast', mainComponent: main, children: [], async getMainComponentAsync() { return main; },
      get componentProperties() { return Object.fromEntries(Object.entries(defs()).filter(([, d]) => d.type !== 'VARIANT').map(([k, d]) => [k, { type: d.type, value: idOf(k) in own ? own[idOf(k)] : d.defaultValue }])); },
      setProperties(p: any) { for (const [k, v] of Object.entries(p)) { if (!defs()[k]) throw new Error('no ' + k); own[idOf(k)] = v; } } };
    i.shows = () => { const t = find(main, 'message') ?? find(main, 'title'); const o = over.get(t) ?? {};
      const prop = Object.entries(i.componentProperties).find(([k]) => k === t.componentPropertyReferences?.characters)?.[1] as any;
      const words = t.type === 'TEXT' ? prop?.value ?? t.characters : Object.values(t.componentProperties as any).map((x: any) => x.value)[0];
      return `${t.type} "${words}"${o.fills ? ' red' : ''}${o.textStyleId ? ' restyled' : ''}${o.visible === false ? ' hidden' : ''}`; };
    placed.set(main, [...(placed.get(main) ?? []), i]); main.getInstancesAsync = async () => placed.get(main) ?? [];
    return i;
  };
  return { api, host, set, m, place };
};
const find = (n: any, name: string): any => { for (const c of n.children ?? []) { if (c.name === name) return c; if (c.type !== 'INSTANCE') { const f = find(c, name); if (f) return f; } } };
const target: UpdateTarget = { def: 'toast', plans: next };
const go = async (w: any, stopAfter?: number, choice: 'keep' | 'overwrite' = 'keep') => {
  const pre = await previewUpdate(w.host, [target], undefined, LEDGER); let y = 0;
  const r = await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { choices: { handEdits: choice }, ledger: LEDGER, chunk: 1, ...(stopAfter ? { yieldTo: async () => { if (++y >= stopAfter) throw new Error('the host stopped'); } } : {}) } as any);
  return { pre, r };
};
const setSays = (w: any) => ['neutral', 'success'].map((i) => { const t = find(w.m(i), 'message') ?? find(w.m(i), 'title'); return `${i}: ${t.type} "${t.characters || Object.values(t.componentProperties).map((x: any) => x.value).join('')}" ${JSON.stringify(t.fills ?? null)?.slice(0, 60)} visible=${t.visible}`; });
const report = (tag: string, r: any) => { log(`  [${tag}]`, applyVerdict(r).headline); const o = r.outcomes[0]; if (o) log('   ', JSON.stringify({ updated: o.updated, skipped: o.skipped, kept: o.kept, content: o.content, misses: o.misses, stopped: o.stopped, turnedOff: o.turnedOff }).slice(0, 900)); };
log('1. PLACED COPIES, run stopped partway, then a second run');
for (const stop of [undefined, 1, 2]) {
  const w = await world();
  const p = { untouched: w.place('neutral'), typed: w.place('neutral', { message: 'Added to bag' }), 'typed (success)': w.place('success', { message: 'Address saved' }), recolored: w.place('neutral', { message: 'Red words' }, { fills: RED }), restyled: w.place('success', { message: 'Big words' }, { textStyleId: 'S:x' }), hidden: w.place('neutral', { message: 'Hidden words' }, { visible: false }), 'close off': w.place('neutral', { message: 'No close', close: false }) } as Record<string, any>;
  const say = (t: string) => log(`  ${t}:`, Object.entries(p).map(([k, i]) => `${k}=${i.shows()}`).join(' | '));
  log(` stop after ${stop ?? 'none'}`); say('before');
  const a = await go(w, stop); if (!stop) for (const l of previewVerdict(a.pre).lines) log('   check>', l.slice(0, 260)); report('run 1', a.r); say('after 1');
  const b = await go(w); report('run 2', b.r); say('after 2');
  log('   properties now', Object.keys(w.set.componentPropertyDefinitions));
}
for (const choice of ['keep', 'overwrite'] as const) for (const [what, edit] of [
  ['default word changed on the set', (w: any) => { const k = Object.keys(w.set.componentPropertyDefinitions).find((x) => x.startsWith('message'))!; w.set.editComponentProperty(k, { defaultValue: 'Our words' }); }],
  ['text recolored on the set', (w: any) => { find(w.m('neutral'), 'message').fills = RED; }],
  ['text restyled on the set', (w: any) => { const t = find(w.m('neutral'), 'message'); t.textStyleId = ''; t.fontSize = 31; }],
  ['text hidden on the set', (w: any) => { find(w.m('neutral'), 'message').visible = false; }],
] as [string, (w: any) => void][]) {
  log(`2. SET: ${what} (${choice})`);
  const w = await world(); edit(w); const pl = w.place('neutral', { message: 'Added to bag' }); log('   before', setSays(w).join(' | '), '|', pl.shows());
  const a = await go(w, undefined, choice); log('   handEdits', JSON.stringify(a.pre.sets[0].handEdits), 'props', JSON.stringify(a.pre.sets[0].properties).slice(0, 400)); report('run', a.r); log('   after', setSays(w).join(' | '), '| placed', pl.shows());
}
