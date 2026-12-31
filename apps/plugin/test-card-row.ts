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
 *   · the executor releasing the cards' lock again (`if (!lockOfMain)` dropped) → `#6882 shape`;
 *   · an update not giving it back (`backToMainsLock` not called) → `#6882 older/updated`;
 *   · its `removeOverrides` dropped, or its field check → `#6882 older/swapped later`, `#6882 older/inner edit kept`;
 *   · the kept card's repair dropped, or its height check → `#6882 older/edited card`, `#6882 older/height kept`;
 *   · the repair taking a card that has a lock of its own → `#6882 older/locked wide`, `#6882 older/locked square`, `#6882 new/locked square`;
 *   · only its no-lock half dropped → `#6882 older/locked tall`;
 *   · overrides taken off a card kept as a hand edit (`kept ? null : n.name`) → `#6882 older/hidden`, `#6882 older/own width`;
 *   · the grid moved onto the slot itself → the definition's own check refuses it (`packages/engine/test.ts`, #2934).
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { STAMP_KEY, applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf } from './src/update-apply';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { NS } from './src/persist-figma';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';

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
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
const kid = (n: Node, name: string): Node => (n.children as Node[]).find((c) => c.name === name)!;

const stampAs = (m: Node, rev: number): void => (m.setSharedPluginData as (a: string, b: string, v: string) => void)(NS, STAMP_KEY, (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY).replace(/\|\d+$/, `|${rev}`));
type How = { older?: true; paste?: true };
/** `older`: the file as revision 116 left it, every card's lock released; the Images show no lock while the row is built, so
 *  the executor releases the copies by the call it always made. */
const build = async (gap: number, how: How = {}) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], varPx: PX(gap),
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], comps: [SWAP_TARGET, 'skeleton', 'focus-ring'], page, liveRoot: true, identities: true, layoutModel: true, wrapNode: figmaInstances(page),
  } as never) as any;
  for (const p of needs) await applyComponentPlan(p, api);
  const images = (page.children.find((n) => n.name === 'image')!.children as Node[]), locks = images.map((m) => m._targetAspectRatio);
  if (how.older) for (const m of images) m._targetAspectRatio = undefined;
  const res: { misses: string[] } = how.paste ? { misses: (await new AsyncFunction('figma', planSetToPluginJs(plans))(api)).misses ?? [] } : await applyComponentPlan(plans, api);
  const member = (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'card-row')!.children as Node[])[0]!;
  const slot = kid(member, 'items');
  if (how.older) {
    images.forEach((m, i) => { m._targetAspectRatio = locks[i]; });
    stampAs(member, 116);
  }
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

  // THE CARDS KEEP THEIR 4:3 (#6882). Real Figma had them 540 tall at every width. Every size here is typed: 304 is a third of
  // 960 less two 24s, 468 half of it less one, and 228 and 351 three quarters of those.
  // Rounded to a tenth: Figma holds a lock at float32, so a height comes back a hair off.
  const R = (v: unknown): number => Math.round(Number(v) * 10) / 10;
  const at = (g: Node): string => (g.children as Node[]).map((c) => `${R(c.width)}x${R(c.height)}`).join(' ');
  const THREE = '304x228 304x228 304x228', TWO = '468x351 468x351 468x351', TALL = '304x540 304x540 304x540';
  const shapes = (g: Node): string => { const three = at(g); g.gridColumnCount = 2; const two = at(g); g.gridColumnCount = 3; return `${three} | ${two}`; };
  for (const paste of [false, true]) {
    const w = await build(24, paste ? { paste: true } : {}), got = shapes(w.grid);
    ok(got === `${THREE} | ${TWO}` && !w.res.misses.length, `#6882 shape, ${paste ? 'pasted' : 'built'}: every card is 4:3 at three columns and at two (${got}; ${w.res.misses[0] ?? 'nothing missing'})`);
  }

  // A FILE FROM BEFORE IT, and what somebody did to it since.
  const update = async (w: Awaited<ReturnType<typeof build>>) => {
    const h = { ...w.api, root: { ...w.api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? w.page.children.filter((n) => n.type === 'COMPONENT_SET') : w.api.root.findAllWithCriteria(c)) } };
    const p = await previewUpdate(h as never, targets as never), res = await applyUpdate(h as never, w.api, targets as never, previewHashOf(p), {} as never);
    return { set: p.sets[0]!, said: applyVerdict(res) };
  };
  const cardsOf = (w: { grid: Node }): any[] => w.grid.children as any[];
  /** Another card, 200 tall, with no lock of its own: what a designer swaps in. */
  const swapIn = (w: Awaited<ReturnType<typeof build>>, card: any): void => {
    const f = w.api.createFrame(); f.resize(300, 200); const own = w.api.createComponentFromNode(f); own.name = 'my card';
    card.swapComponent(w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }).find((c: { name: string }) => c.name === 'my card'));
  };
  {
    const w = await build(24, { older: true }), ids = cardsOf(w).map((c) => c.id).join(), names = cardsOf(w).map((c) => c.name).join();
    ok(at(w.grid) === TALL, `older/premise: the cards are 540 tall, as real Figma had them (${at(w.grid)})`);
    const r = await update(w), got = shapes(w.grid);
    ok(r.set.counts.update === 1 && r.said.ok && got === `${THREE} | ${TWO}`, `#6882 older/updated: an update gives every card its 4:3 back (${got}; ${JSON.stringify(r.set.counts)}; ${r.said.headline})`);
    ok(cardsOf(w).map((c) => c.id).join() === ids && cardsOf(w).map((c) => c.name).join() === names, `#6882 older/same layers: the cards are the layers they were, under the names they had (${cardsOf(w).map((c) => c.name).join()})`);
    const again = await update(w);
    ok(again.set.counts.current === 1 && !again.set.handEdits.length && at(w.grid) === THREE, `#6882 older/second run: nothing is left to do (${JSON.stringify(again.set.counts)})`);
    swapIn(w, cardsOf(w)[0]);
    ok(!cardsOf(w)[0].targetAspectRatio, `#6882 older/swapped later: a card swapped in after the update keeps its own shape, not an Image's (${JSON.stringify(cardsOf(w)[0].targetAspectRatio ?? 'no lock')})`);
  }
  const lockOf = (c: any): number => Math.round((100 * c.targetAspectRatio?.x) / c.targetAspectRatio?.y) / 100;
  const square = (c: any): void => { c.unlockAspectRatio(); c.resize(304, 304); c.lockAspectRatio(); c.layoutSizingHorizontal = 'FILL'; };
  {
    // In a file built with the lock, at a later update that is due.
    const w = await build(24), c = cardsOf(w)[0];
    square(c); stampAs(w.member, 116);
    const r = await update(w);
    ok(r.set.counts.update + r.set.counts.handEdited > 0 && at(w.grid) === '304x304 304x228 304x228' && lockOf(c) === 1, `#6882 new/locked square: a card somebody locked to a square stays one through a later update (${at(w.grid)}; ${JSON.stringify(r.set.counts)})`);
  }
  for (const [name, edit, first, reads] of [
    ['edited card', (c) => { c.opacity = 0.5; }, '304x228', (c) => c.opacity === 0.5 && c.layoutSizingHorizontal === 'FILL'],
    ['inner edit kept', (c) => { c.editInside('icon', { cornerRadius: 12 }); }, '304x228', (c) => c.overrides.some((o: { id: string }) => o.id.endsWith(';icon'))],
    ['height kept', (c) => { c.resize(304, 400); c.layoutSizingHorizontal = 'FILL'; }, '304x400', (c) => !c.targetAspectRatio],
    ['locked wide', (c) => { c.resize(304, 171); c.lockAspectRatio(); c.layoutSizingHorizontal = 'FILL'; }, '304x171', (c) => lockOf(c) === 1.78],
    ['locked tall', (c) => { c.lockAspectRatio(); }, '304x540', (c) => lockOf(c) === 0.56],
    ['locked square', square, '304x304', (c) => lockOf(c) === 1],
    ['hidden', (c) => { c.visible = false; }, '304x228', (c) => c.visible === false],
    ['own width', (c) => { c.resize(200, 540); }, '200x150', (c) => c.layoutSizingHorizontal === 'FIXED'],
  ] as [string, (c: any) => void, string, (c: any) => boolean][]) {
    const w = await build(24, { older: true }), c = cardsOf(w)[0];
    edit(c);
    await update(w); await update(w);
    ok(at(w.grid) === `${first} 304x228 304x228` && reads(c), `#6882 older/${name}: what somebody set on the first card is there after two updates, and the cards are right (${at(w.grid)})`);
  }
  {
    const w = await build(24, { older: true }), c = cardsOf(w)[0];
    swapIn(w, c);
    const was = `${c.width}x${c.height}`;
    await update(w);
    ok(c.mainComponent.name === 'my card' && !c.targetAspectRatio && `${c.width}x${c.height}` === was && at(w.grid).endsWith('304x228 304x228'), `#6882 older/swapped before: a card swapped in before the update is left as it was (${c.mainComponent.name}, ${at(w.grid)})`);
  }

  console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
  process.exit(failed ? 1 : 0);
};
void main();
