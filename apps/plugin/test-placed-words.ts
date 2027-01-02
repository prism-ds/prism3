/**
 * #6701 — WORDS ON A PLACED TOAST, BANNER OR LIST ITEM, WHOSE TEXT LAYER ITS UPDATE REPLACES WITH A NESTED TITLE. Which copies hold the
 * set, and what the line says. That the check and the run then leave the set as it is: `test-removed-text-property.ts` (`#6701 placed/…`).
 *
 *   npx tsx apps/plugin/test-placed-words.ts
 *
 * EXPECTED is typed: the old layers' names and default words, and the whole line. A copy is modeled as Figma gives one: its layer's id is
 * `I<copy>;<the variant's layer>`, and what is set on it is listed on the copy, or on the instance the copy is inside, but not on both.
 *
 * Mutations, each failing by name:
 *   · placed copies not read (`copiesHeld` answering none) → every `<component>/…` but `untouched`;
 *   · only the words compared → `…/recolored`, `…/hidden`, `…/inside another`; the layer found by name alone → `…/renamed`;
 *   · a sheet's own copies read again as a person's (`read` empty) → `list-item/sheet named once`; one that can't be read passed over → `…/unread`;
 *   · from the review of #7017: only the first variant's copies read → `…/second variant`; the set's layer found by its name alone → `…/renamed on the set`; copies on a
 *     sheet left to `itemEdited` → `…/sheet, renamed`, `…/sheet, no component`; a variant that holds its Title asked too → `…/titled`;
 *   · a copy's page read uncaught in the `catch` → `…/unread/gone`; the Title looked for before the property → `…/in a frame named title`;
 *   · any unlinked text taken for the one that goes → `…/renamed on the set, iconLine` and `…, number`;
 *   · a plan that keeps the layer held too (`plansText` false) → `plans/keeps it`; examples left out of List item's sheets → `list-item/example`.
 */
import { figmaAnatomySet, componentDefs } from '@prism3/engine/components';
import { editsHeld, waitsOnEdits } from './src/item-edits';
import { toastOwnText } from './toast-own-text';

let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (c) console.log(`  ✓ ${what}`); else { failed++; console.error(`  ✗ ${what}`); } };
type N = Record<string, any>;
let ids = 0;
const mk = (type: string, name: string, children: N[] = [], o: N = {}): N => {
  const n: N = { id: `${++ids}:1`, type, name, parent: null, children, ...o };
  n.findAll ??= (f: (x: N) => boolean) => under(n).filter(f);
  n.getSharedPluginData ??= () => '';
  for (const c of children) c.parent = n;
  return n;
};
const under = (n: N): N[] => (n.children as N[]).flatMap((c) => [c, ...under(c)]);

const KINDS = [['toast', 'message', 'Status message', 'toasts'], ['banner', 'title', 'Title', 'banners'], ['list-item', 'label', 'List item', 'items']] as const;
for (const [def, layer, words, noun] of KINDS) {
  const copies: N[] = [];
  const second: N[] = [], text = mk('TEXT', layer, [], { characters: words }), main = mk('COMPONENT', 'size=medium', [mk('FRAME', 'content', [text])], { getInstancesAsync: async () => copies });
  const text2 = mk('TEXT', layer, [], { characters: words }), main2 = mk('COMPONENT', 'size=large', [mk('FRAME', 'content', [text2])], { getInstancesAsync: async () => second });
  const set = mk('COMPONENT_SET', def, [main, main2]);
  const copy = (characters = words, listed: string[] = [], name: string = layer, large = false): N => {
    const id = `${++ids}:2`, t = mk('TEXT', name, [], { id: `I${id};${(large ? text2 : text).id}`, characters });
    const i = mk('INSTANCE', def, [mk('FRAME', 'content', [t], { id: `I${id};c` })], { id, getMainComponentAsync: async () => (large ? main2 : main) });
    i.overrides = listed.length ? [{ id: t.id, overriddenFields: listed }] : [];
    (large ? second : copies).push(i);
    return i;
  };
  const doc = (pages: N[]): N => { const d = mk('DOCUMENT', 'file', pages); return { root: { ...d, findAllWithCriteria: (c: { types: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) => under(d).filter((n) => c.types.includes(n.type) && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!n.getSharedPluginData(c.sharedPluginData!.namespace, k)))) } }; };
  const said = async (pages: N[]): Promise<string> => (await editsHeld(doc([...pages, mk('PAGE', 'Components', [set])]) as never, def, set)).join(' | ');
  const page = (name: string, ...c: N[]): N => mk('PAGE', name, c);
  const line = (at: string): string => `It waits, because it would lose text edited by hand on the ${noun} in ${at}. Reset that text, then run Update file again`;
  const is = (got: string, want: string, what: string): void => { ok(got === want, `${def}/${what} (${got || 'not held'})`); copies.splice(0); second.splice(0); };

  is(await said([page('Samples', copy(), copy(words, ['width', 'x', 'textAutoResize']))]), '', 'untouched: copies nobody changed, one resized among them, hold nothing');
  is(await said([page('Samples', copy('Ours'), copy())]), line('the page Samples'), 'typed: words typed on one hold the set, and its page is named');
  is(await said([page('Samples', copy(words, ['fills']))]), line('the page Samples'), 'recolored: a color set on the text holds it');
  is(await said([page('Samples', copy(words, ['visible']))]), line('the page Samples'), 'hidden: so does one hidden');
  is(await said([page('Samples', copy('Ours', [], 'my words'))]), line('the page Samples'), 'renamed: and one whose layer somebody renamed');
  is(await said([page('Samples', copy(), copy('Ours', [], layer, true))]), line('the page Samples'), 'second variant: a copy of another variant is read too');
  is(await said([page('Samples', copy('A'), copy('B')), page('Checkout', copy('C'))]), line('the page Samples (2), the page Checkout'), 'counted: each page is named once, with how many');
  is(await said(['One', 'Two', 'Three', 'Four'].map((p) => page(p, copy('Ours')))), line('the page One, the page Two, the page Three and 1 more'), 'many: past three pages the rest are counted');
  is(await said([page('Samples', mk('COMPONENT', 'My card', [copy('Ours')]))]), line('the page Samples'), "own component: one in a person's own component holds it");
  {
    // Listed on the outer instance alone, as Figma lists what was set on a copy inside a placed component.
    const i = copy(), t = under(i).find((x) => x.type === 'TEXT')!;
    is(await said([page('Samples', mk('INSTANCE', 'My card', [i], { overrides: [{ id: t.id, overriddenFields: ['fills'] }] }))]), line('the page Samples'), 'inside another: a color listed on the component it is inside holds it');
  }
  {
    // The layer renamed on the set itself: found by the property that fills it, or, with none, as a text no other property fills.
    const PROP = { toast: 'message#1:0', banner: '↳ title text#1:0', 'list-item': 'label#1:0' }[def], body = mk('TEXT', 'body', [], { characters: 'Body', componentPropertyReferences: { characters: 'body text#1:1' } });
    main.children[0].children.push(body); body.parent = main.children[0];
    for (const [how, refs] of [['a property fills it', { characters: PROP }], ['none does', undefined]] as const) {
      text.name = 'mine'; text.componentPropertyReferences = refs;
      is(await said([page('Samples', copy('Ours', [], 'mine'))]), line('the page Samples'), `renamed on the set, ${how}: words typed on a copy hold it`);
      is(await said([page('Samples', copy(words, [], 'mine'))]), '', `renamed on the set, ${how}: a copy nobody changed holds nothing`);
      const i = copy(words, [], 'mine'), t = mk('TEXT', 'body', [], { id: `I${i.id};${body.id}`, characters: 'Our body' }); i.children[0].children.push(t); t.parent = i.children[0];
      is(await said([page('Samples', i)]), '', `renamed on the set, ${how}: nor do words typed on another text, which the update keeps`);
    }
    // Two renames: the layer, and the frame around it to the Title's own name.
    main.children[0].name = 'title'; text.componentPropertyReferences = { characters: PROP };
    is(await said([page('Samples', copy('Ours', [], 'mine'))]), line('the page Samples'), 'renamed on the set, in a frame named title: the property still finds it');
    main.children[0].name = 'content';
    text.name = layer; delete text.componentPropertyReferences; main.children[0].children.pop();
    {
      // Another text Prism3 draws and still will, linked to nothing: an edit on it isn't lost, so it is not taken for the one that goes.
      const line = mk('TEXT', def === 'banner' ? 'iconLine' : 'number', [], { characters: '' });
      if (def !== 'toast') {   // which draws no other text
        main.children[0].children = [line]; line.parent = main.children[0];
        const i = copy('2.', [], line.name); under(i).find((x) => x.type === 'TEXT')!.id = `I${i.id};${line.id}`;
        is(await said([page('Samples', i)]), '', `renamed on the set, ${line.name}: a text Prism3 still draws is not taken for the one that goes`);
        main.children[0].children = [text, body];
      }
    }
    // A variant that has its Title already loses nothing.
    const extra = mk('TEXT', 'mine', [], { characters: words }), held = copy('Ours', [], 'mine');
    main.children[0].children = [mk('INSTANCE', 'title'), extra];
    under(held).find((x) => x.type === 'TEXT')!.id = `I${held.id};${extra.id}`;
    is(await said([page('Samples', held)]), '', 'titled: a text somebody added beside the Title a variant holds already is not one that goes');
    main.children[0].children = [text];
  }
  copy('Ours');   // in a component that was deleted: it has no parent, and Figma goes on listing it
  is(await said([]), '', 'deleted: one that is no longer in the file holds nothing');
  {
    const i = copy();
    Object.defineProperty(under(i).find((x) => x.type === 'TEXT')!, 'characters', { get: () => { throw new Error('not now'); } });
    const got = await said([page('Samples', i)]);
    is(String(got.startsWith(`It waits for a copy of ${def} on the page Samples, because Prism3 couldn't read it (`)), 'true', "unread: one Figma won’t read holds it, and is named");
    // One deleted meanwhile, which refuses every read but its id. The line is still made, and the one beside it is still read (the review of #7017).
    const dead = copy(), beside = copy('Ours');
    for (const k of ['parent', 'type', 'name', 'children', 'overrides']) Object.defineProperty(dead, k, { get: () => { throw new Error('does not exist'); } });
    const all = await said([page('Samples', beside)]).catch((e: Error) => `ended the run: ${e.message}`);
    is(String(all.startsWith(`It waits for a copy of ${def} on a page Prism3 couldn’t read, because Prism3 couldn't read it (`) && all.includes(line('the page Samples'))) + (all.startsWith('ended') ? all : ''), 'true', 'unread/gone: one that refuses every read holds only its own component, and the rest are still read');
    main.getInstancesAsync = async () => { throw new Error('not now'); };
    is(String((await said([])).startsWith(`It waits for the copies of ${def}: size=medium, because Prism3 couldn't read it (`)), 'true', "unread/all: so does a variant whose copies Figma won’t list");
    main.getInstancesAsync = async () => copies;
  }
  {
    const sheet = (ns: string, i: N): N => { const f = mk('FRAME', 'Tag specs', [i]); f.getSharedPluginData = (_: string, k: string) => (k === ns ? JSON.stringify({ v: 1, def: 'tag', set: 'S:1', state: 'live', id: f.id }) : ''); return f; };
    is(await said([page('Tag', sheet('specPanel', copy('Ours')))]), def === 'list-item' ? 'It waits, because it would lose lines on a sheet edited by hand: "Tag specs". Copy the words you need, delete that sheet, then run Update file again' : line('"Tag specs"'), 'sheet named once: a copy on a spec sheet is named by the sheet, and not again by its page');
    // An example on a usage sheet, whose record leaves out what is inside it.
    const eg = copy('Ours'); eg.name = 'specimen';
    is(await said([page('Tag', sheet('docPanel', eg))]), def === 'list-item' ? 'It waits, because it would lose lines on a sheet edited by hand: "Tag specs". Copy the words you need, delete that sheet, then run Update file again' : line('"Tag specs"'), 'example: words typed on an example on a usage sheet hold it');
    // From the review of #7017. On a sheet: the layer renamed on the copy, and a copy whose component Figma won't return.
    const onSheet = def === 'list-item' ? 'It waits, because it would lose lines on a sheet edited by hand: "Tag specs". Copy the words you need, delete that sheet, then run Update file again' : line('"Tag specs"');
    for (const [ns, name] of [['specPanel', 'item1'], ['docPanel', 'specimen']]) {
      const re = copy('Ours', [], 'my words'); re.name = name;
      is(await said([page('Tag', sheet(ns, re))]), onSheet, `sheet, renamed (${ns}): words typed on a layer renamed there hold it`);
      const lost = copy('Ours'); lost.name = name; lost.getMainComponentAsync = async () => null;
      is(await said([page('Tag', sheet(ns, lost))]), onSheet, `sheet, no component (${ns}): so do those on a copy whose component Figma won’t return`);
      const fine = copy(words, [], 'my words'); fine.name = name;
      is(await said([page('Tag', sheet(ns, fine))]), '', `sheet, renamed only (${ns}): a layer renamed with nothing else changed holds nothing`);
    }
  }
}
{
  const plans = (id: string) => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, {});
  ok(KINDS.every(([def]) => waitsOnEdits({ def, plans: plans(def) })) && !waitsOnEdits({ def: 'button', plans: plans('button') }), 'plans/today: each of the three gives its text layer up today, so each is asked');
  ok(!waitsOnEdits({ def: 'toast', plans: figmaAnatomySet(toastOwnText, {}) }), 'plans/keeps it: an update that keeps the layer loses nothing on it, and is not');
}
if (failed) { console.error(`\n${failed} FAILED of ${ran} assertions`); process.exit(1); }
console.log(`\n✓ all passed — ${ran} assertions executed`);
