/**
 * PAGE-HEADER test (2026-09-27) — one `_Section-header` instance at the top of each component page.
 *
 *   npx tsx apps/plugin/test-page-header.ts
 *
 * Drives `page-header.ts` against an in-memory NODE SHIM of the `_Section-header` set (four Size variants,
 * each instancing a Text frame with Title/Description text and a `Description#…` boolean) and a page holding
 * built content. Five things are checked:
 *   1. the header COPY for a page — the family title and the primary def's summary, read off the REAL
 *      `componentDefs` registry and compared with literals copied from the def files;
 *   2. a FRESH page gets exactly one header: Size=Medium, the title and summary text, the Description
 *      boolean on, FIXED width / HUG height at the content's width (floored at the variant's own width, so
 *      80px of spinners does not squeeze the header into a column), x on the content's left edge and its
 *      bottom 80px above the content's top;
 *   3. a SECOND build adds no second header, fills text that still reads the placeholder, and leaves a
 *      user-edited description alone;
 *   4. a header whose Size the user changed to Small stays Small — and keeps its width and position;
 *   5. with NO `_Section-header` set in the file, the header is skipped and reported, never thrown;
 *   6. a file whose set is named `_section-header` (lowercase s, as in both of the owner's Ref Legacy files, measured
 *      live 2026-09-27) gets its header placed, and a rebuild finds a header instanced from a lowercase
 *      duplicate of the set rather than adding a second.
 *
 * INDEPENDENCE (docs/34): every expected value is a literal written here — the Medium hug height is the
 * SHIM's number (120), the gap is 80 from the owner's decision, the summaries are copied from
 * `packages/engine/components/*.ts` — never read off `page-header.ts`'s own constants.
 *
 * BY-NAME MUTATIONS (each proven red, then restored — see docs/00-progress.md 2026-09-27):
 *   - `HEADER_VARIANT` set to `Size=XL` → "2: the header is Size=Medium" fails;
 *   - drop `inst.height` from the y arithmetic → "2: header bottom sits 80px above the content top" fails;
 *   - skip every instance in the existing-header search → "3: still exactly one header after a second
 *     build" fails;
 *   - write the text without the placeholder check → "3: the user-edited description is left alone" fails;
 *   - reset the Size on a rebuild (`n.setProperties?.({ Size: 'Medium' })` in the present branch) →
 *     "4: the header the user set to Small stays Small" fails;
 *   - drop the missing-set guard → "5: no set: skipped, not thrown" fails;
 *   - restore the exact-name set search (`n.name === SECTION_HEADER_SET` in `ensurePageHeader`) → "6: a
 *     `_section-header` set gets a header placed", "6: exactly one header on the page" and "6: the result says
 *     nothing about a missing header" fail;
 *   - restore the exact-name parent check in `isHeaderMain` → "6: a header from a `_section-header` duplicate
 *     counts as present; none added" fails.
 *
 * The shim's case-insensitive `headersOn` is its own comparison, written here — not `isTemplateSet`.
 */
import { ensurePageHeader, pageHeaderCopy, pageHeaderNote, displayName, HEADER_GAP, SECTION_HEADER_SET } from './src/page-header';
import type { HNode, HeaderPage, PageHeaderApi, HeaderCopy } from './src/page-header';
import { headerOver, seatRtl, settleRtl, settleRtlAfterUpdate, stoodOver } from './src/rtl-block';
import { seatNewSet } from './src/canvas-furniture';
import { componentDefs } from '@prism3/engine/components';
import { placeNewSet, SET_GAP, PAGE_HEADER_NAME, PAGE_HEADER_GAP } from './src/write-components';

let failures = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (!cond) { failures++; console.error(`  ✗ ${label}`); }
  else console.log(`  ✓ ${label}`);
};

// ── The shim ─────────────────────────────────────────────────────────────────────────────────────────
// A variant's HUG height, per Size — the shim's own numbers (a shim cannot lay out), chosen distinct so a
// header instanced from the wrong variant is visible in the y arithmetic as well as in its main component.
const HUG: Record<string, number> = { XL: 260, Large: 150, Medium: 120, Small: 90 };

interface ShimNode extends HNode {
  type: string;
  name: string;
  children: ShimNode[];
  parent: ShimNode | null;
}

const findIn = (n: ShimNode, pred: (x: HNode) => boolean): ShimNode | null => {
  for (const c of n.children) {
    if (pred(c)) return c;
    const deep = findIn(c, pred);
    if (deep) return deep;
  }
  return null;
};

const textNode = (name: string, characters: string, style: string): ShimNode => ({
  type: 'TEXT', name, characters, fontName: { family: 'Inter', style }, children: [], parent: null,
});

/** The `_Section-header` set: four variants, each able to instance itself. An instance's height is its
 *  main component's HUG height while `layoutSizingVertical` is HUG, else whatever `resize` last set. Its
 *  `setProperties({ Size })` swaps the main component, the way a designer's Size change does. */
const makeHeaderSet = (id = 'set:hdr', name = '_Section-header'): ShimNode => {
  const set: ShimNode = { id, type: 'COMPONENT_SET', name, children: [], parent: null };
  const variant = (size: string): ShimNode => {
    // Every variant authored 1000 wide — the shim's own number, below the 1200/1500 content the arms place
    // over, and distinct from an instance's starting 2517, so the floor reads the VARIANT.
    const v: ShimNode = { id: `v:${size}`, type: 'COMPONENT', name: `Size=${size}`, width: 1000, children: [], parent: set };
    const text: ShimNode = { type: 'FRAME', name: 'Text', children: [textNode('Title', 'Section header', 'Bold'), textNode('Description', 'Descriptive Text', 'Regular')], parent: v };
    v.children.push(text);
    v.findOne = (p) => findIn(v, p);
    v.createInstance = () => makeInstance(v);
    return v;
  };
  set.children.push(...['XL', 'Large', 'Medium', 'Small'].map(variant));
  return set;
};

const makeInstance = (main: ShimNode): ShimNode => {
  let mainNow = main;
  const data = new Map<string, string>();
  let width = 2517;
  let fixedHeight = 1;
  const props: Record<string, { type: string; value: unknown }> = { 'Description#12:0': { type: 'BOOLEAN', value: false } }; // starts OFF, so the arm below needs the placement to turn it on
  const inst = {
    type: 'INSTANCE', name: '_Section-header', x: 0, y: 0, parent: null,
    children: [{ type: 'FRAME', name: 'Text', children: [textNode('Title', 'Section header', 'Bold'), textNode('Description', 'Descriptive Text', 'Regular')], parent: null }],
    componentProperties: props,
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); },
    get width() { return width; },
    get height() { return inst.layoutSizingVertical === 'HUG' ? HUG[mainNow.name.slice('Size='.length)] : fixedHeight; },
    resize(w: number, h: number) { width = w; fixedHeight = h; },
    findOne(p: (n: HNode) => boolean) { return findIn(inst as ShimNode, p); },
    async getMainComponentAsync() { return mainNow; },
    setProperties(p: Record<string, string | boolean>) {
      for (const [k, v] of Object.entries(p)) {
        if (k === 'Size') mainNow = mainNow.parent!.children.find((c) => c.name === `Size=${v}`)!;
        else if (props[k]) props[k] = { ...props[k], value: v };
      }
    },
    layoutSizingHorizontal: undefined as unknown,
    layoutSizingVertical: undefined as unknown,
  };
  return inst as unknown as ShimNode;
};

const makePage = (name: string, content: { name: string; x: number; y: number; width: number; height: number }[]): HeaderPage & { children: HNode[] } => {
  const children: HNode[] = content.map((c) => ({ type: 'COMPONENT_SET', ...c }));
  return { name, children, appendChild(c: unknown) { children.push(c as HNode); } };
};

const makeApi = (sets: ShimNode[]): { api: PageHeaderApi; fontsLoaded: string[] } => {
  const fontsLoaded: string[] = [];
  return {
    fontsLoaded,
    api: {
      root: { findAllWithCriteria: () => sets },
      async loadFontAsync(f) { fontsLoaded.push(`${f.family} ${f.style}`); },
    },
  };
};

/** Every top-level header instance on a page (by main component — what a designer sees in the layers). */
const headersOn = async (page: { children: readonly HNode[] }): Promise<ShimNode[]> => {
  const out: ShimNode[] = [];
  for (const n of page.children) {
    if (n.type !== 'INSTANCE') continue;
    const m = await n.getMainComponentAsync?.();
    if (m?.parent?.name?.toLowerCase() === '_section-header') out.push(n as ShimNode);
  }
  return out;
};
const textOf = (n: HNode, name: string): string | undefined => n.findOne?.((x) => x.type === 'TEXT' && x.name === name)?.characters;

// The literal copy — from `packages/engine/components/button.ts` and `checkbox-control.ts`.
const BUTTON_SUMMARY = 'Triggers an action in place, such as submit, save or confirm. For navigation, use Link.';
const CHECKBOX_ROW_SUMMARY = 'Labeled checkbox for a staged on/off choice. The whole row is the hit target.';
const BUTTON_COPY: HeaderCopy = { title: 'Button', description: BUTTON_SUMMARY, primary: 'button' };

// ── 1. The copy ──────────────────────────────────────────────────────────────────────────────────────
console.log('1. header copy for a page');
{
  const neutral = pageHeaderCopy('button-neutral', componentDefs);
  ok(neutral?.title === 'Button', `1: a Buttons-page def titles the page by its family, "Button" (got ${JSON.stringify(neutral?.title)})`);
  ok(neutral?.description === BUTTON_SUMMARY, '1: the Buttons page carries the primary def\'s (button) summary');
  const row = pageHeaderCopy('checkbox-row', componentDefs);
  ok(row?.title === 'Checkbox', `1: Checkbox.Row titles its page "Checkbox" (got ${JSON.stringify(row?.title)})`);
  ok(row?.description === CHECKBOX_ROW_SUMMARY, '1: the Checkbox page carries the Row\'s summary, not the nested Control\'s (#1711 net)');
  ok(displayName('IconButton') === 'Icon button' && displayName('TextField') === 'Text field' && displayName('Checkbox.Row') === 'Checkbox',
    `1: titles are sentence-case display names (got ${displayName('IconButton')} / ${displayName('TextField')} / ${displayName('Checkbox.Row')})`);
  ok(pageHeaderCopy('veil', componentDefs)?.title === 'Veil', '1: a single-def page takes the def name ("Veil")');
  ok(pageHeaderCopy('not-a-real-def', componentDefs) === null, '1: an unmapped def has no page, so no header copy');
}

// ── 2. A fresh page ──────────────────────────────────────────────────────────────────────────────────
console.log('1b. a header anywhere on the page, and hidden nodes (#1711 net)');
{
  // A DETACHED header (a FRAME named _Section-header) inside a Section: present, so no second header is added.
  const set = makeHeaderSet();
  const { api } = makeApi([set]);
  const detached: HNode = { type: 'FRAME', name: '_Section-header', x: 0, y: -200, width: 1200, height: 152 };
  const section: HNode = { type: 'SECTION', name: 'Header', x: 0, y: -300, width: 1300, height: 300, children: [detached] };
  const base = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  base.children.push(section);
  const flat = (ns: readonly HNode[]): HNode[] => ns.flatMap((n) => [n, ...flat(n.children ?? [])]);
  const page = { ...base, findAllWithCriteria: (c: { types: string[] }) => flat(base.children).filter((n) => c.types.includes(String(n.type))) };
  const out = await ensurePageHeader(api, page, BUTTON_COPY);
  ok(out.status === 'present' && base.children.filter((n) => n.type === 'INSTANCE').length === 0,
    `1b: a detached header inside a Section counts as present; none is added (got ${out.status})`);
  // A HIDDEN node far to the right does not widen the header.
  const page2 = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  page2.children.push({ type: 'FRAME', name: 'scratch', x: 5000, y: 0, width: 100, height: 100, visible: false });
  const out2 = await ensurePageHeader(api, page2, BUTTON_COPY);
  ok(out2.status === 'placed' && out2.width === 1200, `1b: a hidden node does not widen the header (width ${out2.status === 'placed' ? out2.width : '—'}, expected 1200)`);
}

console.log('2. a fresh page gets exactly one header');
{
  const set = makeHeaderSet();
  const { api, fontsLoaded } = makeApi([set]);
  // Two sets on the page: Button at the origin, Button.Neutral below it and wider — the content spans
  // x 0..1500 and starts at y 0.
  const page = makePage('↳ Buttons', [
    { name: 'Button', x: 0, y: 0, width: 1200, height: 800 },
    { name: 'Button.Neutral', x: 0, y: 900, width: 1500, height: 800 },
  ]);
  const out = await ensurePageHeader(api, page, BUTTON_COPY);
  const hs = await headersOn(page);
  ok(out.status === 'placed', `2: reported as placed (got ${out.status})`);
  ok(hs.length === 1, `2: exactly one header on the page (got ${hs.length})`);
  const h = hs[0];
  const main = await h?.getMainComponentAsync?.();
  ok(main?.name === 'Size=Medium', `2: the header is Size=Medium (got ${main?.name})`);
  ok(textOf(h, 'Title') === 'Button', `2: Title reads "Button" (got ${JSON.stringify(textOf(h, 'Title'))})`);
  ok(textOf(h, 'Description') === BUTTON_SUMMARY, '2: Description reads the button summary');
  ok(h?.componentProperties?.['Description#12:0']?.value === true, '2: the Description boolean is on');
  ok(h?.layoutSizingHorizontal === 'FIXED' && h?.layoutSizingVertical === 'HUG', '2: FIXED width, HUG height');
  ok(h?.width === 1500, `2: width matches the content, 1500 (got ${h?.width})`);
  ok(h?.x === 0, `2: x on the content's left edge, 0 (got ${h?.x})`);
  // Medium hugs to 120 in the shim, so the header spans y -200..-80: its bottom 80px above the content at 0.
  ok(h?.y === -200 && (h.y ?? 0) + (h.height ?? 0) === -80, `2: header bottom sits 80px above the content top (y ${h?.y}, height ${h?.height})`);
  ok(fontsLoaded.includes('Inter Bold') && fontsLoaded.includes('Inter Regular'), '2: both text faces loaded before the text was set');

  // Content that does not start at the origin: the header follows its left edge and top.
  const page2 = makePage('↳ Veil', [{ name: 'Veil', x: 40, y: 100, width: 600, height: 300 }]);
  await ensurePageHeader(api, page2, { title: 'Veil', description: 'x', primary: 'veil' });
  const [h2] = await headersOn(page2);
  ok(h2?.x === 40 && h2?.y === -100 && h2?.width === 1000, `2: offset content — x 40, y -100, and 600px content floored to the variant's 1000 (got x ${h2?.x}, y ${h2?.y}, width ${h2?.width})`);

  // Narrow content, measured live: the Spinner page's four sizes span 80px, and the header took that width.
  const page3 = makePage('↳ Spinner', [{ name: 'spinner/x-small', x: 0, y: 0, width: 16, height: 16 }, { name: 'spinner/large', x: 48, y: 48, width: 32, height: 32 }]);
  const out3 = await ensurePageHeader(api, page3, { title: 'Spinner', description: 'x', primary: 'spinner' });
  const [h3] = await headersOn(page3);
  ok(out3.status === 'placed' && out3.width === 1000 && h3?.width === 1000, `2: 80px content gets a header at the variant's own width, 1000, never 80 (reported ${out3.status === 'placed' ? out3.width : '—'}, got ${h3?.width})`);
}

// ── 2b. Sets side by side (#1750) ─────────────────────────────────────────────────────────────────────
// The component build places a new set 160px of white space right of its siblings (#2723: measured from their labels,
// and these sets have none, so frame to frame), top-aligned (`placeNewSet`), and the header is placed once the run's
// builds are done. So the header's first measurement sees the family side by side: here a 200px control at 0 and a
// 200px row at 360 (200 + 160). The header spans both, floored at the variant's 1000. And the NEXT set placed on that
// page goes beside the row (560 + 160 = 720), not past the wider header above it (1000 + 160): the header sits outside
// the sets' row.
console.log('2b. sets side by side, then a third set');
{
  const set = makeHeaderSet();
  const { api } = makeApi([set]);
  const page = makePage('↳ Checkbox', [
    { name: 'checkbox-control', x: 0, y: 0, width: 200, height: 300 },
    { name: 'checkbox-row', x: 360, y: 0, width: 200, height: 300 },
  ]);
  const out = await ensurePageHeader(api, page, { title: 'Checkbox', description: 'x', primary: 'checkbox-row' });
  const [h] = await headersOn(page);
  ok(out.status === 'placed' && h?.x === 0 && h?.y === -200 && h?.width === 1000,
    `2b: the header starts at the first set's left edge and spans both, floored at 1000 (got x ${h?.x}, y ${h?.y}, width ${h?.width})`);
  const boxes = page.children.map((n) => ({ type: n.type, x: n.x ?? 0, y: n.y ?? 0, width: n.width ?? 0, height: n.height ?? 0 }));
  const next = placeNewSet(boxes, 300);
  ok(next?.x === 720 && next?.y === 0 && SET_GAP === 160,
    `2b: a third set goes beside the row at 720,0, not past the wider header above it (got ${next ? `${next.x},${next.y}` : 'null'})`);
}

// ── 2c. The set placement's copy of the header's name and gap (#2405) ──────────────────────────────────────
// `write-components.ts` restates both so its import walk stays out of this module; the copies must not drift.
console.log('2c. placement reads the header by the same name and gap');
ok(PAGE_HEADER_NAME === SECTION_HEADER_SET.toLowerCase() && PAGE_HEADER_GAP === HEADER_GAP,
  `2c: write-components places sets against the header's own name and gap (${PAGE_HEADER_NAME} vs ${SECTION_HEADER_SET}, ${PAGE_HEADER_GAP} vs ${HEADER_GAP})`);

// ── 3. A second build ────────────────────────────────────────────────────────────────────────────────
console.log('3. a second build adds no second header and keeps user text');
{
  const set = makeHeaderSet();
  const { api } = makeApi([set]);
  const page = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  await ensurePageHeader(api, page, BUTTON_COPY);
  const [h] = await headersOn(page);
  const desc = h.findOne!((x) => x.type === 'TEXT' && x.name === 'Description')!;
  desc.characters = 'Our three button intents.';
  const again = await ensurePageHeader(api, page, BUTTON_COPY);
  ok(again.status === 'present', `3: the rebuild finds the header already there (got ${again.status})`);
  ok((await headersOn(page)).length === 1, `3: still exactly one header after a second build`);
  ok(textOf(h, 'Description') === 'Our three button intents.', `3: the user-edited description is left alone (got ${JSON.stringify(textOf(h, 'Description'))})`);

  // A header whose text still reads the placeholder (a font was unavailable on the first build, or the
  // designer dropped it in by hand) is filled on the rebuild.
  const page2 = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  const handPlaced = set.children.find((c) => c.name === 'Size=Medium')!.createInstance!();
  handPlaced.x = 0; handPlaced.y = -300;
  page2.appendChild(handPlaced);
  const r = await ensurePageHeader(api, page2, BUTTON_COPY);
  ok(r.status === 'present' && (await headersOn(page2)).length === 1, '3: a hand-placed header is found by its main component; none added');
  ok(textOf(handPlaced, 'Title') === 'Button' && textOf(handPlaced, 'Description') === BUTTON_SUMMARY, '3: placeholder text is filled on the rebuild');
  ok(handPlaced.y === -300, '3: the hand-placed header is not moved');
}

// ── 4. The user's Size survives ──────────────────────────────────────────────────────────────────────
console.log('4. a header the user set to Small stays Small');
{
  const set = makeHeaderSet();
  const { api } = makeApi([set]);
  const page = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  await ensurePageHeader(api, page, BUTTON_COPY);
  const [h] = await headersOn(page);
  h.setProperties!({ Size: 'Small' });
  h.resize!(900, 1);
  h.x = 24;
  await ensurePageHeader(api, page, BUTTON_COPY);
  const main = await h.getMainComponentAsync!();
  ok(main?.name === 'Size=Small', `4: the header the user set to Small stays Small (got ${main?.name})`);
  ok(h.width === 900, `4: the user's width is kept, 900 (got ${h.width})`);
  ok(h.x === 24, `4: the user's position is kept (x ${h.x})`);
  ok((await headersOn(page)).length === 1, '4: still one header');
}

// ── 5. No header set ─────────────────────────────────────────────────────────────────────────────────
console.log('5. no _Section-header set in the file');
{
  const { api } = makeApi([]);
  const page = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  let out: Awaited<ReturnType<typeof ensurePageHeader>> | null = null;
  let threw: string | null = null;
  try { out = await ensurePageHeader(api, page, BUTTON_COPY); } catch (e) { threw = (e as Error).message; }
  ok(threw === null && out?.status === 'skipped' && out.reason === 'no-set', `5: no set: skipped, not thrown (${threw ?? JSON.stringify(out)})`);
  ok(page.children.length === 1, `5: nothing added to the page (got ${page.children.length} nodes)`);
  const note = out ? pageHeaderNote([out]) : '';
  ok(note === '. No header on ↳ Buttons: this file has no _Section-header component, and Set up file adds it', `5: the build result says why and what adds it (got ${JSON.stringify(note)})`);
  ok(pageHeaderNote([]) === '', '5: no header outcome, no clause');
  ok(pageHeaderNote([{ page: '↳ Buttons', status: 'placed', x: 0, y: -200, width: 1500, written: ['Title', 'Description'], fontMisses: [] }]) === '. Header added to ↳ Buttons', '5: a placed header is named in the result');
}

// ── 6. The set's name in another case ────────────────────────────────────────────────────────────────
console.log('6. a file whose header set is named _section-header');
{
  // Both of the owner's Ref Legacy files name the set `_section-header` (measured live, 2026-09-27).
  const set = makeHeaderSet('set:lower', '_section-header');
  const { api } = makeApi([set]);
  const page = makePage('↳ Veil', [{ name: 'Veil', x: 0, y: 0, width: 600, height: 300 }]);
  const out = await ensurePageHeader(api, page, { title: 'Veil', description: 'x', primary: 'veil' });
  ok(out.status === 'placed', `6: a \`_section-header\` set gets a header placed (got ${out.status}${out.status === 'skipped' ? ` / ${out.reason}` : ''})`);
  ok((await headersOn(page)).length === 1, '6: exactly one header on the page');
  const note = pageHeaderNote([out]);
  ok(!note.includes('No header'), `6: the result says nothing about a missing header (got ${JSON.stringify(note)})`);

  // A rebuild in a file holding BOTH cases: the set search finds `_Section-header` (set:a), and the page's
  // header was instanced from a `_section-header` duplicate (set:b) — present by its set's name, so no second.
  const upper = makeHeaderSet('set:a', '_Section-header');
  const lower = makeHeaderSet('set:b', '_section-header');
  const { api: api2 } = makeApi([upper, lower]);
  const page2 = makePage('↳ Buttons', [{ name: 'Button', x: 0, y: 0, width: 1200, height: 800 }]);
  const fromDup = lower.children.find((c) => c.name === 'Size=Medium')!.createInstance!();
  fromDup.x = 0; fromDup.y = -300;
  page2.appendChild(fromDup);
  const again = await ensurePageHeader(api2, page2, BUTTON_COPY);
  const instances = page2.children.filter((n) => n.type === 'INSTANCE').length;
  ok(again.status === 'present' && instances === 1,
    `6: a header from a \`_section-header\` duplicate counts as present; none added (got ${again.status}, ${instances} instances)`);
}

// ── 7. The right-to-left sets under a header of their own (#5510), next to their component (#6802) ──
// The words are the owner's (Q-RC9 A). Every position is worked by hand: sets sit 160 clear (`SET_GAP`), a header 80 over its
// block and 160 clear of everything else. Mutations: the block's header tagged like the page's, or its sets measured into the
// page's header → `7: the page's own`; the block sent under everything on the page → `7: a tall sheet`; a set right of or under its component → `7: sheets`; `seatRtl` returning at
// once → `7: left of its component`; a set already in the file moved → `7: one in the file`; the header's room not kept →
// `7: left of its component`; `stood` ignored by `settleRtl` → `7: a person's backdrop`; read by id alone → `7: once it grows`.
console.log('7. the header over a page\'s right-to-left sets, and where they go');
{
  const marked = (n: ShimNode): void => { (n as { getSharedPluginData?: unknown }).getSharedPluginData = (_ns: string, k: string) => (k === 'memberStamp' ? '1.0.0|0123456789abcdef|99' : ''); };
  type At = [name: string, x: number, y: number, width: number, height: number];
  /** A page holding `nodes`, each with an id; a set under a right-to-left name is Prism3's, by the mark on a variant. */
  const pageOf = (name: string, nodes: At[]): HeaderPage & { children: HNode[] } => {
    const page = makePage(name, nodes.map(([n, x, y, width, height]) => ({ name: n, x, y, width, height })));
    (page.children as unknown as ShimNode[]).forEach((n) => {
      (n as { id?: string }).id = `${name}/${n.name}`;
      // Anything not named as a set is a frame: a sheet, a title, a person's note.
      if (!/^(rtl\/|_rtl\/|icon\/|select|checkbox)/.test(String(n.name))) (n as { type: string }).type = 'FRAME';
      if (String(n.name).startsWith('rtl/')) { const v = { type: 'COMPONENT', name: 'size=small' } as ShimNode; marked(v); n.children = [v]; }
    });
    return page;
  };
  const at = (page: { children: readonly HNode[] }, n: string): string => { const c = page.children.find((k) => k.name === n)!; return `${c.x},${c.y}`; };
  const HEADER = { width: 1000, height: 200 };
  /** The header set, its variants 120 tall, as Figma gives them a height. */
  const headerSet120 = (): ShimNode => { const set = makeHeaderSet(); for (const v of set.children!) (v as { height?: number }).height = 120; return set; };
  /** `rtl/select`, 500 by 200, as a run that just built it leaves it: far right of everything. */
  const seated = (rest: At[]): string => {
    const before = pageOf('↳ Select', rest), stood = stoodOver(before);
    const page = pageOf('↳ Select', [...rest, ['rtl/select', 20000, 0, 500, 200]]);
    seatRtl(page, stood, HEADER);
    return at(page, 'rtl/select');
  };
  // A set goes left of the page's left-to-right content: 40 - 160 - 1000 (the header's width) = -1120. A component's usage
  // sheets and specs run right of it, and under it rightward (#6811), so neither ever reaches there.
  const select: At = ['select', 40, 0, 900, 600], pageHeader: At = ['Page header', 40, -280, 1000, 200], sheet: At = ['Select sheet', 40, 760, 900, 8000];
  const beside = seated([select, pageHeader]);
  ok(beside === '-1120,0', `7: left of its component, level with it (${beside})`);
  const tall = seated([select, pageHeader, sheet]);
  ok(tall === '-1120,0', `7: a tall sheet below changes nothing (${tall})`);
  const sheets = seated([select, pageHeader, ['Select usage', 1100, 0, 560, 3000], ['Overview', 40, 760, 2200, 4000], ['Guidance', 2400, 760, 2200, 4000]]);
  ok(sheets === '-1120,0', `7: sheets beside it and a row under it: in neither (${sheets})`);
  const family = seated([['select-compact', 1100, 0, 600, 600], select, pageHeader]);
  ok(family === '-1120,0', `7: a neighbor to the right: still left of the page's sets (${family})`);
  // Something of a person's on the left is in the way: further left, past it.
  const full = seated([select, pageHeader, sheet, ['left', -1800, -500, 1640, 9000]]);
  ok(full === '-2960,0', `7: a full page: the nearest clear spot, past what is on the left (${full})`);
  const short = seated([select, pageHeader, ['note', -600, 0, 300, 300]]);
  ok(short === '-1120,740', `7: a short note on the left: under it, the header clear of it (${short})`);
  const hidden: At[] = [select, ['hidden', -1800, -500, 1640, 9000]];
  const before = pageOf('↳ Select', hidden), stoodHidden = stoodOver(before);
  const withHidden = pageOf('↳ Select', [...hidden, ['rtl/select', 20000, 0, 500, 200]]);
  Object.assign(withHidden.children[1]!, { visible: false, type: 'SECTION' });
  seatRtl(withHidden, stoodHidden, HEADER);
  ok(at(withHidden, 'rtl/select') === '-2960,0', `7: a hidden section is in the way too (${at(withHidden, 'rtl/select')})`);

  // One already in the file is somebody's to place, wherever it lies; a new one goes left of the component all the same.
  const old: At[] = [select, ['rtl/select', 40, 900, 500, 200]];
  const kept = pageOf('↳ Select', old), stoodKept = stoodOver(kept);
  const joined = pageOf('↳ Select', [...old, ['rtl/text-field', 20000, 0, 500, 200]]);
  seatRtl(joined, stoodKept, HEADER);
  ok(at(joined, 'rtl/select') === '40,900' && at(joined, 'rtl/text-field') === '-620,0', `7: one in the file stays where it was put, and the new one stays out of the sheets' way (${at(joined, 'rtl/select')}; ${at(joined, 'rtl/text-field')})`);

  const { api } = makeApi([headerSet120()]);
  const rows: At[] = [['checkbox-row', 40, 0, 900, 600]];
  const stoodRows = stoodOver(pageOf('↳ Checkbox', rows));
  const page = pageOf('↳ Checkbox', [...rows, ['rtl/checkbox-row', 20000, 0, 500, 200], ['rtl/checkbox-group', 30000, 0, 1800, 200]]);
  // A set with no header of its own falls back on the page's, so the arms below name it.
  const own = headerOver('checkbox-row', page.name, componentDefs)!, rtl = headerOver('rtl/checkbox-row', page.name, componentDefs, stoodRows) ?? own;
  ok(own.key !== rtl.key && rtl.key === headerOver('rtl/checkbox-group', page.name, componentDefs)?.key, '7: one header for all of them, apart from the page\'s');
  const a = await own.label(api, page), b = await rtl.label(api, page);
  const [h1, h2] = await headersOn(page);
  ok(a.status === 'placed' && a.width === 1000 && textOf(h1!, 'Title') === 'Checkbox' && h1!.y === -200, `7: the page's own header is measured over the left-to-right set alone (${JSON.stringify(a)})`);
  ok(b.status === 'placed' && textOf(h2!, 'Title') === 'Right to left' && textOf(h2!, 'Description') === 'For Arabic and other right-to-left pages.', `7: theirs says so in the owner's words (${textOf(h2!, 'Title')}: ${textOf(h2!, 'Description')})`);
  ok(h2!.y === -200 && at(page, 'rtl/checkbox-row') === '-1120,0' && at(page, 'rtl/checkbox-group') === '-1920,360' && at(page, 'checkbox-row') === '40,0', `7: the run's sets sit in a column left of their component, headed (${h2!.y}; ${at(page, 'rtl/checkbox-row')}; ${at(page, 'rtl/checkbox-group')})`);
  ok((h2 as unknown as ShimNode).getSharedPluginData!('prism3', 'headerAt') === `${h2!.x},${h2!.y}`, '7: where theirs was put is noted on it (#6877)');
  const again = [await own.label(api, page), await rtl.label(api, page)];
  ok(again.every((o) => o.status === 'present') && (await headersOn(page)).length === 2 && h2!.y === -200, `7: again, nothing is added and nothing moves (${again.map((o) => o.status).join()})`);

  // A mirrored icon added to a page that has its icons.
  const icons = pageOf('↳ Icons & assets', [['icon/close', 40, 0, 24, 24]]), stoodIcons = stoodOver(icons);
  const withGrip = pageOf('↳ Icons & assets', [['icon/close', 40, 0, 24, 24], ['_rtl/icon/resize-grip', 900, 0, 24, 24]]);
  for (const n of withGrip.children as unknown as ShimNode[]) { (n as { type: string }).type = 'COMPONENT'; (n as { parent: unknown }).parent = withGrip; marked(n); }
  seatRtl(withGrip, stoodIcons, null);
  ok(at(withGrip, '_rtl/icon/resize-grip') === '-144,0' && at(withGrip, 'icon/close') === '40,0', `7: a mirrored icon goes left of the icons (${at(withGrip, '_rtl/icon/resize-grip')})`);

  // Where no component was there yet, the left-to-right set built next clears the block's header too.
  const first = pageOf('↳ Select', [['rtl/select', 0, 0, 500, 200], ['select', 660, 0, 900, 600]]);
  const [theirSet, ltr] = first.children as unknown as ShimNode[];
  (ltr as { parent: unknown }).parent = first;
  const wide = { type: 'INSTANCE', name: '_Section-header', x: 0, y: -280, width: 2000, height: 200, getSharedPluginData: (_ns: string, k: string) => (k === 'headerFor' ? 'rtl' : '') } as unknown as ShimNode;
  (first.children as HNode[]).push(wide);
  seatNewSet(ltr as never, 'select', 100);
  ok(ltr!.x === 2160 && theirSet!.x === 0 && wide.x === 0, `7: a left-to-right set built after them sits 160 past their header (${ltr!.x})`);

  const theirs = makePage('↳ Select', [{ name: 'select', x: 40, y: 0, width: 900, height: 600 }, { name: 'rtl/select', x: 40, y: 300, width: 500, height: 200 }]);
  ok(settleRtl(theirs) === 0 && theirs.children[1]!.y === 300, `7: a person's own set under a right-to-left name isn't moved (${theirs.children[1]!.y})`);
  // A person's frame behind the row: it holds nothing up until something the run drew does.
  const held = makePage('↳ Select', [{ name: 'Our backdrop', x: 0, y: 700, width: 2000, height: 500 }, { name: 'select', x: 40, y: 0, width: 900, height: 600 }, { name: 'rtl/select', x: 40, y: 760, width: 500, height: 200 }]);
  held.children.forEach((n, i) => { (n as { id?: string }).id = `held:${i}`; });
  const v = { type: 'COMPONENT', name: 'size=small' } as ShimNode, [back, above, below] = held.children as ShimNode[];
  marked(v); below!.children = [v];
  const stood = stoodOver(held);
  ok([...stood.over.keys()].join() === 'held:0' && settleRtl(held, stood) === 0 && below!.y === 760, `7: a person's backdrop doesn't move the row off it (${below!.y})`);
  (above as { height: number }).height = 800;
  ok(settleRtl(held, stood) === 200 && below!.y === 960 && back!.y === 700, `7: a set that grew into the row moves it 160 clear of the set, not of the backdrop (${below!.y})`);
  // The set reaches the row before a run, and then grows in it; a note of theirs lies where the row would land.
  (above as { height: number }).height = 1000;
  held.children.push({ ...back!, id: 'held:3', name: 'Our note', y: 1300, height: 100 } as ShimNode);
  const reached = stoodOver(held);
  ok(settleRtl(held, reached) === 0, '7: a set that already reached the row, and has not changed, leaves it there');
  (above as { height: number }).height = 1100;
  ok(settleRtl(held, reached) === 600 && below!.y === 1560, `7: once it grows the row moves, and clears a person's note under it too (${below!.y})`);

  // #6822: three rare places. Each EXPECTED spot is worked out by hand from the boxes typed here.
  {
    /** A variant as Prism3 stamps and records it, its record naming `recorded`. A duplicate keeps both under an id of its own. */
    const member = (id: string, recorded: string): ShimNode => ({ type: 'COMPONENT', name: 'size=small', id,
      getSharedPluginData: (_ns: string, k: string) => (k === 'memberStamp' ? '1.0.0|0123456789abcdef|99' : k === 'memberAsBuilt' ? JSON.stringify({ v: 3, id: recorded, nodes: {} }) : '') }) as unknown as ShimNode;
    // A duplicate of the component, parked far off or near: it carries the original's stamp and record.
    for (const x of [-6000, -1400]) {
      const copied: At[] = [select, pageHeader, ['select', x, 0, 900, 600]];
      const stood = stoodOver(pageOf('↳ Select', copied)), page = pageOf('↳ Select', [...copied, ['rtl/select', 20000, 0, 500, 200]]);
      const [original, , copy] = page.children as unknown as ShimNode[];
      original!.children = [member('original:1', 'original:1')];
      copy!.children = [member('copy:1', 'original:1')];
      seatRtl(page, stood, HEADER);
      // Beside the original: 160 and the header's width left of it. At -1400 the copy itself is in the way there, so under it.
      const got = at(page, 'rtl/select');
      ok(x === -6000 ? got === '-1120,0' : got === '-1120,1040', `7: #6822 a duplicate of the component at ${x}: the new set still goes beside the one Prism3 built (${got})`);
    }

    /** A headed row of right-to-left sets at y 700, `others` besides. */
    const row = (sets: At[], others: At[]) => {
      const pg = pageOf('↳ Select', [...others, ...sets]);
      const head = { type: 'INSTANCE', name: '_Section-header', x: sets[0]![1], y: 500, width: 500, height: 100, data: { headerFor: 'rtl', headerAt: `${sets[0]![1]},500` } as Record<string, string>,
        getSharedPluginData(_ns: string, k: string) { return this.data[k] ?? ''; }, setSharedPluginData(_ns: string, k: string, v: string) { this.data[k] = v; } };
      (pg.children as unknown[]).push(head);
      return { pg, head };
    };
    const two = row([['rtl/select', -1600, 700, 500, 200], ['rtl/text-field', -900, 700, 500, 200]], [['note', -1650, 850, 100, 100]]);
    settleRtlAfterUpdate(two.pg);
    ok(at(two.pg, 'rtl/select') === '-1600,1290' && at(two.pg, 'rtl/text-field') === '-900,700' && `${two.head.x},${two.head.y}` === '-1600,520',
      `7: #6822 only the first of two grown over: it moves down, and the header stays over the other (${at(two.pg, 'rtl/select')}; ${at(two.pg, 'rtl/text-field')}; ${two.head.x},${two.head.y})`);

    // Grown 300 wider, to 140, it reaches its component at 40: 160 clear of it is 300 to the left, not under the column.
    /** The row as a run reads it, then `grow` on its first set, then settled. */
    const grown = (sets: At[], others: At[], grow: (set: ShimNode, others: readonly ShimNode[]) => void) => {
      const r = row(sets, others), stood = stoodOver(r.pg);
      grow(r.pg.children.find((n) => n.name === sets[0]![0]) as unknown as ShimNode, r.pg.children as unknown as ShimNode[]);
      return { ...r, moved: settleRtlAfterUpdate(r.pg, stood) };
    };
    const widen = (set: ShimNode): void => { (set as { width: number }).width = 800; };
    const wider = grown([['rtl/select', -660, 700, 500, 200]], [['select', 40, 0, 900, 3000]], widen);
    const moved = wider.moved;
    ok(at(wider.pg, 'rtl/select') === '-920,700' && `${wider.head.x},${wider.head.y}` === '-920,520' && moved.join() === 'rtl/select',
      `7: #6822 a set that grew into its component moves left of it, and the header with it (${at(wider.pg, 'rtl/select')}; ${wider.head.x},${wider.head.y}; ${moved.join()})`);

    // Somebody's set under its component, starting 20 to the left of it, and the component grows taller: down, not out.
    const under = grown([['rtl/select', 20, 760, 500, 200]], [['select', 40, 0, 900, 600]], (_, all) => { (all[0] as { height: number }).height = 750; });
    ok(at(under.pg, 'rtl/select') === '20,1170', `7: #6822 a set that did not grow wider is not moved left (${at(under.pg, 'rtl/select')})`);
    // It grows taller onto a note that starts past its left edge: down.
    const taller = grown([['rtl/select', -660, 700, 500, 200]], [['select', 40, 0, 900, 600], ['note', -640, 950, 300, 100]], (set) => { (set as { height: number }).height = 300; });
    ok(at(taller.pg, 'rtl/select') === '-660,1390', `7: #6822 a set that grew taller goes under what it met (${at(taller.pg, 'rtl/select')})`);
    // Wider, with a frame on the left 100 short of where it would land: no room, so under.
    const full = grown([['rtl/select', -660, 700, 500, 200]], [['select', 40, 0, 900, 3000], ['note', -1120, 650, 100, 300]], widen);
    ok(at(full.pg, 'rtl/select') === '-660,3340', `7: #6822 no room 160 clear on the left: under its component (${at(full.pg, 'rtl/select')})`);
    // A frame of theirs already partly under the set is room taken too: it is not slid over.
    const backed = grown([['rtl/select', -660, 700, 500, 200]], [['select', 40, 0, 900, 3000], ['note', -860, 700, 250, 200]], widen);
    ok(at(backed.pg, 'rtl/select') === '-660,3340', `7: #6822 a frame already under it is not slid over (${at(backed.pg, 'rtl/select')})`);
  }

  // #6877: the block's header goes where its set was moved; one a person moved stays.
  {
    const build = async (theirs: boolean) => {
      const page = pageOf('↳ Select', [['select', 660, 0, 900, 600], ['rtl/select', 0, 0, 500, 200]]);
      const [, set] = page.children as unknown as ShimNode[];
      const head = { type: 'INSTANCE', name: '_Section-header', x: 0, y: -280, width: 500, height: 200, data: { headerFor: 'rtl', headerAt: '0,-280' } as Record<string, string>,
        getSharedPluginData(_ns: string, k: string) { return this.data[k] ?? ''; }, setSharedPluginData(_ns: string, k: string, v: string) { this.data[k] = v; } };
      (page.children as unknown[]).push(head);
      if (theirs) head.x = 40;
      set!.x = -900; set!.y = 1000;
      settleRtlAfterUpdate(page);
      return head;
    };
    const moved = await build(false), kept = await build(true);
    ok(moved.x === -900 && moved.y === 720, `8: the header follows its moved set (${moved.x},${moved.y})`);
    ok(moved.data.headerAt === '-900,720', `8: and notes where it was put (${moved.data.headerAt})`);
    ok(kept.x === 40 && kept.y === -280, `8: a header a person moved stays (${kept.x},${kept.y})`);
    // A note of theirs where the header would go: it stays, and so does the set they placed.
    const busy = async (more: (head: ShimNode) => ShimNode, stood = false) => {
      const page = pageOf('↳ Select', [['select', 660, 0, 900, 600], ['rtl/select', -900, 1000, 500, 200]]);
      const head = { type: 'INSTANCE', name: '_Section-header', x: 0, y: -280, width: 500, height: 200, data: { headerFor: 'rtl', headerAt: '0,-280' } as Record<string, string>,
        getSharedPluginData(_ns: string, k: string) { return this.data[k] ?? ''; }, setSharedPluginData(_ns: string, k: string, v: string) { this.data[k] = v; } };
      const other = more(head as unknown as ShimNode);
      (page.children as unknown[]).push(other, head);
      settleRtlAfterUpdate(page, stood ? stoodOver(page) : undefined);
      return `${at(page, 'rtl/select')} ${head.x},${head.y}`;
    };
    const note = () => ({ type: 'FRAME', name: 'Our note', x: -900, y: 800, width: 500, height: 100 }) as ShimNode;
    for (const read of [false, true]) {
      const got = await busy(note, read);
      ok(got === '-900,1000 0,-280', `8: a note of theirs where the header would go: neither it nor their set moves (#6877, ${read ? 'as an update reads the page' : 'unread'}: ${got})`);
    }
    const copied = await busy((head) => ({ ...head, x: -2000, y: 2000 }) as ShimNode);
    ok(copied === '-900,1000 -900,720', `8: a copy of the header, dragged away and listed first, doesn't pull the header after it (#6877: ${copied})`);

    // Moved down by the update to clear what grew over it, it is still Prism3's to move.
    const page = pageOf('↳ Select', [['select', 660, 0, 900, 900], ['rtl/select', 660, 760, 500, 200]]);
    const head = { type: 'INSTANCE', name: '_Section-header', x: 660, y: 480, width: 500, height: 200, data: { headerFor: 'rtl', headerAt: '660,480' } as Record<string, string>,
      getSharedPluginData(_ns: string, k: string) { return this.data[k] ?? ''; }, setSharedPluginData(_ns: string, k: string, v: string) { this.data[k] = v; } };
    (page.children as unknown[]).push(head);
    settleRtl(page);
    ok(head.y > 480 && head.data.headerAt === `660,${head.y}`, `8: a header moved down with its set is noted again (${head.y}, ${head.data.headerAt})`);
  }
}

console.log(`${failures === 0 ? '\npage-header: all assertions pass' : `\npage-header: ${failures} FAILED`} — ${executed} assertions executed`);
if (failures > 0) process.exit(1);
