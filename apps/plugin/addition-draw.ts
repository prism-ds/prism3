/**
 * EVERY COMPONENT THE BASE HAS, PLANNED AND DRAWN BY THE BASE AND BY THIS TREE — the worker behind `addition-proof.ts`.
 *
 *   started by `addition-proof.ts`: --old <the exported base> --share 0/4 --out <file.json> [--defs a,b]
 *
 * TWO SIDES WITH NOTHING SHARED BUT THE HOST MODEL. OLD is the base's executor, brand code and engine; NEW is this tree's.
 * `reach-draw.ts` draws (its arms, its shim, its serializer), with one difference from the reach gate: here OLD's
 * `@prism3/engine` is the base's own, so an engine helper the executor runs is compared too.
 *
 * PLANS FIRST, all of them. A plan is the text both executors draw from. It is compared under no brand, under every structural setting
 * at once (`reach-draw.ts`'s two brands) and under each committed example brand. A drawing is compared only for a plan
 * that is the same on both sides, which is also what lets one plan be handed to both executors.
 *
 * THE RIGHT-TO-LEFT SETS (#5510) are planned and laid out, and not drawn: no definition holds them, so `reach-draw.ts` has no
 * arm for one. A set's layout is where the executor looks a component up in the list this change adds to.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as NOW from '@prism3/engine/components';
import type { ComponentDef } from '@prism3/engine/components';
import { parseDesignMd, type BrandInput } from '@prism3/engine';
import { BRANDS, loadExecutor, measure } from './reach-draw';
import { materializerFor } from './src/brand-def';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k: string): string | undefined => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const old = arg('--old')!, out = arg('--out')!, [share, of] = arg('--share')!.split('/').map(Number) as [number, number];
const only = arg('--defs')?.split(',');

type Engine = Pick<typeof NOW, 'componentDefs' | 'figmaAnatomySet' | 'planSetLayout' | 'rtlSets' | 'RTL_CHOICES'>;
const at = async (p: string): Promise<Record<string, unknown>> => await import(pathToFileURL(resolve(old, p)).href) as Record<string, unknown>;
const WAS = await at('packages/engine/index-components.ts') as unknown as Engine;
const wasFor = (await at('apps/plugin/src/brand-def.ts')).materializerFor as typeof materializerFor;

const examples = join(HERE, '..', '..', 'packages', 'engine', 'examples');
const inputs: [string, BrandInput | null][] = [...BRANDS.map(([n, b]) => [n, b] as [string, BrandInput | null]),
  ...readdirSync(examples).filter((f) => f.endsWith('.design.md')).map((f) => [f.slice(0, -'.design.md'.length), parseDesignMd(readFileSync(join(examples, f), 'utf8')) as BrandInput] as [string, BrandInput])];
const brands = inputs.map(([name, b]) => ({ name, was: wasFor(b), now: materializerFor(b) }));
type Apply = ReturnType<typeof materializerFor>;

const problems: string[] = [], drawn: string[] = [];
const defs = WAS.componentDefs.filter((d) => !only || only.includes(d.id));
const mine = defs.filter((_, i) => i % of === share);
const plan = (e: Engine, apply: Apply, d: ComponentDef): string => {
  try { return JSON.stringify(e.figmaAnatomySet(apply(d), { swapTarget: 'placeholder' })); } catch (x) { return `!${(x as Error).message}`; }
};
const same: ComponentDef[] = [];
for (const d of mine) {
  const now = NOW.componentDefs.find((x) => x.id === d.id);
  if (!now) { problems.push(`${d.id}: the base has it and this tree doesn't`); continue; }
  if (JSON.stringify(now.figmaProperties) !== JSON.stringify(d.figmaProperties)) { problems.push(`${d.id}: its Figma properties changed`); continue; }
  if (!d.figmaProperties) { drawn.push(d.id); continue; } // nothing builds it as a set, so there is no plan to draw
  const moved: string[] = [], unplanned: string[] = [];
  for (const b of brands) {
    const is = plan(NOW, b.now, now);
    if (is.startsWith('!')) unplanned.push(b.name);
    else if (is !== plan(WAS, b.was, d)) moved.push(b.name);
  }
  if (unplanned.length) problems.push(`${d.id}: it can't be planned (${unplanned.join(', ')})`);
  else if (moved.length) problems.push(`${d.id}: its plan changed (${moved.join(', ')})`);
  else same.push(now);
}
// Each right-to-left set the base can give a brand: its plans, and the place each member takes. A share takes some of the brands.
const rtl: string[] = [];
const choices = Object.keys(WAS.RTL_CHOICES).filter((id) => !only || only.includes(id));
const rtlOf = (e: Engine, apply: Apply): Map<string, string> => new Map(e.rtlSets(choices, e.componentDefs.map(apply), { swapTarget: 'placeholder' })
  .map((s) => [s.name, JSON.stringify([s.source, s.plans, s.plans.length > 1 ? e.planSetLayout(s.plans as Parameters<Engine['planSetLayout']>[0], s.name).cells.map((c) => [c.name, c.row, c.col, c.group]) : null])]));
if (choices.length) for (const { name, ...b } of brands.filter((_, i) => i % of === share)) {
  let was: Map<string, string>, now: Map<string, string>;
  try { was = rtlOf(WAS, b.was); now = rtlOf(NOW, b.now); } catch (x) { problems.push(`right to left: its sets can't be planned (${name}): ${(x as Error).message}`); continue; }
  for (const [set, text] of was) { rtl.push(set); if (now.get(set) !== text) problems.push(`${set}: its right-to-left set changed (${name})`); }
}
// Drawing takes minutes, so it waits until every share has planned and is skipped if one of them found a change.
const draws = await new Promise<boolean>((go) => { process.once('message', (m) => go(m === 'draw')); process.send!(problems.length); });
process.disconnect();
if (draws) {
  const verdicts = await measure(await loadExecutor(resolve(old, 'apps/plugin/src')), await loadExecutor(join(HERE, 'src')), same);
  for (const d of same) {
    const bad = Object.entries(verdicts[d.id] ?? {}).filter(([, v]) => v !== 'same');
    if (bad.length || !verdicts[d.id]) problems.push(`${d.id}: drawn differently (${bad.map(([a, v]) => (v === 'changed' ? a : `${a}: ${v}`)).join('; ')})`);
    else drawn.push(d.id);
  }
}
writeFileSync(out, JSON.stringify({ problems, drawn, rtl, defs: mine.map((d) => d.id) }));
