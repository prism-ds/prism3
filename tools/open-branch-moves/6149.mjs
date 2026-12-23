// Carries an open branch over to #6149: `packages/engine/schema/decisions-index.json`'s rows, and the words only
// `docs/42-current-decisions.md`'s table held, become one file per decision in `packages/engine/schema/decisions/`.
// How to run it: README.md here.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIR = 'packages/engine/schema/decisions';
const INDEX = 'packages/engine/schema/decisions-index.json';
const PAGE = 'docs/42-current-decisions.md';
const HEADER = '| decision | date | doc § | issue |';

/** Where the page's table is, as line numbers: its first row and the line after its last. */
const tableAt = (lines) => {
  const first = lines.indexOf(HEADER) + 2;
  let end = first;
  while (lines[end]?.startsWith('|')) end++;
  return [first, end];
};

const words = (s) => new Set(s.toLowerCase().match(/[a-z0-9]{3,}/g));

/** The old index and page as the new files, name → text. A table row is a decision's when its doc, date and issues match and
 *  its § does not contradict it, as the old gate held them; among several, the pair with the most words in common goes
 *  first, then page order. */
export const convert = (index, page) => {
  const lines = page.split('\n');
  const rows = lines.slice(...tableAt(lines)).map((l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim()));
  const decisions = JSON.parse(index).decisions;
  const issuesOf = (d) => d.issues ?? (d.issue ? [d.issue] : []);
  const pairs = decisions.flatMap((d) => rows.flatMap((row) => {
    const [summary, date, doc, issue] = row;
    if (date !== d.date || !doc.startsWith(`\`${d.doc}\``) || (issue.match(/\d+/g) ?? []).join() !== issuesOf(d).join()) return [];
    if (d.section && !doc.endsWith(`§${d.section.replace(/\.$/, '')}`)) return [];
    const [a, b] = [words(d.title), words(summary)];
    return [{ d, row, score: [...a].filter((w) => b.has(w)).length / a.size }];
  })).sort((x, y) => y.score - x.score);
  const rowOf = new Map(), used = new Set();
  for (const { d, row } of pairs) if (!rowOf.has(d) && !used.has(row)) { rowOf.set(d, row); used.add(row); }

  const files = new Map();
  for (const d of decisions) {
    if (!rowOf.has(d)) throw new Error(`no row in ${PAGE}'s table for: ${d.title}`);
    const [summary, , doc] = rowOf.get(d);
    const section = doc.split('§')[1] ?? null;
    const next = { ...d, ...(section !== (d.section?.replace(/\.$/, '') ?? null) ? { tableSection: section } : {}), ...(summary !== d.title ? { summary } : {}) };
    const slug = d.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').reduce((s, w) => (s.length + w.length < 60 ? `${s}-${w}` : s), '');
    const name = `${issuesOf(d)[0] ?? d.date}${slug}.json`;
    if (files.has(name)) throw new Error(`two decisions would be ${name}`);
    files.set(name, `${JSON.stringify(next, null, 2)}\n`);
  }
  const over = rows.filter((r) => !used.has(r));
  if (over.length) throw new Error(`${PAGE} has ${over.length} table row(s) the index has no decision for, the first: ${over[0][0]}`);
  return files;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const git = (...args) => { const r = spawnSync('git', args, { encoding: 'utf8' }); return r.status === 0 ? r.stdout : null; };
  const stop = (message) => { console.error(`✗ ${message}`); process.exit(1); };
  process.chdir(git('rev-parse', '--show-toplevel').trim());
  if (git('rev-parse', '--verify', '-q', 'MERGE_HEAD') === null) stop('No merge is in progress. Run `git merge --no-commit --no-ff origin/main` first.');
  const base = git('merge-base', 'HEAD', 'MERGE_HEAD').trim();
  const at = (ref, path) => git('show', `${ref}:${path}`);
  if (at('MERGE_HEAD', INDEX) !== null) stop(`What you are merging still has ${INDEX}, so #6149 is not in it yet.`);
  if (at(base, INDEX) === null) { console.log('Nothing to do: this branch already has #6149.'); process.exit(0); }

  const [was, mine] = [base, 'HEAD'].map((ref) => convert(at(ref, INDEX), at(ref, PAGE)));
  const did = [], left = [];
  git('rm', '-q', '-f', '--ignore-unmatch', '--', INDEX);
  for (const name of new Set([...was.keys(), ...mine.keys()])) {
    const [a, b, path] = [was.get(name), mine.get(name), `${DIR}/${name}`];
    if (a === b) continue;
    const main = at('MERGE_HEAD', path) ?? undefined;
    if (main !== a && main !== b) { left.push(`${path}: main and this branch both changed this decision. Yours was:\n${b ?? '(removed)'}`); continue; }
    if (b) writeFileSync(path, b); else rmSync(path, { force: true });
    if (b || main) git('add', '-A', '--', path);
    did.push(`${path}${b ? '' : ': removed'}`);
  }

  // The page outside its table merges as usual; the table is written again from the files.
  if (at(base, PAGE) !== at('HEAD', PAGE)) {
    const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'move-6149-'));
    const theirs = at('MERGE_HEAD', PAGE), t = theirs.split('\n');
    const table = t.slice(...tableAt(t));
    const paths = ['HEAD', base, 'MERGE_HEAD'].map((ref, i) => {
      const lines = at(ref, PAGE).split('\n'), [from, to] = tableAt(lines);
      lines.splice(from, to - from, ...table);
      writeFileSync(join(tmp, String(i)), lines.join('\n'));
      return join(tmp, String(i));
    });
    const r = spawnSync('git', ['merge-file', '-p', ...paths], { encoding: 'utf8' });
    writeFileSync(PAGE, r.stdout);
    if (r.status === 0) git('add', '--', PAGE); else left.push(`${PAGE}: main and this branch both changed its prose. Settle it, then run \`npx tsx packages/engine/lint-decisions-index.ts --write\`.`);
    rmSync(tmp, { recursive: true, force: true });
  }
  if (!left.length && did.length) {
    if (spawnSync('npx', ['tsx', 'packages/engine/lint-decisions-index.ts', '--write'], { stdio: 'inherit' }).status !== 0) stop('lint-decisions-index.ts --write failed. Fix what it names and run it again.');
    git('add', '--', PAGE);
  }

  console.log(did.length ? `Carried over and staged:\n${did.map((d) => `    ${d}`).join('\n')}` : 'This branch changed no decision.');
  const open = (git('diff', '--name-only', '--diff-filter=U') ?? '').trim();
  if (open) console.log(`\nStill in conflict, and not this script's:\n${open.split('\n').map((p) => `    ${p}`).join('\n')}`);
  if (left.length) stop(`Left for you:\n${left.map((l) => `    ${l}`).join('\n')}`);
}
