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
 * Mutations this fails by name: a hidden layer filled without being shown → `groups/…`; one the row's switch hides, and fixed,
 * taken for a person's → `older/mended`, or by the read-back → `read-back`; one hidden by hand filled → `older/hidden by hand`; a height that write
 * fixed left as it is, or mended by a second fill → `older/height`; one set by hand freed → `older/height by hand`; `nestFill` off a group's rows, or not written by the executor → `groups/…`; written innermost
 * first → `older/…`; a row built filled → `alone/short`; a hand-set width written over → `older/by hand`.
 */
import type { ComponentDef } from '@prism3/engine/components';
import { componentDefs, diffAnatomy, figmaAnatomySet, planComponentName, type HostNode, type ReadPorts, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, rtlSets, type AnatomyPlan } from '@prism3/engine/components';
import { file, kidsOf, named, projected, setOf } from './layout-file';
import { at, copyOf, find, hugs, lay, placed, spills, type Box, type Laid } from './placed';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { snapshotMember } from './src/member-baseline';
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
const ACROSS = 'one line across: where the row doesn\'t fit, code shows the vertical list, whose names wrap';
const NAV = 'one line across by contract (it moves into More instead), and drawn as wide as its label down a column';
/** The texts that stay on one line in Figma, by component, orientation where it has one, and layer path, each with its reason. */
const ONE_LINE: Readonly<Record<string, string>> = {
  'button/label': HUGS, 'button-destructive/label': HUGS, 'button-neutral/label': HUGS, 'toggle-button/label': HUGS,
  'badge/label': HUGS, 'tag/content/labelCheck/label': HUGS, 'link/label': HUGS, 'breadcrumb-item/label': HUGS, 'divider vertical/label': HUGS,
  'tab-item/content/labelBox/label': 'one line by contract: a tab list scrolls rather than wraps',
  'checkbox-row/content/textStack/label': ROW, 'radio-row/content/textStack/label': ROW, 'switch-row/textStack/label': ROW,
  'segmented-control-segment/indicator/content/labelBox/label': 'one line (Q6199.2 A): a label too long for its option means the design needs a select, and the page says so',
  'nav-item horizontal/content/labelBox/label': NAV, 'nav-item vertical/content/labelBox/label': NAV, 'step-item horizontal/label': ACROSS,
  'pagination-item/labelBox/label': 'a page number stays on one line, and widens its cell',
  'pagination-item/previousText': 'one line in the design file (owner decision 2026-12-24)', 'pagination-item/nextText': 'one line in the design file (owner decision 2026-12-24)',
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
    if (spills(l).length || Math.abs(cell.x + cell.w - w) > EPS || Math.abs(label.w - (w - cell.w - (/size=small/.test(String(m.name)) ? 8 : 12))) > EPS) off.push(`${String(m.name)} at ${w}: label ${label.w}, switch ends at ${cell.x + cell.w}`);
  }
  ok(members.length === 4 && !off.length, `#6199 switch/filled by hand: with its layers set to fill, a Switch row's long label wraps at 200, 320 and 480 and the switch stays at the end (${few(off)})`);
}

// ── TOOLTIP ── its bubble hugs a short label, and a long one wraps with the bubble at 240 (OD-T6), at every density.
for (const density of [undefined, 'compact', 'spacious'] as const) {
  const t = density ? file(density) : f, off: string[] = [];
  if (density) for (const d of projected.filter((x) => x.id === 'tooltip')) await t.add(d);
  const members = kidsOf(setOf(t.page, 'tooltip'));
  for (const m of members) {
    const short = lay(type(placed(m), 'label', 'Email')), long = lay(type(placed(m), 'label', LONG));
    const b = at(long, 'bubble'), l = at(long, 'label'), s = at(short, 'bubble');
    if (at(short, 'label').w !== 30 || s.w !== 30 + b.box.padX) off.push(`${String(m.name)}: a short label's bubble is ${s.w} wide`);
    if (b.w !== 240 || spills(long).length || lines(l) !== Math.ceil(360 / (240 - b.box.padX)) || b.h - s.h !== l.h - at(short, 'label').h) off.push(`${String(m.name)}: ${b.w}x${b.h}, label ${l.w} on ${lines(l)} lines (${few(spills(long))})`);
  }
  ok(members.length === 4 && !off.length, `#6199 tooltip/${density ?? 'comfortable'}: a short label's bubble is as wide as the label, and a long one's stops at 240 and grows down, on every placement (${few(off)})`);
}

// ── STEPS ── down a list, every step's name wraps at whatever width the list has. Across, each step is as wide as its name.
{
  const off: string[] = [], down = setIn('steps').filter((m) => String(m.name).includes('orientation=vertical'));
  for (const m of down) for (const w of WIDTHS) {
    const say = (words: string): Laid => { const g = placed(m); for (const s of ['step1', 'step2', 'step3']) type(find(g, s), 'label', words); return lay(g, w); };
    const long = say(LONG + LONG), short = say('Pay');
    let grew = 0;
    for (const s of ['step1', 'step2', 'step3']) {
      const step = at(long, s), l = at(step, 'label'), rail = at(step, 'rail'), room = w - rail.w - step.box.gap;
      grew += step.h - at(short, s).h;
      if (Math.abs(l.w - room) > EPS || lines(l) !== Math.ceil((LONG.length * 12) / room)) off.push(`${String(m.name)} at ${w}, ${s}: ${Math.round(l.w)} wide on ${lines(l)} lines, not ${room}`);
      if (Math.abs(rail.y - (step.kids.find((k) => k !== rail)!).y) > EPS) off.push(`${String(m.name)} at ${w}, ${s}: the disc isn't level with the name`);
    }
    if (spills(long).length) off.push(`${String(m.name)} at ${w}: ${few(spills(long))}`);
    if (Math.abs(long.h - short.h - grew) > EPS || (w === 200 && !(grew > 0))) off.push(`${String(m.name)} at ${w}: the steps grew ${grew} and the list ${long.h - short.h}`);
  }
  ok(down.length === 2 && !off.length, `#6199 steps/down: down a list, a long name wraps at 200, 320, 480 and 480 again on a linked step and a plain one, and the list grows with it (${few(off)})`);
}
{
  const off: string[] = [], across = [...setIn('steps'), ...setIn('step-item')].filter((m) => String(m.name).includes('orientation=horizontal'));
  for (const m of across) { const all = [m, ...(m.findAll as (p: (x: Node) => boolean) => Node[])((x) => x.name === 'items')]; for (const n of all) if (n.primaryAxisSizingMode === 'FIXED' || n.counterAxisSizingMode === 'FIXED') off.push(`${String(m.name)}: ${String(n.name)} is held at a width`); }
  ok(across.length > 0 && !off.length, `#6199 steps/across: a row, and a step in one, is still as wide as what is in it, on all ${across.length} variants (${few(off)})`);
}

// ── EVERY TEXT ──
const found = new Map<string, string>();
let texts = 0;
for (const d of projected as ComponentDef[]) {
  const wraps = Object.entries(d.figmaProperties?.texts ?? {})
    .filter(([k]) => ['wrap', 'grow'].includes(String((d.contentModel?.[k] as { overflow?: string } | undefined)?.overflow))).map(([, t]) => t.part);
  if (!wraps.length) continue;
  const root = d.anatomy!.parts[d.anatomy!.root] as { placementWidth?: number; minWidth?: number };
  // Every width is read before a word is typed: one text property fills every variant, so typing in the first widens the rest.
  const built = new Map(kidsOf(setOf(f.page, d.id)).map((m) => [m, N(m.width)]));
  for (const m of built.keys()) {
    // A text with a max width of its own (Tooltip's) sets its component's width, so that one is read as it is and not held at a width.
    const own = (n: Node): boolean => kidsOf(n).some((c) => (c.type === 'TEXT' && wraps.includes(String(c.name)) && typeof c.maxWidth === 'number') || own(c));
    const free = !root.minWidth && !root.placementWidth && m.primaryAxisSizingMode !== 'FIXED' && m.counterAxisSizingMode !== 'FIXED' && own(m);
    const asBuilt = root.minWidth ?? root.placementWidth ?? built.get(m)!, way = /orientation=(\w+)/.exec(String(m.name))?.[1];
    if (!free) setWidth(m, asBuilt);
    const walk = (n: Node, path: string): void => {
      for (const c of kidsOf(n)) {
        if (c.type === 'INSTANCE') continue;
        const here = path ? `${path}/${String(c.name)}` : String(c.name);
        if (c.type === 'TEXT' && wraps.includes(String(c.name)) && c.visible !== false) {
          texts++;
          c.characters = LONG;
          const key = `${d.id}${way ? ` ${way}` : ''}/${here}`, w = free ? N(m.width) : asBuilt;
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
  const project = (id: string): AnatomyPlan[] => (id.startsWith('rtl/') ? (rtlSets([id.slice(4)], componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[]).find((s) => s.name === id)!.plans : figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }));
  const before = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = structuredClone(p); for (const n of nodesOf(q.root)) delete n.nestFill; return q; });
  for (const id of ['checkbox-group', 'radio-group', 'rtl/checkbox-group', 'rtl/radio-group']) {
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
    const typed = copyOf(members()[0]!, 'items'), untouched = copyOf(members()[0]!, 'items');
    typed.type('row1', LONG);
    const edge = (c: typeof typed, words?: string): string => { const b = c.box(); if (words) type(find(b, 'row1'), 'label', words); return spills(lay(b, 200)).filter((x) => x.includes('/row1/')).join() || 'inside'; };
    const typedWas = edge(typed);
    const r = await update(), got = [...new Set(members().flatMap(inside).filter((x) => x !== hand).map(sizing))];
    ok(old && r.pre.counts.update === 6 && r.pre.counts.handEdited === 0 && applyVerdict(r.res).ok && got.join() === FILL && ids() === ids0,
      `#6199 older/${id}: an update fills the layers inside all 18 rows, on the layers they were (${JSON.stringify(r.pre.counts)}; ${got.join(' | ')}; ids ${ids() === ids0 ? 'kept' : 'MOVED'}; ${applyVerdict(r.res).lines.join(' | ').slice(0, 300)})`);
    ok(layer(hand, 'label').layoutSizingHorizontal === 'FIXED', `#6199 older/by hand, ${id}: a label somebody gave a width of its own in the set keeps it (${sizing(hand)})`);
    ok(copies() === was, `#6199 older/placed, ${id}: a placed group 260 wide and a row alone 180 wide keep their words and widths (${copies()})`);
    ok(typedWas !== 'inside' && edge(typed) === typedWas && edge(untouched, LONG) === 'inside',
      `#6855 older/typed in, ${id}: a placed group somebody typed in has its own rows, so the update doesn't reach them and its long label still spills; one nobody typed in wraps. A limit, asked on #6855: this fails the day it goes (typed ${edge(typed)}; untouched ${edge(untouched, LONG)})`);
    const again = await update();
    ok(again.pre.counts.current === 6 && !again.pre.handEdits.length, `#6199 older/second run, ${id}: all 6 read current, with no hand edit (${JSON.stringify(again.pre.counts)})`);
    // A set updated by the build before #6855: the helper text was filled while hidden, which left it fixed. The next update mends it,
    // still hidden, and leaves a helper text somebody turned on in the set and gave a width, and one dragged to a width and turned off.
    const all18 = members().flatMap(inside), shown = all18[4]!, dragged = all18[8]!, rest = all18.filter((x) => x !== shown && x !== dragged);
    for (const x of all18) Object.assign(x._sized as object, { description: 'FIXED', 'description/h': 'NONE', 'description/s': 'yes' });
    (rest[0]!._sized as Record<string, string>).description = 'FILL';   // as the Mac found one: as wide as its row, and still one line tall (#6859)
    const tall = (): string => { const g = placed(members()[0]!); type(find(g, 'row1'), 'description', LONG + LONG); find(find(g, 'row1'), 'description').h = 15; const d = at(lay(g, 200), 'description'); return `${lines(d)} of ${Math.ceil((LONG.length * 12) / d.w)}`; }, stuck = tall();
    put(shown, 'help', true);
    Object.assign(dragged._sized as object, { 'description/h': 'HEIGHT', 'description/s': '' });
    (all18[10]!._sized as Record<string, string>)['label/h'] = 'NONE';   // and a label that fills, at a height somebody set
    const cut = layer(all18[7]!, 'label');   // and in the set, a label somebody gave a width and then hid
    cut.layoutSizingHorizontal = 'FIXED'; cut.visible = false;
    const asId = (x: string): string => x.replace(/^[A-Z]+:/, '');
    const ports = { varName: asId, textStyleName: asId, effectStyleName: asId, styleName: asId } as unknown as ReadPorts;
    const off = (of: unknown[]) => diffAnatomy(now, of as HostNode[], planComponentName, ports).filter((d) => d.field === 'nestFill');
    const said = off(members()), copy = off(await Promise.all(members().map((m) => snapshotMember(m))));   // the layers, and the copy a run reads
    ok(said.length === 16 && said.every((d) => d.actual === 'description textAutoResize NONE') && JSON.stringify(copy) === JSON.stringify(said),
      `#6855 read-back, ${id}: a helper text left hidden at a fixed size is named on 16 rows, and not on the one shown or the one dragged, on the layers and on the copy a run reads (${said.length}, ${copy.length}; ${[...new Set(said.map((d) => d.actual))].join(' | ')})`);
    const later = now.map((p) => { const q = structuredClone(p); for (const n of nodesOf(q.root)) if (n.name === 'items') n.bound = { ...n.bound, itemSpacing: 'space/050' }; return q; });
    const mend = [{ def: id, plans: later }], mended = await applyUpdate(host, api, mend, previewHashOf(await previewUpdate(host, mend)));
    const read = (x: Kid): string => { const d = layer(x, 'description'); return `${String(d.layoutSizingHorizontal)}${d.visible === false ? ' hidden' : ' shown'}`; };
    ok(mended.outcomes[0]?.def === id && rest.every((x) => read(x) === 'FILL hidden') && read(shown) === 'FIXED shown' && read(dragged) === 'FIXED hidden',
      `#6855 older/mended, ${id}: helper text left fixed by a fill while hidden is filled and hidden again, and one shown, or dragged and then hidden, with a width of its own is kept (${[...new Set(rest.map(read))].join(' | ')}; ${read(shown)}; ${read(dragged)}; ${applyVerdict(mended).lines.join(' | ').slice(0, 200)})`);
    const mendedTall = tall();
    ok(stuck.startsWith('1 of ') && !stuck.endsWith(' 1') && mendedTall.split(' of ')[0] === mendedTall.split(' of ')[1] && rest.every((x) => layer(x, 'description').textAutoResize === 'HEIGHT'),
      `#6859 older/height, ${id}: helper text left one line tall is as tall as its lines after the update, so it runs over nothing (lines shown: ${stuck}, then ${mendedTall})`);
    ok(layer(all18[10]!, 'label').textAutoResize === 'NONE' && layer(all18[10]!, 'label').layoutSizingHorizontal === 'FILL', `#6859 older/height by hand, ${id}: a label at a height somebody set keeps it (${String(layer(all18[10]!, 'label').textAutoResize)})`);
    ok(cut.layoutSizingHorizontal === 'FIXED' && cut.visible === false, `#6855 older/hidden by hand, ${id}: a label somebody gave a width and then hid keeps both (${String(cut.layoutSizingHorizontal)}, ${cut.visible === false ? 'hidden' : 'shown'})`);
  }
}

// ── AND FROM BEFORE TOOLTIP AND STEPS WRAPPED ── the file holds the sets as they were drawn, with and without a person's own work in them.
for (const byHand of [false, true]) {
  type Plan = AnatomyPlan['root'];
  const NEW = ['maxWidth', 'builtSize', 'wrap', 'grow', 'crossAxisFill', 'nestFill'] as const;
  const def = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
  const past = (d: ComponentDef): ComponentDef => ({ ...d, anatomy: { ...d.anatomy!, parts: Object.fromEntries(Object.entries(d.anatomy!.parts).map(([n, p]) => { const q = { ...p } as Record<string, unknown>; for (const k of NEW) delete q[k]; return [n, q]; })) } } as unknown as ComponentDef);
  const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
  const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
  const IDS = ['tooltip', 'step-item', 'steps'], all = IDS.flatMap((id) => project(def(id))), page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...all.flatMap((p) => nodesOf(p.root)).flatMap((n) => [n.nestTarget, n.swapTarget])])].filter((c): c is string => !!c && !IDS.includes(c)),
    page, liveRoot: true, identities: true, layoutModel: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  for (const id of IDS) await applyComponentPlan(project(past(def(id))), api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (id: string): Node[] => setOf(page, id)!.children as Node[];
  const pick = (id: string, has: string): Node => members(id).find((m) => String(m.name).includes(has))!;
  const place = (m: Node): Node => (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[]).find((c) => c === m || c.name === String(m.name))!.createInstance();
  const put = (n: Node, prop: string, v: unknown): void => { const k = Object.keys(n.componentProperties as object).find((x) => x.split('#')[0] === prop)!; (n.setProperties as (p: object) => void)({ [k]: v }); };
  const wide = (n: Node, w: number): void => { (n.resize as (w: number, h: number) => void)(w, N(n.height)); };
  // Placed: a tooltip with its own words, a list given a width.
  const tip = place(members('tooltip')[0]!), list = place(pick('steps', 'orientation=vertical'));
  put(tip, 'label', LONG); wide(list, 500);
  const copies = (): string => [tip, list].map((n) => JSON.stringify([Object.values(n.componentProperties as Record<string, { value: unknown }>).map((p) => p.value), (n.overrides as { overriddenFields: string[] }[]).map((o) => [...o.overriddenFields].sort())])).join(' / ') + ` ${N(list.width)}`;
  // In the sets themselves: a max width somebody gave one tooltip's label, and a list made 400 wide.
  const tipLabel = named(pick('tooltip', 'placement=end'), 'label')!, wideList = pick('steps', 'orientation=vertical, size=small');
  if (byHand) { tipLabel.maxWidth = 120; wide(wideList, 400); }
  const was = copies(), idsOf = (): string => IDS.flatMap(members).flatMap((m) => [m, ...(m.findAll as (p: (x: Node) => boolean) => Node[])(() => true)]).map((n) => n.id).join(), ids0 = idsOf();
  const drawnNow = (): string => `${String(named(pick('tooltip', 'placement=top'), 'label')!.maxWidth)} ${N(pick('step-item', 'status=upcoming, orientation=vertical').width)} ${N(pick('steps', 'orientation=vertical').width)}`;
  const old = drawnNow();
  const update = async (id: string) => { const t = [{ def: id, plans: project(def(id)) }], pre = await previewUpdate(host, t); return { pre: pre.sets[0]!, res: await applyUpdate(host, api, t, previewHashOf(pre)) }; };
  const runs: string[] = [];
  for (const id of IDS) { const r = await update(id); if (!applyVerdict(r.res).ok) runs.push(`${id}: ${applyVerdict(r.res).lines.join(' | ').slice(0, 400)}`); }
  const how = byHand ? 'tooltip and steps, with hand edits' : 'tooltip and steps';
  ok((byHand || !runs.length) && old.startsWith('undefined') && !old.includes('320') && drawnNow() === '224 320 320' && idsOf() === ids0, `#6199 older/${how}: an update gives the tooltip's label its max width and the vertical steps theirs, on the layers they were (${old} → ${drawnNow()}; ids ${idsOf() === ids0 ? 'kept' : 'MOVED'}; ${byHand ? '' : few(runs)})`);
  if (byHand) ok(tipLabel.maxWidth === 120 && N(wideList.width) === 400, `#6199 older/by hand, tooltip and steps: a max width and a list's width somebody set in the sets are kept (${String(tipLabel.maxWidth)}, ${N(wideList.width)})`);
  ok(copies() === was, `#6199 older/placed, ${how}: a tooltip's words and a list 500 wide are kept (${copies()})`);
  if (byHand) continue;
  const again: string[] = [];
  for (const id of IDS) { const r = await update(id); if (r.pre.counts.update || r.pre.counts.add || r.pre.counts.drop) again.push(`${id} ${JSON.stringify(r.pre.counts)}`); }
  ok(!again.length, `#6199 older/second run, tooltip and steps: nothing is left to do (${few(again)})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ long text: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
