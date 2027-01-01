/**
 * CLEAN UP AND A FORMER PAGE'S HEADER (#7103). It offers a page that holds only its own header, and deletes the header with it. One somebody rewrote
 * was offered as empty too, and removed.
 *
 *   npx tsx apps/plugin/test-former-header.ts
 *
 * The header here is one `ensurePageHeader` places, over a stand-in page. Names and words are typed.
 *
 * Mutations, in `src/page-header.ts`: `headerAsLeft` always true → `header/…`; the note not left → `header/as it was left`; `titlesOf` giving none → `older/as it was`;
 * `marksOn` not asked → `header/a note`; in `src/page-moves.ts`, `trulyEmpty` by `isOwnPageHeader` again → every `header/…`, and `#7103 pages/rewritten header` in `test-file-setup.ts`.
 */
import { ensurePageHeader, pageHeaderCopy } from './src/page-header';
import { emptyFormerPages, removeEmptyFormerPages } from './src/page-moves';
import { componentDefs } from '@prism3/engine/components';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;   // eslint-disable-line @typescript-eslint/no-explicit-any
const PAGE = '↳ Flush Icon Button', NOTE = 'headerWrote';

const data = (): Any => { const m = new Map<string, string>(); return { getSharedPluginData: (a: string, k: string) => m.get(`${a}/${k}`) ?? '', setSharedPluginData: (a: string, k: string, v: string) => { m.set(`${a}/${k}`, v); } }; };
const text = (name: string, characters: string): Any => ({ type: 'TEXT', name, characters, fontName: { family: 'Inter', style: 'Regular' } });
const texts = (title: string, desc: string): Any => { const l = [text('Title', title), text('Description', desc)]; return { children: l, findOne: (f: (n: Any) => boolean) => l.find(f) ?? null }; };
/** A file with the header set, and a former page whose header Prism3 placed while a set was there, and that has since gone. */
const world = async (): Promise<{ page: Any; header: Any }> => {
  const set: Any = { id: 'set', type: 'COMPONENT_SET', name: '_Section-header' };
  const main: Any = { id: 'main', type: 'COMPONENT', name: 'Size=Medium', width: 600, height: 120, parent: set, ...texts('Section header', 'Descriptive Text') };
  main.createInstance = () => ({ id: 'h', type: 'INSTANCE', name: '_Section-header', width: 600, height: 120, overrides: [], getMainComponentAsync: async () => main, ...texts('Section header', 'Descriptive Text'), ...data() });
  set.children = [main];
  const page: Any = { id: 'p', name: PAGE, children: [{ id: 's', type: 'COMPONENT_SET', name: 'flush-icon-button', x: 0, y: 400, width: 300, height: 200, ...data() }], appendChild(n: Any) { this.children.push(n); }, remove() { this.removed = true; } };
  const r = await ensurePageHeader({ root: { findAllWithCriteria: () => [set] }, loadFontAsync: async () => undefined } as Any, page, pageHeaderCopy('flush-icon-button', componentDefs)!);
  if (r.status !== 'placed' || r.written.length !== 2) throw new Error(`premise: the header is placed and written (${JSON.stringify(r)})`);
  page.children.shift();
  return { page, header: page.children[0] };
};
const say = (h: Any, name: string, s: string): void => { h.findOne((n: Any) => n.name === name).characters = s; };
const offered = (p: Any): boolean => emptyFormerPages([p]).length === 1;
/** An earlier Prism3's: nothing says what it wrote. */
const older = (h: Any): void => h.setSharedPluginData('prism3', NOTE, '');

{
  const { page } = await world();
  ok(offered(page) && removeEmptyFormerPages([page], null).removed.length === 1, 'header/as it was left: the page is offered, and goes when ticked');
}
const EDITS: [string, (h: Any) => void][] = [
  ['title', (h) => say(h, 'Title', 'Our old icon buttons')], ['description', (h) => say(h, 'Description', 'Ask the web team before you use these.')],
  ['a note', (h) => { h.annotations = [{ label: 'Keep' }]; h.overrides = [{ id: 'h', overriddenFields: ['annotations'] }]; }], ['detached', (h) => { h.type = 'FRAME'; }],
];
for (const [what, edit] of EDITS) {
  const { page, header } = await world();
  edit(header);
  const out = removeEmptyFormerPages([page], null);
  ok(!offered(page) && !out.removed.length && !page.removed, `header/${what} changed: the page isn't offered, and stays (${JSON.stringify(out)})`);
}
{
  const { page, header } = await world();
  const was = offered(page);
  say(header, 'Title', 'Typed since the check');
  ok(was && !removeEmptyFormerPages([page], null).removed.length, 'header/since the check: one rewritten after Clean up offered its page keeps it');
}
for (const title of ['Flush icon button', 'Flush Icon Button', 'Flush icon buttons', 'Section header']) {
  const { page, header } = await world();
  older(header); say(header, 'Title', title); say(header, 'Description', 'What an earlier version said of it.');
  ok(offered(page), `older/as it was, "${title}": a header from before the note is known by its title, whatever its description, and its page is offered, unticked`);
}
{
  const { page, header } = await world();
  older(header); say(header, 'Title', 'Our old icon buttons');
  ok(!offered(page), 'older/title changed: the page isn\'t offered');
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
