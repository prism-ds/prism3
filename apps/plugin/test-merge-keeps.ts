/**
 * #6851 — WHAT IS SET ON A PLACED INSTANCE, WHERE AN UPDATE MERGES ITS VARIANT INTO ANOTHER OF THE SAME SET AND REMOVES IT.
 *
 *   npx tsx apps/plugin/test-merge-keeps.ts
 *
 * FIRST THROUGH THE REAL `main.ts` (`merged-edits-world.ts`): a NavItem set as an earlier Prism3 built it, whose small variants merge into the
 * medium ones, with instances placed on a small one. Then `set-combine.ts` alone, over two variants with a slot, a hugging width, and a layer one doesn't have.
 *
 * A PLACED INSTANCE is modeled in the worst case Figma's typings allow: each layer shows its component's value until one is set on it, and is
 * listed only then; a swap drops every one but those the case says it keeps; a write is refused where the case says so. A copy in a placed
 * component shows what is set on the one it is a copy of, follows its swaps, and its own list leaves that out.
 *
 * EXPECTED is typed here. ACTUAL is the document after, and what `main.ts` posted.
 *
 * Mutations, each failing by name:
 *   · `putBack` writing nothing → `dropped/kept`;
 *   · the copy not tried first (`attempt` always false) → `refused/untouched`, `text/dropped, untouched`;
 *   · the old variant removed whatever stayed on it → `copies/variant kept`, `placed since/variant kept`;
 *   · the last look at the variants dropped → `edited meanwhile/variant kept`;
 *   · a set that waits for one not holding the sets it nests (`r.p.stay` out of `holders`) → `sets around/Link waits too`;
 *   · `risk` not held → `text/dropped, untouched`, `slot/dropped`; a layer the other one lacks not looked for → `missing layer/said`;
 *   · what a copy only shows from its main counted as its own → `slot/its copy`; `flows` always false → `size/hugs`, `size/fills`;
 *   · a pinned or scaling side let go too (`workedOut` for `flows`) → `size/STRETCH`, `size/SCALE`; a set height not put back → `size/MIN`;
 *   · a nested instance's properties held only where listed → `nested property/kept`; the rest moved where one is stuck → `one stuck/none moved`;
 *   · `SITS` emptied → `fills/its copy can't`;
 *   · #6883, a size inside: a pinned side let go as before (`workedOut` alone) → `inside/STRETCH`, `inside/SCALE`, `inside/named`; one that only followed held too
 *     → `inside/followed`; held as its bare number → `inside/filling`; the second `putBack` in `restore` dropped → `inside/after its resize`; `sizesIn` dropped → `slot size/dropped`;
 *   · #6884: `flows` reading the horizontal sizing for both sides → `size/fills across`; a pinned side let go as before → `nested/…`;
 *   · #6917: a copy left on the page that is open, and judged by it (`besidePage` and the second look dropped) → `link/page`, `link/scrolls`;
 *   · from its review: a copy's size compared with its component alone → `inside/copy set back`; one in a swapped instance compared with the old variant's → `inside/swapped`;
 *     `settled` putting nothing back → `other side/…`; its answer dropped → `other side/named`; a height never written → `inside/height`; the second `putBack`'s answer dropped
 *     → `inside/refused last`; `holder` stopping at a group → `inside/group`; a pin read in auto layout → `inside/auto layout`; measured at the variant's size → `inside/big`.
 */
import { deps, CHAIN, chain, ok, row, runOf, SMALL, SMALL_CUR, MED, RED, below, shim, during, fresh, run, screens, setOf, state, wrote, clean, done } from './merged-edits-world';
import { holdOn } from './src/carry-overrides';
import { cantMove, moveInstances, type OldMember } from './src/set-combine';
import { reduceFailure } from '../studio/src/state/report';

type Swap = { keeps?: (field: string) => boolean; refuses?: (field: string, main: any) => boolean; onSwap?: () => void; /** Fields Figma doesn't list. */ unlisted?: string; /** Ones it lists though nobody set them, as `place|field`. */ also?: string[]; /** Resizing it drops the widths set inside. */ forgets?: boolean; /** A size written fixes the other side too, as Figma does. */ fixes?: boolean; /** #6917: a copy is made on the page that is open (`deps`), as Figma does, and a link is only held by one on its destination's page (`screens`), or (`scrolls`) in its own screen, where no copy is. */ paged?: 'page' | 'scrolls' };
const BLUE = [{ type: 'SOLID', color: { r: 0, g: 0, b: 1 } }];
const to = (id: string): unknown[] => [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: id, navigation: 'NAVIGATE', transition: null }] }];
const goes = (n: any): string => (n.reactions ?? []).map((r: any) => r.actions[0].destinationId).join();
const nodeAt = (n: any, at: string): any => at.split('.').slice(1).reduce((x, k) => x?.children?.[Number(k)], n);
/** Every instance and copy made, and how many copies are left in the file. */
const world = { all: [] as any[], clones: 0, left: 0 };
const make = (main: any, set: Record<string, unknown>, how: Swap = {}, o: { id?: string; name?: string; of?: any; parent?: any; clone?: boolean } = {}): any => {
  const mine = new Map(Object.entries(set)), id = o.id ?? `P:${world.all.length + 1}`;
  const me: any = { main, cut: !o.of, swaps: 0, gone: false };
  const get = (at: string, f: string): unknown => mine.has(`${at}|${f}`) ? mine.get(`${at}|${f}`) : !me.cut ? o.of.at(at)[f] : nodeAt(me.main, at)?.[f];
  const drop = (): void => { for (const k of [...mine.keys()]) if (!how.keeps?.(k.split('|')[1])) mine.delete(k); };
  /** A layer's side as Figma lays it out: its own or its component's, moved with what holds it by the pin on that side. A set one is kept by how it sat then. */
  const sized = (at: string, f: 'width' | 'height'): unknown => {
    const base = get(at, f), pin = (get(at, 'constraints') as any)?.[f === 'width' ? 'horizontal' : 'vertical'];
    if (get(at, 'type') === 'GROUP') return layer(`${at}.0`)[f];
    let up = at.slice(0, at.lastIndexOf('.'));
    if ((pin !== 'STRETCH' && pin !== 'SCALE') || get(up, 'layoutMode') === 'VERTICAL') return base;
    while (get(up, 'type') === 'GROUP') up = up.slice(0, up.lastIndexOf('.'));
    const now = Number(layer(up)[f]), then = mine.has(`${at}|${f}`) ? held.get(`${at}|${f}`)! : Number(nodeAt(me.main, up)?.[f]);
    return pin === 'STRETCH' ? Number(base) + now - then : Number(base) * now / then;
  };
  const held = new Map<string, number>();
  const fix = (at: string): void => { if (how.fixes) for (const [f, v] of [['textAutoResize', 'NONE'], ['layoutSizingHorizontal', 'FIXED'], ['layoutSizingVertical', 'FIXED']]) if (get(at, f) !== undefined) mine.set(`${at}|${f}`, v); };
  const layer = (at: string): any => new Proxy({}, {
    get: (_t, k) => {
      const f = String(k), kids = (): any[] => ((get(at, 'children') ?? []) as any[]).map((c, i) => (nodeAt(me.main, `${at}.${i}`) || mine.get(`${at}|children`) === undefined ? layer(`${at}.${i}`) : c));
      if (f === 'children') return mine.has(`${at}|children`) || (!me.cut && o.of.slotted?.(at)) ? get(at, 'children') : kids();
      if (f === 'findAll') return (q: (n: any) => boolean) => below({ children: kids() }).filter(q);
      if (f === 'id') return at === '' ? id : `I${id.replace(/^I/, '')};${String(nodeAt(me.main, at)?.id)}`;
      if (f === 'setReactionsAsync') return async (v: unknown) => put(at, 'reactions', v);
      if (f === 'setProperties') return (p: Record<string, unknown>) => put(at, 'componentProperties', Object.fromEntries(Object.entries(get(at, 'componentProperties') as Record<string, object>).map(([n, v]) => [n, n in p ? { ...v, value: p[n] } : v])));
      if (f === 'getSharedPluginData') return () => '';
      if (at !== '' && f === 'parent') return layer(at.slice(0, at.lastIndexOf('.')));
      if (at !== '' && f === 'resize') return (w: number, h: number) => { const l = layer(at); if (w !== l.width) put(at, 'width', w); if (h !== l.height) put(at, 'height', h); fix(at); };
      if (at !== '' && (f === 'width' || f === 'height') && !mine.has(`${at}|children`)) return sized(at, f);
      if (at !== '') return get(at, f);
      const top: Record<string, unknown> = {
        type: 'INSTANCE', name: mine.get('|name') ?? o.name ?? 'Nav item', parent: mine.get('|parent') ?? o.parent ?? screens, mainComponent: me.main, swaps: me.swaps, at: layer, slotted: (x: string) => mine.has(`${x}|children`),
        getMainComponentAsync: async () => me.main, componentProperties: mine.get('|componentProperties') ?? {},
        overrides: [...new Set([...mine.keys(), ...how.also ?? []].map((x) => x.split('|')[0]))].map((x) => ({ id: layer(x).id, overriddenFields: [...how.also ?? [], ...mine.keys()].filter((y) => y.startsWith(`${x}|`) && y !== `${x}|children` && !y.endsWith(`|${how.unlisted}`)).map((y) => y.split('|')[1]) })),
        resize: (w: number, h: number) => { me.w = w; me.h = h; if (how.forgets) for (const k of [...mine.keys()]) if (k.endsWith('|width')) mine.delete(k); fix(''); }, width: me.w ?? Number(me.main.width), height: me.h ?? Number(me.main.height),
        swapComponent: (c: any) => { how.onSwap?.(); const was = me.main; me.main = c; me.swaps++; me.cut = true; delete me.w; delete me.h; drop(); for (const x of world.all) if (x.of === self) x.follow(was, c); },
        clone: () => { world.clones++; world.left++; const c = make(me.main, Object.fromEntries(mine), how, { clone: true, name: o.name, parent: how.paged ? deps : screens }); if (how.paged) c.forget('reactions'); if (me.w !== undefined) c.resize(me.w, me.h); return c; },
        remove: () => { me.gone = true; world.left--; const k = screens.children.indexOf(self as never); if (k >= 0) screens.children.splice(k, 1); }, forget: (f: string) => { mine.delete(`|${f}`); },
        of: o.of, follow: (was: any, c: any) => { if (me.main === was) { me.main = c; drop(); } },
      };
      return f in top ? top[f] : get(at, f);
    },
    set: (_t, k, v) => { put(at, String(k), v); return true; }, has: (_t, k) => k === 'children' || get(at, String(k)) !== undefined,
  });
  const put = (at: string, f: string, v: unknown): void => { if (f === 'reactions' && how.paged && (o.clone && (how.paged === 'scrolls' || self.parent !== screens))) throw new Error('in setReactionsAsync: the destination is not on this page'); if (how.refuses?.(f, me.main)) throw new Error(`in set_${f}: not allowed`); mine.set(`${at}|${f}`, v); if (at !== '' && (f === 'width' || f === 'height')) { let up = at.slice(0, at.lastIndexOf('.')); while (get(up, 'type') === 'GROUP') up = up.slice(0, up.lastIndexOf('.')); held.set(`${at}|${f}`, Number(layer(up)[f])); } };
  const self = layer('');
  me.self = self;
  world.all.push(self);
  if (!o.clone) list(main);
  Object.assign(states, { [id]: me });
  return self;
};
const states: Record<string, any> = {};
/** Each variant lists the instances on it, a copy an update left behind among them. */
const list = (m: any): void => { for (const c of m.parent.children) c.getInstancesAsync = async () => world.all.filter((x) => x.mainComponent === c && !Object.values(states).some((s) => s.self === x && s.gone)); };
const reset = async (): Promise<{ small: any; med: any; text: string }> => {
  const { member } = await fresh();
  world.all.splice(0); world.clones = 0; world.left = 0;
  const small = member(SMALL), med = member(MED);
  const find = (n: any, at = ''): string | null => (n.type === 'TEXT' ? at : ((n.children ?? []) as any[]).map((c, i) => find(c, `${at}.${i}`)).find(Boolean) ?? null);
  for (const m of [small, member(SMALL_CUR)]) list(m);
  return { small, med, text: find(small)! };
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const line = (r: { lines: string[] }): string => r.lines.find((l) => l.startsWith('nav-item:')) ?? '';

console.log('A placed instance keeps what is set on it where its variant is merged into another (#6851)');
for (const [name, how] of [['dropped', {}], ['kept', { keeps: () => true }]] as [string, Swap][]) {
  const { small, med, text } = await reset();
  const i = make(small, { [`${text}|fills`]: BLUE, '|opacity': 0.4, '|reactions': to('screen:2') }, how), r = await run('keep');
  ok(wrote(r.res) && clean() && small.removed === true && i.mainComponent === med && same(i.at(text).fills, BLUE) && i.opacity === 0.4 && goes(i) === 'screen:2',
    `#6851 ${name}/kept: Figma's swap has its color, opacity and link ${name}, and they are there after, on the variant that stays (${line(r)})`);
  ok(world.clones === 1 && world.left === 0, `${name}/no copy left: it was tried on one copy, which is gone (${world.clones}, ${world.left})`);
}
for (const paged of ['page', 'scrolls'] as const) for (const keeps of [true, false]) {
  const { small, med } = await reset(), i = make(small, { '|reactions': to('screen:2') }, { paged, keeps: () => keeps });
  const r = await run('keep');
  ok(wrote(r.res) && clean() && i.mainComponent === med && goes(i) === 'screen:2' && world.left === 0 && world.clones === 1 && !screens.children.some((c) => (c as any) === i),
    `#6917 link/${paged}, ${keeps ? 'kept' : 'dropped'} by the swap: a click link its copy can't hold ${paged === 'page' ? 'on the page that is open' : 'anywhere but in its own screen'} is no reason to wait, and it is there after (${goes(i)}; ${line(r)})`);
}
{
  const { small, med } = await reset(), i = make(small, { '|reactions': to('screen:2') }, { paged: 'scrolls', refuses: (f, m) => f === 'reactions' && m === med });
  const r = await run('keep');
  ok(i.mainComponent === small && goes(i) === 'screen:2' && small.removed !== true && line(r).includes('1 placed instance'), `#6917 link/refused on the instance itself: it goes back with its link, its variant stays, and the set waits (${goes(i)}; ${line(r)})`);
}
for (const pin of ['MIN', 'STRETCH', 'SCALE']) {
  const { small, med } = await reset(), i = make(small, { '|constraints': { horizontal: pin, vertical: pin } });
  i.resize(343, 99);
  const r = await run('keep');
  ok(clean() && i.mainComponent === med && i.width === 343 && i.height === 99, `size/${pin}: a width and height set on an instance with that constraint both ways are there after (${i.width}×${i.height}; ${line(r)})`);
}
{
  const { small, med } = await reset(), i = make(small, {});
  const r = await run('keep');
  ok(wrote(r.res) && i.mainComponent === med && world.clones === 0, `nothing set/no copy: one with nothing set on it moves with no copy made (${world.clones})`);
}
{
  const { small, med, text } = await reset();
  const how: Swap = { refuses: (f, main) => f === 'reactions' && main === med };
  const i = make(small, { [`${text}|fills`]: BLUE, '|reactions': to('screen:2') }, how, { name: 'Zork secret' }), other = make(small, {});
  const was = state(), r = await run('keep');
  ok(i.swaps === 0 && other.swaps === 0 && i.mainComponent === small && goes(i) === 'screen:2' && same(i.at(text).fills, BLUE) && state() === was && world.left === 0, `refused/untouched: Figma won't take the link on the variant that stays, so nothing is moved and nothing in the set is written (${i.swaps}, ${other.swaps})`);
  const said = line(r);
  ok(said.includes('1 placed instance still uses') && said.includes(`"Zork secret" (${i.id})`) && !reduceFailure(said).includes('Zork') && String(r.res?.headline).startsWith('⚠'), `refused/said: the result names it, the run goes on, and Report a problem leaves the name out (${r.res?.headline}; ${said})`);
  const over = await run('overwrite');
  ok(state() === was && i.swaps === 0 && line(over).includes('1 placed instance'), 'refused/overwrite: Overwrite, which is about the set, does not take it either');
  how.refuses = undefined;
  const again = await run('keep');
  ok(wrote(again.res) && clean() && i.mainComponent === med && goes(i) === 'screen:2', `refused/next run: once Figma takes it, the set updates (${line(again)})`);
}
for (const keeps of [true, false]) {
  const { small, med, text } = await reset();
  const i = make(small, { [`${text}|fontSize`]: 31 }, { keeps: () => keeps, refuses: (f) => f === 'fontSize' }), was = state(), r = await run('keep');
  ok(i.at(text).fontSize === 31 && (keeps ? i.mainComponent === med && clean() : i.swaps === 0 && state() === was && line(r).includes('1 placed instance')),
    `text/${keeps ? 'kept, moved' : 'dropped, untouched'}: a text size Figma won't take from Prism3, with no font loaded, goes only where Figma keeps it (${i.at(text).fontSize}; ${line(r)})`);
}
{
  // #6823 with #6851: the set waits for an edit, which Overwrite ends, and for a placed instance, which it doesn't. Its row keeps the line.
  const { small } = await reset();
  const bar = shim.createFrame(); bar.name = 'bar';
  const at = `.${small.children.length}`; small.appendChild(bar);
  const i = make(small, { [`${at}|fills`]: BLUE }), r = await run('keep'), set = r.check?.sets?.find((x: any) => x.def === 'nav-item');
  ok(row(r).includes('placed instance') && row(r).includes('edited by hand') && !set?.overwriteEnds, `stays/no choice ends it: a set that also waits for a placed instance keeps its line under Overwrite (${JSON.stringify(set?.overwriteEnds ?? null)}; ${row(r)})`);
  const over = await run('overwrite');
  ok(i.swaps === 0 && small.removed !== true && line(over).includes('1 placed instance'), `stays/overwrite: and Overwrite leaves it where it is (${line(over)})`);
}
{
  const { small, med, text } = await reset();
  const card = { type: 'INSTANCE', parent: screens };
  const main = make(small, { [`${text}|fills`]: BLUE }, {}, { id: 'C:1' }), copy = make(small, { '|reactions': to('screen:2') }, { refuses: (f, m) => f === 'reactions' && m === med }, { id: 'I9:9;C:1', of: main, parent: card });
  const free = make(small, { '|opacity': 0.4 });
  const r = await run('keep');
  ok(small.removed !== true && setOf().children.includes(small) && main.mainComponent === small && copy.mainComponent === small && same(copy.at(text).fills, BLUE) && goes(copy) === 'screen:2',
    `copies/variant kept: a copy's link is refused, which no copy can be tried for, so both go back whole and their variant stays (${line(r)})`);
  ok(free.mainComponent === med && free.opacity === 0.4 && line(r).includes('2 placed instances') && line(r).includes('1 placed instance already moved'), `copies/said: the two that stay are counted, and so is the one that had moved (${line(r)})`);
}
{
  const { small, med } = await reset();
  let late: any;
  const i = make(small, { '|opacity': 0.4 }, { onSwap: () => { if (world.left === 0) late ??= make(small, {}); } }), r = await run('keep');
  ok(!!late && small.removed !== true && late.mainComponent === small && i.mainComponent === med && line(r).includes("this update's check didn't show it"), `placed since/variant kept: one placed as the others move keeps its variant (${line(r)})`);
}
{
  const { small } = await reset();
  make(small, { '|opacity': 0.4 }, { onSwap: () => { if (world.left === 0) small.fills = [{ ...RED }]; } });
  const r = await run('keep');
  ok(small.removed !== true && same(small.fills, [RED]) && line(r).includes('edited by hand'), `edited meanwhile/variant kept: the variant recolored as its instance moves is not removed (${line(r)})`);
}
{
  // Link merges its current-page variants, which the current nav item nests, and Link is written first.
  const { nav, links } = await chain();
  world.all.splice(0); world.clones = 0; world.left = 0;
  const small = nav(SMALL_CUR), i = make(small, { '|reactions': to('screen:2') }, { refuses: (f, main) => f === 'reactions' && main !== small });
  const shows = async (): Promise<string> => String((await below(small).find((n) => n.name === 'link')!.getMainComponentAsync!() as any)?.name), was = await shows(), r = await runOf(CHAIN);
  ok(i.swaps === 0 && was.includes('selection=selected') && await shows() === was && links.every((l) => !l.removed) && r.lines.some((l) => l.startsWith('link: not updated. It merges away variants that nav-item still uses')),
    `sets around/Link waits too: a nav item that can't go is found before Link is written, so the waiting set keeps the Link it shows (${r.lines.filter((l) => /^(link|nav-item):/.test(l)).join(' | ')})`);
  ok(!row(r).includes('placed instance'), 'sets around/check: the check writes nothing, so it can only name what it can read');
}
{
  // #6883, through the real `main.ts`: a width on a pinned layer inside, which Figma won't take on the variant that stays.
  const { small, med, text } = await reset();
  const i = make(small, { [`${text}|constraints`]: { horizontal: 'STRETCH', vertical: 'MIN' } }, { keeps: (f) => f === 'constraints', refuses: (f, main) => f === 'width' && main === med }, { name: 'Zork secret' });
  i.at(text).resize(61, i.at(text).height);
  const was = state(), r = await run('keep'), said = line(r);
  ok(i.swaps === 0 && i.at(text).width === 61 && state() === was && said.includes(`"Zork secret" (${i.id})`), `#6883 inside/result: a set width inside that can't go keeps its set as it is, and the result names the instance (${i.at(text).width}; ${said})`);
}
during.onSave = () => undefined;

console.log('two variants with a slot, a layer one of them lacks, and a width that hugs');
{
  const pair = (o: { bar?: boolean } = {}): { from: any; to: any; text: any } => {
    const set: any = { type: 'COMPONENT_SET', componentPropertyDefinitions: {}, children: [] };
    const member = (id: string, width: number, bar?: boolean): any => {
      const m: any = { id, type: 'COMPONENT', name: id, width, height: 20, parent: set, opacity: 1, fills: [], reactions: [], children: [{ id: `${id}:body`, type: 'SLOT', name: 'body', fills: [], opacity: 1, children: [{ id: `${id}:t`, type: 'TEXT', name: 'Text', characters: 'Body' }] }, ...(bar ? [{ id: `${id}:bar`, type: 'RECTANGLE', name: 'bar', fills: [], opacity: 1 }] : [])] };
      set.children.push(m);
      return m;
    };
    const from = member('old', 400, o.bar), into = member('new', 560);
    list(from); world.all.splice(0); world.left = 0;
    return { from, to: into, text: { id: 'mine', type: 'TEXT', name: 'My words', characters: 'Hand-written' } };
  };
  const words = (n: any): string => n.children[0].children.map((c: any) => c.characters).join();
  for (const keeps of [true, false]) {
    const p = pair(), i = make(p.from, { '.0|children': [p.text] }, { keeps: () => keeps });
    const copy = make(p.from, {}, {}, { id: `I9:9;${i.id}`, of: i, parent: { type: 'INSTANCE' } });
    const no = await cantMove([p as { from: OldMember; to: OldMember }], true), r = no.length ? null : await moveInstances([p], undefined, true);
    ok(words(i) === 'Hand-written' && (keeps ? i.mainComponent === p.to && !r!.misses.length && !r!.stayed.length : no.length === 2 && i.swaps === 0), `slot/${keeps ? 'kept' : 'dropped'}: what somebody put in a slot ${keeps ? 'goes with it' : 'keeps it where it is'} (${words(i)}; ${no.length} can't)`);
    if (keeps) ok(copy.mainComponent === p.to && words(copy) === 'Hand-written', `slot/its copy: a copy that only shows it is no reason to wait (${words(copy)})`);
  }
  const b = pair({ bar: true }), bar = make(b.from, { '.1|fills': BLUE });
  const no = await cantMove([b], false);
  ok(no.length === 1 && no[0] === bar && bar.swaps === 0, `missing layer/said: a color on a layer the other one doesn't have is known before anything moves (${no.length})`);
  const free = make(b.from, { '|opacity': 0.4 }), none = await moveInstances([b], undefined, true);
  ok(none.moved === 0 && none.stayed.length === 1 && free.swaps === 0 && bar.swaps === 0, `one stuck/none moved: where one can't go, the others aren't moved either (${none.moved}, ${free.swaps})`);
  const d = pair({ bar: true });
  make(d.from, { '.0|fills': BLUE });
  ok(!(await cantMove([d], false)).length, 'missing layer/only then: one on a layer both have is no reason');
  // Somebody's own component, with a set Figma can't read, in the slot: its properties throw.
  const u = pair(), broken = { id: 'broken', type: 'INSTANCE', name: 'Theirs', get componentProperties(): never { throw new Error('component set has existing errors'); }, getMainComponentAsync: async () => ({ id: 'theirs' }) };
  make(u.from, { '.0|children': [broken] }, { keeps: () => true });
  ok(!(await cantMove([u], true)).length, "slot/unreadable: an instance Figma can't read the properties of doesn't end the check, and goes where Figma keeps it");
  // A button inside, labeled by hand. Figma lists nothing for it, and the swap drops it.
  const label = (value: string): object => ({ 'label#1:1': { type: 'TEXT', value } }), q = pair();
  for (const m of [q.from, q.to]) m.children.push({ id: `${m.id}:b`, type: 'INSTANCE', name: 'button', fills: [], opacity: 1, componentProperties: label('Save'), getMainComponentAsync: async () => ({ id: 'button' }) });
  const typed = make(q.from, { '.1|componentProperties': label('Send it') }, { unlisted: 'componentProperties' }), can = await cantMove([q], true), t = await moveInstances([q], undefined, true);
  ok(!can.length && typed.mainComponent === q.to && typed.children[1].componentProperties['label#1:1'].value === 'Send it' && !t.misses.length, `nested property/kept: a label typed on a button inside is written back, though Figma never listed it (${typed.children[1].componentProperties['label#1:1'].value})`);
  // The copy tried first sits on the page, where nothing can fill.
  const f = pair(), grows = make(f.from, { '|layoutGrow': 1 }, { refuses: (x) => x === 'layoutGrow' && world.left > 0 }), held = await cantMove([f], true);
  await moveInstances([f], undefined, true);
  ok(!held.length && grows.mainComponent === f.to && grows.layoutGrow === 1, `fills/its copy can't: that is no reason to wait, and the instance still fills (${held.length}; ${grows.layoutGrow})`);
  const w = pair(), fixed = make(w.from, {}), hugs = make(w.from, { '|layoutSizingHorizontal': 'HUG' }, { keeps: () => true }), fills = make(w.from, { '|layoutSizingHorizontal': 'FILL', '|layoutSizingVertical': 'FILL' }, { keeps: () => true });
  fills.resize(300, 90);
  await moveInstances([w], undefined, true);
  ok(fills.width === 560 && fills.height === 20, `size/fills: one that fills is left to fill (${fills.width}×${fills.height})`);
  ok(fixed.width === 400 && hugs.width === 560, `size/hugs: a set width stays, and one that hugs is Figma's to work out (${fixed.width}, ${hugs.width})`);
  // #6884: each side is asked how it sizes on its own.
  const across = pair(), tall = make(across.from, { '|layoutSizingHorizontal': 'FILL', '|layoutSizingVertical': 'FIXED' }, { keeps: (f) => f.startsWith('layoutSizing') });
  tall.resize(400, 90);
  const grew = await moveInstances([across], undefined, true);
  ok(tall.mainComponent === across.to && tall.width === 560 && tall.height === 90 && !grew.stayed.length && !grew.misses.length, `#6884 size/fills across: one that fills across, with a height set by hand, takes its new width and keeps that height (${tall.width}×${tall.height})`);
  // #6883: a bar inside, 40 narrower than its variant (360 of 400, and 520 of 560), or nine tenths of it.
  const barred = (pin: string): { from: any; to: any } => { const p = pair({ bar: true }); p.to.children.push({ ...p.from.children[1], id: 'new:bar' }); for (const m of [p.from, p.to]) Object.assign(m.children[1], { parent: m, height: 4, width: pin === 'SCALE' ? m.width * 0.9 : m.width - 40, constraints: { horizontal: pin, vertical: 'MIN' } }); return p; };
  for (const pin of ['MIN', 'STRETCH', 'SCALE']) {
    const p = barred(pin), i = make(p.from, {});
    i.resize(343, 20); i.at('.1').resize(100, 4);
    const r = await moveInstances([p], undefined, true);
    ok(i.mainComponent === p.to && i.width === 343 && Math.abs(i.at('.1').width - 100) < 0.01 && !r.misses.length && !r.stayed.length, `#6883 inside/${pin}: a width set on a layer inside is there after, with the instance's own (${i.width}; ${i.at('.1').width})`);
  }
  {
    const p = barred('STRETCH'), i = make(p.from, {}, { forgets: true });
    i.at('.1').resize(100, 4);
    await moveInstances([p], undefined, true);
    ok(i.width === 400 && i.at('.1').width === 100, `#6883 inside/after its resize: putting the instance's own width back last doesn't lose the one inside (${i.width}; ${i.at('.1').width})`);
  }
  for (const pin of ['STRETCH', 'SCALE']) {
    const p = barred(pin), i = make(p.from, { '|layoutSizingHorizontal': 'FILL' }, { keeps: (f) => f === 'layoutSizingHorizontal', also: ['.1|width'] });
    p.to.children[1].width = 420;   // the variant that stays leaves more room beside it
    const wrote: string[] = [], at = i.at('.1').width;
    const r = await moveInstances([p], undefined, true);
    if (i.overrides.some((o: any) => o.overriddenFields.filter((f: string) => f === 'width').length > 1)) wrote.push('width');
    ok(i.at('.1').width === p.to.children[1].width && i.at('.1').width !== at && !wrote.length && !r.stayed.length, `#6883 inside/followed ${pin}: one that only follows the instance, which Figma lists all the same, takes its new size and isn't written (${at} → ${i.at('.1').width}; ${wrote.join()})`);
  }
  {
    const p = barred('STRETCH'), i = make(p.from, { '|layoutSizingHorizontal': 'FILL' }, { keeps: (f) => f === 'layoutSizingHorizontal' });
    i.at('.1').resize(300, 4);
    await moveInstances([p], undefined, true);
    ok(i.width === 560 && i.at('.1').width === 460, `#6883 inside/filling: in an instance that fills, now 560 wide, one set 100 short of it still is (${i.at('.1').width})`);
  }
  {
    const p = barred('STRETCH'), i = make(p.from, {}, { refuses: (f, m) => f === 'width' && m === p.to });
    i.at('.1').resize(100, 4);
    const can = await cantMove([p], true), r = await moveInstances([p], undefined, true);
    ok(can.length === 1 && r.stayed.length === 1 && r.stayed[0].fields.includes('width') && i.mainComponent === p.from && i.at('.1').width === 100 && !r.misses.length, `#6883 inside/named: where Figma won't take it, the instance stays with it, and the size is why (${i.at('.1').width}; ${r.stayed.map((s) => s.fields.join()).join('|')})`);
  }
  // #6884: the layer inside is a component somebody resized, which also lists what it shows.
  for (const pin of ['STRETCH', 'SCALE']) for (const refuses of [false, true]) {
    const p = barred(pin);
    for (const m of [p.from, p.to]) Object.assign(m.children[1], { type: 'INSTANCE', componentProperties: {}, getMainComponentAsync: async () => ({ id: 'button' }) });
    const i = make(p.from, {}, { refuses: (f, m) => refuses && f === 'width' && m === p.to });
    i.at('.1').resize(100, 4);
    const r = await moveInstances([p], undefined, true);
    ok(Math.abs(i.at('.1').width - 100) < 0.01 && !r.misses.length && (refuses ? i.mainComponent === p.from && !!r.stayed[0]?.fields.includes('width') : i.mainComponent === p.to && !r.stayed.length),
      `#6884 nested/${pin}, ${refuses ? 'refused' : 'taken'}: a width set on a component inside is ${refuses ? 'why the instance stays, with it' : 'there after'} (${i.at('.1').width}; ${r.stayed.map((x) => x.fields.join()).join('|')})`);
  }
  // From the review of #6899.
  {
    const p = barred('STRETCH'), i = make(p.from, {}), copy = make(p.from, {}, {}, { id: `I9:9;${i.id}`, of: i, parent: { type: 'INSTANCE' } });
    i.at('.1').resize(100, 4); copy.at('.1').resize(360, 4);
    const no = await cantMove([p], true), r = await moveInstances([p], undefined, true);
    ok(!no.length && i.at('.1').width === 100 && copy.at('.1').width === 360 && copy.mainComponent === p.to && !r.misses.length, `#6883 inside/copy set back: a copy set back to its variant's own size, where the one it is a copy of was set to 100, keeps it (${i.at('.1').width}, ${copy.at('.1').width})`);
  }
  {
    // Icon A's bar fills it, icon B's is 40 narrower. Swapped by hand for B, then its bar set to fill, or left to follow.
    const icon = (id: string, w: number): any => { const c: any = { id, type: 'COMPONENT', name: id, width: 200, height: 20 }; c.children = [{ id: `${id}:bar`, type: 'RECTANGLE', name: 'bar', width: w, height: 4, constraints: { horizontal: 'STRETCH', vertical: 'MIN' }, parent: c }]; return c; };
    const A = icon('A', 200), B = icon('B', 160);
    const tree = (id: string, type: string, of: any, w: number): any => { const n: any = { id, type, name: id, width: 400, height: 20, children: [] }; const k: any = { id: `${id}:icon`, type: 'INSTANCE', name: 'icon', width: 200, height: 20, parent: n, getMainComponentAsync: async () => of }; k.children = [{ ...of.children[0], id: `${id}:bar`, width: w, parent: k }]; n.children = [k]; return n; };
    const said: string[] = [];
    for (const w of [200, 190, 160]) {
      const i = tree('P', 'INSTANCE', B, w); i.overrides = [{ id: 'P:bar', overriddenFields: ['width'] }];
      const h = await holdOn(i, tree('old', 'COMPONENT', A, 200), async () => null, tree('new', 'COMPONENT', A, 200));
      said.push(`${w}: ${h.held.some((x) => x.at === '.0.0' && x.field === 'width') || h.stuck.includes('width')}`);
    }
    ok(said.join() === '200: true,190: true,160: false', `#6883 inside/swapped: in an instance swapped by hand, a size is somebody's where it isn't what the component now showing gives it (${said.join()})`);
  }
  for (const [name, type, f, was] of [['text', 'TEXT', 'textAutoResize', 'HEIGHT'], ['box', 'FRAME', 'layoutSizingVertical', 'HUG']]) {
    const world2 = (how: Swap): { p: any; i: any } => { const p = barred('STRETCH'); for (const m of [p.from, p.to]) Object.assign(m.children[1], { type, [f]: was }); const h: Swap = { ...how }, i = make(p.from, {}, h); i.at('.1').resize(100, 4); h.fixes = true; return { p, i }; };
    const { p, i } = world2({});
    const r = await moveInstances([p], undefined, true);
    ok(i.at('.1').width === 100 && i.at('.1')[f] === was && !r.stayed.length, `#6883 other side/${name}: a width put back on a ${name} whose height follows its content leaves that so (${i.at('.1').width}, ${i.at('.1')[f]})`);
    const n = world2({ refuses: (x, m) => x === f && m === n.p.to }), s = await moveInstances([n.p], undefined, true);
    ok(n.i.mainComponent === n.p.from && [...s.stayed.map((x) => x.fields.join()), ...s.misses].join().includes(f), `#6883 other side/named, ${name}: where Figma won't take that back, the instance stays and it is why (${s.stayed.map((x) => x.fields.join()).join('|')}; ${s.misses.join()})`);
  }
  for (const merge of [true, false]) {
    const p = pair(), i = make(p.from, { '|layoutSizingVertical': 'HUG' }, { fixes: true, unlisted: 'layoutSizingVertical', keeps: (f) => f === 'layoutSizingVertical' });
    i.resize(343, 20); i.layoutSizingVertical = 'HUG';
    const r = await moveInstances([p], undefined, merge);
    ok(i.width === 343 && i.layoutSizingVertical === 'HUG' && !r.stayed.length, `#6883 other side/instance, ${merge ? 'merged' : 'combined'}: a placed one with a set width still hugs its content's height (${i.width}, ${i.layoutSizingVertical})`);
  }
  for (const pin of ['MIN', 'STRETCH']) {
    const p = barred('MIN'), i = make(p.from, {});
    for (const m of [p.from, p.to]) m.children[1].constraints = { horizontal: 'MIN', vertical: pin };
    i.at('.1').resize(i.at('.1').width, 11);
    await moveInstances([p], undefined, true);
    ok(i.at('.1').height === 11 && i.at('.1').width === 520, `#6883 inside/height ${pin}: a set height is there after, and the width nobody set is the variant's (${i.at('.1').width}×${i.at('.1').height})`);
  }
  {
    let writes = 0;
    const p = barred('STRETCH'), i = make(p.from, {}, { forgets: true, refuses: (f, m) => f === 'width' && m === p.to && ++writes > 1 });
    i.at('.1').resize(100, 4);
    const r = await moveInstances([p], undefined, true);
    ok(i.mainComponent === p.from && i.at('.1').width === 100 && r.stayed[0]?.fields.includes('width'), `#6883 inside/refused last: one Figma takes, drops as the instance is resized, and won't take again keeps the instance where it is (${i.at('.1').width}; ${r.stayed.map((s) => s.fields.join()).join('|')})`);
  }
  {
    const p = barred('STRETCH');
    for (const m of [p.from, p.to]) { const bar = m.children[1], g: any = { id: `${m.id}:g`, type: 'GROUP', name: 'group', parent: m, children: [bar], get width() { return bar.width; }, height: 4 }; bar.parent = g; m.children[1] = g; }
    const i = make(p.from, {});
    i.at('.1.0').resize(100, 4);
    await moveInstances([p], undefined, true);
    ok(i.at('.1.0').width === 100, `#6883 inside/group: one in a group is measured against what holds the group, which has no size of its own (${i.at('.1.0').width})`);
  }
  {
    const p = barred('STRETCH');
    for (const m of [p.from, p.to]) m.layoutMode = 'VERTICAL';
    const i = make(p.from, { '|layoutSizingHorizontal': 'FILL' }, { keeps: (f) => f === 'layoutSizingHorizontal' });
    i.at('.1').resize(100, 4);
    await moveInstances([p], undefined, true);
    ok(i.width === 560 && i.at('.1').width === 100, `#6883 inside/auto layout: a pin does nothing there, so a set width is just that, whatever the instance's is now (${i.at('.1').width})`);
  }
  {
    const p = barred('SCALE'), i = make(p.from, {});
    i.resize(4000, 20); i.at('.1').resize(3604, 4);
    await moveInstances([p], undefined, true);
    ok(Math.abs(i.at('.1').width - 3604) < 0.01, `#6883 inside/big: 4px off its share is somebody's, on an instance ten times its variant's size (${i.at('.1').width})`);
  }
  for (const keeps of [true, false]) {
    const p = pair(), box = { ...p.text, type: 'RECTANGLE', width: 120, height: 8, layoutSizingHorizontal: 'FIXED' }, i = make(p.from, { '.0|children': [box] }, { keeps: () => true, onSwap: () => { if (!keeps) box.width = 60; } });
    const no = await cantMove([p], true);
    ok(no.length === (keeps ? 0 : 1) && i.swaps === 0, `#6883 slot size/${keeps ? 'kept' : 'dropped'}: a size on what somebody put in a slot ${keeps ? 'goes with it' : 'keeps it where it is'} (${no.length} can't)`);
  }
  const l = pair(), lost = make(l.from, { '|opacity': 0.4 }, { refuses: () => true });
  const r = await moveInstances([l], undefined, true);
  ok(lost.opacity === 1 && r.misses.some((m) => m.includes('override LOST: opacity')), `lost/named: one Figma takes back on neither is named (${r.misses.join()})`);
}
done();
