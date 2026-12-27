/**
 * PAGE CANVAS AND "Page 1" (#6692, #6686) — over a strict page host that behaves as Figma's does where it matters here:
 * a page's layers can't be read until it is loaded, the page a person is on can't be removed, nor the last page left.
 *
 *   npx tsx apps/plugin/test-page-canvas.ts
 *
 * Expected colors, names and lists are LITERALS, never read off `file-setup.ts`. The update's own check, confirm, hash,
 * version and verdict are in `test-update-apply.ts` (`canvas/…`), the panel's Set up file in `test-update-owner-run.ts`,
 * the agent's pasted scripts in `test-mcp-paste.ts` (`first page/…`).
 *
 * MUTATIONS, each failing by name: the canvas back to white → `canvas/new`; `isGivenWhite` answering any solid paint →
 * `canvas/by hand`; the own-name test dropped → `canvas/theirs`; the emptiness test dropped → `page 1/holds a layer`; the
 * guides test → `page 1/holds a guide`; the name test → `page 1/named`; the move off it → `page 1/open`; the last-page test
 * → `page 1/last`; the second read → `page 1/drawn on meanwhile`; the Cover test for a build → `build/set up`; the load →
 * `page 1/fresh`; the catch → `page 1/refused`; the mark not written on a new page → `canvas/white by hand, new file`; not
 * written by the update → `canvas/white by hand, older file`; not read → both; a refused page marked → `canvas/stopped`.
 */
import { pagesOnWhite, removeFirstPage, removeFirstPageOnBuild, resolveComponentPage, scaffoldSkeleton, setPageCanvas, type PageLike, type PagesApi } from './src/file-setup';

let failures = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failures++; console.error(`  ✗ ${label}`); } };

type Paint = { type: string; visible?: boolean; opacity?: number; blendMode?: string; color?: { r: number; g: number; b: number }; boundVariables?: object };
const solid = (r: number, g = r, b = r, more: Partial<Paint> = {}): Paint[] => [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r, g, b }, ...more }];
const hex = (p?: { backgrounds?: readonly unknown[] }): string => {
  const c = (p?.backgrounds?.[0] as Paint | undefined)?.color;
  return c ? '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase() : 'none';
};

type Page = PageLike & { layers: unknown[]; guides: unknown[]; loaded: boolean; readonly children: readonly unknown[]; loadAsync(): Promise<void>; remove(): void };
const FIGMA_GRAY = 245 / 255;
/** A file as Figma opens it: one page, "Page 1", not loaded, and the person on it. */
const file = (o: { firstName?: string; failAt?: number; stay?: boolean } = {}) => {
  const pages: Page[] = [];
  const calls = { made: 0, removed: [] as string[], went: [] as string[] };
  let current: Page;
  const mk = (name: string, divider = false): Page => {
    const data = new Map<string, string>();
    let bg: readonly unknown[] = divider ? [] : solid(FIGMA_GRAY);
    const p: Page = {
      name, isPageDivider: divider, layers: [], guides: [], loaded: false,
      getSharedPluginData: (ns, k) => data.get(`${ns}/${k}`) ?? '',
      setSharedPluginData(ns, k, v) { data.set(`${ns}/${k}`, v); },
      get backgrounds() { return bg; },
      set backgrounds(v) { if (divider) throw new Error('a divider has no canvas'); bg = v; },
      get children() { if (!p.loaded) throw new Error('the page is not loaded'); return p.layers; },
      async loadAsync() { p.loaded = true; },
      appendChild(c) { p.layers.push(c); },
      remove() {
        if (p === current) throw new Error('cannot remove the current page');
        if (pages.filter((x) => !x.isPageDivider).length === 1) throw new Error('cannot remove the last page');
        pages.splice(pages.indexOf(p), 1); calls.removed.push(p.name);
      },
    };
    return p;
  };
  const add = (name: string, divider = false): Page => {
    if (o.failAt !== undefined && calls.made === o.failAt) throw new Error('stopped');
    calls.made++;
    const p = mk(name, divider); p.loaded = true; pages.push(p); return p;
  };
  const first = mk(o.firstName ?? 'Page 1');
  pages.push(first); current = first;
  const api: PagesApi = {
    root: {
      get children() { return pages; },
      insertChild(i, c) { const at = pages.indexOf(c as Page); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, c as Page); },
      appendChild(c) { api.root.insertChild(pages.length, c); },
    },
    get currentPage() { return current; },
    createPage: () => add(`Page ${pages.length + 1}`), createPageDivider: () => add('---', true),
    async setCurrentPageAsync(p) { if (o.stay) throw new Error('refused'); current = p as Page; calls.went.push(p.name); },
    async loadAllPagesAsync() { /* the pages answer once loaded one at a time, as `removeFirstPage` asks */ },
  };
  return { api, pages, first, calls, o, add, at: (n: string) => pages.find((p) => p.name === n), names: () => pages.map((p) => p.name), on: () => current.name };
};
const SPINE = ['Cover', '---', 'Foundations', '↳ Primitive tokens', '↳ Semantic tokens', '↳ Grids & layouts', '---', 'Components', '---', 'Subcomponents', '---', 'Sandbox', '↳ File Components'];
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

console.log('Page 1: Set up file');
{
  const f = file();
  const r = await scaffoldSkeleton(f.api);
  ok(r.removedFirstPage && same(f.names(), SPINE), `page 1/fresh: Set up file on a new file leaves its own pages and no "Page 1" (${f.names().join(', ')})`);
  ok(f.on() === 'Cover' && same(f.calls.went, ['Cover']), `page 1/open: the person on it is moved to Cover first (${f.calls.went.join(', ') || 'not moved'})`);
  ok(f.pages.filter((p) => !p.isPageDivider).every((p) => hex(p) === '#F7F7F7') && f.pages.filter((p) => p.isPageDivider).every((p) => hex(p) === 'none'),
    `canvas/new: every page made is #F7F7F7, and a divider has none (${[...new Set(f.pages.map(hex))].join(', ')})`);
  const before = JSON.stringify(f.pages.map((p) => [p.name, p.backgrounds])), calls = JSON.stringify(f.calls);
  const again = await scaffoldSkeleton(f.api);
  ok(!again.created.length && !again.removedFirstPage && JSON.stringify(f.pages.map((p) => [p.name, p.backgrounds])) === before && JSON.stringify(f.calls) === calls,
    'second run: Set up file again makes, removes, moves and colors nothing');
}
{
  const f = file(); const elsewhere = f.add('Work');
  await f.api.setCurrentPageAsync(elsewhere); f.calls.went.length = 0;
  await scaffoldSkeleton(f.api);
  ok(!f.at('Page 1') && f.on() === 'Work' && !f.calls.went.length && !!f.at('Work'), `page 1/elsewhere: a person on another page stays there, and that empty page stays (on ${f.on()})`);
}
{
  const f = file(); f.first.layers.push({});
  await scaffoldSkeleton(f.api);
  ok(!!f.at('Page 1') && f.on() === 'Page 1' && !f.calls.went.length, 'page 1/holds a layer: it stays, and nobody is moved');
}
{
  const f = file(); f.first.guides.push({});
  await scaffoldSkeleton(f.api);
  ok(!!f.at('Page 1'), 'page 1/holds a guide: it stays');
}
for (const name of ['Ideas', 'page 1', 'Page 1 ', 'Page 2', 'Seite 1']) {
  const f = file({ firstName: name });
  await scaffoldSkeleton(f.api);
  ok(!!f.at(name) && !f.calls.removed.length, `page 1/named: an empty page called ${JSON.stringify(name)} stays`);
}
{
  const f = file();
  const n = await removeFirstPage(f.api, { name: 'not in the file', appendChild() {} });
  f.api.root.appendChild(f.api.createPageDivider());
  const m = await removeFirstPage(f.api, { name: 'not in the file', appendChild() {} });
  ok(n === 0 && m === 0 && !!f.at('Page 1') && !f.calls.went.length, `page 1/last: the only page stays, a divider beside it or not, and nobody is moved off it (${f.calls.went.join(', ') || 'not moved'})`);
}
{
  const f = file({ stay: true });
  const r = await scaffoldSkeleton(f.api).catch(() => null);
  ok(!!r && !r.removedFirstPage && !!f.at('Page 1') && r.created.length === 9, `page 1/refused: when Figma won't move the person, it stays and the setup finishes (${r ? `${r.created.length} pages made` : 'the setup failed'})`);
}
{
  const f = file(); const go = f.api.setCurrentPageAsync;
  f.api.setCurrentPageAsync = async (p) => { await go(p); f.first.layers.push({}); };
  await scaffoldSkeleton(f.api);
  ok(!!f.at('Page 1'), 'page 1/drawn on meanwhile: something placed on it while the person is moved keeps it');
}

console.log('Page 1: a run stopped part-way');
{
  // Stopped at every page the setup makes, then run again: Page 1 is never gone before the pages are there.
  const bad: string[] = [];
  for (let at = 0; at < SPINE.length; at++) {
    const f = file({ failAt: at });
    let threw = false;
    try { await scaffoldSkeleton(f.api); } catch { threw = true; }
    if (!threw || !f.at('Page 1') || f.on() !== 'Page 1') bad.push(`stop ${at}: Page 1 gone or left`);
    delete f.o.failAt;
    await scaffoldSkeleton(f.api);
    if (f.at('Page 1') || f.on() !== 'Cover' || !SPINE.every((n) => f.at(n)) || f.pages.some((p) => !p.isPageDivider && hex(p) !== '#F7F7F7')) bad.push(`rerun ${at}: ${f.names().join(', ')}`);
  }
  ok(!bad.length, `stopped/setup: stopped at each of ${SPINE.length} pages, Page 1 stays, and the next run finishes and removes it (${bad[0] ?? 'all'})`);
}

console.log('Page 1: a component build before Set up file');
{
  const f = file();
  const page = (await resolveComponentPage(f.api, 'badge'))!;
  await f.api.setCurrentPageAsync(page);
  const n = await removeFirstPageOnBuild(f.api, page);
  ok(n === 1 && !f.at('Page 1') && f.on() === '↳ Badge' && hex(f.at('↳ Badge')) === '#F7F7F7', `build/first: a first build removes it and leaves the person on the set's page (${f.names().join(', ')})`);
  await scaffoldSkeleton(f.api);
  f.add('Page 1');
  ok(await removeFirstPageOnBuild(f.api, page) === 0 && !!f.at('Page 1'), 'build/set up: a build in a file that is set up removes no page');
}

console.log('Page canvas: the pages still on the earlier white');
{
  const f = file({ firstName: 'Notes' });
  await scaffoldSkeleton(f.api);
  await resolveComponentPage(f.api, 'badge');
  f.add('↳ Code Cell');
  const paint = (n: string, bg: Paint[]) => { f.at(n)!.backgrounds = bg; };
  // As an earlier version left it: white, and no mark.
  for (const p of f.pages) if (!p.isPageDivider) { p.backgrounds = solid(1); p.setSharedPluginData!('prism3', 'pageCanvas', ''); }
  // By hand: the owner's two at #F7F7F7, then every way a page can be other than the white Prism3 gave it.
  paint('Cover', solid(247 / 255)); paint('↳ Primitive tokens', solid(247 / 255));
  paint('Foundations', solid(0)); paint('↳ Semantic tokens', solid(1, 1, 254 / 255)); paint('↳ Grids & layouts', solid(1, 1, 1, { opacity: 0.5 }));
  paint('Components', solid(1, 1, 1, { visible: false })); paint('Subcomponents', solid(1, 1, 1, { boundVariables: { color: { id: 'V' } } }));
  const was = new Map(f.pages.map((p) => [p, JSON.stringify(p.backgrounds)]));
  const due = ['Sandbox', '↳ File Components', '↳ Badge', '↳ Code Cell'];
  const listed = pagesOnWhite(f.pages);
  ok(same([...listed].sort(), [...due].sort()), `canvas/listed: the pages Prism3 made, still exactly white, an earlier version's among them (${listed.join(', ')})`);
  // One refuses, as a page Figma won't write to does.
  const badge = f.at('↳ Badge')!, own = Object.getOwnPropertyDescriptor(badge, 'backgrounds')!;
  Object.defineProperty(badge, 'backgrounds', { ...own, set() { throw new Error('refused'); } });
  const one = setPageCanvas(f.pages, listed);
  ok(same(one.refused, ['↳ Badge']) && one.set.length === 3 && same(pagesOnWhite(f.pages), ['↳ Badge']), `canvas/stopped: a page Figma refuses is named, the others are set, and it alone is still due (${JSON.stringify(one)})`);
  Object.defineProperty(badge, 'backgrounds', own);
  setPageCanvas(f.pages, ['↳ Badge']);
  ok(due.every((n) => hex(f.at(n)) === '#F7F7F7'), `canvas/set: each is #F7F7F7 (${due.map((n) => hex(f.at(n))).join(', ')})`);
  const kept = f.pages.filter((p) => !due.includes(p.name));
  ok(kept.filter((p) => p.name !== 'Notes').every((p) => JSON.stringify(p.backgrounds) === was.get(p)), `canvas/by hand: a page with any other canvas keeps it exactly (${kept.filter((p) => JSON.stringify(p.backgrounds) !== was.get(p)).map((p) => p.name).join(', ') || 'none changed'})`);
  ok(hex(f.at('Notes')) === '#FFFFFF', `canvas/theirs: a white page Prism3 didn't make stays white (${hex(f.at('Notes'))})`);
  const end = JSON.stringify(f.pages.map((p) => p.backgrounds));
  ok(!pagesOnWhite(f.pages).length && same(setPageCanvas(f.pages, []), { set: [], refused: [] }) && JSON.stringify(f.pages.map((p) => p.backgrounds)) === end, 'second run: nothing is due and nothing is written');
  // White given after the update is a person's, on a page it set and on one it left in another color.
  paint('Sandbox', solid(1)); paint('Foundations', solid(1));
  const due2 = pagesOnWhite(f.pages); setPageCanvas(f.pages, due2);
  ok(!due2.length && hex(f.at('Sandbox')) === '#FFFFFF' && hex(f.at('Foundations')) === '#FFFFFF',
    `canvas/white by hand, older file: once updated, a page set to white isn't listed and stays white (${due2.join(', ') || 'none listed'}; ${hex(f.at('Sandbox'))}, ${hex(f.at('Foundations'))})`);
}
{
  const f = file();
  await scaffoldSkeleton(f.api); await resolveComponentPage(f.api, 'badge');
  for (const n of ['Cover', '↳ Badge']) f.at(n)!.backgrounds = solid(1);
  const seen: string[] = [];
  for (let run = 0; run < 2; run++) { const l = pagesOnWhite(f.pages); seen.push(...l); setPageCanvas(f.pages, l); }
  await scaffoldSkeleton(f.api);
  ok(!seen.length && hex(f.at('Cover')) === '#FFFFFF' && hex(f.at('↳ Badge')) === '#FFFFFF',
    `canvas/white by hand, new file: a page made #F7F7F7 and set to white stays white through two updates and a setup (${seen.join(', ') || 'none listed'}; ${hex(f.at('Cover'))}, ${hex(f.at('↳ Badge'))})`);
}
{
  // Set to white by someone between the update's check and its write: not listed, so not recolored.
  const f = file();
  await scaffoldSkeleton(f.api);
  f.at('Cover')!.setSharedPluginData!('prism3', 'pageCanvas', ''); f.at('Cover')!.backgrounds = solid(1);
  const r = setPageCanvas(f.pages, []);
  ok(!r.set.length && hex(f.at('Cover')) === '#FFFFFF', `canvas/not listed: a white page the check didn't list is never recolored (${hex(f.at('Cover'))})`);
}

console.log(`${failures ? `\npage-canvas: ${failures} FAILED` : '\npage-canvas: all assertions pass'} — ${executed} assertions executed`);
if (failures) process.exit(1);
