/**
 * #5896 — EACH KIND OF EDIT, IN EACH PLACE, ON EACH OF THE TWO VARIANTS, where an update merges one into the other: through the real
 * `main.ts`, with Keep. Nothing may be merged away unnamed.
 *
 *   npx tsx apps/plugin/test-merged-edits-each.ts
 *
 * INDEPENDENCE (docs/34): the fields are typed here, from Figma's typings, and what is read is the document and what was posted.
 *
 * Mutations this fails by name:
 *   · `insideOdd` always empty, or a font held without its value → `each edit/inside …`; `UNHELD` left out → `each edit/on the variant …`;
 *   · `placedAs` or `tints` left out → `each edit/one size`; what a layer is pinned to not asked → `pinned/its own`;
 *   · the nested component's own layer not asked → `listed/its own`; any nested size passed over → `nested size/waits`;
 *   · descriptions not compared → `same words/merged`; `logUnsaid` dropped → `unsaid/logged`.
 */
import { CHAIN, MED, RED, SMALL, WAITS, below, chain, done, fresh, note, ok, red, redText, row, run, runOf, said, setOf, shim } from './merged-edits-world';
import { setByHandOver } from './src/by-hand';
import { setInsides, snapshotMember, writeBaseline } from './src/member-baseline';

console.log('each kind of edit, in each place, on each variant');
{
  // Two values a field: the first on the variant that merges, the second on the one that stays. Figma unbinds a field set by hand.
  const put = (n: any, k: string, v: unknown): void => { if (n.boundVariables?.[k]) delete n.boundVariables[k]; n[k] = v; };
  const BLUE = { ...RED, color: { r: 0, g: 0, b: 1 } }, VAR = (id: string, opacity = 1) => ({ ...RED, opacity, boundVariables: { color: { type: 'VARIABLE_ALIAS', id } } });
  const FONT = (style: string) => ({ family: 'Inter', style }), SHADOW = (radius: number) => [{ type: 'DROP_SHADOW', visible: true, radius, color: { r: 0, g: 0, b: 0, a: 1 }, offset: { x: 0, y: 1 }, spread: 0, blendMode: 'NORMAL' }];
  type Row = [field: string, mine: unknown, theirs: unknown, on?: 'box' | 'text'];
  const FIELDS: Row[] = [
    ['fills', [RED], [BLUE]], ['strokes', [RED], [BLUE]], ['effects', SHADOW(4), SHADOW(8)], ['opacity', 0.5, 0.6], ['visible', false, false], ['blendMode', 'MULTIPLY', 'SCREEN'], ['rotation', 5, 9],
    ['strokeWeight', 3, 5], ['strokeAlign', 'OUTSIDE', 'CENTER'], ['dashPattern', [4], [8]], ['annotations', [{ label: 'a' }], [{ label: 'b' }]], ['exportSettings', [{ format: 'PNG' }], [{ format: 'SVG' }]], ['locked', true, true],
    ['isMask', true, true], ['fillStyleId', 'S:a', 'S:b'], ['explicitVariableModes', { c: '1' }, { c: '2' }], ['minWidth', 30, 40], ['layoutGrow', 1, 1],
    ['cornerRadius', 3, 7, 'box'], ['itemSpacing', 33, 37, 'box'], ['paddingLeft', 33, 37, 'box'], ['primaryAxisAlignItems', 'MAX', 'SPACE_BETWEEN', 'box'], ['clipsContent', true, true, 'box'], ['layoutGrids', [{ a: 1 }], [{ a: 2 }], 'box'],
    ['overflowDirection', 'HORIZONTAL', 'VERTICAL', 'box'], ['guides', [{ axis: 'X', offset: 1 }], [{ axis: 'X', offset: 2 }], 'box'], ['strokesIncludedInLayout', 'yes', 'no', 'box'],
    ['fontName', FONT('Bold'), FONT('Italic'), 'text'], ['fontSize', 31, 37, 'text'], ['lineHeight', { unit: 'PIXELS', value: 31 }, { unit: 'PIXELS', value: 37 }, 'text'], ['letterSpacing', { unit: 'PIXELS', value: 1 }, { unit: 'PIXELS', value: 2 }, 'text'],
    ['textStyleId', 'S:mine', 'S:theirs', 'text'], ['textCase', 'UPPER', 'LOWER', 'text'], ['textAlignHorizontal', 'RIGHT', 'CENTER', 'text'], ['hyperlink', { type: 'URL', value: 'a' }, { type: 'URL', value: 'b' }, 'text'], ['textTruncation', 'ENDING', 'ENDING', 'text'], ['maxLines', 2, 3, 'text'], ['paragraphIndent', 2, 3, 'text'],
  ];
  // The kinds that aren't one field: each a deed on the variant or on a layer in it.
  const text = (m: any): any => below(m).find((n) => n.type === 'TEXT' && n.name === 'label');
  const DEEDS: [string, (m: any) => void, (m: any) => void][] = [
    ['a layer added', note, red], ['a layer removed', (m) => text(m).remove(), red], ['a layer renamed', (m) => { text(m).name = 'mine'; }, (m) => { text(m).name = 'theirs'; }],
    ['a color taken off', (m) => { text(m).fills = []; }, redText], ['the opacity of a bound color', (m) => { text(m).fills = text(m).fills.map((p: any) => ({ ...p, opacity: 0.4 })); }, (m) => { text(m).fills = text(m).fills.map((p: any) => ({ ...p, opacity: 0.7 })); }],
    ['another variable', (m) => { text(m).fills = [VAR('V:mine')]; }, (m) => { text(m).fills = [VAR('V:theirs')]; }], ['a layer moved', (m) => { Object.assign(text(m), { layoutPositioning: 'ABSOLUTE', x: 9, y: 9 }); }, (m) => { Object.assign(text(m), { layoutPositioning: 'ABSOLUTE', x: 30, y: 30 }); }],
  ];
  // An edit is lost where the variant that holds it went and nobody was told. `alone`, `both`: which of the two have it.
  const verdict = (small: any, r: { check: any; lines: string[] }): string => (!small.removed && row(r).includes(WAITS) && row(r).includes(SMALL) && r.lines.some((l) => l.startsWith('nav-item: not updated.') && l.includes(SMALL)) ? 'waits' : small.removed ? 'lost' : 'not named');
  const lost: string[] = [], theirsOnly: string[] = [];
  let cells = 0, alike = 0;
  const cell = async (at: string, mine: (m: any) => void, theirs: (m: any) => void, same = false): Promise<void> => {
    // The same value on both is on the one that stays, so nothing is lost with the other.
    for (const who of same ? ['alone', 'theirs'] : ['alone', 'both', 'theirs']) {
      const { member } = await fresh();
      const small = member(SMALL);
      if (who !== 'theirs') mine(small);
      if (who !== 'alone') theirs(member(MED));
      const v = verdict(small, await run('keep')); cells++;
      if (who === 'theirs' ? v === 'not named' : v !== 'waits') (who === 'theirs' ? theirsOnly : lost).push(`${at}, ${who}: ${v}`);
    }
  };
  for (const [f, a, b, on] of FIELDS) {
    const same = JSON.stringify(a) === JSON.stringify(b);
    if (same) alike += on === 'text' ? 1 : 2;
    if (on !== 'text') await cell(`${f} on the variant`, (m) => put(m, f, a), (m) => put(m, f, b), same);
    // Figma lets go of a text style where a field it holds is set by hand.
    const drop = (m: any): any => { const n = on === 'box' ? below(m).find((x) => x.type === 'FRAME') : text(m); if (/^(font|line|letter)/.test(f)) n.textStyleId = ''; return n; };
    await cell(`${f} on a layer`, (m) => put(drop(m), f, a), (m) => put(drop(m), f, b), same);
  }
  for (const [name, a, b] of DEEDS) await cell(name, a, b);
  ok(cells === (FIELDS.length * 2 - FIELDS.filter((x) => x[3] === 'text').length + DEEDS.length) * 3 - alike && !lost.length, `each edit/on the variant or a layer: whichever of the two has it, none is merged away unnamed (${cells} updates; lost: ${lost.join('; ') || 'none'})`);
  ok(!theirsOnly.length, `each edit/on the one that stays: the small one merges, or its set waits and names it (${theirsOnly.join('; ') || 'all'})`);

  // Inside the nested Link. No record holds anything there, so whichever of the two has the edit, the set waits.
  const inner: string[] = [];
  let asked = 0;
  let { nav } = await chain();
  await runOf(['icon', 'focus-ring', 'link']);
  let small = nav(SMALL);
  const linkIn = (m: any): any => below(m).find((n) => n.name === 'link');
  const inside = async (at: string, mine?: [string, Record<string, unknown>], theirs?: [string, Record<string, unknown>]): Promise<void> => {
    if (mine) linkIn(small).editInside(...mine);
    if (theirs) linkIn(nav(MED)).editInside(...theirs);
    const v = verdict(small, await runOf(['nav-item'])); asked++;
    if (v !== 'waits') inner.push(`${at}: ${v}`);
    if (small.removed) { if (at === 'nothing') return; ({ nav } = await chain()); await runOf(['icon', 'focus-ring', 'link']); small = nav(SMALL); return; }
    for (const m of [small, nav(MED)]) linkIn(m).editInside(null);
  };
  const INSIDE: Row[] = [...FIELDS.filter(([f]) => f !== 'explicitVariableModes'), ['fills, taken off', [], [RED]], ['fills, by variable', [VAR('V:mine')], [RED]], ['fills, two variables', [VAR('V:mine')], [VAR('V:theirs')]], ['fills, a bound opacity', [VAR('V:1', 0.4)], [VAR('V:1', 0.7)]],
    ['characters', 'Mine', 'Theirs'], ['name', 'mine', 'theirs'], ['fontWeight', 700, 300], ['width', 31, 37], ['boundVariables', { itemSpacing: { id: 'V:mine' } }, { itemSpacing: { id: 'V:theirs' } }], ['componentProperties', { 'a#1:0': { value: 'mine' } }, { 'a#1:0': { value: 'theirs' } }],
    ['a field nobody can read', undefined, undefined]];
  for (const [name, a, b] of INSIDE) {
    const f = name.split(',')[0], same = JSON.stringify(a) === JSON.stringify(b) && a !== undefined;
    await inside(`${name}, alone`, ['label', { [f]: a }]);
    await inside(`${name}, on the one that stays`, undefined, ['label', { [f]: b }]);
    if (!same) await inside(`${name}, both`, ['label', { [f]: a }], ['label', { [f]: b }]);
    await inside(`${name}, both, in two places`, ['label', { [f]: a }], ['Vector', { opacity: 0.3 }]);
  }
  ok(asked > INSIDE.length * 3 && !inner.length, `each edit/inside a nested component: whichever of the two has it, in the same place or not, the set waits and names it (${asked} updates; wrong: ${inner.join('; ') || 'none'})`);
  await inside('nothing', undefined, undefined);
  ok(small.removed === true, 'each edit/taken back: with every one of them taken back, the same small one merges');
}
{
  // What Figma lists inside an instance, on a node of our own: ids as it gives them, and the nested component beside it.
  const inst = (id: string, size: string, set: Record<string, unknown> = {}, over: string[] = Object.keys(set), icon = '7:1'): any => {
    const main: any = { name: `size=${size}`, type: 'COMPONENT', id: `9:${size}` };
    const kids = (at: (i: string) => string, mine: Record<string, unknown>, held: string): any[] => [
      { name: 'label', type: 'TEXT', id: at(`${size}:1`), fontSize: size === 'small' ? 14 : 16, boundVariables: { fontSize: { id: `V:${size}` } }, ...mine },
      { name: 'icon', type: 'INSTANCE', id: at(`${size}:2`), children: [{ name: 'Vector', type: 'VECTOR', id: at(`${size}:2;${held}`) }] }];
    main.findAll = () => kids((i) => (i.includes(';') ? `I${i}` : i), {}, '7:1').flatMap((k) => [k, ...(k.children ?? [])]);
    const n: any = { name: 'link', type: 'INSTANCE', id, getMainComponentAsync: async () => main, overrides: [{ id: `I${id};${size}:1`, overriddenFields: over }] };
    const all = kids((i) => `I${id};${i}`, set, icon).flatMap((k) => [k, ...(k.children ?? [])]);
    n.findAll = (f: (x: any) => boolean) => all.filter(f);
    return n;
  };
  const read = async (n: any): Promise<string> => JSON.stringify([...setInsides(await snapshotMember({ name: 'm', type: 'COMPONENT', id: '1:1', children: [n] }))]);
  const own = [await read(inst('2:1', 'small', { fontSize: 14, boundVariables: { fontSize: { id: 'V:small' } } })), await read(inst('2:2', 'medium', { fontSize: 16, boundVariables: { fontSize: { id: 'V:medium' } } })),
    await read(inst('2:3', 'small', { width: 40, layoutSizingHorizontal: 'HUG', x: 3 }, ['width', 'x']))];
  ok(own.join() === '[],[],[]', `listed/its own: a size, a binding or a measure Figma lists that the nested component's own layer has too, or that Figma works out, is no edit (${own.join()})`);
  const edits = [await read(inst('2:1', 'small', { fontSize: 20 })), await read(inst('2:1', 'small', {}, [], '7:9')), await read(inst('2:1', 'small', { boundVariables: {} }))];
  ok(edits[0].includes('label: fontSize') && edits[1].includes('icon: component') && edits[2].includes('boundVariables.fontSize'), `listed/an edit: another size, an icon swapped inside and a binding taken off are (${edits.join()})`);
}
{
  // Link's two are one size, so their records alone say what was edited, and the record leaves these out. Each has a badge out of
  // the flow, as it was built.
  const label = (m: any): any => below(m).find((n) => n.name === 'label'), badge = (m: any): any => below(m).find((n) => n.name === 'badge');
  const EDITS: [string, ((m: any) => void) | null][] = [['nothing', null], ['the opacity of a bound color', (m) => { label(m).fills = label(m).fills.map((p: any) => ({ ...p, opacity: 0.4 })); }],
    ['moved', (m) => { badge(m).x = 6; }], ['moved a pixel', (m) => { badge(m).y = 3; }], ['longer', (m) => { badge(m).resize(14, 10); }], ['guides', (m) => { m.guides = [{ axis: 'X', offset: 1 }]; }]];
  const says: string[] = [];
  for (const [, edit] of EDITS) {
    const { links } = await chain();
    const [cur] = links, stays = cur.parent.children.find((m: any) => m.name === String(cur.name).replace('selection=selected', 'selection=unselected'));
    for (const m of [cur, stays]) {
      const b = shim.createFrame() as any; b.name = 'badge'; m.appendChild(b);
      Object.assign(b, { layoutPositioning: 'ABSOLUTE', x: 2, y: 2, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', constraints: { horizontal: 'MIN', vertical: 'MIN' } }); b.resize(10, 10);
      await writeBaseline(m);
    }
    edit?.(cur);
    const r = await runOf(CHAIN);
    says.push(cur.removed ? 'merges' : row(r, 'link').includes(cur.name) ? 'waits' : 'not named');
  }
  ok(says.join() === 'merges,waits,waits,waits,waits,waits', `each edit/one size: on Link, ${EDITS.map(([n], i) => `${n}: ${says[i]}`).join('; ')}`);
}
{
  // A layer pinned to the far edge, the middle, both edges or the box's size stands elsewhere in a wider box, and nobody moved it.
  const at = (box: number, pin: string, x: number, width: number): any => { const m: any = { type: 'COMPONENT', name: 'm', width: box, height: 40 }; m.children = [{ type: 'FRAME', name: 'badge', parent: m, layoutPositioning: 'ABSOLUTE', constraints: { horizontal: pin, vertical: 'MIN' }, x, y: 2, width, height: 10 }]; return m; };
  const PINS: [string, number, number, number][] = [['MIN', 8, 8, 10], ['MAX', 82, 102, 10], ['CENTER', 45, 55, 10], ['STRETCH', 8, 8, 104], ['SCALE', 10, 12, 12]];
  const wrong = PINS.flatMap(([pin, x, x2, w2]) => {
    const w = pin === 'STRETCH' ? 84 : 10, still = setByHandOver(at(100, pin, x, w), at(120, pin, x2, w2), true), moved = setByHandOver(at(100, pin, x + 5, w), at(120, pin, x2, w2), true);
    return still.length || moved.join() !== 'badge: its place or size' ? [`${pin}: ${still.join()} / ${moved.join()}`] : [];
  });
  ok(!wrong.length, `pinned/its own: a layer that follows the box it is pinned in is no edit, and one moved by hand is (${wrong.join('; ') || 'all five'})`);
}
{
  // The nested Link given the other size by hand, in the run that renames the icon every Link holds.
  const { nav } = await chain();
  const small = nav(SMALL), link = below(small).find((n) => n.name === 'link') as any, main = below(nav(MED)).find((n) => n.name === 'link') as any;
  link.swapComponent((shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((x) => x.name === 'link').children.find((m: any) => m.name === main.mainComponent.name));
  const r = await runOf(CHAIN);
  ok(!small.removed && row(r).includes(SMALL), `nested size/waits: a nested Link switched to the other size makes the set wait, with the variant named (${row(r)})`);
}
{
  // The same words on both, and what Figma won't say on either.
  const { member } = await fresh();
  const small = member(SMALL);
  for (const m of [small, member(MED)]) Object.assign(m, { description: 'Use on dense pages', documentationLinks: [{ uri: 'https://example.com' }] });
  for (const m of setOf().children as any[]) Object.defineProperty(m, 'annotations', { configurable: true, get: () => { throw new Error('refused'); } });
  said.length = 0;
  await run('keep');
  ok(small.removed === true, 'same words/merged: a description and a link that both variants have are no edit, and it merges');
  const logged = said.filter((l) => l.includes("Figma won't say"));
  ok(logged.length > 0 && logged.every((l) => l.startsWith('[prism3 #5896] nav-item: ') && l.endsWith(': annotations')), `unsaid/logged: a field Figma won't say on any variant is named in the run log (${logged[0]})`);
}
done();
