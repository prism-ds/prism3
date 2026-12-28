/**
 * CARD ROW IN THE FILE (#2934): the slot holds a real grid, its cards fill their columns, and every row hugs. Against the shim.
 *
 *   npx tsx apps/plugin/test-card-row.ts
 *
 * WHAT IS MEASURED. The nodes the executor wrote: what the grid holds, and where each card sits, at a 960 wide row with the
 * gap TYPED here as 24 and as 4. EXPECTED is worked out from those numbers; ACTUAL is the shim's layout, which models a grid
 * as Figma was measured to lay one out on #2934 (`component-shim.ts`). The shim refuses a grid on a slot, as Figma does.
 *
 * Mutations, each failing by name:
 *   · the executor not setting the rows to Hug → `rows hug`, `second row`;
 *   · the card's width not set to Fill → `cards fill`;
 *   · the grid moved onto the slot itself → the definition's own check refuses it (`packages/engine/test.ts`, #2934).
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf } from './src/update-apply';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

const GRID = 'Card grid: set Columns here';
const plansOf = (id: string) => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const plans = plansOf('card-row');
// The two sets it nests, built first, so a card has a height and the link takes its words.
const needs = [plansOf('image'), plansOf('link')], all = [plans, ...needs].flat();
const PX = (gap: number): Record<string, number> => ({ 'grid/card-gap': gap, 'space/200': 16, 'space/250': 20, 'container/narrow': 720 });
const kid = (n: Node, name: string): Node => (n.children as Node[]).find((c) => c.name === name)!;

const build = async (gap: number) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], varPx: PX(gap),
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], comps: [SWAP_TARGET, 'skeleton', 'focus-ring'], page, liveRoot: true, identities: true, layoutModel: true,
  } as never) as any;
  for (const p of needs) await applyComponentPlan(p, api);
  const res = await applyComponentPlan(plans, api);
  const member = (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'card-row')!.children as Node[])[0]!;
  const slot = kid(member, 'items');
  return { api, page, res, member, slot, grid: kid(slot, GRID) };
};

const main = async (): Promise<void> => {
  for (const gap of [24, 4]) {
    const { api, res, slot, grid } = await build(gap);
    const cards = (): Node[] => grid.children as Node[];
    const w = (960 - 2 * gap) / 3;
    ok(res.misses.length === 0, `built (gap ${gap}): nothing is missing (${res.misses[0] ?? 'none'})`);
    ok(slot.type === 'SLOT' && slot.layoutMode === 'VERTICAL' && grid.layoutMode === 'GRID' && grid.gridColumnCount === 3 && grid.gridAutoTracks === 'ROWS' && grid.gridItemsPositioning === 'ROW_AUTO_FLOW',
      `grid in the slot (gap ${gap}): a slot holding a grid of 3 columns that adds its own rows (${slot.type}, ${grid.layoutMode}, ${grid.gridColumnCount})`);
    ok(cards().length === 3 && cards().every((c) => c.type === 'INSTANCE' && c.layoutSizingHorizontal === 'FILL' && Math.abs((c.width as number) - w) < 0.01),
      `cards fill (gap ${gap}): three cards, each set to Fill and ${w} wide (${cards().map((c) => c.width).join(', ')})`);
    // A fourth and a fifth card, as a designer duplicates one: a new row, under the first.
    for (let i = 0; i < 2; i++) { const f = api.createFrame(); f.resize(100, 120); grid.appendChild(f); f.layoutSizingHorizontal = 'FILL'; }
    ok((grid.gridRowSizes as { type: string }[]).length === 2 && (grid.gridRowSizes as { type: string }[]).every((r) => r.type === 'HUG'),
      `rows hug (gap ${gap}): the row that came with the fourth card hugs too (${(grid.gridRowSizes as { type: string }[]).map((r) => r.type).join(', ')})`);
    const [first, , , fourth, fifth] = cards(), tall = Math.max(...cards().slice(0, 3).map((c) => c.height as number));
    ok(tall > 0 && fourth!.x === first!.x && Math.abs((fourth!.y as number) - (tall + gap)) < 0.01 && Math.abs((fifth!.x as number) - (w + gap)) < 0.01,
      `second row (gap ${gap}): it starts ${gap} under the tallest card, in the first column (y ${fourth!.y}, tallest ${tall})`);
    grid.gridColumnCount = 2;
    ok(cards().length === 5 && Math.abs((cards()[0]!.width as number) - (960 - gap) / 2) < 0.01, `columns changed (gap ${gap}): 3 to 2 keeps every card, each wider (${cards().length}, ${cards()[0]!.width})`);
  }

  // AN UPDATE ON A FILE THAT HOLDS IT: as built, nothing is owed; a Columns someone set on the component is kept.
  const { api, page, grid } = await build(24);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } };
  const targets = [{ def: 'card-row', plans }];
  const clean = await previewUpdate(host as never, targets as never);
  ok(clean.sets[0]!.counts.current === 1, `nothing owed: a row as built reads as current (${JSON.stringify(clean.sets[0]!.counts)})`);
  grid.gridColumnCount = 4;
  const pre = await previewUpdate(host as never, targets as never);
  await applyUpdate(host as never, api, targets as never, previewHashOf(pre), {} as never);
  ok(grid.gridColumnCount === 4, `a hand edit is kept: Columns set to 4 on the component stays 4 through an update (${grid.gridColumnCount})`);

  console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
  process.exit(failed ? 1 : 0);
};
void main();
