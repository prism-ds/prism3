/**
 * #6917 — WHAT IS SET BY HAND ON A PLACED NAV ITEM, WHERE AN UPDATE TAKES AWAY THE LINK ITS LABEL WAS; AND PAGE NAV, WHERE NAV ITEM WAITS.
 *
 *   npx tsx apps/plugin/test-nav-item-copies.ts
 *
 * THROUGH THE REAL `main.ts` (`merged-edits-world.ts`), over the file an earlier Prism3 left: a nav item nests a Link, whose text is its label.
 *
 * A PLACED INSTANCE is modeled as Figma holds one: what is set on a layer is held by the LAYER'S ID, so it goes with the layer; each layer shows its
 * component's value until one is set; its own list names only what is set on it; and a copy in a placed component shows what is set on the one it copies.
 *
 * EXPECTED is typed here. ACTUAL is the document after, and what `main.ts` posted.
 *
 * Mutations, each failing by name:
 *   · `setInside` reading nothing → `placed/color`, `own component/color`, `named/size`;
 *   · any component taken for one with an update of its own (`insidePrism3` true for a person's) → `own component/words`, `own component/color`;
 *   · a copy written where it shows it already → `its copy/follows`;
 *   · from the review of #6920: a copy's loss compared by its sentence → `a copy's loss/its own`; against one left to its set's update too → `a copy's loss/from a variant of Page nav`;
 *     every one of a copy's dropped → both; the Link found by its layer's name → `renamed Link/kept`; `runDiffers` always null → `one look throughout/said once`;
 *     `changedLook` seeing nothing → `recolored since/left`; one with only a color not written (`toWrite`) → `color alone/kept`; a swapped Link not looked for, or one with no parent let by → `swapped Link/named`;
 *     what only the styling as a whole says not named → `one look throughout/listed as a whole`;
 *   · a variant of the Link's own set taken for a swap → `swapped Link/not a variant`;
 *   · `waitsOnNested` never true → `Page nav/waits, found in the run`; the check's own look dropped → `Page nav/waits, in the check`.
 */
import { chain, ok, runOf, below, screens, setOf, page, row, wrote, posted, send, done } from './merged-edits-world';

const RED = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
const bare = (k: string): string => k.split('#')[0];
/** A layer's own layers. The shim keeps none on an instance nested in a component; Figma shows its component's, each under the instance's id. */
const kidsOf = (n: any): any[] => {
  const own = (n?.children ?? []) as any[];
  if (own.length || n?.type !== 'INSTANCE' || !n._liveMain) return own;
  return kidsOf(n._liveMain).map((c) => new Proxy(c, { get: (t, k) => (k === 'id' ? `${n.id};${t.id}` : k === 'parent' ? n : t[k as string]) }));
};
/** A component as Figma shows it, with what is in the instances nested in it. */
const seen = (n: any): any => new Proxy(n, { get: (t, k) => (k === 'children' ? kidsOf(n).map(seen) : k === 'getMainComponentAsync' && t._liveMain ? async () => t._liveMain : k === 'getStyledTextSegments' && t.type === 'TEXT' ? (ks: string[]) => [{ characters: 'y', start: 0, end: 1, ...Object.fromEntries(ks.map((q) => [q, t[q]])) }] : t[k as string]) });
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
let all: any[] = [];
/** One placed on `main`. `of`: the one it is a copy of. `parent`: what holds it. `refuses`: a field Figma won't take. */
const put = (main: any, id: string, o: { of?: any; parent?: any; refuses?: (f: string, main: any) => boolean; /** Figma also lists the text's styling as a whole, or that alone. */ runs?: boolean | 'only' } = {}): any => {
  const mine = new Map<string, unknown>(), set = new Map<string, unknown>(), me: any = { main };
  const layer = (n: any, up: any): any => new Proxy({}, {
    get: (_t, k) => {
      const f = String(k), key = `${n.id}|${f}`;
      if (f === 'children') return kidsOf(n).map((c) => layer(c, layer(n, up)));
      if (f === 'findAll') return (q: (x: any) => boolean) => below({ children: kidsOf(n).map((c) => layer(c, layer(n, up))) } as any).filter(q);
      if (f === 'parent') return up;
      if (f === 'getStyledTextSegments') return n.type === 'TEXT' ? (ks: string[]) => { const t = layer(n, up); return [{ characters: 'x', start: 0, end: 1, ...Object.fromEntries(ks.map((q) => [q, t[q]])) }]; } : undefined;
      if (f === 'id') return `I${id.replace(/^I/, '')};${n.id}`;
      if (f === 'componentProperties') { const p = n.componentProperties ?? {}; return Object.fromEntries(Object.entries(p as Record<string, any>).map(([q, v]) => [q, mine.has(`${n.id}|prop:${q}`) ? { ...v, value: mine.get(`${n.id}|prop:${q}`) } : o.of?.nested(n.id, q) ?? v])); }
      return mine.has(key) ? mine.get(key) : o.of ? o.of.shows(n, f) : n[f];
    },
    set: (_t, k, v) => { if (o.refuses?.(String(k), me.main)) throw new Error('in set: not allowed'); mine.set(`${n.id}|${String(k)}`, v); return true; },
    has: (_t, k) => k in n,
  });
  const defs = (): Record<string, any> => me.main.parent.componentPropertyDefinitions ?? {};
  const self: any = new Proxy({}, {
    get: (_t, k) => {
      const f = String(k);
      const top: Record<string, unknown> = {
        id, type: 'INSTANCE', name: 'Nav item', parent: o.parent ?? screens, mainComponent: me.main, children: kidsOf(me.main).map((c) => layer(c, self)),
        getMainComponentAsync: async () => seen(me.main), getSharedPluginData: () => '', width: me.main.width, height: me.main.height, resize: () => undefined,
        findAll: (q: (x: any) => boolean) => below({ children: kidsOf(me.main).map((c) => layer(c, self)) } as any).filter(q),
        componentProperties: Object.fromEntries(Object.entries(defs()).map(([q, d]) => [q, { type: d.type, value: d.type === 'VARIANT' ? String(me.main.name).split(', ').find((x) => x.startsWith(`${q}=`))?.split('=')[1] : set.has(q) ? set.get(q) : o.of ? o.of.componentProperties[q]?.value : d.defaultValue }])),
        setProperties: (p: Record<string, unknown>) => { for (const [q, v] of Object.entries(p)) { if (!defs()[q]) throw new Error(`no property ${q}`); set.set(q, v); } },
        swapComponent: (c: any) => { me.main = c; }, clone: () => { throw new Error('not copied here'); },
        overrides: [...new Set([...mine.keys()].map((x) => x.split('|')[0]))].map((x) => ({ id: x === 'self' ? id : `I${id.replace(/^I/, '')};${x}`, overriddenFields: [...mine.keys()].filter((y) => y.startsWith(`${x}|`)).map((y) => y.split('|')[1]).map((y) => (y.startsWith('prop:') ? 'componentProperties' : y)).filter((y) => o.runs !== 'only' || (y !== 'fills' && y !== 'fontSize')).concat(o.runs && [...mine.keys()].some((y) => y === `${x}|fills` || y === `${x}|fontSize`) ? ['styledTextSegments'] : []) })),
        shows: (n: any, f: string) => (mine.has(`${n.id}|${f}`) ? mine.get(`${n.id}|${f}`) : n[f]), nested: (n: string, q: string) => (mine.has(`${n}|prop:${q}`) ? { type: 'TEXT', value: mine.get(`${n}|prop:${q}`) } : undefined),
        own: (): string[] => [...set.keys(), ...mine.keys()].map(bare),
        type_: (words: string) => { const link = kidsOf(me.main).find((c) => c.name === 'link'); mine.set(`${link.id}|prop:${Object.keys(link.componentProperties).find((q) => bare(q) === 'label')}`, words); },
      };
      return f in top ? top[f] : mine.has(`self|${f}`) ? mine.get(`self|${f}`) : me.main[f];
    },
    set: (_t, k, v) => { mine.set(`self|${String(k)}`, v); return true; }, has: (_t, k) => k !== 'explicitVariableModes' && k !== 'annotations' && k in me.main,
  });
  all.push(self);
  return self;
};
const list = (): void => { for (const m of setOf().children) { const was = m.getInstancesAsync; m.getInstancesAsync = async () => [...await was?.call(m) ?? [], ...all.filter((x) => x.mainComponent === m)]; } };
const textOf = (i: any): any => i.findAll((n: any) => n.type === 'TEXT').find((n: any) => n.name === 'label') ?? i.findAll((n: any) => n.type === 'TEXT')[0];
const words = (i: any): unknown => Object.entries(i.componentProperties as Record<string, any>).find(([k]) => bare(k) === 'label')?.[1].value;
const MED = 'selection=unselected, size=medium', SMALL = 'selection=unselected, size=small';
const lines = (r: any): string => (r.lines as string[]).filter((l) => /^(nav-item|"|page-nav)/.test(l)).join(' | ');

console.log('What is set by hand on a placed Nav item goes with it (#6917)');
{
  all = [];
  const { nav } = await chain(), med = nav(MED);
  // A person's own component, with a nav item in it, and that item in a placed copy of the component.
  const theirs = { id: 'T:1', type: 'COMPONENT', name: 'Header', parent: screens, children: [] as any[], getSharedPluginData: () => '' };
  const direct = put(med, 'P:1'), inside = put(med, 'P:2', { parent: theirs }), placedTheirs = { id: 'P:3', type: 'INSTANCE', name: 'Header', parent: screens };
  const copy = put(med, 'IP:3;P:2', { of: inside, parent: placedTheirs }), sized = put(med, 'P:4'), plain = put(med, 'P:5');
  list();
  direct.type_('Orders'); textOf(direct).fills = RED;
  inside.type_('Inside item'); textOf(inside).fills = RED;
  textOf(sized).fontSize = 31;
  ok(same(textOf(copy).fills, RED) && !med.children.some((c: any) => c.name === 'content'), 'premise: the copy shows the color set on the one it is a copy of, and the label is a nested Link\'s');
  const r = await runOf(['icon', 'focus-ring', 'link', 'nav-item']);
  ok(wrote(r.res) && setOf().children.length === 48 && words(direct) === 'Orders' && same(textOf(direct).fills, RED), `placed/color: red text set on a placed one is there after, with its words (${String(words(direct))}; ${JSON.stringify(textOf(direct).fills)}; ${lines(r)})`);
  ok(words(inside) === 'Inside item', `own component/words: the words typed on one in a person's own component are there after (${String(words(inside))})`);
  ok(same(textOf(inside).fills, RED), `own component/color: and its color (${JSON.stringify(textOf(inside).fills)})`);
  ok(words(copy) === 'Inside item' && same(textOf(copy).fills, RED) && !copy.own().length, `its copy/follows: the copy of it shows both, with nothing set on it, so it goes on following (${String(words(copy))}; ${copy.own().join()})`);
  ok(lines(r).includes(`Couldn’t keep this item’s "text size" setting (31)`) && String(r.res.headline).startsWith('⚠'), `named/size: a text size, which isn’t carried, is named and the run warns (${lines(r)})`);
  ok(words(plain) === 'Nav item' && !plain.own().length, `nothing set/untouched: one nobody touched has nothing written on it (${plain.own().join()})`);
  ok(!lines(r).includes("that component’s update handles it"), 'own component/no other update is promised');
}
{
  all = [];
  const { nav } = await chain(), med = nav(MED), i = put(med, 'P:1', { refuses: (f, m) => f === 'fills' && m.children.some((c: any) => c.name === 'content') });
  list();
  i.type_('Orders');
  textOf(i).fills = RED;
  const r = await runOf(['icon', 'focus-ring', 'link', 'nav-item']);
  ok(words(i) === 'Orders' && (r.lines as string[]).some((l) => l.includes("label’s color could not be put back")) && !!setOf().getSharedPluginData('prism3', 'nestTextCarry'), `refused/named: a color Figma won’t take back is named, and kept for the next run (${lines(r)})`);
}
console.log('Nothing is dropped unsaid (review of #6920)');
const GREEN = [{ type: 'SOLID', color: { r: 0, g: 1, b: 0 } }], ALL = ['icon', 'focus-ring', 'link', 'nav-item'];
const linkOn = (i: any): any => i.children[0];
const count = (r: any, what: string): number => (r.lines as string[]).filter((l) => l.startsWith('"') && l.includes(what)).length;
const theirsOf = (): any => ({ id: 'T:1', type: 'COMPONENT', name: 'Header', parent: screens, children: [], getSharedPluginData: () => '' }), inPlaced = { id: 'P:3', type: 'INSTANCE', name: 'Header', parent: screens };
for (const [name, color, lines_] of [['its own', GREEN, 2], ['only shown', null, 1]] as const) {
  all = [];
  const { nav } = await chain(), med = nav(MED), inside = put(med, 'P:2', { parent: theirsOf() }), copy = put(med, 'IP:3;P:2', { of: inside, parent: inPlaced });
  list();
  linkOn(inside).fills = RED;
  if (color) linkOn(copy).fills = color;
  const r = await runOf(ALL);
  ok(count(r, '"color" setting') === lines_, `a copy’s loss/${name}: a color on the old Link that is ${name === 'its own' ? 'another one on the copy is named for both' : "the original’s is named once"} (${lines(r)})`);
}
{
  all = [];
  const { nav } = await chain(true), med = nav(MED), variant = (page.children.find((n) => n.name === 'page-nav') as any).children[0];
  const inside = put(med, 'P:2', { parent: variant }), copy = put(med, 'IP:3;P:2', { of: inside, parent: inPlaced });
  list();
  textOf(inside).fontSize = 31;
  const r = await runOf([...ALL, 'page-nav']);
  ok(textOf(copy).fontSize !== 31 && count(r, '"text size" setting (31)') === 1, `a copy’s loss/from a variant of Page nav: a text size the copy shows from there is named on the copy, since that variant’s own update says nothing of it (${lines(r)})`);
}
{
  all = [];
  const { nav } = await chain(), med = nav(MED), i = put(med, 'P:1'), other = put(med, 'P:2');
  list();
  i.type_('Orders'); textOf(i).fills = RED; linkOn(i).name = 'Orders link';
  // Theirs, in a set; a library's, with no parent; and one Figma won't give.
  const swaps = [other, put(med, 'P:3'), put(med, 'P:4')];
  for (const x of swaps) x.type_('Other');
  for (const [k, m] of [{ id: 'mine:1', parent: { id: 'mine' } }, { id: 'library:1', parent: null }, null].entries()) linkOn(swaps[k]).getMainComponentAsync = async () => m;
  // And one on another variant of the Link's own set, which is no swap.
  const link = (page.children.find((n) => n.name === 'link') as any), variant = put(med, 'P:5');
  linkOn(variant).getMainComponentAsync = async () => link.children.find((c: any) => c.id !== kidsOf(med)[0]._liveMain.id);
  const r = await runOf(ALL);
  ok(words(i) === 'Orders' && same(textOf(i).fills, RED), `renamed Link/kept: with its layer renamed, the words and color are there after (${String(words(i))}; ${lines(r)})`);
  ok(!(r.lines as string[]).some((l) => l.startsWith('"Nav item"') && l.includes('swapped component')), `swapped Link/not a variant: one on another variant of the Link’s own set isn’t called swapped (${lines(r)})`);
  ok(count(r, '"swapped component" setting') === 3, `swapped Link/named: another component put in the Link’s place is named, one with no parent and one Figma won’t give too (${lines(r)})`);
}
{
  all = [];
  const { nav } = await chain(), med = nav(MED), i = put(med, 'P:1', { runs: true }), big = put(med, 'P:2', { runs: true }), only = put(med, 'P:3', { runs: 'only' });
  list();
  i.type_('Orders'); textOf(i).fills = RED;
  textOf(big).fontSize = 31;
  textOf(only).fontSize = 27;
  const r = await runOf(ALL);
  ok(same(textOf(i).fills, RED) && !(r.lines as string[]).some((l) => l.includes('styling on part') || l.includes('"color" setting')) && count(r, '"text size" setting (31)') === 1, `one look throughout/said once: a kept color isn’t also said to be lost, and a text size is named once (${lines(r)})`);
  ok(count(r, '"text size" setting') === 2, `one look throughout/listed as a whole: a text size only the text’s styling as a whole says is named too (${lines(r)})`);
}
{
  all = [];
  const { nav } = await chain(), i = put(nav(MED), 'P:1');
  list();
  textOf(i).fills = RED;
  const r = await runOf(ALL);
  ok(words(i) === 'Nav item' && same(textOf(i).fills, RED), `color alone/kept: one recolored with no words typed keeps its color (${lines(r)})`);
}
{
  all = [];
  let no = true;
  const { nav } = await chain(), med = nav(MED), i = put(med, 'P:1', { refuses: (f, m) => no && f === 'fills' && m.children.some((c: any) => c.name === 'content') }), j = put(med, 'P:2', { refuses: (f, m) => no && f === 'fills' && m.children.some((c: any) => c.name === 'content') });
  list();
  for (const x of [i, j]) { x.type_('Orders'); textOf(x).fills = RED; }
  await runOf(ALL);
  no = false;
  textOf(i).fills = GREEN;
  const r = await runOf(ALL);
  ok(same(textOf(i).fills, GREEN) && same(textOf(j).fills, RED) && (r.lines as string[]).some((l) => l.includes('a color set by hand')), `recolored since/left: after a run Figma refused, one recolored since stays as it is and is named, and the other gets its color back (${lines(r)})`);
}
console.log('Page nav waits for Nav item (#6917)');
for (const [name, how] of [['found in the run', 'copy'], ['in the check', 'edit']] as const) {
  all = [];
  const { nav } = await chain(true), small = nav(SMALL), nav0 = page.children.find((n) => n.name === 'page-nav') as any;
  if (how === 'copy') { const i = put(small, 'P:1'); i.opacity = 0.4; } else small.fills = RED;
  list();
  const was = JSON.stringify(nav0.children.map((m: any) => [m.name, m.getSharedPluginData('prism3', 'memberStamp')]));
  const r = await runOf(['icon', 'focus-ring', 'link', 'nav-item', 'page-nav']);
  ok((r.lines as string[]).some((l) => l.startsWith('nav-item: not updated')) && JSON.stringify(nav0.children.map((m: any) => [m.name, m.getSharedPluginData('prism3', 'memberStamp')])) === was
    && (r.lines as string[]).some((l) => l.startsWith('page-nav: not updated. It uses nav-item')) && (how === 'copy' || row(r, 'page-nav').includes('It uses nav-item')),
    `Page nav/waits, ${name}: Nav item waits, so nothing in Page nav is written and it says what for (${lines(r)}; ${row(r, 'page-nav')})`);
}
{
  all = [];
  await chain(true);
  const r = await runOf(['icon', 'focus-ring', 'link', 'nav-item', 'page-nav']);
  ok(setOf().name === 'nav-item' && setOf().children.length === 48 && !(r.lines as string[]).some((l) => l.includes('not updated')) && !row(r, 'page-nav').includes('It uses'), `Page nav/goes with it: where Nav item is updated, both are (${lines(r)})`);
}
void posted; void send;
done();
