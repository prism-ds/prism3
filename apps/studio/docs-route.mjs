/**
 * The studio's `/docs` route (#2637, owner Q300 A): `docs/public/` at the repo root, served at `/docs/` by the
 * dev server (`build.mjs --dev`) and copied to `public/docs/` by the site build (`build-site.mjs`), so the
 * same files are readable on GitHub, in dev and on the deployed site.
 *
 * One module for both, so the dev server and the deploy cannot disagree about which files `/docs` holds:
 * `docsFiles()` is the list the site build copies and checks, and `serveDocs` is what the dev server answers.
 * `REQUIRED_DOCS` names the two files an agent is pointed at, the guides' index (#2662) and the landing page the
 * studio's and the plugin's Docs links open (`index.html`, served at `/docs/`, #2637 Q384); the site build fails
 * without any of them.
 *
 * Drawn pages (#3176, Q3176.3 A; #5983): the home page is `index.html`'s content in the shell, `_page.html`, and
 * `<section>/<name>.html`, for a guide, a release note or a report, is not a file.
 * Both hosts draw it from `<section>/<name>.md` with `renderPage` (`docs-markdown.mjs`): `serveDocs` on request, and the
 * site build through `drawnPages()`, so the two answer the same bytes. `components/` is drawn from the engine's markdown
 * (`docs-components.mjs`), which is served beside its pages. The agent entry points (#5171) are drawn the same way, from `llms.txt`: `agentEntryPoints()`.
 * A file whose name starts with `_` (the page template) is neither served nor copied.
 */
import { createReadStream, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENT_PAGES, componentMarkdown, componentPictures } from './docs-components.mjs';
import { searchIndex } from './docs-data/search.mjs';
import { UNRELEASED_PAGE } from './docs-unreleased.mjs';
import { TOKEN_PAGES } from './docs-tokens.mjs';
import { REFERENCE_PAGES } from './docs-reference.mjs';
import { SECTIONS, renderHome, renderMissing, renderPage } from './docs-markdown.mjs';

const root = dirname(fileURLToPath(import.meta.url));
export const DOCS_DIR = resolve(root, '../../docs/public');
export const DOCS_ROUTE = '/docs/';
export const REQUIRED_DOCS = ['index.html', 'llms.txt', 'reference/commands.json', 'guides/index.md'];

const TYPES = {
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
export const contentType = (file) => TYPES[extname(file)] ?? 'application/octet-stream';

/** Every file under `docs/public/`, as paths relative to it with `/` separators, sorted. A `_`-named file is a
 *  template, not a page, and is left out. */
export const docsFiles = () => readdirSync(DOCS_DIR, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && !e.name.startsWith('_'))
  .map((e) => relative(DOCS_DIR, join(e.parentPath, e.name)).split(sep).join('/'))
  .sort();

/** The site's 404 page. Vercel serves the root's `404.html` for any address nothing is at. */
export const missingPage = () => renderMissing(DOCS_DIR);

/** The pages drawn from the engine's output and the generated reference, by address: `(docsDir) => html`. */
const GENERATED = { ...TOKEN_PAGES, ...COMPONENT_PAGES, ...UNRELEASED_PAGE, ...REFERENCE_PAGES };

/** Every drawn page the site build writes, as `{ path, html }`, `path` relative to `docs/public/`: the home page, then one
 *  per `<section>/<name>.md`. */
export const drawnPages = () => [{ path: 'index.html', html: renderHome(DOCS_DIR) }, ...SECTIONS.flatMap((section) => readdirSync(join(DOCS_DIR, section))
  .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
  .map((f) => f.slice(0, -3))
  .sort()
  .map((name) => ({ path: `${section}/${name}.html`, html: renderPage(DOCS_DIR, section, name) }))),
...Object.entries(GENERATED).map(([path, draw]) => ({ path, html: draw(DOCS_DIR) }))];

/** The engine's markdown for each component, served beside its page: `{ path, file }`, `path` relative to `docs/public/`. */
export const engineDocs = componentMarkdown;

/** The component pictures' values, as `/docs/components/pictures.css` holds them. */
export { componentPictures };

/** The two faces the docs are set in (#5983, Q-DS11 A), and their licenses: Studio's own files, served at `/docs/fonts/`. */
const FONTS = join(root, 'chrome/fonts');
export const docsFonts = () => readdirSync(FONTS).sort().map((f) => ({ path: `fonts/${f}`, file: join(FONTS, f) }));

/** Every page the site serves, as `{ path, html }`: the ones drawn, then the hand-written ones no drawing replaces. */
export const sitePages = () => {
  const drawn = drawnPages(), paths = new Set(drawn.map((p) => p.path));
  return [...drawn, ...docsFiles().filter((f) => f.endsWith('.html') && !paths.has(f)).map((path) => ({ path, html: readFileSync(join(DOCS_DIR, path), 'utf8') }))];
};

/** The site's public address, which a sitemap must give in full. */
const SITE = 'https://prism3-ds.vercel.app';
/** `sitemap.xml` and the `robots.txt` that names it (#5983), at the site root: Studio, then every page of the docs, a folder's
 *  index by the folder's address. */
export const crawlFiles = () => {
  const pages = ['/', ...sitePages().map((p) => `${DOCS_ROUTE}${p.path.replace(/(^|\/)index\.html$/, '$1')}`)].sort();
  return [
    { path: 'sitemap.xml', text: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n` },
    { path: 'robots.txt', text: `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n` },
  ];
};

/** The search index (#5983), as `/docs/search.json` holds it. */
export const searchFile = () => JSON.stringify(searchIndex(sitePages()));

const LINK = /\]\(([^)\s]+)\)/g;
const isRelative = (url) => !/^([a-z]+:|\/)/i.test(url);

/** `llms.txt` as the site root serves it (#5171): the same text, each relative link reaching the file under `/docs/`. */
const rootLlms = (llms) => llms.replace(LINK, (all, url) => (isRelative(url) ? `](${DOCS_ROUTE.slice(1)}${url})` : all));

/** `llms-full.txt` (#5171): `llms.txt`, then every markdown page it links, whole, in its order. The data files stay links.
 *  A page's HTML comments are its citations and are dropped, as on its HTML page. Links are absolute paths, so the text
 *  reads the same at the root and under `/docs/`. */
const llmsFull = (llms) => {
  const absolute = (text, from) => text.replace(LINK, (all, url) => (isRelative(url) ? `](${new URL(url, `http://x${DOCS_ROUTE}${from}`).href.slice('http://x'.length)})` : all));
  const pages = [...new Set([...llms.matchAll(LINK)].map((m) => m[1].split('#')[0]).filter((url) => isRelative(url) && url.endsWith('.md')))];
  return [absolute(llms, 'llms.txt').trimEnd(), ...pages.map((p) => {
    const body = readFileSync(join(DOCS_DIR, p), 'utf8').replace(/[ \t]*<!--[\s\S]*?-->/g, '').replace(/\n{3,}/g, '\n\n').trim();
    return `---\n\nSource: ${DOCS_ROUTE}${p}\n\n${absolute(body, p)}`;
  })].join('\n\n').concat('\n');
};

/** The agent entry points no file holds, as `{ path, text }`, `path` relative to the site root (#5171). `docs/llms.txt` is
 *  `docs/public/llms.txt` itself, copied with the rest. */
export const agentEntryPoints = () => {
  const llms = readFileSync(join(DOCS_DIR, 'llms.txt'), 'utf8');
  const full = llmsFull(llms);
  return [{ path: 'llms.txt', text: rootLlms(llms) }, { path: 'llms-full.txt', text: full }, { path: 'docs/llms-full.txt', text: full }];
};

/** The drawn page a request path names, as HTML, or null. A section's folder answers with its index, as the deploy does. */
const drawnPage = (urlPath) => {
  if (/^\/docs\/(index\.html)?$/.test(urlPath.split('?')[0])) return renderHome(DOCS_DIR);
  const m = /^\/docs\/([\w-]+)\/(?:([\w.-]+)\.html)?$/.exec(decodeURIComponent(urlPath.split('?')[0]));
  return m ? GENERATED[`${m[1]}/${m[2] ?? 'index'}.html`]?.(DOCS_DIR) ?? renderPage(DOCS_DIR, m[1], m[2] ?? 'index') : null;
};

/** What a request path names under `docs/public/`, or null when it is outside the route or outside the directory. */
const docsTarget = (urlPath) => {
  const path = decodeURIComponent(urlPath.split('?')[0]);
  if (path !== '/docs' && !path.startsWith(DOCS_ROUTE)) return null;
  const file = normalize(join(DOCS_DIR, path.slice('/docs'.length)));
  if (file !== DOCS_DIR && !file.startsWith(DOCS_DIR + sep)) return null;
  return file;
};

/** Where a directory requested without its trailing slash moves to, or null. A page served at `/docs/ecosystem`
 *  would resolve its relative `./ecosystem.json` against `/docs/`, so the slashless path redirects instead. */
export const docsRedirect = (urlPath) => {
  const [path, query] = urlPath.split(/\?(.*)/s);
  if (path.endsWith('/')) return null;
  const file = docsTarget(urlPath);
  if (!file) return null;
  try { if (statSync(file).isDirectory()) return `${path}/${query ? `?${query}` : ''}`; } catch { /* absent */ }
  return null;
};

/** The file a request path names under `docs/public/`, or null: outside the route, outside the directory, or absent.
 *  A directory answers with its `index.html` when it has one. */
export const docsPath = (urlPath) => {
  const file = docsTarget(urlPath);
  if (!file || file.split(sep).pop().startsWith('_')) return null;
  try {
    const st = statSync(file);
    if (st.isFile()) return file;
    if (st.isDirectory()) { const index = join(file, 'index.html'); if (statSync(index).isFile()) return index; }
  } catch { /* absent */ }
  return null;
};

/** Whether a request path decodes to something a file could be named. */
const readable = (path) => { try { return !decodeURIComponent(path).includes('\0'); } catch { return false; } };

/** Answer a `/docs` request, or an agent entry point at the root, and return true, or return false for any other path. */
export const serveDocs = (req, res) => {
  const path = req.url.split('?')[0];
  const entry = path.endsWith('.txt') && agentEntryPoints().find((e) => path === `/${e.path}`);
  if (entry) { res.writeHead(200, { 'content-type': TYPES['.txt'], 'cache-control': 'no-store' }); res.end(entry.text); return true; }
  if (path !== '/docs' && !path.startsWith(DOCS_ROUTE)) return false;
  // Every read below decodes the path. One that can't be decoded, or that holds a NUL no file name can, is answered here.
  if (!readable(path)) { res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }); res.end('bad request: that address can\'t be read\n'); return true; }
  const moved = docsRedirect(req.url);
  if (moved) { res.writeHead(301, { location: moved }); res.end(); return true; }
  if (path === `${DOCS_ROUTE}search.json`) { res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' }); res.end(searchFile()); return true; }
  if (path === `${DOCS_ROUTE}components/pictures.css`) { res.writeHead(200, { 'content-type': TYPES['.css'], 'cache-control': 'no-store' }); res.end(componentPictures()); return true; }
  const page = drawnPage(req.url);
  if (page !== null) { res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }); res.end(page); return true; }
  const file = docsPath(req.url) ?? [...engineDocs(), ...docsFonts()].find((e) => path === `${DOCS_ROUTE}${e.path}`)?.file;
  if (!file && !/\.(?!html$)\w+$/.test(path)) { res.writeHead(404, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }); res.end(missingPage()); return true; }
  if (!file) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end(`not found: ${path}\n`); return true; }
  res.writeHead(200, { 'content-type': contentType(file), 'cache-control': 'no-store' });
  // A file that goes away between the check and the read ends this answer, not the server.
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
  return true;
};
