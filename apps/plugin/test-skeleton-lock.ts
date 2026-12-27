/**
 * SKELETON'S CIRCLE IS LOCKED 1:1 ON ITS OWN BOX (#4392, OD-S6 A), IN A NEW FILE AND IN ONE BUILT BEFORE IT, AND A SKELETON
 * SOMEBODY RESIZED IN ITS SET KEEPS ITS SIZE THROUGH AN UPDATE.
 *
 *   npx tsx apps/plugin/test-skeleton-lock.ts
 *
 * Built, checked and updated by the real code in the component shim. "Before" is Skeleton as drawn up to revision 106: no lock.
 *
 * INDEPENDENCE (docs/34): the sizes and the one locked variant are typed here and read off the shim's nodes. The stand-in keeps
 * a lock as Figma does (the proportion the box had when it was locked) but does not resize one side with the other: that is
 * Figma's own, and a live step on the PR.
 *
 * Mutations this fails by name:
 *   · the plugin locks at the ratio's 1px box → `new/built`, `older/updated`; the pasted script → `paste/built`;
 *   · every variant locked, or none → `new/built`;
 *   · the size left out of the check (`KEEPS_SIZE` empty) → `resized/kept`; not read on a variant an update left part-way
 *     → `stopped/resized after`;
 *   · the size left out of what the print holds (`editsPrintOf`) → `choice/resized again`; the print built from `baselineDiff`
 *     instead of the check's own list → all three `choice/…` arms;
 *   · an accepted size not recorded (`finishUpdated`), or dropped by `upgradeRecord` → `resized later/accepted`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { STAMP_KEY, applyComponentPlan } from './src/write-components';
import { checkedSetOf, handEditsOf, previewUpdate } from './src/update-plan';
import { BASELINE_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type HandEditChoice } from './src/update-apply';
import { choicesHeld } from '../studio/src/state/update-file';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const skeleton = componentDefs.find((d) => d.id === 'skeleton')!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
const NOW = project(skeleton);
const parts = skeleton.anatomy!.parts, root = parts.container! as { builtSize: { lock?: unknown } };
const { lock: _lock, ...unlocked } = root.builtSize;
const BEFORE = project({ ...skeleton, anatomy: { ...skeleton.anatomy!, parts: { ...parts, container: { ...root, builtSize: unlocked } } } } as unknown as ComponentDef);
/** A later brand change that rewrites every Skeleton. */
const LATER = project({ ...skeleton, tokens: { ...skeleton.tokens, fill: 'color.background.secondary' } });

type Box = Node & { name: string; width: number; height: number; children: Box[]; resize(w: number, h: number): void; lockAspectRatio(): void; unlockAspectRatio(): void; targetAspectRatio?: { x: number; y: number } | null; fills?: unknown; setSharedPluginData(a: string, b: string, v: string): void; getSharedPluginData(a: string, b: string): string };
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
/** `older`: the file as revision 106 left it, with every variant stamped 106. */
const world = async (plans: AnatomyPlan[], o: { paste?: true; older?: true } = {}) => {
  const page: Page = { children: [] };
  const all = [...NOW, ...BEFORE, ...LATER];
  const api = makeShim({ vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [], effects: [], comps: [], page, liveRoot: true, identities: true, layoutModel: true, wrapNode: figmaInstances(page) }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  const misses = o.paste ? (await new AsyncFunction('figma', planSetToPluginJs(plans))(api)).misses ?? [] : (await applyComponentPlan(plans, api)).misses;
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (): Box[] => (page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as Box).children;
  const at = (shape: string): Box => members().find((m) => m.name.startsWith(`shape=${shape},`))!;
  if (o.older) for (const m of members()) {
    m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|\d+$/, '|106'));
  }
  const update = async (next: AnatomyPlan[], u: { handEdits?: HandEditChoice; yieldTo?: () => Promise<void> } = {}) => {
    const targets = [{ def: 'skeleton', plans: next }];
    const pre = await previewUpdate(host, targets);
    const res = await applyUpdate(host, api, targets, previewHashOf(pre), { choices: { handEdits: u.handEdits ?? 'keep' }, ...(u.yieldTo ? { yieldTo: u.yieldTo, chunk: 1 } : {}) });
    return { pre: pre.sets[0]!, listed: pre.sets[0]!.handEdits.map((h) => h.member.split(',')[0]!.slice(6)).sort().join(), said: applyVerdict(res) };
  };
  /** The set as the panel is sent it, and the print the pass after load gives for the same file. */
  const check = async () => {
    const t = { def: 'skeleton', plans: NOW }, sent = checkedSetOf((await previewUpdate(host, [t])).sets[0]!, 'skeleton');
    return { sent, pass: (await handEditsOf(host, t))?.edits };
  };
  return { misses, members, at, update, check };
};
const see = (m: Box): string => `${m.width}x${m.height}${m.targetAspectRatio ? ` locked ${m.targetAspectRatio.x}:${m.targetAspectRatio.y}` : ''}`;
type World = Awaited<ReturnType<typeof world>>;
const sizes = (w: World): string => ['text', 'circle', 'rect'].map((s) => `${s} ${s === 'text' ? w.at(s).width : see(w.at(s))}`).join('; ') + (w.at('text').targetAspectRatio ? ' (text locked)' : '');
const BUILT = 'text 320; circle 40x40 locked 1:1; rect 320x180';
const red = (m: Box): void => { m.children[0]!.fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0, b: 0.1 } }]; };

console.log("Skeleton's circle keeps its shape, and a resized Skeleton keeps its size (#4392)");

/* ── a new file, built by the plugin and by the pasted script ───────────────────────────────────────────── */
for (const paste of [false, true]) {
  const w = await world(NOW, paste ? { paste: true } : {});
  ok(sizes(w) === BUILT && w.members().length === 4 && !w.misses.length, `#4392 ${paste ? 'paste' : 'new'}/built: the circle is 40 by 40 and locked 1:1 on its own box, and no other variant is locked (${sizes(w)}; ${w.misses[0] ?? 'no miss'})`);
}
{
  const w = await world(NOW), again = await w.update(NOW);
  ok(again.pre.counts.current === 4 && !again.listed, `new/checked: a fresh Skeleton reads up to date, with no hand edit (${JSON.stringify(again.pre.counts)})`);
}

/* ── a file built before it ─────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(BEFORE, { older: true }), ids = (): string => w.members().map((m) => `${m.id}>${(m.children ?? []).map((c) => c.id)}`).join(), was = ids();
  ok(sizes(w) === 'text 320; circle 40x40; rect 320x180', `older/premise: built before, nothing is locked (${sizes(w)})`);
  const r = await w.update(NOW);
  ok(sizes(w) === BUILT && ids() === was && r.said.ok && !r.listed, `#4392 older/updated: the circle is locked at the size it has, on the layers it had, and no other variant moves (${sizes(w)}; ${r.said.headline})`);
  const again = await w.update(NOW);
  ok(again.pre.counts.current === 4 && sizes(w) === BUILT, `older/second run: all 4 read up to date (${JSON.stringify(again.pre.counts)})`);
}

/* ── resized or edited by hand in the set ───────────────────────────────────────────────────────────────── */
const EDITS: Record<string, { shape: string; edit: (m: Box) => void; keeps: string; overwritten: string }> = {
  'a bigger circle': { shape: 'circle', edit: (m) => m.resize(64, 64), keeps: '64x64', overwritten: '40x40 locked 1:1' },
  'an oval': { shape: 'circle', edit: (m) => m.resize(64, 48), keeps: '64x48', overwritten: '40x40 locked 1:1' },
  'a circle locked by hand': { shape: 'circle', edit: (m) => { m.resize(64, 64); m.lockAspectRatio(); }, keeps: '64x64 locked 1:1', overwritten: '40x40 locked 1:1' },
  'a wider rect': { shape: 'rect', edit: (m) => m.resize(480, 270), keeps: '480x270', overwritten: '320x180' },
  'wider text': { shape: 'text', edit: (m) => m.resize(480, m.height), keeps: '480', overwritten: '320' },
};
const shown = (m: Box, shape: string): string => (shape === 'text' ? String(m.width) : see(m));
for (const [name, e] of Object.entries(EDITS)) {
  const w = await world(BEFORE, { older: true }), m = w.at(e.shape);
  e.edit(m);
  const got: string[] = [];
  for (const next of [NOW, NOW, LATER]) { const r = await w.update(next); got.push(`${shown(m, e.shape)} listed ${r.listed}`); }
  ok(got.every((g) => g === `${e.keeps} listed ${e.shape}`), `#4392 resized/kept: ${name}, made before this version, is kept and listed by the update, by a second run and by a brand change (${got.join(' | ')})`);
  await w.update(LATER, { handEdits: 'overwrite' });
  ok(shown(m, e.shape) === e.overwritten, `resized/overwrite: ${name} goes to Prism3's only when Overwrite is chosen (${shown(m, e.shape)})`);
}
{
  const w = await world(NOW), m = w.at('circle');
  m.resize(64, 64);
  for (const run of [1, 2]) {
    const r = await w.update(run === 1 ? LATER : NOW);
    ok(see(m) === '64x64 locked 1:1' && r.listed === 'circle', `#4392 resized later/kept, run ${run}: a circle resized after this version is kept and listed (${see(m)}; ${r.listed || 'nothing listed'})`);
  }
  await w.update(NOW, { handEdits: 'accept' });
  const quiet = await w.update(NOW);
  ok(see(m) === '64x64 locked 1:1' && !quiet.listed, `resized later/accepted: once accepted it is no longer listed, and still kept (${see(m)}; ${quiet.listed || 'nothing listed'})`);
  // A record in an earlier format is brought up to date as it is read, and the accepted size goes with it.
  m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify({ ...JSON.parse(m.getSharedPluginData(NS, BASELINE_KEY)), fv: 0 }));
  const old = await w.update(NOW);
  ok(see(m) === '64x64 locked 1:1' && !old.listed, `resized later/accepted, earlier format: still kept, and not listed again (${see(m)}; ${old.listed || 'nothing listed'})`);
}
{
  const w = await world(BEFORE, { older: true }), m = w.at('circle');
  red(m);
  await w.update(NOW); await w.update(NOW);
  const color = (m.children[0]!.fills as { color: { r: number } }[])[0]!.color.r;
  ok(color === 0.8 && see(m) === '40x40 locked 1:1', `#4392 recolored/kept: a circle recolored by hand keeps its color through two runs, and takes the lock (${see(m)}; red ${color})`);
}

/* ── an Overwrite chosen, then a size changed (#6631) ───────────────────────────────────────────────────── */
// The print the panel holds a choice by, off the real check. The counts are typed: a size is counted, so it has to be printed.
for (const [name, first, then, counts] of [
  ['another resized', (w) => w.at('circle').resize(64, 64), (w) => w.at('rect').resize(480, 270), '1, 2'],
  ['resized after a recolor', (w) => red(w.at('rect')), (w) => w.at('circle').resize(64, 64), '1, 2'],
  ['resized again', (w) => w.at('circle').resize(64, 64), (w) => w.at('circle').resize(96, 96), '1, 1'],
] as [string, (w: World) => void, (w: World) => void, string][]) {
  const w = await world(NOW);
  first(w);
  const chosen = await w.check(), same = await w.check();
  then(w);
  const after = await w.check();
  const sent = (now: typeof after): string => choicesHeld({ skeleton: 'overwrite' }, [chosen.sent], [now.sent]).sets.skeleton ?? 'dropped';
  const n = [chosen, after].map((c) => c.sent.handEdited).join(', ');
  ok(sent(same) === 'overwrite' && sent(after) === 'dropped' && n === counts && chosen.sent.edits !== '',
    `#6631 choice/${name}: an Overwrite is held over the same edits and dropped once a size changes (${sent(same)}, then ${sent(after)}; counted ${n})`);
  ok(chosen.pass === chosen.sent.edits && after.pass === after.sent.edits, `choice/${name}, pass: the pass after load reads the same edits as the check`);
}

/* ── stopped at each pause, then run again ──────────────────────────────────────────────────────────────── */
{
  const bad: string[] = [];
  let stops = 0, after = 0;
  for (let at = 1; at <= 80; at++) {
    const w = await world(BEFORE, { older: true });
    w.at('rect').resize(480, 270);
    red(w.at('circle'));
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    if (n < at) break;
    stops++;
    // Between the two runs, somebody resizes the text where the stopped run left it.
    w.at('text').resize(400, w.at('text').height);
    // Stopped again at the same pause, then run to the end.
    n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    const r = await w.update(NOW);
    if (r.listed.includes('text')) after++;
    const got = `${sizes(w)}, red ${(w.at('circle').children[0]!.fills as { color: { r: number } }[])[0]!.color.r}`;
    if (got !== 'text 400; circle 40x40 locked 1:1; rect 480x270, red 0.8') bad.push(`stop ${at}: ${got}`);
  }
  ok(stops >= 4 && !bad.length, `#4392 stopped/every pause: stopped at each of its ${stops} pauses and run again, the resized rect and the recolored circle are kept and the circle is locked (${bad[0] ?? 'none lost'})`);
  ok(after === stops && stops > 0, `#4392 stopped/resized after: a Skeleton resized between the two runs is listed and kept (${after} of ${stops})`);
}

/* ── edited while the update runs ───────────────────────────────────────────────────────────────────────── */
{
  // A resize ALONE made in the moment a run is writing isn't seen, in any set (#6294). With another change on the same box the edit
  // is, and its size has to stand on its own, or undoing the other change would lose it.
  const bad: string[] = [];
  let pauses = 0;
  for (let at = 1; at <= 80; at++) {
    const w = await world(BEFORE, { older: true }), m = w.at('rect');
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n === at) { m.resize(480, 270); (m as { opacity?: number }).opacity = 0.5; } } });
    if (n < at) break;
    pauses++;
    (m as { opacity?: number }).opacity = 1;
    const r = await w.update(LATER);
    if (see(m) !== '480x270' || r.listed !== 'rect') bad.push(`pause ${at}: ${see(m)}, ${r.listed || 'nothing listed'}`);
  }
  ok(pauses >= 4 && !bad.length, `#4392 edited during/kept: a rect resized and faded at any of the ${pauses} pauses of a run keeps its size, and the next run lists it once the fade is undone (${bad.join('; ') || 'none lost'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
