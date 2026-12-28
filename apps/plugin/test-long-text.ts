/**
 * LONG TEXT WRAPS INSIDE ITS COMPONENT, MEASURED ON EVERY BUILT COMPONENT (#6199).
 *
 *   npx tsx apps/plugin/test-long-text.ts
 *
 * The house rule is that text wraps (#1758). In Figma a text layer that hugs its width never does: it runs past whatever holds
 * it. The audit of 2026-12-23 read a 60-character label running out of Banner, three option rows and Segment. The owner's rule
 * for the rows (2026-12-24): a label wraps at the width its row or group has, whatever that is, and a short one still hugs.
 *
 *  ── the model ── `placed.ts` gives the numbers a script read in real Figma on 2026-12-27, typed here from #6199.
 *  ── every text ── one wider than its component, at the component's smallest width, is named by component and layer path.
 *     `ONE_LINE` names the ones that stay on one line in Figma, each with its reason, and one that no longer does is stale.
 *  ── groups ── a placed Checkbox or Radio group, every size and status, left to right and right to left, at 200, 320 and 480
 *     and back, with a long label and a long description: nothing passes its edge, a label goes as wide as it can before it
 *     wraps, the control stays on the first line, and the group grows by the lines it gained. And inside a dialog's slot.
 *  ── alone ── a short label's row still hugs. A long one narrowed by hand spills, which is Figma's limit and is on the PR.
 *  ── switch ── no component groups Switch rows, so nothing fills one inside. With its layers set to fill by hand, it wraps.
 *  ── an older file ── the update fills the layers inside the rows already there, on the layers they were, keeps a width
 *     somebody set on one, and changes nothing on a placed copy.
 *
 * INDEPENDENCE (docs/34). Which texts wrap is the content model's own statement. The widths are typed here. What fills is read
 * off the built nodes, never off the plan. LIMITS: 6px a letter, and lines counted by width.
 *
 * Mutations this fails by name: `nestFill` off a group's rows, or not written by the executor → `groups/…`; written innermost
 * first → `older/…`; a row built filled → `alone/short`; a hand-set width written over → `older/by hand`.
 */
import type { ComponentDef } from '@prism3/engine/components';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { file, kidsOf, named, projected, setOf } from './layout-file';
import { at, find, hugs, lay, placed, spills, type Box, type Laid } from './placed';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const LONG = 'This label is sixty characters long, so it has to wrap here.';
const EPS = 0.5;
const N = (v: unknown): number => (typeof v === 'number' ? v : 0);
const few = (xs: readonly string[]): string => (xs.length ? `${xs.length}: ${xs.slice(0, 3).join(' | ')}` : 'none');

// ── THE MODEL, AGAINST REAL FIGMA ──
{
  // The script's own shapes: a 20px control, a 12px gap, a label 355 wide on one line of 15 ("Email me" is 51).
  const box = (name: string, dir: Box['dir'], x: Box['x'], gap: number, kids: Box[]): Box => ({ name, kind: 'box', dir, x, hidden: false, w: 0, h: 0, padX: 0, padY: 0, padL: 0, padT: 0, gap, minW: 0, minH: 0, align: 'MIN', justify: 'MIN', kids });
  const leaf = (name: string, kind: 'text' | 'leaf', w: number, h: number, x: Box['x']): Box => ({ ...box(name, 'row', x, 0, []), kind, w, h });
  const row = (words: number, inside: 'hug' | 'fill', x: Box['x']): Box => box('row', 'row', x, 0, [box('content', 'row', inside, 12, [leaf('control', 'leaf', 20, 20, 'fixed'), box('stack', 'column', inside, 4, [leaf('label', 'text', words, 15, inside)])])]);
  const read = (inside: 'hug' | 'fill', w: number): string => { const l = lay(box('group', 'column', 'fixed', 8, [row(355, inside, 'fill')]), w), t = at(l, 'label'), s = spills(l)[0]; return `${t.w}x${t.h}${s ? ` spills ${s.split(' by ')[1]}` : ''}`; };
  const now = [320, 480, 200].map((w) => read('hug', w)).join(', '), fill = [320, 480, 200, 480].map((w) => read('fill', w)).join(', ');
  ok(hugs(row(51, 'hug', 'hug')) === 83 && hugs(row(355, 'hug', 'hug')) === 387, `model/alone: a row hugs a short label at 83 and a long one at 387, as Figma did (${hugs(row(51, 'hug', 'hug'))}, ${hugs(row(355, 'hug', 'hug'))})`);
  // The script's own groups were set 20 tall (#6828): they stayed 20 while the label wrapped to 30 and 45.
  const set = (w: number): string => { const l = lay({ ...box('group', 'column', 'fixed', 8, [row(355, 'fill', 'fill')]), tall: true, h: 20 }, w); return `${l.h} ${at(l, 'label').h} ${spills(l).join()}`; };
  const grown = lay(box('group', 'column', 'fixed', 8, [row(355, 'fill', 'fill')]), 200).h;
  ok(set(320) === '20 30 group/row/content/stack/label by 10 down' && set(200) === '20 45 group/row/content/stack/label by 25 down' && grown === 45, `model/height: a group set 20 tall stays 20 and its label runs out of its foot, as Figma did; one that hugs is 45 tall at 200 (${set(320)}; ${set(200)}; ${grown})`);
  ok(now === '355x15 spills 67, 355x15, 355x15 spills 187', `model/hugging inside: a filled row spills 67 at 320 and 187 at 200, as Figma did (${now})`);
  ok(fill === '288x30, 448x15, 168x45, 448x15', `model/filled inside: 288x30, 448x15 and 168x45, and the same again at 480, as Figma did (${fill})`);
}

const HUGS = 'the component is as wide as its label in Figma, and wraps it in code';
const ROW = 'placed alone, the row hugs its label (#4473), and Figma can\'t also wrap it; its group does (`groups`)';
const LATER = 'not #6199\'s: found by this check, and listed on its PR';
/** The texts that stay on one line in Figma, by component and layer path, each with its reason. */
const ONE_LINE: Readonly<Record<string, string>> = {
  'button/label': HUGS, 'button-destructive/label': HUGS, 'button-neutral/label': HUGS, 'toggle-button/label': HUGS,
  'badge/label': HUGS, 'tag/content/labelCheck/label': HUGS, 'link/label': HUGS, 'breadcrumb-item/label': HUGS,
  'tab-item/content/labelBox/label': 'one line by contract: a tab list scrolls rather than wraps',
  'checkbox-row/content/textStack/label': ROW, 'radio-row/content/textStack/label': ROW, 'switch-row/textStack/label': ROW,
  'segmented-control-segment/indicator/content/labelBox/label': 'one line (Q6199.2 A): a label too long for its option means the design needs a select, and the page says so',
  'tooltip/bubble/label': LATER, 'nav-item/content/labelBox/label': LATER, 'step-item/label': LATER,
  'pagination-item/labelBox/label': LATER, 'pagination-item/previousText': LATER, 'pagination-item/nextText': LATER,
};

/** Sets a variant to a width, as a designer resizing an instance does. */
const setWidth = (m: Node, w: number): void => {
  m[m.layoutMode === 'HORIZONTAL' ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] = 'FIXED';
  (m.resize as (w: number, h: number) => void)(w, N(m.height));
};

// ── PLACED ROWS AND GROUPS ── first, on the components as built: the scan below resizes and types in them.
const f = file();
for (const d of projected) await f.add(d);
const WIDTHS = [200, 320, 480, 480] as const;
const setIn = (id: string): Node[] => kidsOf(setOf(f.page, id));
/** A text in a placed copy given `words`, and shown. */
const type = (b: Box, name: string, words: string): Box => { const t = find(b, name); t.w = words.length * 6; t.hidden = false; return b; };
const lines = (l: Laid): number => Math.round(l.h / l.box.h);
/** A placed copy of `m` with its first row saying `words`, at `w`. */
const groupAt = (m: Node, w: number, words: string, description?: string): Laid => {
  const g = placed(m), row = type(find(g, 'row1'), 'label', words);
  if (description) type(row, 'description', description);
  return lay(g, w);
};
for (const id of ['checkbox-group', 'radio-group']) {
  await f.addRtl(id);
  for (const set of [id, `rtl/${id}`]) {
    const off: string[] = [], members = setIn(set);
    for (const m of members) for (const w of WIDTHS) {
      const name = `${String(m.name)} at ${w}`, short = groupAt(m, w, 'Email'), long = groupAt(m, w, LONG), told = groupAt(m, w, 'Email', LONG + LONG);
      const r = at(long, 'row1'), label = at(r, 'label'), cell = at(r, 'controlCell'), stack = at(r, 'textStack'), d = at(at(told, 'row1'), 'description');
      const room = w - cell.w - find(r.box, 'content').gap, on = (words: string): number => Math.ceil((words.length * 6) / room);
      const grew = r.h - at(short, 'row1').h, all = long.h - short.h;
      if (spills(long).length || spills(told).length) off.push(`${name}: ${[...spills(long), ...spills(told)][0]}`);
      else if (Math.abs(label.w - room) > EPS || lines(label) !== on(LONG)) off.push(`${name}: the label is ${Math.round(label.w)} wide on ${lines(label)} lines, not ${Math.round(room)} on ${on(LONG)}`);
      else if (Math.abs(d.w - room) > EPS || lines(d) !== on(LONG + LONG)) off.push(`${name}: the description is ${Math.round(d.w)} wide on ${lines(d)} lines`);
      else if (Math.abs(cell.y - stack.y) > EPS) off.push(`${name}: the control sits ${cell.y} down and the text ${stack.y}`);
      else if (Math.abs(all - grew) > EPS || (w === 200 && !(all > 0))) off.push(`${name}: the row grew ${grew} and the group ${all}`);
    }
    ok(members.length === 6 && !off.length, `#6199 groups/${set}: a long label and a long description wrap at the group's width, at 200, 320, 480 and 480 again, on all ${members.length} variants, and the group grows with them (${few(off)})`);
  }
  // In another component's slot: a dialog's body, which gives the group its width.
  const off: string[] = [], seen = [240, 320, 720].map((w) => {
    const dialog = placed(setIn('dialog')[0]!), group = placed(setIn(id)[0]!);
    group.x = 'fill'; type(find(group, 'row1'), 'label', LONG);
    find(dialog, 'body').kids = [group];
    const l = lay(dialog, w);
    off.push(...spills(l).filter((x) => x.includes('/row1/')));
    return lines(at(at(l, 'row1'), 'label'));
  });
  ok(!off.length && seen[0]! > seen[1]! && seen[1]! > seen[2]! && seen[2] === 1, `#6199 slot/${id}: in a dialog's body at 240, 320 and 720 the long label takes ${seen.join(', ')} lines and stays inside (${few(off)})`);
}
{
  const off: string[] = [], spilled: string[] = [];
  let read = 0;
  for (const id of ['checkbox-row', 'radio-row', 'switch-row']) for (const m of setIn(id)) {
    const row = type(placed(m), 'label', 'Email'), w = hugs(row);
    read++;
    if (!(w < 120) || at(lay(row), 'label').w !== 30) off.push(`${id} ${String(m.name)}: ${w} wide`);
    if (spills(lay(type(placed(m), 'label', LONG), 200)).length) spilled.push(id);
  }
  ok(read === 16 && !off.length, `#6199 alone/short: a placed row is still only as wide as its short label, on all ${read} variants (${few(off)})`);
  ok(spilled.length === read, `#6199 alone/narrowed by hand: a long label in a row placed alone still spills at 200, on ${spilled.length} of ${read}: Figma's limit, and this fails the day it goes`);
}
{
  const off: string[] = [], members = setIn('switch-row');
  for (const m of members) for (const w of WIDTHS) {
    const row = type(placed(m), 'label', LONG);
    for (const k of ['textStack', 'label', 'description']) find(row, k).x = 'fill';
    const l = lay(row, w), label = at(l, 'label'), cell = at(l, 'controlCell');
    if (spills(l).length || Math.abs(cell.x + cell.w - w) > EPS || Math.abs(label.w - (w - cell.w - row.gap)) > EPS) off.push(`${String(m.name)} at ${w}: label ${label.w}, switch ends at ${cell.x + cell.w}`);
  }
  ok(members.length === 4 && !off.length, `#6199 switch/filled by hand: with its layers set to fill, a Switch row's long label wraps at 200, 320 and 480 and the switch stays at the end (${few(off)})`);
}

// ── EVERY TEXT ──
const found = new Map<string, string>();
let texts = 0;
for (const d of projected as ComponentDef[]) {
  const wraps = Object.entries(d.figmaProperties?.texts ?? {})
    .filter(([k]) => ['wrap', 'grow'].includes(String((d.contentModel?.[k] as { overflow?: string } | undefined)?.overflow))).map(([, t]) => t.part);
  if (!wraps.length) continue;
  const root = d.anatomy!.parts[d.anatomy!.root] as { placementWidth?: number; minWidth?: number };
  for (const m of kidsOf(setOf(f.page, d.id))) {
    const w = root.minWidth ?? root.placementWidth ?? N(m.width);
    setWidth(m, w);
    const walk = (n: Node, path: string): void => {
      for (const c of kidsOf(n)) {
        if (c.type === 'INSTANCE') continue;
        const here = path ? `${path}/${String(c.name)}` : String(c.name);
        if (c.type === 'TEXT' && wraps.includes(String(c.name)) && c.visible !== false) {
          texts++;
          c.characters = LONG;
          const key = `${d.id}/${here}`;
          if (N(c.width) > w + EPS && !found.has(key)) found.set(key, `${String(m.name)}: ${Math.round(N(c.width))} wide in ${Math.round(w)}`);
        }
        walk(c, here);
      }
    };
    walk(m, '');
  }
}
const bad = [...found].filter(([k]) => !(k in ONE_LINE)).map(([k, v]) => `${k} (${v})`);
const stale = Object.keys(ONE_LINE).filter((k) => !found.has(k));
ok(LONG.length === 60 && texts > 1000, `premise: ${LONG.length} characters are typed into every text that wraps or grows (${texts} texts)`);
ok(bad.length === 0, `#6199 long text: none runs past its component at its smallest width, but the labels that stay on one line (${bad.length} — ${bad.join(' | ') || 'none'})`);
ok(stale.length === 0, `#6199 long text: every label listed as one line still is (stale: ${stale.join(', ') || 'none'})`);

// ── BANNER ──
{
  const off: string[] = [];
  const members = kidsOf(setOf(f.page, 'banner'));
  for (const m of members) {
    setWidth(m, 320);
    const body = named(m, 'bodyText')!, column = named(m, 'textColumn')!;
    const before = N(body.height);
    body.characters = 'x';
    const line = N(body.height);
    body.characters = LONG;
    if (N(m.width) !== 320 || N(body.width) > N(column.width) + EPS || N(column.width) > 320 || !(before > line + EPS)) off.push(`${String(m.name)}: body ${N(body.width)}×${before} in a ${N(column.width)} column, one line ${line}`);
  }
  ok(members.length === 10 && off.length === 0, `#6199 banner: at 320 wide a 60-character body stays in its column and takes several lines, on all ${members.length} variants (${off.slice(0, 2).join(' | ') || 'none off'})`);
}


// ── A FILE FROM BEFORE IT ──
{
  type Kid = Node & { children?: Kid[] };
  type Plan = AnatomyPlan['root'];
  const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
  const project = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
  const before = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = structuredClone(p); for (const n of nodesOf(q.root)) delete n.nestFill; return q; });
  for (const id of ['checkbox-group', 'radio-group']) {
    const rowId = id.replace('group', 'row'), rows = project(rowId), now = project(id), all = [...rows, ...now], page: Page = { children: [] };
    const api = makeShim({
      vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
      comps: [...new Set([SWAP_TARGET, ...all.flatMap((p) => nodesOf(p.root)).map((n) => n.nestTarget)])].filter((c): c is string => !!c && c !== rowId),
      page, liveRoot: true, identities: true, layoutModel: true, wrapNode: figmaInstances(page),
    }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
    await applyComponentPlan(rows, api);
    await applyComponentPlan(before(now), api);
    const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
    const members = (): Kid[] => setOf(page, id)!.children as Kid[], inside = (m: Kid): Kid[] => ['row1', 'row2', 'row3'].map((r) => named(m, r) as Kid);
    const FILLS = ['content', 'textStack', 'label', 'description'];
    const sizing = (r: Kid): string => (r.findAll as (p: (x: Node) => boolean) => Node[])((x) => FILLS.includes(String(x.name))).map((x) => `${String(x.name)} ${String(x.layoutSizingHorizontal)}`).sort().join();
    const layer = (r: Kid, n: string): Node => (r.findAll as (p: (x: Node) => boolean) => Node[])((x) => x.name === n)[0]!;
    const HUG = 'content HUG,description HUG,label HUG,textStack HUG', FILL = HUG.replace(/HUG/g, 'FILL');
    // Placed copies, as a designer leaves them: a group made 260 wide with its helper text typed, a row alone with its label typed and made 180 wide.
    const instance = (m: Kid): Kid => (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Kid }[]).find((c) => c.name === String(m.name))!.createInstance();
    const put = (n: Kid, prop: string, v: unknown): void => { const k = Object.keys(n.componentProperties as object).find((x) => x.split('#')[0] === prop)!; (n.setProperties as (p: object) => void)({ [k]: v }); };
    const group = instance(members()[0]!), alone = instance(setOf(page, rowId)!.children![0] as Kid);
    put(group, '↳ help text', 'Choose any.'); put(alone, 'label', LONG);
    for (const [n, w] of [[group, 260], [alone, 180]] as const) (n.resize as (w: number, h: number) => void)(w, 60);
    const copies = (): string => [group, alone].map((n) => `${JSON.stringify(Object.values(n.componentProperties as Record<string, { type: string; value: unknown }>).filter((p) => p.type === 'TEXT').map((p) => p.value))} ${JSON.stringify((n.overrides as { overriddenFields: string[] }[]).map((o) => [...o.overriddenFields].sort()))} ${sizing(n)}`).join(' / ');
    const was = copies(), ids = (): string => members().map((m) => [m.id, ...inside(m).map((r) => r.id)].join()).join(), ids0 = ids();
    const hand = inside(members()[1]!)[2]!;   // in the set itself: somebody gave one label a width of its own
    layer(hand, 'label').layoutSizingHorizontal = 'FIXED';
    const old = members().flatMap(inside).filter((r) => r !== hand).every((r) => sizing(r) === HUG);
    const update = async () => { const t = [{ def: id, plans: now }], pre = await previewUpdate(host, t); return { pre: pre.sets[0]!, res: await applyUpdate(host, api, t, previewHashOf(pre)) }; };
    const r = await update(), got = [...new Set(members().flatMap(inside).filter((x) => x !== hand).map(sizing))];
    ok(old && r.pre.counts.update === 6 && r.pre.counts.handEdited === 0 && applyVerdict(r.res).ok && got.join() === FILL && ids() === ids0,
      `#6199 older/${id}: an update fills the layers inside all 18 rows, on the layers they were (${JSON.stringify(r.pre.counts)}; ${got.join(' | ')}; ids ${ids() === ids0 ? 'kept' : 'MOVED'}; ${applyVerdict(r.res).lines.join(' | ').slice(0, 300)})`);
    ok(layer(hand, 'label').layoutSizingHorizontal === 'FIXED', `#6199 older/by hand, ${id}: a label somebody gave a width of its own in the set keeps it (${sizing(hand)})`);
    ok(copies() === was, `#6199 older/placed, ${id}: a placed group 260 wide and a row alone 180 wide keep their words and widths (${copies()})`);
    const again = await update();
    ok(again.pre.counts.current === 6 && !again.pre.handEdits.length, `#6199 older/second run, ${id}: all 6 read current, with no hand edit (${JSON.stringify(again.pre.counts)})`);
  }
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ long text: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
