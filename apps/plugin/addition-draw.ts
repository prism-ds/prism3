/**
 * EVERY COMPONENT THE BASE HAS, PLANNED AND DRAWN BY THE BASE AND BY THIS TREE — the worker behind `addition-proof.ts`.
 *
 *   npx tsx apps/plugin/addition-draw.ts --old <the exported base> --share 0/4 --out <file.json> [--defs a,b]
 *
 * TWO SIDES WITH NOTHING SHARED BUT THE HOST MODEL. OLD is the base's executor, brand code and engine; NEW is this tree's.
 * `reach-draw.ts` draws (its arms, its shim, its serializer), with one difference from the reach gate: here OLD's
 * `@prism3/engine` is the base's own, so an engine helper the executor runs is compared too.
 *
 * PLANS FIRST. A plan is the text both executors draw from. It is compared under no brand, under every structural setting
 * at once (`reach-draw.ts`'s two brands) and under each committed example brand. A drawing is compared only for a plan
 * that is the same on both sides, which is also what lets one plan be handed to both executors.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as NOW from '@prism3/engine/components';
import type { ComponentDef } from '@prism3/engine/components';
import { parseDesignMd, type BrandInput } from '@prism3/engine';
import { BRANDS, loadExecutor, measure } from './reach-draw';
import { materializeForBrand } from './src/brand-def';

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k: string): string | undefined => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const old = arg('--old')!, out = arg('--out')!, [share, of] = arg('--share')!.split('/').map(Number) as [number, number];
const only = arg('--defs')?.split(',');

type Engine = Pick<typeof NOW, 'componentDefs' | 'figmaAnatomySet'>;
const at = async (p: string): Promise<Record<string, unknown>> => await import(pathToFileURL(resolve(old, p)).href) as Record<string, unknown>;
const WAS = await at('packages/engine/index-components.ts') as unknown as Engine;
const wasBrand = (await at('apps/plugin/src/brand-def.ts')).materializeForBrand as typeof materializeForBrand;

const examples = join(HERE, '..', '..', 'packages', 'engine', 'examples');
const brands: [string, BrandInput | null][] = [...BRANDS.map(([n, b]) => [n, b] as [string, BrandInput | null]),
  ...readdirSync(examples).filter((f) => f.endsWith('.design.md')).map((f) => [f.slice(0, -'.design.md'.length), parseDesignMd(readFileSync(join(examples, f), 'utf8')) as BrandInput] as [string, BrandInput])];

const problems: string[] = [], drawn: string[] = [];
const defs = WAS.componentDefs.filter((d) => !only || only.includes(d.id));
const mine = defs.filter((_, i) => i % of === share);
const plan = (e: Engine, m: typeof materializeForBrand, d: ComponentDef, b: BrandInput | null): string => {
  try { return JSON.stringify(e.figmaAnatomySet(m(d, b), { swapTarget: 'placeholder' })); } catch (x) { return `!${(x as Error).message}`; }
};
const same: ComponentDef[] = [];
for (const d of mine) {
  const now = NOW.componentDefs.find((x) => x.id === d.id);
  if (!now) { problems.push(`${d.id}: the base has it and this tree doesn't`); continue; }
  if (JSON.stringify(now.figmaProperties) !== JSON.stringify(d.figmaProperties)) { problems.push(`${d.id}: its Figma properties changed`); continue; }
  if (!d.figmaProperties) { drawn.push(d.id); continue; } // nothing builds it as a set, so there is no plan to draw
  const moved = brands.filter(([, b]) => plan(WAS, wasBrand, d, b) !== plan(NOW, materializeForBrand, now, b)).map(([n]) => n);
  if (moved.length) problems.push(`${d.id}: its plan changed (${moved.join(', ')})`);
  else same.push(now);
}
if (!problems.length) {
  const verdicts = await measure(await loadExecutor(resolve(old, 'apps/plugin/src')), await loadExecutor(join(HERE, 'src')), same);
  for (const d of same) {
    const bad = Object.entries(verdicts[d.id] ?? {}).filter(([, v]) => v !== 'same');
    if (bad.length || !verdicts[d.id]) problems.push(`${d.id}: drawn differently (${bad.map(([a, v]) => (v === 'changed' ? a : `${a}: ${v}`)).join('; ')})`);
    else drawn.push(d.id);
  }
}
writeFileSync(out, JSON.stringify({ problems, drawn, defs: mine.map((d) => d.id) }));
