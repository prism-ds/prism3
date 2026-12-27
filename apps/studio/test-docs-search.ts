/**
 * Every page, component and token of the docs site is in its search index, as a reader sees it (#5983, Q-DS7).
 *
 *   npx tsx apps/studio/test-docs-search.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-data/search.mjs`, which asks the docs route for
 * the site's pages and reads their HTML. The oracles are the HTML files the real site build writes, listed on disk here;
 * the markdown each drawn page comes from, whose headings are read here with this file's own pattern; and the engine's
 * component and token files. How a search is answered is `test-docs-search-panel.mjs`, in a browser.
 *
 * Mutations this fails by name: the drawn pages left out of `sitePages` → `every page the site build writes is in the
 * index`; headings read as `<h2>` only → `<page> lists its .md's headings`; a token's address cut at the page → `a token
 * result lands on its row`; a token tier skipped → `every Prism3 token is found by its name`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { searchFile } from './docs-route.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS = join(HERE, '../../docs/public');
const OUT = join(HERE, '../../packages/engine/out');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

type Entry = { p: string; t: string; s: string; h?: [string, string][] };
const file = searchFile();
const index = JSON.parse(file) as { pages: Entry[]; components: Entry[]; tokens: [string, string, string][] };
const all = [...index.pages, ...index.components];
const paths = all.map((e) => e.p).sort();

const build = spawnSync(process.execPath, [join(HERE, 'build-site.mjs')], { cwd: HERE, encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_SHA: '' } });
ok(build.status === 0, 'build-site.mjs exits 0', (build.stderr || '').slice(-400));
const SITE = join(HERE, 'public/docs');
const built = build.status === 0 ? readdirSync(SITE, { recursive: true }).map((f) => String(f).split(sep).join('/')).filter((f) => f.endsWith('.html')).sort() : [];
ok(built.length >= 190 && JSON.stringify(paths) === JSON.stringify(built), `every page the site build writes is in the index, once (${built.length}, floor 190)`, `not in the index: ${built.filter((f) => !paths.includes(f)).join(', ')}; not on the site: ${paths.filter((f) => !built.includes(f)).join(', ')}`);

/** Markdown as its reader sees it: marks off, a link as its words. */
const plain = (s: string): string => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`]|\*(?!\.)/g, '').replace(/\s+/g, ' ').trim();
ok(existsSync(join(SITE, 'search.json')) && readFileSync(join(SITE, 'search.json'), 'utf8') === file, 'the site build writes the index at /docs/search.json');

let drawn = 0;
for (const e of index.pages) {
  ok(e.t.length > 0 && e.s.length <= 141, `${e.p} has a title, and a line that fits`, `${e.t}, ${e.s.length} letters`);
  const md = join(DOCS, e.p.replace(/\.html$/, '.md'));
  if (!existsSync(md)) continue;
  drawn++;
  const source = readFileSync(md, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^```[\s\S]*?^```/gm, '');
  ok(e.t === plain(/^# (.+)$/m.exec(source)?.[1] ?? ''), `${e.p} is titled as its .md is`, `got "${e.t}"`);
  // A report's ### headings are left out: they are token and component names, which have entries of their own. So are a
  // release note's, which name each change by its branch.
  const want = [...source.matchAll(/^(reports|releases)\//.test(e.p) ? /^## (.+)$/gm : /^#{2,3} (.+)$/gm)].map((m) => plain(m[1])), got = (e.h ?? []).map(([, t]) => t);
  // The release pages add sections of their own around their .md's, so there the .md's must be among them, in order.
  const theirs = e.p.startsWith('releases/') ? got.filter((t) => want.includes(t)) : got;
  ok(JSON.stringify(theirs) === JSON.stringify(want), `${e.p} lists its .md's headings (${want.length})`, `got ${got.length}: ${got.filter((h, i) => h !== want[i]).slice(0, 3).join(' | ')}`);
  const html = built.includes(e.p) ? readFileSync(join(SITE, e.p), 'utf8') : '';
  const lost = (e.h ?? []).filter(([id]) => !html.includes(` id="${id}"`));
  ok(lost.length === 0, `every heading ${e.p} lists can be landed on`, lost.map(([id]) => id).slice(0, 5).join(', '));
  ok(e.s.length > 0 && !/[<`]|&\w+;/.test(e.s.replace(/<\w+>/g, '')), `${e.p} has a plain summary`, `got "${e.s}"`);
}
ok(drawn >= 27, `the index holds ${drawn} pages drawn from markdown (floor 27)`);

const engine = Object.values(JSON.parse(readFileSync(join(OUT, 'components/components.ai.json'), 'utf8')).components as Record<string, { id: string; name: string; summary: string }>).filter((c) => !c.id.startsWith('_'));
const bare = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const unfound = engine.filter((c) => { const e = index.components.find((x) => x.p === `components/${c.id}.html`); return !e || e.t !== c.name || !bare(c.summary).startsWith(bare(e.s.replace('…', ''))); });
ok(engine.length >= 73 && unfound.length === 0, `each of the ${engine.length} components is found by its name, with its line (floor 73)`, unfound.map((c) => c.id).join(', '));

const tree = JSON.parse(readFileSync(join(OUT, 'prism3.tokens.json'), 'utf8')), root = String(tree.$extensions.prism3.root);
const names: string[] = [];
const walk = (o: Record<string, unknown>, at: string[]): void => { if ('$value' in o) { names.push(at.join('.')); return; } for (const [k, v] of Object.entries(o)) if (!k.startsWith('$') && !k.startsWith('brand-b-') && v && typeof v === 'object') walk(v as Record<string, unknown>, [...at, k]); };
walk(tree[root], []);
const listed = new Set(index.tokens.map(([n]) => n));
ok(names.length >= 850 && names.length === index.tokens.length && names.every((n) => listed.has(n)), `every Prism3 token is found by its name (${names.length}, floor 850)`, names.filter((n) => !listed.has(n)).slice(0, 5).join(', '));
const cache = new Map<string, string>();
const astray = index.tokens.filter(([, , to]) => { const [p, id] = to.split('#'); if (!cache.has(p)) cache.set(p, existsSync(join(SITE, p)) ? readFileSync(join(SITE, p), 'utf8') : ''); return !cache.get(p)?.includes(` id="${id}"`); });
ok(astray.length === 0, 'a token result lands on its row', astray.slice(0, 5).map(([n, , to]) => `${n} → ${to}`).join(', '));

console.log(`\n${Buffer.byteLength(file)} bytes of index over ${all.length} pages and ${index.tokens.length} tokens`);
console.log(`${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
