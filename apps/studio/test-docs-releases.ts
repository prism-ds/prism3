/**
 * The docs site's release list holds every release, and its unreleased count is the number of pending changes (#5983).
 *
 *   npx tsx apps/studio/test-docs-releases.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-data/releases.mjs`, which reads `index.json` and
 * lists the notes folder. The oracles are the release files themselves, one `<version>.json` each, with the counts taken
 * again from their items; the version the engine reports in `version.ts`; and git's own list of the change notes, with
 * each class counted by this file's pattern.
 *
 * Mutations this fails by name: the README counted as a note → `the unreleased count is the number of change notes`; the
 * newest release dropped from the list → `lists every release, newest first` and `the newest release is the engine's
 * version`; counts read from the wrong release → `<version> carries its own date and counts`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releases, unreleased } from './docs-data/releases.mjs';
import { drawnPages } from './docs-route.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = join(REPO, 'docs/public/releases');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

type Release = { version: string; from: string; date: string; counts: Record<string, number>; path: string };
const list = releases() as Release[];
const files = readdirSync(DIR).flatMap((f) => /^(\d+\.\d+\.\d+)\.json$/.exec(f)?.[1] ?? []);
const newestFirst = [...files].sort((a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; });
ok(files.length >= 7 && JSON.stringify(list.map((r) => r.version)) === JSON.stringify(newestFirst), `lists every release, newest first (${files.length}, floor 7)`, `got ${list.map((r) => r.version).join(', ')}; on disk ${newestFirst.join(', ')}`);
const engine = /ENGINE_VERSION = '([^']+)'/.exec(readFileSync(join(REPO, 'packages/engine/version.ts'), 'utf8'))?.[1];
ok(list[0]?.version === engine, "the newest release is the engine's version", `lists ${list[0]?.version}, the engine is ${engine}`);
for (const r of list) {
  const own = JSON.parse(readFileSync(join(DIR, `${r.version}.json`), 'utf8')) as { date: string; from: string; items: { class: string }[] };
  const count = (c: string): number => own.items.filter((i) => i.class === c).length;
  const counts = { breaking: count('breaking'), new: count('new'), fix: count('fix') };
  ok(r.date === own.date && r.from === own.from && JSON.stringify(r.counts) === JSON.stringify(counts), `${r.version} carries its own date and counts`, `got ${r.date} ${JSON.stringify(r.counts)}, its file has ${own.date} ${JSON.stringify(counts)}`);
  ok(r.path === `releases/${r.version}.html` && existsSync(join(DIR, `${r.version}.md`)), `${r.version}'s page is releases/${r.version}.html, and its markdown exists`, `got ${r.path}`);
}

// Tracked files and new ones not yet added, so a note written in this change counts before it is committed.
const git = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'packages/engine/changes'], { cwd: REPO, encoding: 'utf8' });
const notes = [...new Set(git.stdout.split('\n'))].filter((f) => f.endsWith('.md') && !f.endsWith('/README.md') && existsSync(join(REPO, f)));
const pending = unreleased() as { since: string; count: number; byClass: Record<string, number> };
ok(git.status === 0 && pending.count === notes.length, 'the unreleased count is the number of change notes', `got ${pending.count}, git lists ${notes.length}${git.status === 0 ? '' : `; git failed: ${git.stderr.trim()}`}`);
const declared = (c: string): number => notes.filter((f) => readFileSync(join(REPO, f), 'utf8').split('\n').slice(0, 6).some((l) => l.trim() === `engine: ${c}`)).length;
const classes = ['minor', 'patch', 'major'];
ok(Object.keys(pending.byClass).every((c) => classes.includes(c)) && classes.every((c) => (pending.byClass[c] ?? 0) === declared(c)), 'the unreleased changes are counted by the class each note declares', `got ${JSON.stringify(pending.byClass)}, the notes declare ${classes.map((c) => `${c} ${declared(c)}`).join(', ')}`);
ok(pending.since === newestFirst[0], 'unreleased means since the newest release', `got ${pending.since}`);

// The page that shows them (Q-DS5), as the site serves it: every note's words, whole, once, under the heading its header asks for.
const page = drawnPages().find((p: { path: string }) => p.path === 'releases/unreleased.html')?.html ?? '';
const bare = (t: string): string => t.replace(/<\/?(?:[a-z][a-z0-9]*)(?: [^>]*)?>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const under = new Map([...page.matchAll(/<section class="sec" aria-labelledby="(\w+)">([\s\S]*?)<\/section>/g)].map((m) => [m[1], (/<ul class="changes">([\s\S]*)<\/ul><\/div>/.exec(m[2])?.[1] ?? '').split(/<li>(?=<details>|<p>)/).slice(1).map(bare)]));
const lost = notes.filter((f) => {
  const [, header, text] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(join(REPO, f), 'utf8')) ?? ['', '', ''];
  const kind = /^(token|component)-contract: breaking/m.test(header) ? 'breaking' : /^engine: (\w+)/m.exec(header)?.[1] ?? '';
  const words = text.replace(/\]\([^)]*\)/g, ']').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return !(under.get(kind) ?? []).includes(words);
});
// The words above are compared without their signs, so this holds the signs: a span cut in two leaves its mark as text.
const loose = [...(/<main[\s\S]*<\/main>/.exec(page)?.[0] ?? '').replace(/<code>[\s\S]*?<\/code>/g, '').matchAll(/.{0,40}(?:`|\*\*(?!\.)).{0,40}/g)].map((m) => m[0]);
ok(loose.length === 0, 'the Unreleased page leaves no mark of bold or code standing as text', `${loose.length}: ${loose.slice(0, 3).join(' | ')}`);
const rows = [...under.values()].reduce((n, l) => n + l.length, 0);
ok(rows === notes.length && lost.length === 0, `the Unreleased page shows each of the ${notes.length} notes whole, once, under its class`, `${rows} rows; not found: ${lost.length}: ${lost.slice(0, 5).join(', ')}`);
ok(page.includes(`<a href="${newestFirst[0]}.html">${newestFirst[0]}</a>`) && page.includes(`<li>Changes <b>${notes.length}</b></li>`), 'the Unreleased page says since when, and how many');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
