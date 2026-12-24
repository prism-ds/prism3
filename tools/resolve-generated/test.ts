// Tests resolve.mjs on throwaway repos whose generators are stubs (#6151).
//
//   npx tsx tools/resolve-generated/test.ts
//
// Every repo is built with plain git and every expected file is written out here by hand, so nothing is compared with
// the script's own idea of it. The list case is the one that reads this repo: it holds the script to regen.ts's lists.

import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_ARTIFACTS, GUIDE_ARTIFACTS, GUIDES_DIR, MAINTAINER_ARTIFACTS, REFERENCE_ARTIFACTS, REFERENCE_DIR, REPORT_ARTIFACTS, REPORTS_DIR, SCHEMA_ARTIFACTS } from '../../packages/engine/regen';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const script = join(here, 'resolve.mjs');
const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'resolve-generated-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));

const ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.test', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.test' };
const OUT = 'packages/engine/out/a.json', SURFACE = 'packages/engine/schema/component-surface.json', COMMANDS = 'docs/public/reference/commands.json';
const HAND = 'packages/engine/schema/theme-schema.json', GUIDE = 'docs/public/guides/build-components.md', LOCAL = 'packages/engine/out/local.json', SOURCE = 'source.txt';

type Files = Record<string, string | null>;
// The stubs write what the merged source says, so "generated from the merged sources" is visible in the bytes.
const stub = (body: string) => `import { readFileSync, writeFileSync } from 'node:fs';\nconst n = readFileSync('source.txt', 'utf8').trim().split('\\n').filter((l) => l !== '-').join('+');\n${body}\n`;
const STUBS: Files = {
  'packages/engine/regen.ts': stub(`writeFileSync('${OUT}', 'gen ' + n + '\\n'); writeFileSync('${LOCAL}', 'local\\n');`),
  'packages/engine/emit-agent-reference.ts': stub(`writeFileSync('${COMMANDS}', 'commands ' + n + '\\n');`),
  'packages/engine/lint-component-surface.ts': stub(`if (process.argv[2] !== '--accept') process.exit(9); writeFileSync('${SURFACE}', 'accepted ' + n + '\\n');`),
};
const BASE: Files = { ...STUBS, '.gitignore': `node_modules\n${LOCAL}\n`, [SOURCE]: '-\n-\n-\n-\n-\n', [OUT]: 'gen \n', [SURFACE]: 'accepted \n', [COMMANDS]: 'commands \n', [HAND]: 'hand\n', [GUIDE]: 'guide\n' };
// Two branches that add a line each, far enough apart to merge cleanly.
const OURS = '-\nx\n-\n-\n-\n', THEIRS = '-\n-\n-\ny\n-\n';

type Repo = { dir: string; git: (...a: string[]) => string; read: (p: string) => string | null; run: () => Promise<{ code: number; out: string }> };
const merging = (name: string, base: Files, ours: Files, theirs: Files): Repo => {
  const dir = join(tmp, name);
  mkdirSync(dir);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, env: ENV, encoding: 'utf8', stdio: 'pipe' });
  const commit = (files: Files) => {
    for (const [p, text] of Object.entries(files)) {
      if (text === null) { rmSync(join(dir, p)); continue; }
      mkdirSync(dirname(join(dir, p)), { recursive: true });
      writeFileSync(join(dir, p), text);
    }
    git('add', '-A');
    git('add', '-f', '--', ...Object.keys(files).filter((p) => files[p] !== null));
    git('commit', '-qm', 'c');
  };
  git('init', '-q', '-b', 'main');
  commit({ ...BASE, ...base });
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  git('checkout', '-qb', 'branch'); commit(ours);
  git('checkout', '-q', 'main'); commit(theirs);
  git('checkout', '-q', 'branch');
  try { git('merge', '--no-edit', 'main'); } catch { /* the conflict each case is about */ }
  return {
    dir, git,
    read: (p) => (existsSync(join(dir, p)) ? readFileSync(join(dir, p), 'utf8') : null),
    run: () => new Promise((done) => execFile('node', [script], { cwd: dir, env: ENV, encoding: 'utf8' }, (e, stdout, stderr) => done({ code: e ? Number(e.code ?? 1) : 0, out: stdout + stderr }))),
  };
};

const CASES: Record<string, () => Promise<Record<string, boolean>>> = {
  'a conflict in generated files is generated again and staged': async () => {
    const r = merging('settles', {}, { [SOURCE]: OURS, [OUT]: 'gen x\n', [SURFACE]: 'accepted x\n' }, { [SOURCE]: THEIRS, [OUT]: 'gen y\n', [SURFACE]: 'accepted y\n' });
    const { code, out } = await r.run();
    return {
      'exits 0': code === 0,
      'out/ holds both sides': r.read(OUT) === 'gen x+y\n',
      'the surface is accepted from both sides': r.read(SURFACE) === 'accepted x+y\n',
      'a file that merged clean and wrong is generated and staged too': r.git('show', `:${COMMANDS}`) === 'commands x+y\n',
      'no conflict is left': r.git('ls-files', '-u') === '',
      'nothing is left unstaged': r.git('diff', '--name-only') === '',
      'the merge is left to commit': existsSync(join(r.dir, '.git/MERGE_HEAD')),
      'it names what it generated': [OUT, SURFACE, COMMANDS].every((p) => out.includes(`    ${p}\n`)),
    };
  },
  'a conflict in a hand-written file stops it, by name, before it touches anything': async () => {
    const r = merging('refuses', {}, { [HAND]: 'ours\n', [OUT]: 'gen x\n' }, { [HAND]: 'theirs\n', [OUT]: 'gen y\n' });
    const before = [r.read(HAND), r.read(OUT), r.git('ls-files', '-s')].join();
    const { code, out } = await r.run();
    return {
      'exits 1': code === 1,
      'it names the hand-written file': out.includes(`    ${HAND}\n`),
      'it does not name the generated one': !out.includes(OUT),
      'the tree and the index are as they were': [r.read(HAND), r.read(OUT), r.git('ls-files', '-s')].join() === before && before.includes('<<<<<<<'),
    };
  },
  'a guide a generator writes a number into counts as hand-written': async () => {
    const r = merging('guide', {}, { [GUIDE]: 'ours\n' }, { [GUIDE]: 'theirs\n' });
    const { code, out } = await r.run();
    return { 'exits 1': code === 1, 'it names the guide': out.includes(`    ${GUIDE}\n`) };
  },
  'a file staged with its markers still in it stops it, by name': async () => {
    const r = merging('markers', {}, { [HAND]: 'ours\n', [OUT]: 'gen x\n' }, { [HAND]: 'theirs\n', [OUT]: 'gen y\n' });
    r.git('add', '--', HAND);
    const { code, out } = await r.run();
    r.git('add', '--', OUT);
    const all = await r.run();
    return {
      'exits 1': code === 1,
      'it names the file': out.includes(`    ${HAND}\n`),
      'the generated one is untouched': r.read(OUT)?.includes('<<<<<<<') === true,
      'exits 1 when no file is left in conflict': all.code === 1 && all.out.includes(`    ${HAND}\n`) && all.out.includes(`    ${OUT}\n`),
    };
  },
  'one marker line left behind stops it, by name': async () => {
    const lone = async (name: string, line: string, set: (r: Repo) => void = () => {}): Promise<boolean> => {
      const r = merging(name, {}, { [HAND]: 'ours\n' }, { [HAND]: 'theirs\n' });
      set(r);
      writeFileSync(join(r.dir, HAND), `ours\n${line}\ntheirs\n`);
      r.git('add', '--', HAND);
      const { code, out } = await r.run();
      return code === 1 && out.includes(`    ${HAND}\n`);
    };
    const [open, middle, close, fixed, binary] = await Promise.all([
      lone('lone-open', '<<<<<<< HEAD'), lone('lone-middle', '======='), lone('lone-close', '>>>>>>> main'),
      lone('lone-fixed', '=======', (r) => r.git('config', 'grep.patternType', 'fixed')),
      lone('lone-binary', '=======', (r) => { mkdirSync(join(r.dir, '.git/info'), { recursive: true }); writeFileSync(join(r.dir, '.git/info/attributes'), `${HAND} -diff\n`); }),
    ]);
    return { 'the opening line': open, 'the middle line': middle, 'the closing line': close, 'with grep.patternType=fixed set': fixed, 'in a file marked -diff': binary };
  },
  'a merge whose conflicts were all settled by hand still generates': async () => {
    const r = merging('byhand', {}, { [SOURCE]: OURS, [HAND]: 'ours\n' }, { [SOURCE]: THEIRS, [HAND]: 'theirs\n' });
    writeFileSync(join(r.dir, HAND), 'settled\n');
    r.git('add', '--', HAND);
    const { code, out } = await r.run();
    r.git('commit', '-qm', 'merged');
    const after = await r.run();
    return {
      'exits 0': code === 0,
      'the clean and wrong file is staged': r.git('show', `:${OUT}`) === 'gen x+y\n' && out.includes(`    ${OUT}\n`),
      'the hand-settled one is kept': r.read(HAND) === 'settled\n',
      'with the merge committed there is nothing to do': after.code === 0 && after.out.startsWith('Nothing to do'),
    };
  },
  'a generated file the other side deleted is generated again': async () => {
    const r = merging('deleted', {}, { [SOURCE]: OURS, [OUT]: 'gen x\n' }, { [SOURCE]: THEIRS, [OUT]: null });
    const { code } = await r.run();
    return { 'exits 0': code === 0, 'it is staged from both sides': code === 0 && r.git('show', `:${OUT}`) === 'gen x+y\n', 'no conflict is left': r.git('ls-files', '-u') === '' };
  },
  'a surface that did not conflict is not accepted': async () => {
    const r = merging('surface', {}, { [SOURCE]: OURS, [OUT]: 'gen x\n' }, { [SOURCE]: THEIRS, [OUT]: 'gen y\n' });
    const { code } = await r.run();
    return { 'exits 0': code === 0, 'the baseline is untouched': r.read(SURFACE) === 'accepted \n' };
  },
  'a hand-written file a generator writes into is put back, with the edits in it': async () => {
    const writes = { 'packages/engine/regen.ts': `${STUBS['packages/engine/regen.ts']}writeFileSync('${GUIDE}', 'counted\\n'); writeFileSync('${HAND}', 'counted\\n');\n` };
    const r = merging('putback', writes, { [SOURCE]: OURS, [OUT]: 'gen x\n' }, { [SOURCE]: THEIRS, [OUT]: 'gen y\n' });
    writeFileSync(join(r.dir, HAND), 'not staged yet\n');
    const { code, out } = await r.run();
    return {
      'exits 1': code === 1,
      'the committed one is back': r.read(GUIDE) === 'guide\n',
      'the edited one keeps its edit': r.read(HAND) === 'not staged yet\n',
      'neither is staged': r.git('show', `:${HAND}`) === 'hand\n' && r.git('show', `:${GUIDE}`) === 'guide\n',
      'it names both': out.includes('NOT DONE') && out.includes(`    ${GUIDE}\n`) && out.includes(`    ${HAND}\n`),
      'the generated conflict is still settled': r.git('show', `:${OUT}`) === 'gen x+y\n',
    };
  },
  'a file nothing generates any more, and one git ignores, leave the commit': async () => {
    const old = 'packages/engine/out/old.json';
    const r = merging('stale', { [old]: 'gen\n', [LOCAL]: 'local\n' }, { [old]: null, [LOCAL]: null }, { [old]: 'gen y\n', [LOCAL]: 'local y\n' });
    const { code, out } = await r.run();
    return {
      'exits 0': code === 0,
      'the old file is gone': r.read(old) === null,
      'neither is tracked': r.git('ls-files', '--', old, LOCAL) === '',
      'the ignored one stays on disk': r.read(LOCAL) === 'local\n',
      'it names the old file': out.includes(`    ${old}\n`),
    };
  },
  'a generator that fails leaves every conflict open': async () => {
    const r = merging('fails', { 'packages/engine/lint-component-surface.ts': 'process.exit(1);\n' }, { [SURFACE]: 'accepted x\n' }, { [SURFACE]: 'accepted y\n' });
    const { code, out } = await r.run();
    return { 'exits 1': code === 1, 'the conflict is still open': r.git('ls-files', '-u').includes(SURFACE), 'it names the generator': out.includes('lint-component-surface.ts failed') };
  },
  'the list is regen.ts\'s, without the guides': async () => {
    const at = (dir: string, files: string[]) => files.map((f) => `${dir}/${f}`);
    const want = [...at('packages/engine/schema', [...SCHEMA_ARTIFACTS, ...MAINTAINER_ARTIFACTS]), ...at('packages/engine', ENGINE_ARTIFACTS), ...at(REPORTS_DIR, REPORT_ARTIFACTS), ...at(REFERENCE_DIR, REFERENCE_ARTIFACTS)];
    const guides = at(GUIDES_DIR, GUIDE_ARTIFACTS);
    // Asked of the script itself: every one of them in conflict at once, and only the guides refused.
    const all = [...want, ...guides];
    const side = (text: string): Files => Object.fromEntries(all.map((p) => [p, text]));
    const { code, out } = await merging('list', side('base\n'), side('ours\n'), side('theirs\n')).run();
    const refused = out.split('\n').filter((l) => l.startsWith('    ')).map((l) => l.trim()).sort();
    return { 'exits 1': code === 1, 'only the guides are refused': guides.length > 0 && refused.join() === [...guides].sort().join() };
  },
};

let failed = 0;
const results = await Promise.all(Object.entries(CASES).map(async ([name, run]) => [name, await run()] as const));
for (const [name, checks] of results) for (const [what, ok] of Object.entries(checks)) {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${what}`);
}
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ all passed');
process.exitCode = failed ? 1 : 0;
