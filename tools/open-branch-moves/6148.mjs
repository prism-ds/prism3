// Carries an open branch over to #6148: `apps/plugin/suites.json`'s rows become one file each in `apps/plugin/suites/`,
// and a chrome section no longer needs a line in `apps/studio/chrome-shards.mjs`. How to run it: README.md here.

import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const git = (...args) => { const r = spawnSync('git', args, { encoding: 'utf8' }); return r.status === 0 ? r.stdout : null; };
const stop = (message) => { console.error(`✗ ${message}`); process.exit(1); };
process.chdir(git('rev-parse', '--show-toplevel').trim());

if (git('rev-parse', '--verify', '-q', 'MERGE_HEAD') === null) stop('No merge is in progress. Run `git merge --no-commit --no-ff origin/main` first.');
const base = git('merge-base', 'HEAD', 'MERGE_HEAD').trim();
const [SUITES, SHARDS] = ['apps/plugin/suites.json', 'apps/studio/chrome-shards.mjs'];
const at = (ref, path) => git('show', `${ref}:${path}`) ?? stop(`${ref} has no ${path}`);
const table = (ref) => JSON.parse(at(ref, SUITES));
if (table('MERGE_HEAD').suites) stop(`What you are merging still lists suites in ${SUITES}, so #6148 is not in it yet.`);
if (!table(base).suites) { console.log('Nothing to do: this branch already has #6148.'); process.exit(0); }
const did = [], left = [];

// ── the plugin suites
const [was, mine] = [base, 'HEAD'].map((ref) => new Map(table(ref).suites.map((s) => [s.file, s])));
const [elseWas, elseMine] = [table(base).elsewhere, table('HEAD').elsewhere];
if (table(base).shards !== table('HEAD').shards) left.push(`${SUITES}: this branch changed "shards" to ${table('HEAD').shards}. Make that edit again.`);
const next = table('MERGE_HEAD');
for (const file of new Set([...Object.keys(elseWas), ...Object.keys(elseMine)])) {
  if (elseWas[file] === elseMine[file]) continue;
  next.elsewhere[file] = elseMine[file]; // undefined leaves the file out
  did.push(`${SUITES}: ${file} ${elseMine[file] ? 'runs elsewhere' : 'no longer runs elsewhere'}`);
}
writeFileSync(SUITES, `${JSON.stringify(next, null, 2)}\n`);
git('add', '--', SUITES);
for (const file of new Set([...was.keys(), ...mine.keys()])) {
  const [a, b] = [was.get(file), mine.get(file)];
  if (JSON.stringify(a) === JSON.stringify(b)) continue;
  const path = `apps/plugin/suites/${file.replace(/\.ts$/, '.json')}`;
  const text = git('show', `MERGE_HEAD:${path}`);
  const main = text && JSON.parse(text);
  const same = (x, y) => x?.floor === y?.floor && x?.shard === y?.shard;
  if (!same(main, a) && !same(main, b)) {
    left.push(`${path}: ${main ? `main has floor ${main.floor}, shard ${main.shard}` : 'main removed it'}, and this branch ${b ? `has floor ${b.floor}, shard ${b.shard}` : 'removed it'} (both started at floor ${a?.floor ?? 'none'}). Run the suite and write the floor it reports.`);
    continue;
  }
  if (b) { writeFileSync(path, `{ "floor": ${b.floor}, "shard": ${b.shard} }\n`); did.push(`${path}: floor ${b.floor}, shard ${b.shard}`); }
  else { rmSync(path, { force: true }); did.push(`${path}: removed`); }
  if (b || main) git('add', '-A', '--', path);
}

// ── the chrome shards: main's map, less the sections this branch deleted
const lanes = async (ref) => {
  const { LANES } = await import(`data:text/javascript,${encodeURIComponent(at(ref, SHARDS))}`);
  return new Map(Object.entries(LANES).flatMap(([s, l]) => Object.entries(l).flatMap(([n, ids]) => ids.map((id) => [id, s + n]))));
};
const [mapWas, mapMine] = [await lanes(base), await lanes('HEAD')];
if (at(base, SHARDS) !== at('HEAD', SHARDS)) {
  let text = at('MERGE_HEAD', SHARDS);
  for (const id of mapWas.keys()) if (!mapMine.has(id)) { text = text.replace(new RegExp(`'${id}', |, '${id}'(?=\\])`), ''); did.push(`${SHARDS}: section ${id} removed`); }
  for (const id of mapMine.keys()) if (!mapWas.has(id)) did.push(`${SHARDS}: section ${id} needs no line, its lane comes from its id`);
  for (const [id, lane] of mapMine) if (mapWas.has(id) && mapWas.get(id) !== lane) left.push(`${SHARDS}: this branch moved section ${id} from lane ${mapWas.get(id)} to ${lane}. Move it again if it still matters.`);
  writeFileSync(SHARDS, text);
  git('add', '--', SHARDS);
}

console.log(did.length || left.length ? `Carried over and staged:\n${did.map((d) => `    ${d}`).join('\n') || '    nothing'}` : 'This branch changed neither file, so there was nothing to carry over.');
const open = (git('diff', '--name-only', '--diff-filter=U') ?? '').trim();
if (open) console.log(`\nStill in conflict, and not this script's:\n${open.split('\n').map((p) => `    ${p}`).join('\n')}`);
if (left.length) stop(`Left for you:\n${left.map((l) => `    ${l}`).join('\n')}`);
