/**
 * Every page of the docs site is in its search index, with the title and headings a reader sees (#5983).
 *
 *   npx tsx apps/studio/test-docs-search.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-data/search.mjs`, which asks the docs route for
 * the site's pages and reads their HTML. The oracles are the HTML files the real site build writes, listed on disk here,
 * and the markdown each drawn page comes from, whose headings are read here with this file's own pattern.
 *
 * Mutations this fails by name: the drawn pages left out of `sitePages` → `every page the site build writes is in the
 * index`; headings read as `<h2>` only → `<page> lists its .md's headings`; an entry's title read from `<title>` → `<page>
 * is titled as its .md is`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { searchIndex } from './docs-data/search.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS = join(HERE, '../../docs/public');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

type Entry = { path: string; title: string; summary: string; headings: { id: string; text: string }[] };
const index = searchIndex() as Entry[];
const paths = index.map((e) => e.path).sort();

const build = spawnSync(process.execPath, [join(HERE, 'build-site.mjs')], { cwd: HERE, encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_SHA: '' } });
ok(build.status === 0, 'build-site.mjs exits 0', (build.stderr || '').slice(-400));
const SITE = join(HERE, 'public/docs');
const built = build.status === 0 ? readdirSync(SITE, { recursive: true }).map((f) => String(f).split(sep).join('/')).filter((f) => f.endsWith('.html')).sort() : [];
ok(built.length >= 29 && JSON.stringify(paths) === JSON.stringify(built), `every page the site build writes is in the index, once (${built.length}, floor 29)`, `not in the index: ${built.filter((f) => !paths.includes(f)).join(', ')}; not on the site: ${paths.filter((f) => !built.includes(f)).join(', ')}`);

/** Markdown as its reader sees it: marks off, a link as its words. */
const plain = (s: string): string => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`]|\*(?!\.)/g, '').replace(/\s+/g, ' ').trim();
let drawn = 0;
for (const e of index) {
  ok(e.title.length > 0, `${e.path} has a title`);
  const md = join(DOCS, e.path.replace(/\.html$/, '.md'));
  if (!existsSync(md)) continue;
  drawn++;
  const source = readFileSync(md, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^```[\s\S]*?^```/gm, '');
  ok(e.title === plain(/^# (.+)$/m.exec(source)?.[1] ?? ''), `${e.path} is titled as its .md is`, `got "${e.title}"`);
  const want = [...source.matchAll(/^#{2,3} (.+)$/gm)].map((m) => plain(m[1]));
  ok(JSON.stringify(e.headings.map((h) => h.text)) === JSON.stringify(want), `${e.path} lists its .md's headings (${want.length})`, `got ${e.headings.length}: ${e.headings.filter((h, i) => h.text !== want[i]).slice(0, 3).map((h) => h.text).join(' | ')}`);
  const html = built.includes(e.path) ? readFileSync(join(SITE, e.path), 'utf8') : '';
  const lost = e.headings.filter((h) => !html.includes(` id="${h.id}"`));
  ok(lost.length === 0, `every heading ${e.path} lists can be landed on`, lost.map((h) => h.id).slice(0, 5).join(', '));
  ok(e.summary.length > 0 && !/[<`]|&\w+;/.test(e.summary.replace(/<\w+>/g, '')), `${e.path} has a plain summary`, `got "${e.summary.slice(0, 120)}"`);
}
ok(drawn >= 27, `the index holds ${drawn} pages drawn from markdown (floor 27)`);

console.log(`\n${Buffer.byteLength(JSON.stringify(index))} bytes of index over ${index.length} pages`);
console.log(`${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
