/**
 * The studio serves `docs/public/` at `/docs` (#2637, owner Q300 A).
 *
 *   npx tsx apps/studio/test-docs-route.ts
 *
 * WHAT THIS RUNS. The dev server's own `/docs` handler (`serveDocs` from `docs-route.mjs`, the function
 * `build.mjs --dev` calls before passing a request on) behind a real `node:http` server on an ephemeral port,
 * fetched over HTTP. The deployed copy is checked by `test-prod-bundle.ts`, which runs the real `build-site.mjs`.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is the route. The oracle is the two URLs an agent
 * is pointed at, typed here as literals, and the bytes of the files on disk, read here with `readFileSync`: the
 * route's own file list (`docsFiles`, `REQUIRED_DOCS`) is never used to decide what to ask for.
 *
 * Mutations this fails by name: `DOCS_ROUTE` changed to `/doc/` → `GET /docs/llms.txt answers 200`; `DOCS_DIR`
 * pointed at another directory → the same two lines; the traversal guard removed from `docsPath` →
 * `GET /docs/%2e%2e/%2e%2e/package.json is refused`; the redirect dropped from `serveDocs` →
 * `GET /docs/reference redirects 301 to /docs/reference/`.
 *
 * GUIDE PAGES (#3176, Q3176.3 A). `guides/<name>.html` is drawn from `guides/<name>.md` (`docs-markdown.mjs`). The
 * oracle is the `.md` files on disk, listed and parsed here with this file's own patterns, never the renderer's:
 *   · every guide renders: 200, HTML, its `<h1>` is the `.md`'s `#` line, and its text has no markdown left in it;
 *   · every link on every guide page resolves over HTTP, and a `#fragment` names an id on the page it points at;
 *   · the guide list in each page's nav is `index.md`'s numbered list, in its order;
 *   · each `>` line is a labeled plugin message;
 *   · no file the site build writes under `/docs` holds a stand-in for a picture (#5983), read off the built files;
 *   · the site build (`build-site.mjs`, run here as a child process) writes the same bytes the dev server answers,
 *     and neither serves the `_page.html` template.
 * THE SHELL (#5983). Every page but the ecosystem map wears `_page.html`. Its oracle is `docs/public` on disk: the home
 * page's content, the guide order, and the rail's other links, typed here. Mutations this fails by name: `aria-current`
 * not set → `<page>'s rail marks where it is`; the skip link moved below the rail → `<page> opens with the skip link`; the
 * 404 written with relative links → `every link in the built docs resolves`.
 * Mutations this fails by name: the table branch removed from `renderMarkdown` → `guides/<name>.html has no markdown
 * left in its text` for every guide with a table; `.md` links no longer rewritten → `every link on guides/<name>.html
 * resolves`; the nav reversed → `nav lists the guides in index.md's order`; the site build writing its own render →
 * `public/docs/guides/<name>.html is what GET … answers, byte for byte`. Also read off the `.md` and `index.md`:
 * single-`*` italics left as stars → `converts every *italic* span`; numbered lists drawn as `<ul>` → `draws its N
 * numbered step(s) in an <ol>`; the fenced-code branch removed → `guides/<name>.html draws its N code block(s) as
 * written`; "On this page" not drawn → `draws "On this page" from its N ## heading(s)`;
 * Previous and Next swapped → `Previous and Next follow index.md's order`; the bold pass closing inside `***` →
 * `article tags nest well formed` (build-components).
 *
 * A frame put back in the page template, or a `[Screenshot placeholder: …]` line in a guide → `no built page holds an empty
 * picture frame`, naming the file.
 *
 * RELEASE NOTES AND REPORTS (#5983) are drawn by the same renderer. The oracle is each folder's `.md` files and its `index.md`
 * table, read here. THE BUILT SITE'S LINKS (#5983) are read off the files `build-site.mjs` wrote, never from the route: every
 * link in every page kind (landing, guide, release note, report, ecosystem map, and the markdown and text agents fetch) must
 * land on a built file, on a heading that exists, or, for a link into this repository or this site by full address, on a
 * file in the tree. A link from a page to anything but a page must say so in its own words. Mutations these fail by name:
 * the landing card pointed back at `releases/index.md` → `no page links markdown, JSON or text without saying so`;
 * `releases` dropped from `SECTIONS` → `GET /docs/releases/<version>.html answers 200 text/html`; the `-1` suffix dropped →
 * `releases/<version>.html repeats no id and leaves no slot unfilled`; the `<details>` branch removed → `releases/<version>.html has no
 * markdown left in its text`; a link to a page that isn't there → `every link in the built docs resolves`. `*` taken back out of the list pattern → `the
 * leftover-markdown pattern finds an undrawn`.
 *
 * AGENT ENTRY POINTS (#5171). `/llms.txt` and `/llms-full.txt` are drawn from `docs/public/llms.txt` and the pages it
 * links. The oracle is those files, read here: every relative link in `docs/public/llms.txt` is looked for under `/docs/`
 * and fetched, and every page's text, comments out and link targets off, must be in the full file whole. Mutations this
 * fails by name: the root copy written with its links as they are → `every link in /llms.txt resolves`; the pages cut to
 * their first → `/llms-full.txt holds guides/<name>.md whole`; the build not writing it → `the site build writes
 * public/llms.txt, byte for byte what the dev server answers`.
 */
import { createServer, request } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from '@prism3/engine/components';
import { serveDocs } from './docs-route.mjs';
import { partsOf, renderMarkdown } from './docs-markdown.mjs';
import { AGENT_PROTOCOL_VERSION, parseCommand } from '../plugin/src/agent-protocol';
import { comparePageNames } from '../plugin/src/file-setup';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

const server = createServer((req, res) => {
  // A throw here would end the dev server. It is answered 599 instead, so the case that caused it fails by its own name.
  try { if (!serveDocs(req, res)) { res.writeHead(418); res.end('not a docs path'); } }
  catch (e) { res.writeHead(599, { 'content-type': `threw ${(e as Error).name}` }); res.end(); }
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
const { port } = server.address() as { port: number };
/** A raw GET: `fetch` would normalize `%2e%2e` away before sending, and the traversal case needs it sent as typed. */
// A fresh connection per request (`agent: false`), never a pooled keep-alive socket. The site build below is a
// `spawnSync`, which blocks this process's event loop, server included; when it outlasts the server's keep-alive
// timeout (5 s, as on a loaded machine), the server closes the idle socket the moment the loop runs again, while the
// next GET is being written on it, and that GET dies with ECONNRESET.
const get = (path: string) => new Promise<{ status: number; type: string; body: Buffer }>((done, fail) => {
  const req = request({ host: '127.0.0.1', port, path, method: 'GET', agent: false }, (r) => {
    const chunks: Buffer[] = [];
    r.on('data', (c: Buffer) => chunks.push(c));
    r.on('end', () => done({ status: r.statusCode ?? 0, type: String(r.headers['content-type'] ?? ''), body: Buffer.concat(chunks) }));
  });
  req.on('error', fail);
  req.end();
});

try {
  const cases: Array<[string, string, string]> = [
    ['/docs/llms.txt', 'docs/public/llms.txt', 'text/plain'],
    ['/docs/reference/commands.json', 'docs/public/reference/commands.json', 'application/json'],
    // The landing page's Guides entry (#2662).
    ['/docs/guides/index.md', 'docs/public/guides/index.md', 'text/markdown'],
  ];
  for (const [url, file, type] of cases) {
    const r = await get(url);
    ok(r.status === 200, `GET ${url} answers 200`, `got ${r.status}`);
    ok(r.type.startsWith(type), `GET ${url} is ${type}`, `got ${r.type}`);
    ok(r.body.equals(readFileSync(join(REPO, file))), `GET ${url} is ${file}, byte for byte`);
  }
  const json = await get('/docs/reference/commands.json');
  let parsed: { mcp?: unknown[]; agentLink?: { commands?: unknown[] } } = {};
  try { parsed = JSON.parse(json.body.toString('utf8')); } catch { /* reported below */ }
  ok(Array.isArray(parsed.mcp) && Array.isArray(parsed.agentLink?.commands), 'commands.json parses and carries mcp and agentLink.commands');

  // A directory asked for without its trailing slash moves to the slash path, so a page in it resolves its
  // relative URLs inside the directory. `docs/public/reference/` is a directory on disk today; `/docs` is the root.
  for (const [path, to] of [['/docs/reference', '/docs/reference/'], ['/docs/reference?x=1', '/docs/reference/?x=1'], ['/docs', '/docs/']]) {
    const r = await new Promise<{ status: number; location: string }>((done, fail) => {
      const q = request({ host: '127.0.0.1', port, path, method: 'GET' }, (res) => { res.resume(); res.on('end', () => done({ status: res.statusCode ?? 0, location: String(res.headers.location ?? '') })); });
      q.on('error', fail);
      q.end();
    });
    ok(r.status === 301 && r.location === to, `GET ${path} redirects 301 to ${to}`, `got ${r.status} ${r.location}`);
  }
  const file = await get('/docs/llms.txt');
  ok(file.status === 200, 'a file is not redirected: GET /docs/llms.txt still answers 200', `got ${file.status}`);

  const miss = await get('/docs/no-such-file.txt');
  ok(miss.status === 404, 'GET /docs/no-such-file.txt answers 404', `got ${miss.status}`);
  // An address that can't be decoded, or that decodes to one no file can have, is answered 400, and the server still
  // answers the next one. Mutation: the `readable` check dropped from `serveDocs` → `GET /docs/%zz answers 400`.
  for (const path of ['/docs/%zz', '/docs/%', '/docs/guides/%E0%A4%A.html', '/docs/%ff', '/docs/%00', '/docs/a%00.html', '/docs/%zz?q=1']) {
    const r = await get(path).catch((e: Error) => ({ status: 0, type: e.message }));
    ok(r.status === 400, `GET ${path} answers 400`, `got ${r.status} ${r.type}`);
  }
  for (const path of ['/docs/guides/no-such-guide.html', '/docs/no/such/file', '/docs/?q=%zz']) {
    const r = await get(path).catch((e: Error) => ({ status: 0, type: e.message }));
    ok(r.status === (path.includes('?') ? 200 : 404), `GET ${path} answers ${path.includes('?') ? 200 : 404}`, `got ${r.status} ${r.type}`);
  }
  ok((await get('/docs/llms.txt')).status === 200, 'and the server still answers /docs/llms.txt after them');

  for (const path of ['/docs/%2e%2e/%2e%2e/package.json', '/docs/../../package.json']) {
    const escape = await get(path);
    ok(escape.status === 404, `GET ${path} is refused`, `got ${escape.status}`);
  }
  // ── A star that is a star (#6609) ─────────────────────────────────────────────────────────────────
  // Written out by hand, so no page has to hold the case: a name that ends or starts in `*`, and the marks that look like it.
  // Mutations: the italic rule's `.` taken out of the signs it won't open after → `a * inside a name stays a *`; the signs it
  // won't open before taken out → `a * that starts a name stays a *` and `a * in brackets stays a *`; both, as #6609 had it →
  // `a * that ends a name stays a *`.
  for (const [what, md, html] of [
    ['a * that ends a name stays a *', 'Both read control.size.*, which moves; icon.size.* would not', 'Both read control.size.*, which moves; icon.size.* would not'],
    ['a * inside a name stays a *', 'Reads size.*/width, and icon.size.*/width too', 'Reads size.*/width, and icon.size.*/width too'],
    ['a * that starts a name stays a *', 'Peers are *.Row and *.Item.', 'Peers are *.Row and *.Item.'],
    ['a * after a letter stays a *', 'its CIE L* (the targets: L* 97.5)', 'its CIE L* (the targets: L* 97.5)'],
    ['a * in brackets stays a *', 'the marker (*), then the marker (*)', 'the marker (*), then the marker (*)'],
    ['*italic* is still italic', '*Name* runs (*once*), so **Build *Name***, *a line.*', '<em>Name</em> runs (<em>once</em>), so <strong>Build <em>Name</em></strong>, <em>a line.</em>'],
  ]) {
    const { lede } = renderMarkdown(md, partsOf(join(REPO, 'docs/public')));
    ok(lede === html, what, `drew "${lede}"`);
  }

  // ── Guide pages (#3176) ──────────────────────────────────────────────────────────────────────────
  const GUIDES = join(REPO, 'docs/public/guides');
  const names = readdirSync(GUIDES).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => f.slice(0, -3)).sort();
  ok(names.length >= 10, `docs/public/guides holds ${names.length} guides (floor 10)`);
  const order = [...readFileSync(join(GUIDES, 'index.md'), 'utf8').matchAll(/^\d+\. \[[^\]]+\]\(([\w-]+)\.md\)/gm)].map((m) => `${m[1]}.html`);
  // Every guide on disk but the index itself and the feature reference, which the index links below its list.
  const unlisted = names.filter((n) => !['index', 'features'].includes(n) && !order.includes(`${n}.html`));
  ok(order.length >= 8 && unlisted.length === 0, `index.md's numbered list holds every guide (${order.length}, floor 8)`, `not listed: ${unlisted.join(', ')}`);
  const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<(\/?)(p|li|h\d|td|th|tr|figcaption|blockquote|div)\b[^>]*>/g, '\n').replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const MARKDOWN = /\*\*|`|\]\(|^\s*#{1,6} |\|\s*:?-{3}|^\s*\|.*\|\s*$|^\s*> |\*\[|^\s*[-*] |<!--/m;
  // The renderer draws `- ` lists only, so either mark left at the start of a line is a list it didn't draw.
  ok(['text\n- an item', 'text\n* an item'].every((s) => MARKDOWN.test(s)), 'the leftover-markdown pattern finds an undrawn `-` list and an undrawn `*` list');
  const pages = new Map<string, string>();
  /** The path line above a page, as read. */
  const pathOf = (html: string): string => text(/<nav class="path"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  /** What a page says, without its two lists of its own sections. */
  const articleOf = (html: string): string => (/<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '').replace(/<nav class="tabs"[\s\S]*?<\/nav>|<details class="on-page">[\s\S]*?<\/details>/g, '');
  for (const n of names) {
    const r = await get(`/docs/guides/${n}.html`);
    pages.set(n, r.body.toString('utf8'));
    ok(r.status === 200 && r.type.startsWith('text/html'), `GET /docs/guides/${n}.html answers 200 text/html`, `got ${r.status} ${r.type}`);
    const source = readFileSync(join(GUIDES, `${n}.md`), 'utf8');
    // A code block is compared whole, then set aside: what is inside one is not markdown.
    const FENCE = /^```\w*\n([\s\S]*?)\n```$/gm;
    const fences = [...source.matchAll(FENCE)].map((m) => m[1]);
    const md = source.replace(FENCE, '');
    const drawn = r.body.toString('utf8');
    const blocks = [...drawn.matchAll(/<pre tabindex="0"><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => text(m[1]));
    ok(JSON.stringify(blocks) === JSON.stringify(fences), `guides/${n}.html draws its ${fences.length} code block(s) as written`, `got ${blocks.length}`);
    const html = drawn.replace(/<pre[\s\S]*?<\/pre>/g, '');
    const h1 = /^# (.+)$/m.exec(md)?.[1].replace(/[`*]/g, '') ?? '';
    const got = /<h1>([\s\S]*?)<\/h1>/.exec(html)?.[1].replace(/<[^>]+>/g, '') ?? '';
    ok(h1.length > 0 && got === h1, `guides/${n}.html's heading is the .md's "# ${h1}"`, `got "${got}"`);
    const left = MARKDOWN.exec(text(html));
    ok(!left && !html.includes('<!--'), `guides/${n}.html has no markdown left in its text`, left ? `found "${left[0].trim()}" in …${text(html).slice(Math.max(0, (left.index ?? 0) - 60), (left.index ?? 0) + 60).replace(/\s+/g, ' ')}…` : 'an HTML comment reached the page');
    ok(pathOf(html) === (n === 'index' ? 'Prism3 docs / Guides' : `Prism3 docs / Guides / ${h1}`), `guides/${n}.html's path line names the page`, `got "${pathOf(html)}"`);
    const items = (md.replace(/<!--[\s\S]*?-->/g, '').match(/^(?:-|\d+\.) /gm) ?? []).length;
    const lis = (articleOf(html).match(/<li>/g) ?? []).length;
    ok(lis === items, `guides/${n}.html draws its ${items} list item(s) as list items`, `got ${lis} <li>`);
    const quotes = (md.match(/^> /gm) ?? []).length;
    const msgs = (html.match(/<figcaption>Plugin message<\/figcaption><blockquote>/g) ?? []).length;
    ok(msgs === quotes, `guides/${n}.html labels its ${quotes} quoted line(s) as plugin messages`, `got ${msgs}`);
    const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
    const prose = text(main.replace(/<code>[\s\S]*?<\/code>/g, ''));
    const star = /\*/.exec(prose);
    ok(!star, `guides/${n}.html converts every *italic* span: no * left in its text`, star ? `found "*" in …${prose.slice(Math.max(0, (star.index ?? 0) - 60), (star.index ?? 0) + 60).replace(/\s+/g, ' ')}…` : '');
    const stack: string[] = [];
    const misnested: string[] = [];
    for (const [, close, tag] of main.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/g)) {
      if (/^(br|hr|img|meta|link|input|wbr)$/.test(tag)) continue;
      if (!close) { stack.push(tag); continue; }
      const top = stack.pop();
      if (top !== tag) { misnested.push(`</${tag}> closes <${top}>`); break; }
    }
    if (!misnested.length && stack.length) misnested.push(`<${stack.join('>, <')}> never closed`);
    ok(misnested.length === 0, `guides/${n}.html's article tags nest well formed`, misnested.join('; '));
    const bare = md.replace(/<!--[\s\S]*?-->/g, '');
    const spans = (bare.match(/`[^`\n]+`/g) ?? []).length;
    const codes = (main.match(/<code>/g) ?? []).length;
    ok(codes === spans, `guides/${n}.html draws its ${spans} inline code span(s) as <code>`, `got ${codes} <code>${main.includes('&lt;code&gt;') ? ', and <code> escaped as text' : ''}`);
    const steps = (bare.match(/^\d+\. /gm) ?? []).length;
    const olItems = [...main.matchAll(/<ol(?: start="\d+")?>([\s\S]*?)<\/ol>/g)].reduce((t, m) => t + (m[1].match(/<li>/g) ?? []).length, 0);
    ok(olItems === steps, `guides/${n}.html draws its ${steps} numbered step(s) in an <ol>`, `got ${olItems} <li> in <ol>`);
    const numbered = [...bare.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
    const counted = [...main.matchAll(/<ol(?: start="(\d+)")?>([\s\S]*?)<\/ol>/g)].flatMap((m) => (m[2].match(/<li>/g) ?? []).map((_, i) => Number(m[1] ?? 1) + i));
    ok(JSON.stringify(counted) === JSON.stringify(numbered), `guides/${n}.html numbers its steps as written`, `got ${counted.join(' ')}, expected ${numbered.join(' ')}`);
    const h2s = [...bare.matchAll(/^## (.+)$/gm)].map((m) => m[1].replace(/[`*]/g, '').trim());
    const listOf = (re: RegExp): string[] => [...(re.exec(html)?.[0] ?? '').matchAll(/<a href="#[^"]+">([\s\S]*?)<\/a>/g)].map((m) => text(m[1]).trim());
    const tabs = listOf(/<nav class="tabs" aria-label="On this page">[\s\S]*?<\/nav>/), folded = listOf(/<details class="on-page"><summary>On this page<\/summary>[\s\S]*?<\/details>/);
    const wantToc = h2s.length > 1 ? h2s : [];
    ok(JSON.stringify(tabs) === JSON.stringify(wantToc) && JSON.stringify(folded) === JSON.stringify(wantToc), `guides/${n}.html draws "On this page" from its ${h2s.length} ## heading(s), as a row and as the phone's list`, `got ${JSON.stringify(tabs)} and ${JSON.stringify(folded)}`);
    const at = order.indexOf(`${n}.html`);
    const pager = /<nav class="pager"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';
    const prevHref = /<a class="prev" href="([^"]+)"><small>Previous<\/small>/.exec(pager)?.[1] ?? null;
    const nextHref = /<a class="next" href="([^"]+)"><small>Next<\/small>/.exec(pager)?.[1] ?? null;
    const wantPrev = at > 0 ? order[at - 1] : null, wantNext = at >= 0 && at < order.length - 1 ? order[at + 1] : null;
    ok(prevHref === wantPrev && nextHref === wantNext, `guides/${n}.html's Previous and Next follow index.md's order`, `got Previous ${prevHref}, Next ${nextHref}; expected ${wantPrev}, ${wantNext}`);
  }
  for (const n of names) {
    const html = pages.get(n) ?? '';
    const broken: string[] = [];
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^[a-z]+:/.test(href)) continue;
      const url = new URL(href.replace(/&amp;/g, '&'), `http://docs.test/docs/guides/${n}.html`);
      let target = url.pathname === `/docs/guides/${n}.html` ? html : null;
      if (target === null) {
        const r = await get(url.pathname);
        if (r.status !== 200) { broken.push(`${href} → ${r.status}`); continue; }
        target = r.body.toString('utf8');
      }
      if (url.hash && !target.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) broken.push(`${href} → no id "${url.hash.slice(1)}"`);
    }
    ok(broken.length === 0, `every link on guides/${n}.html resolves`, broken.join('; '));
  }
  // ── Release notes and reports (#5983) ────────────────────────────────────────────────────────────
  const drawnNames = names.map((n) => `guides/${n}`);
  for (const [section, crumbName, floor] of [['releases', 'Release notes', 8], ['reports', 'Reports', 7]] as const) {
    const DIR = join(REPO, 'docs/public', section);
    const found = readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();
    ok(found.length >= floor, `docs/public/${section} holds ${found.length} pages (floor ${floor})`);
    const listed = [...readFileSync(join(DIR, 'index.md'), 'utf8').matchAll(/^\| \[[^\]]+\]\(([\w.-]+)\.md\)/gm)].map((m) => `${m[1]}.html`);
    ok(listed.length === found.length - 1, `${section}/index.md's table lists every page beside it`, `lists ${listed.length} of ${found.length - 1}`);
    const folder = await get(`/docs/${section}/`);
    ok(folder.status === 200 && folder.body.equals((await get(`/docs/${section}/index.html`)).body), `GET /docs/${section}/ answers its index page`, `got ${folder.status}`);
    for (const n of found) {
      const at = `${section}/${n}`;
      drawnNames.push(at);
      const r = await get(`/docs/${at}.html`);
      const html = r.body.toString('utf8');
      ok(r.status === 200 && r.type.startsWith('text/html'), `GET /docs/${at}.html answers 200 text/html`, `got ${r.status} ${r.type}`);
      const source = await get(`/docs/${at}.md`);
      const md = readFileSync(join(DIR, `${n}.md`), 'utf8');
      ok(source.status === 200 && source.body.toString('utf8') === md, `GET /docs/${at}.md still answers the markdown`);
      const h1 = /^# (.+)$/m.exec(md)?.[1].replace(/[`*]/g, '') ?? '';
      const got = text(/<h1>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '');
      ok(h1.length > 0 && got === h1, `${at}.html's heading is the .md's "# ${h1}"`, `got "${got}"`);
      const main = articleOf(html);
      // A mark left over is a pair, so its first star is there: at the start of a word, with no letter before it. A star
      // that ends a name (`icon.size.*`, `CIE L*`), starts one (`*.Row`) or stands alone in brackets is the writer's own.
      const prose = text(main.replace(/<code>[\s\S]*?<\/code>/g, ''));
      const left = MARKDOWN.exec(prose) ?? /(?<![\w.*])\*(?![\s.,;:)*])|<\/?(?:details|summary)>|\{\{/.exec(prose);
      ok(main.length > 0 && !left, `${at}.html has no markdown left in its text`, left ? `found "${left[0].trim()}" in …${prose.slice(Math.max(0, left.index - 60), left.index + 60).replace(/\s+/g, ' ')}…` : 'no <main>');
      ok(pathOf(html) === (n === 'index' ? `Prism3 docs / ${crumbName}` : `Prism3 docs / ${crumbName} / ${h1}`), `${at}.html's path line names the page`, `got "${pathOf(html)}"`);
      const turns = ['index.html', ...listed], i = turns.indexOf(`${n}.html`);
      const pager = ['prev', 'next'].map((w) => new RegExp(`<a class="${w}" href="([^"]+)">`).exec(html)?.[1] ?? null);
      ok(JSON.stringify(pager) === JSON.stringify([turns[i - 1] ?? null, turns[i + 1] ?? null]), `${at}.html's Previous and Next follow ${section}/index.md's table`, `got ${pager.join(', ')}`);
      const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;
      const want = { items: count(/^(?:-|\d+\.) /gm, md), rows: count(/^\|/gm, md) - count(/^\|[\s|:-]+\|$/gm, md), folds: count(/^<details>$/gm, md), headings: count(/^#{2,3} /gm, md) };
      // What a release page adds to its markdown, held by the release arm below: a facts row, and a label over how to read it,
      // which the index repeats under a label of its own, before one that points at Unreleased.
      const added = section !== 'releases' ? { items: 0, headings: 0 } : n === 'index' ? { items: 3, headings: 3 } : { items: 5, headings: 1 };
      want.items += added.items;
      want.headings += added.headings;
      const drew = { items: count(/<li>/g, main), rows: count(/<tr>/g, main), folds: count(/<details><\/details>|<details>/g, main), headings: count(/<h[23] id=/g, main) };
      ok(JSON.stringify(drew) === JSON.stringify(want), `${at}.html draws every list item, table row, fold and heading`, `drew ${JSON.stringify(drew)}, the .md has ${JSON.stringify(want)}`);
    }
  }

  // Each release page, against the record its fold wrote: the date, the version before and the three counts, and every item's
  // sentence under the class it is. Sets that share an author's sentence share a line, `a, b: sentence` (`summaryLines` in
  // `release-notes.ts`), so there the item is looked for as a set the line names and the sentence it ends in. Mutations: a set
  // left off a shared line → `says each of its N changes under its own class`; two counts swapped in `_page.html` → `states its own date, version before and
  // counts`; `sections` cut to the first → `says each of its N changes under its own class`; the lede taken from the date line →
  // `opens with where its notes come from`.
  const records = readdirSync(join(REPO, 'docs/public/releases')).filter((f) => /^\d+\.\d+\.\d+\.json$/.test(f));
  ok(records.length >= 7, `docs/public/releases holds ${records.length} release records (floor 7)`);
  const flat = (html: string): string => text(html).replace(/\s+/g, ' ').trim();
  for (const f of records) {
    const r = JSON.parse(readFileSync(join(REPO, 'docs/public/releases', f), 'utf8')) as { version: string; from: string; date: string; items: { class: string; kind: string; component?: string; text: string }[] };
    const html = (await get(`/docs/releases/${r.version}.html`)).body.toString('utf8');
    const n = (c: string): number => r.items.filter((i) => i.class === c).length;
    const facts = flat(/<ul class="facts">[\s\S]*?<\/ul>/.exec(html)?.[0] ?? '');
    ok(facts === `Date ${r.date} From ${r.from} Breaking ${n('breaking')} New ${n('new')} Fixes ${n('fix')}`, `releases/${r.version}.html states its own date, version before and counts`, `got "${facts}"`);
    ok(flat(/<p class="lede">[\s\S]*?<\/p>/.exec(html)?.[0] ?? '').startsWith(`These notes are generated from the engine's own records at ${r.from} and at ${r.version}`), `releases/${r.version}.html opens with where its notes come from`);
    const section = (id: string): string => new RegExp(`<section class="sec" aria-labelledby="${id}">[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';
    const under = (id: string): string => flat(section(id));
    const fixes = [...section('fixes').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => flat(m[1]));
    const at: Record<string, string> = { breaking: under('breaking-changes'), new: under('new'), fix: under('fixes') };
    const said = (i: (typeof r.items)[number]): boolean => {
      const words = i.text.replace(/`/g, '').replace(/\s+/g, ' ').trim();
      if (i.kind !== 'set-summary') return !!at[i.class]?.includes(words);
      const sentence = words.slice(`${i.component}: `.length);
      return i.class === 'fix' && fixes.some((l) => l.endsWith(`: ${sentence}`) && l.slice(0, -sentence.length - 2).split(', ').includes(i.component!));
    };
    const gone = r.items.filter((i) => !said(i));
    ok(gone.length === 0, `releases/${r.version}.html says each of its ${r.items.length} changes under its own class`, gone.slice(0, 3).map((i) => `${i.class}: ${i.text}`).join('; '));
  }

  // ── Commands (#5983) ─────────────────────────────────────────────────────────────────────────────
  // The oracle is `commands.json`, which `emit-agent-reference.ts --check` holds to the code, read and counted here. Mutations:
  // one command dropped before the table is drawn → `has a row for each of the N agent-link commands`; the refusal cell showing
  // the last message → `says what each command writes, and its first refusal`.
  {
    type Command = { name: string; writes: string; refuses: { message?: string }[] };
    const ref = JSON.parse(readFileSync(join(REPO, 'docs/public/reference/commands.json'), 'utf8')) as { agentLink: { commands: Command[] }; mcp: { server: string; run: string; tools: { name: string; description: string }[] }[]; cli: { file: string; usage: { text: string }[] }[] };
    const r = await get('/docs/reference/commands.html');
    const html = r.body.toString('utf8');
    ok(r.status === 200 && r.type.startsWith('text/html'), 'GET /docs/reference/commands.html answers 200 text/html', `got ${r.status} ${r.type}`);
    ok((await get('/docs/reference/commands.json')).body.equals(readFileSync(join(REPO, 'docs/public/reference/commands.json'))), 'GET /docs/reference/commands.json still answers the reference');
    const said = (s: string): string => s.replace(/`/g, '').replace(/\s+/g, ' ').trim();
    const part = (id: string): string => new RegExp(`<section class="sec[^"]*" aria-labelledby="${id}">[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';
    const rows = [...part('link').matchAll(/<tr><td><code>([^<]+)<\/code><\/td>([\s\S]*?)<\/tr>/g)].map((m) => ({ name: m[1], text: said(text(m[2])) }));
    const { commands } = ref.agentLink;
    ok(commands.length >= 35 && JSON.stringify(rows.map((x) => x.name)) === JSON.stringify(commands.map((c) => c.name)), `commands.html has a row for each of the ${commands.length} agent-link commands (floor 35)`, `got ${rows.length}`);
    const wrong = commands.filter((c, i) => { const first = c.refuses.find((x) => x.message)?.message; return !rows[i]?.text.includes(said(c.writes)) || (first !== undefined && !rows[i].text.includes(said(first))) || (c.refuses.length > 1 && first !== undefined && !rows[i].text.endsWith(`and ${c.refuses.length - 1} more`)); });
    ok(wrong.length === 0, 'commands.html says what each command writes, and its first refusal', wrong.map((c) => c.name).join(', '));
    // The plugin's own parser is the oracle here: a row may say a command never refuses only if it accepts no args.
    const needs = rows.filter((x) => x.text.endsWith('No refusal of its own.') && !parseCommand({ v: AGENT_PROTOCOL_VERSION, id: 'docs', cmd: x.name, args: {}, issuedAt: '2026-01-01T00:00:00Z' }).ok);
    ok(rows.length > 0 && needs.length === 0, 'commands.html says no command never refuses when the plugin refuses it', needs.map((x) => x.name).join(', '));
    const tools = ref.mcp.flatMap((s) => s.tools), mcpText = said(text(part('mcp')));
    ok(tools.length >= 13 && tools.every((t) => mcpText.includes(said(t.description))) && ref.mcp.every((s) => mcpText.includes(s.run)), `commands.html describes each of the ${tools.length} MCP tools (floor 13), and how each server starts`);
    const cli = [...part('cli').matchAll(/<h3><code>([^<]+)<\/code><\/h3>\n<pre tabindex="0"><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => [m[1], text(m[2])]);
    ok(ref.cli.length >= 18 && JSON.stringify(cli) === JSON.stringify(ref.cli.map((c) => [c.file, c.usage.map((u) => u.text).join('\n')])), `commands.html shows each of the ${ref.cli.length} command-line entry points as written (floor 18)`, `got ${cli.length}`);
  }

  // ── Figma conventions (#5983) ────────────────────────────────────────────────────────────────────
  // The oracle is `figma-conventions.json`, which `emit-figma-conventions.ts --check` holds to the code. Every `rule` in it is
  // found by walking the file, so a rule in a part the page doesn't know fails too. Mutations: `components.codeOnly` left out →
  // `states every rule the file holds`; the variant values dropped → `names each of the N components, its page and its variants`.
  {
    const ref = JSON.parse(readFileSync(join(REPO, 'docs/public/reference/figma-conventions.json'), 'utf8')) as Record<string, never> & {
      pages: { sections: { header: string; order: string; pages: { name: string; usagePanelLead?: string }[] }[] }; components: { list: { figmaName: string; page: string; variantProperties: { name: string; values: string[] }[]; values?: string[]; codeOnly?: { axes?: string[]; states?: string[] }; rightToLeftSet?: string }[] };
      canvasFurniture: { fileTemplates: { names: string[] } };
      icons: { glyphs: string[] }; nativeSlots: { slots: { component: string; property: string }[] }; variables: { collections: { name: string; modes?: string[] }[] };
    };
    const r = await get('/docs/reference/figma-conventions.html');
    const html = r.body.toString('utf8');
    ok(r.status === 200 && r.type.startsWith('text/html'), 'GET /docs/reference/figma-conventions.html answers 200 text/html', `got ${r.status} ${r.type}`);
    const said = (s: string): string => s.replace(/`/g, '').replace(/\s+/g, ' ').trim();
    const main = said(text(html));
    const rules: string[] = [];
    const walk = (o: unknown): void => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'rule' && typeof v === 'string') rules.push(v); else walk(v); } };
    walk(ref);
    const unsaid = rules.filter((x) => !main.includes(said(x)));
    ok(rules.length >= 13 && unsaid.length === 0, `figma-conventions.html states every rule the file holds (${rules.length}, floor 13)`, unsaid.map((x) => x.slice(0, 80)).join('; '));
    /** Each row of one section's table, as text. */
    const rows = (id: string): string[] => [...(new RegExp(`<section class="sec" aria-labelledby="${id}">[\\s\\S]*?</section>`).exec(html)?.[0] ?? '').matchAll(/<tr><td>([\s\S]*?)<\/tr>/g)].map((m) => said(text(m[1].replace(/<br>/g, ' '))));
    const same = (id: string, want: string[]): boolean => JSON.stringify(rows(id)) === JSON.stringify(want.map(said));
    const beside = (c: (typeof ref.components.list)[number]): string[] => [
      ...c.variantProperties.map((v) => `${v.name} ${v.values.join(', ')}`),
      ...(c.values ? [`values ${c.values.join(', ')}`] : []),
      ...(c.codeOnly?.axes ? [`codeOnly.axes ${c.codeOnly.axes.join(', ')}`] : []),
      ...(c.codeOnly?.states ? [`codeOnly.states ${c.codeOnly.states.join(', ')}`] : []),
      ...(c.rightToLeftSet ? [`rightToLeftSet ${c.rightToLeftSet}`] : []),   // #6741
    ];
    ok(ref.components.list.length >= 76 && same('sets', ref.components.list.map((c) => `${c.figmaName} ${c.page} ${beside(c).join(' ')}`)), `figma-conventions.html names each of the ${ref.components.list.length} components, its page, its variants and its code-only axes (floor 76)`);
    // The order is the plugin's own comparison (`file-setup.ts`), not the taxonomy's list: an alphabetical section is sorted in the file.
    const filed = (s: (typeof ref.pages.sections)[number]) => (s.order === 'alphabetical' ? [...s.pages].sort((a, b) => comparePageNames(a.name, b.name)) : s.pages);
    ok(same('pages', ref.pages.sections.map((s) => `${s.header} ${filed(s).map((p) => `${p.name}${p.usagePanelLead ? ` usagePanelLead: ${p.usagePanelLead}` : ''}`).join(' ')}`)), "figma-conventions.html lists every section and its pages, in the file's order", rows('pages')[1]?.slice(0, 200));
    ok(ref.canvasFurniture.fileTemplates.names.every((n) => html.includes(`<code>${n}</code>`)), 'figma-conventions.html names the page header sets');
    ok(ref.variables.collections.length >= 16 && same('variables', ref.variables.collections.map((c) => `${c.name} ${(c.modes ?? []).join(', ')}`)), 'figma-conventions.html lists every variable collection and its modes');
    ok(ref.nativeSlots.slots.length >= 18 && rows('slots').length === ref.nativeSlots.slots.length && ref.nativeSlots.slots.every((s, i) => rows('slots')[i].startsWith(`${s.component} ${s.property}`)), 'figma-conventions.html lists every native slot');
    ok(ref.icons.glyphs.length >= 63 && ref.icons.glyphs.every((g) => html.includes(`<li><code>icon/${g}</code></li>`)), `figma-conventions.html lists every icon (${ref.icons.glyphs.length}, floor 63)`);
  }

  // A picture is drawn twice, light and dark, each a PNG no heavier than 100 KB, with its description on both.
  for (const n of names) {
    const want = [...readFileSync(join(GUIDES, `${n}.md`), 'utf8').matchAll(/^!\[([^\]]+)\]\((img\/[\w-]+)-light\.png\)$/gm)];
    const html = pages.get(n) ?? '';
    ok((html.match(/<img /g) ?? []).length === want.length * 2, `guides/${n}.html draws its ${want.length} picture(s), each in light and dark`);
    for (const [, alt, src] of want) for (const theme of ['light', 'dark']) {
      const r = await get(`/docs/guides/${src}-${theme}.png`);
      ok(r.type === 'image/png' && r.body.length <= 100_000 && html.includes(`<img class="on-${theme}" src="${src}-${theme}.png" alt="${alt}"`), `guides/${src}-${theme}.png is a PNG of at most 100 KB, drawn with its description`, `got ${r.status} ${r.type}, ${r.body.length} bytes`);
    }
  }
  const tpl = await get('/docs/_page.html');
  ok(tpl.status === 404, 'GET /docs/_page.html is refused: the template is not a page', `got ${tpl.status}`);

  // ── The shell (#5983) ────────────────────────────────────────────────────────────────────────────
  // The home page is `index.html`'s content inside it, whole: the page the studio's and the plugin's Docs links open (Q384).
  const home = await get('/docs/');
  const landing = home.body.toString('utf8');
  const content = readFileSync(join(REPO, 'docs/public/index.html'), 'utf8').replace(/<!--[\s\S]*?-->\n?/g, '').trim();
  // What is filled in, counted and read here: a component is a file the engine writes, and the newest release leads its index.
  const release = (JSON.parse(readFileSync(join(REPO, 'docs/public/releases/index.json'), 'utf8')) as { releases: { version: string; date: string }[] }).releases[0];
  const counted = readdirSync(join(REPO, 'packages/engine/out/components')).filter((f) => f.endsWith('.md') && !f.startsWith('_')).length;
  const filled = content.replace('{{components}}', String(counted)).replace('{{version}}', release.version).replace('{{date}}', release.date);
  ok(!/\{\{/.test(filled) && filled !== content, `the home page counts the ${counted} components and names release ${release.version}`);
  ok(home.status === 200 && home.type.startsWith('text/html') && content.length > 0 && landing.includes(filled), 'GET /docs/ is the page around docs/public/index.html, which it holds whole', `got ${home.status} ${home.type}`);
  ok((await get('/docs/index.html')).body.equals(home.body), 'GET /docs/index.html answers the same page');
  // The three doors and what is behind each, typed from the approved drawing (Q-DS9).
  const DOORS: [string, string[]][] = [['Design a brand in Figma', ['guides/start-here.html', 'guides/theme-a-brand.html', 'guides/update-a-file-safely.html']], ["Use a brand's tokens in an app", ['guides/use-tokens-in-an-app.html', 'guides/export-tokens.html', 'foundations/color.html']], ['Work with an AI agent', ['guides/working-with-ai.html', 'guides/agent-link.html', 'llms.txt']]];
  const doors = [...(/<div class="doors">([\s\S]*?)<\/div>/.exec(landing)?.[1] ?? '').matchAll(/<section[^>]*>([\s\S]*?)<\/section>/g)].map((m) => [/<h2[^>]*>([^<]*)</.exec(m[1])?.[1], [...m[1].matchAll(/href="([^"]+)"/g)].map((l) => l[1])]);
  ok(JSON.stringify(doors) === JSON.stringify(DOORS), 'the home page opens on its three doors', JSON.stringify(doors));
  ok(content.includes('href="guides/index.html"'), 'the home page links the list of every guide');
  const lost404 = await get('/docs/no/such/page');
  ok(lost404.status === 404 && lost404.type.startsWith('text/html'), 'an address nothing is at answers 404 with a page', `got ${lost404.status} ${lost404.type}`);
  /** The rail below its guides, from this file: every link, and the pages each one stands for. */
  const RAIL = [...['color', 'type', 'space', 'shape', 'motion'].map((p) => `foundations/${p}.html`), 'components/index.html', ...['form', 'navigation', 'overlay', 'feedback', 'foundations', 'data', 'layout'].map((g) => `components/index.html#${g}`), 'reference/commands.html', 'reference/figma-conventions.html', 'guides/features.html', 'ecosystem/', 'reports/index.html', 'releases/index.html', 'releases/unreleased.html'];
  const latest = (JSON.parse(readFileSync(join(REPO, 'docs/public/releases/index.json'), 'utf8')) as { releases: { version: string }[] }).releases[0].version;
  /** The guides under Get started, from the approved drawing (Q-DS6); the rest follow under Guides, in index.md's order. */
  const START = ['start-here.html', 'theme-a-brand.html', 'use-tokens-in-an-app.html'];
  const shells: [string, string, string][] = [['index.html', landing, ''], ['404.html', lost404.body.toString('utf8'), '/docs/']];
  drawnNames.push('reference/commands', 'reference/figma-conventions');
  for (const n of drawnNames) shells.push([`${n}.html`, (await get(`/docs/${n}.html`)).body.toString('utf8'), '../']);
  for (const [at, html, root] of shells) {
    const rail = /<nav class="rail"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';
    const links = [...rail.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
    const want = [...[...START, ...order.filter((h) => !START.includes(h))].map((h) => `guides/${h}`), ...RAIL].map((h) => root + h);
    ok(JSON.stringify(links) === JSON.stringify(want), `${at}'s rail lists Get started, the other guides in index.md's order, then the foundations, the components and the reference pages`, `got ${links.join(', ')}`);
    const current = [...rail.matchAll(/<li><a href="([^"]+)" aria-current="(\w+)"/g)].map((m) => `${m[1].slice(root.length)} ${m[2]}`);
    const [section, page] = at.split('/');
    const here = want.includes(root + at) ? [`${at} page`] : /^(releases|reports)$/.test(section) && page ? [`${section}/index.html true`] : [];
    ok(JSON.stringify(current) === JSON.stringify(here), `${at}'s rail marks where it is`, `got ${current.join(', ') || 'nothing'}, expected ${here.join(', ') || 'nothing'}`);
    ok(/<body>\s*<a class="skip" href="#main">/.test(html) && html.includes('<main id="main" tabindex="-1">') && (html.match(/<h1[ >]/g) ?? []).length === 1, `${at} opens with the skip link, and holds one main and one h1`);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    ok(new Set(ids).size === ids.length && !html.includes('{{'), `${at} repeats no id and leaves no slot unfilled`, ids.filter((id, i) => ids.indexOf(id) !== i).join(', '));
    ok(html.includes(`<span>Prism3 ${latest}</span>`), `${at}'s foot names the newest release, ${latest}`);
  }

  // ── Agent entry points (#5171) ───────────────────────────────────────────────────────────────────
  const llmsMd = readFileSync(join(REPO, 'docs/public/llms.txt'), 'utf8');
  const targets = (s: string): string[] => [...s.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
  const local = targets(llmsMd).filter((t) => !/^[a-z]+:/i.test(t));
  /** Text with its links' targets off and its whitespace folded, so a page compares the same whatever its links point at. */
  const words = (s: string): string => s.replace(/[ \t]*<!--[\s\S]*?-->/g, '').replace(/\]\([^)\s]+\)/g, ']').replace(/\s+/g, ' ').trim();
  for (const path of ['/llms.txt', '/llms-full.txt', '/docs/llms-full.txt']) {
    const r = await get(path);
    const body = r.body.toString('utf8');
    ok(r.status === 200 && r.type.startsWith('text/plain'), `#5171: GET ${path} answers 200 text/plain`, `got ${r.status} ${r.type}`);
    ok(words(body).startsWith(words(llmsMd)), `#5171: ${path} opens with docs/public/llms.txt's own text`);
    const broken: string[] = [];
    const here = targets(body).filter((t) => !/^[a-z]+:/i.test(t));
    for (const t of new Set(here)) {
      const to = new URL(t, `http://docs.test${path}`).pathname;
      const got = to.startsWith('/docs/') ? (await get(to)).status : 0;
      if (got !== 200) broken.push(`${t} → ${got || 'outside /docs/'}`);
    }
    ok(here.length >= local.length && broken.length === 0, `#5171: every link in ${path} resolves (${here.length}, floor ${local.length})`, broken.join('; '));
  }
  const full = (await get('/llms-full.txt')).body.toString('utf8');
  const linked = local.map((t) => t.split('#')[0]).filter((t) => t.endsWith('.md'));
  ok(names.every((n) => linked.includes(`guides/${n}.md`)), '#5171: docs/public/llms.txt links every guide, so the full file can hold them all', names.filter((n) => !linked.includes(`guides/${n}.md`)).join(', '));
  for (const f of new Set(linked)) ok(words(full).includes(words(readFileSync(join(REPO, 'docs/public', f), 'utf8'))), `#5171: /llms-full.txt holds ${f} whole`);
  ok(!full.includes('<!--'), '#5171: /llms-full.txt carries no HTML comment');

  // The deploy: the real site build, as a child process, writes the bytes the dev server answers.
  const build = spawnSync(process.execPath, [join(HERE, 'build-site.mjs')], { cwd: HERE, encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_SHA: '' } });
  ok(build.status === 0, 'build-site.mjs exits 0', `exit ${build.status}\n${(build.stderr || build.stdout || '').slice(-800)}`);
  for (const n of ['index', ...drawnNames]) {
    const built = join(HERE, 'public/docs', `${n}.html`);
    const served = (await get(`/docs/${n}.html`)).body;
    ok(existsSync(built) && readFileSync(built).equals(served), `public/docs/${n}.html is what GET /docs/${n}.html answers, byte for byte`);
  }
  // Every component's pages and markdown, in one line: `test-docs-component-pages.ts` reads each by name.
  // From the definitions, not from the folder the site is drawn from, so a component neither has is still missed.
  const componentFiles = componentDefs.filter((d) => !d.id.startsWith('_')).flatMap(({ id }) => [`${id}.md`, `${id}.html`, `${id}-specs.html`]).concat('index.html');
  const apart: string[] = [];
  for (const f of componentFiles) { const at = join(HERE, 'public/docs/components', f); if (!existsSync(at) || !readFileSync(at).equals((await get(`/docs/components/${f}`)).body)) apart.push(f); }
  ok(componentFiles.length > 1 && apart.length === 0, `the site build writes the components' ${componentFiles.length} files, byte for byte what the dev server answers`, apart.slice(0, 8).join(', '));
  // For search engines: the sitemap lists Studio and every page the build wrote, at the address the README gives, once.
  const at = /<(https:\/\/[^/>]+)\/>/.exec(readFileSync(join(REPO, 'README.md'), 'utf8'))?.[1] ?? 'no address in README.md';
  const map = existsSync(join(HERE, 'public/sitemap.xml')) ? readFileSync(join(HERE, 'public/sitemap.xml'), 'utf8') : '';
  const locs = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const written = readdirSync(join(HERE, 'public/docs'), { recursive: true }).map((f) => String(f).split(sep).join('/')).filter((f) => f.endsWith('.html')).map((f) => `${at}/docs/${f === 'index.html' ? '' : f.replace(/\/index\.html$/, '/')}`);
  ok(written.length >= 190 && JSON.stringify(locs) === JSON.stringify([`${at}/`, ...written].sort()), `the sitemap lists every page the site build writes, once (${locs.length}, floor 190)`, `missing: ${written.filter((w) => !locs.includes(w)).slice(0, 3).join(', ')}; extra: ${locs.filter((l) => l !== `${at}/` && !written.includes(l)).slice(0, 3).join(', ')}`);
  ok(existsSync(join(HERE, 'public/robots.txt')) && readFileSync(join(HERE, 'public/robots.txt'), 'utf8').includes(`\nSitemap: ${at}/sitemap.xml\n`), 'robots.txt names the sitemap');
  // The fonts (Q-DS11 A): each file docs.css asks for is served and built, a real woff2, with its license beside it.
  const asked = [...readFileSync(join(REPO, 'docs/public/docs.css'), 'utf8').matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  const faces = await Promise.all(asked.map(async (f) => { const r = await get(`/docs/${f}`), at = join(HERE, 'public/docs', f); return r.status === 200 && r.type === 'font/woff2' && r.body.subarray(0, 4).toString('latin1') === 'wOF2' && existsSync(at) && readFileSync(at).equals(r.body); }));
  ok(asked.length === 2 && faces.every(Boolean), 'the two fonts docs.css asks for are served, and built', asked.filter((_, i) => !faces[i]).join(', '));
  ok(['OFL-Inter.txt', 'OFL-JetBrains-Mono.txt'].every((f) => existsSync(join(HERE, 'public/docs/fonts', f))), "each font's license is served beside it");
  const foundations = ['color', 'type', 'space', 'shape', 'motion'].flatMap((p) => ['', '-aurora', '-harbor'].map((b) => `foundations/${p}${b}.html`));
  const off: string[] = [];
  for (const f of foundations) { const at = join(HERE, 'public/docs', f); if (!existsSync(at) || !readFileSync(at).equals((await get(`/docs/${f}`)).body)) off.push(f); }
  ok(off.length === 0, `the site build writes the ${foundations.length} token pages, byte for byte what the dev server answers`, off.join(', '));
  for (const f of ['llms.txt', 'llms-full.txt', 'docs/llms.txt', 'docs/llms-full.txt']) {
    const built = join(HERE, 'public', f);
    ok(existsSync(built) && readFileSync(built).equals((await get(`/${f}`)).body), `#5171: the site build writes public/${f}, byte for byte what the dev server answers`);
  }
  // #5983: a page with no picture yet carries none, rather than a frame saying one is coming. Every text file the build
  // wrote under /docs is read, the markdown agents fetch included.
  const builtDocs = readdirSync(join(HERE, 'public/docs'), { recursive: true }).map(String).filter((f) => /\.(html|md|txt)$/.test(f));
  const framed = builtDocs.filter((f) => /screenshot (to come|placeholder)/i.test(readFileSync(join(HERE, 'public/docs', f), 'utf8')));
  ok(names.every((n) => builtDocs.includes(join('guides', `${n}.html`))) && framed.length === 0, `no built page holds an empty picture frame ("Screenshot to come"): ${builtDocs.length} files read`, framed.join(', '));

  // ── The built site's links (#5983) ───────────────────────────────────────────────────────────────
  const SITE = join(HERE, 'public');
  const REPO_LINK = /^https:\/\/github\.com\/prism-ds\/prism3\/(?:blob|tree)\/main\//;
  const SITE_LINK = /^https:\/\/prism3-ds\.vercel\.app\//;
  /** The headings a markdown file's `#fragment` can name, as GitHub writes them. */
  const anchors = (md: string): string[] => [...md.replace(/^```[\s\S]*?^```/gm, '').matchAll(/^#{1,6} (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-'));
  /** Why `file#hash` is not somewhere a reader can land, or null. */
  const lands = (file: string, hash: string, folderNeedsIndex: boolean): string | null => {
    if (!existsSync(file)) return 'no such file';
    if (statSync(file).isDirectory()) { if (!folderNeedsIndex) return null; file = join(file, 'index.html'); if (!existsSync(file)) return 'a folder with no index page'; }
    if (!hash) return null;
    const id = decodeURIComponent(hash.slice(1)), body = readFileSync(file, 'utf8');
    return (file.endsWith('.html') ? body.includes(` id="${id}"`) : anchors(body).includes(id)) ? null : `no heading "${id}"`;
  };
  const sources = ['404.html', 'llms.txt', 'llms-full.txt', ...builtDocs.map((f) => `docs/${f.split(sep).join('/')}`)];
  // A link's words are its own, and the one line beside it in a row of links.
  const broken: string[] = [], unsaid: string[] = [], kinds = new Set<string>();
  let read = 0;
  for (const f of sources) {
    const page = f.endsWith('.html');
    const body = readFileSync(join(SITE, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const links = page
      ? [...body.replace(/<script\b[^>]*>[^<][\s\S]*?<\/script>/g, '').matchAll(/<(a|link|script|img)\b[^>]*?\s(?:href|src)="([^"]+)"[^>]*>(?:([\s\S]*?<\/a>(?:<span>[^<]*<\/span>)?))?/g)].map((m) => ({ tag: m[1], to: m[2].replace(/&amp;/g, '&'), label: text(m[3] ?? '') }))
      : [...body.replace(/^```[\s\S]*?^```/gm, '').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((m) => ({ tag: '', to: m[2], label: m[1] }));
    if (links.length) kinds.add(f.split('/').slice(0, -1).join('/') + (page ? ' pages' : ' text'));
    for (const { tag, to, label } of links) {
      read++;
      const url = new URL(to, `http://site.test/${f}`);
      const why = REPO_LINK.test(to) ? lands(join(REPO, to.replace(REPO_LINK, '').split('#')[0]), url.hash, false)
        : SITE_LINK.test(to) || url.host === 'site.test' ? lands(join(SITE, decodeURIComponent(url.pathname)), url.hash, true) : null;
      if (why) broken.push(`${f} → ${to}: ${why}`);
      const name = url.pathname.split('/').pop() ?? '';
      if (tag === 'a' && url.host === 'site.test' && /\.(md|json|txt)$/.test(name) && !label.includes(name) && !/plain text/i.test(label)) unsaid.push(`${f} → ${to} ("${label.replace(/\s+/g, ' ').trim()}")`);
    }
  }
  // The page kinds a reader can open, typed here: a scan that lost one would report the rest as the whole site.
  const lost = [' pages', 'docs pages', 'docs/guides pages', 'docs/components pages', 'docs/foundations pages', 'docs/releases pages', 'docs/reports pages', 'docs/reference pages', 'docs/guides text', 'docs/releases text', 'docs/reports text', ' text'].filter((k) => !kinds.has(k));
  ok(lost.length === 0 && read >= 600 && existsSync(join(SITE, 'docs/ecosystem/index.html')), `the link check read every page kind (${sources.length} files, ${read} links, floor 600)`, `no links read from: ${lost.join(', ')}`);
  // A page is named in its tab and in its one heading. The ecosystem map draws its own heading in the browser.
  const untitled = readdirSync(join(SITE, 'docs'), { recursive: true }).map(String).filter((f) => f.endsWith('.html')).filter((f) => {
    const html = readFileSync(join(SITE, 'docs', f), 'utf8'), has = (re: RegExp): boolean => (re.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').trim().length > 0;
    return !has(/<title>([\s\S]*?)<\/title>/) || /<title>\s*·/.test(html) || (!f.startsWith('ecosystem') && !has(/<h1>([\s\S]*?)<\/h1>/));
  });
  ok(untitled.length === 0, 'every page of the built docs has a title and a heading', untitled.slice(0, 8).join(', '));
  ok(broken.length === 0, 'every link in the built docs resolves', broken.slice(0, 10).join('\n      '));
  ok(unsaid.length === 0, 'no page links markdown, JSON or text without saying so', unsaid.slice(0, 10).join('\n      '));
  ok(!existsSync(join(HERE, 'public/docs/_page.html')), 'the site build does not publish the _page.html template');
  // Vercel answers a folder's address without its slash, where a page's relative links would resolve one level up, so docs.js
  // adds it. Every folder the site build gives a drawn index must be on its list.
  const slash = new RegExp(/if \(\/(\^[^\n]*?\$)\/\.test\(location\.pathname\)\)/.exec(readFileSync(join(REPO, 'docs/public/docs.js'), 'utf8'))?.[1] ?? '(?!)');
  const folders = readdirSync(join(HERE, 'public/docs'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((d) => { const at = join(HERE, 'public/docs', d, 'index.html'); return existsSync(at) && readFileSync(at, 'utf8').includes('docs.js'); });
  const bare = folders.filter((d) => !slash.test(`/docs/${d}`));
  ok(folders.length >= 4 && bare.length === 0 && slash.test('/docs') && !slash.test('/docs/'), `docs.js adds the slash to every folder with a page (${folders.join(', ')})`, `not on its list: ${bare.join(', ')}`);

  const other = await get('/index.html');
  ok(other.status === 418, 'a path outside /docs is passed on, not answered', `got ${other.status}`);
} finally {
  server.close();
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed || executed < 100) process.exit(1);
