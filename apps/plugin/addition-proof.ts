/**
 * IS THIS CHANGE A PURE ADDITION? (#5976, owner decision 2026-12-23, choice 4 B)
 *
 * WHY A NEW COMPONENT TOOK A REVISION. `lint-executor-revision.ts` asks for one when any engine declaration the executor
 * runs changes. `planSetLayout` reads `CANVAS_FURNITURE`, the list of the defs whose sets carry labels, so adding a def's
 * id to that list counted as a change to the executor. For five of the six components added between 2026-11-25 and
 * 2026-12-23 it was the only one. The owner's answer: a pure addition takes no revision, but only when a check proves
 * that no existing component can change.
 *
 * THE PROOF HAS TWO HALVES, and both must hold (`lint-executor-revision.ts` calls this when a change has no new number):
 *
 *   1. WHAT CHANGED (`additionGap`). The only executor code that differs is `CANVAS_FURNITURE`, and it differs only by ids
 *      added to its list. Each added id is a component this tree has and the base doesn't: any other name could be one an
 *      existing set is built under, as `rtl/text-field` is. The list is read as code: anything but
 *      string literals in one `new Set([…])` is not a list this can compare, and is refused.
 *   2. WHAT IT DRAWS (`addition-draw.ts`). Every component the base has is planned by the base's engine and by this tree's,
 *      and the two plans are the same text. Then it is drawn by the base's executor running the base's engine, and by this
 *      tree's running this tree's, in the ten arms `reach-draw.ts` has (a new file, an update, an update across a brand
 *      setting, an older layout), and the two drawings are the same. Its right-to-left set, where it can have one, is planned and laid out
 *      by both, and matches.
 *
 * Half 1 alone is a reading of code by a person's rule. Half 2 alone can't see what the host model doesn't carry
 * (`executor-reach.ts`). `lint-executor-reach.ts` can't stand in for half 2: it runs both executors on THIS tree's engine,
 * so a change to an engine helper reads the same on both sides.
 *
 * Fails closed: a base that can't be exported, loaded or drawn is not proven, and the change takes a revision.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { isEntry } from '@prism3/engine/harness';

const HERE = dirname(fileURLToPath(import.meta.url));
/** The one declaration whose growth is an addition: a list of def ids that both layouts look an id up in. */
export const ADDITIVE_TABLE = 'packages/engine/anatomy-figma.ts#CANVAS_FURNITURE';

/** The ids in `const X = new Set(['a', 'b'])`, or null when the code is anything else. */
export const idsOf = (code: string): string[] | null => {
  const sf = ts.createSourceFile('t.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const st = sf.statements[0];
  if (sf.statements.length !== 1 || !st || !ts.isVariableStatement(st) || st.declarationList.declarations.length !== 1) return null;
  const init = st.declarationList.declarations[0]!.initializer;
  if (!init || !ts.isNewExpression(init) || init.expression.getText(sf) !== 'Set' || init.arguments?.length !== 1) return null;
  const list = init.arguments[0]!;
  if (!ts.isArrayLiteralExpression(list) || !list.elements.every(ts.isStringLiteral)) return null;
  return list.elements.map((e) => (e as ts.StringLiteral).text);
};

/** Why a change is not a pure addition by its code, or null. `changed` is every executor declaration that differs, as
 *  `lint-executor-revision.ts` names it; `baseDefs` are the ids of the components the base has, `treeDefs` of
 *  those this tree has. */
export const additionGap = (changed: readonly string[], was: string | undefined, now: string | undefined, baseDefs: readonly string[], treeDefs: readonly string[]): string | null => {
  const other = changed.filter((c) => c.split(' ')[0] !== ADDITIVE_TABLE);
  if (other.length) return `it changes executor code beside the list: ${other.join(', ')}`;
  const a = was === undefined ? null : idsOf(was), b = now === undefined ? null : idsOf(now);
  if (!a || !b) return 'the list is not a plain set of ids on both sides';
  if (was!.slice(0, was!.indexOf('new Set')) !== now!.slice(0, now!.indexOf('new Set'))) return 'the declaration around the list changed';
  const gone = a.filter((id) => !b.includes(id));
  if (gone.length) return `it takes ${gone.join(', ')} out of the list`;
  const existing = b.filter((id) => !a.includes(id) && baseDefs.includes(id));
  if (existing.length) return `it adds ${existing.join(', ')}, which the base already has, so that component's layout changes`;
  const unknown = b.filter((id) => !a.includes(id) && !treeDefs.includes(id));
  if (unknown.length) return `it adds ${unknown.join(', ')}, which is not a component's id`;
  return null;
};

/** The base's plugin and engine, exported so that its executor resolves `@prism3/engine` to its own engine. */
const exportBase = (repo: string, base: string, dir: string): string | null => {
  const tar = spawnSync('git', ['-C', repo, 'archive', '--format=tar', base, 'apps/plugin/src', 'apps/studio/src', 'docs/public', 'packages/engine', 'package.json'], { maxBuffer: 1024 * 1024 * 1024 });
  if (tar.status !== 0) return `git archive failed: ${String(tar.stderr).trim()}`;
  const untar = spawnSync('tar', ['-x', '-C', dir], { input: tar.stdout });
  if (untar.status !== 0) return `tar failed: ${String(untar.stderr).trim()}`;
  mkdirSync(join(dir, 'node_modules', '@prism3'), { recursive: true });
  symlinkSync(join(dir, 'packages', 'engine'), join(dir, 'node_modules', '@prism3', 'engine'), 'dir');
  return null;
};

/** Every way the two sides differ over the base's components, empty when none does. `only` narrows it, for the tests. */
export const measureAddition = async (repo: string, base: string, only?: readonly string[], prepare?: (dir: string) => void): Promise<{ problems: string[]; drawn: number; rtl: number }> => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-addition-'));
  try {
    const failed = exportBase(repo, base, dir);
    if (failed) return { problems: [`the base could not be exported (${failed})`], drawn: 0, rtl: 0 };
    prepare?.(dir);
    const workers = Math.max(1, Math.min(4, availableParallelism()));
    // Each worker says how many changes its plans hold; once all have, they draw, or stop if any found one.
    const running = new Set<ReturnType<typeof spawn>>(), planned = new Set<unknown>();
    let changes = 0;
    const said = (p: ReturnType<typeof spawn>, n: number): void => {
      if (planned.has(p)) return;
      planned.add(p); changes += n;
      if (planned.size === workers) for (const w of running) if (w.connected) w.send(changes ? 'stop' : 'draw');
    };
    const shares = await Promise.all(Array.from({ length: workers }, (_, i) => new Promise<{ problems: string[]; drawn: string[]; rtl: string[]; defs: string[] }>((done) => {
      const out = join(dir, `share-${i}.json`);
      const p = spawn(process.execPath, [...process.execArgv, join(HERE, 'addition-draw.ts'), '--old', dir, '--share', `${i}/${workers}`, '--out', out, ...(only ? ['--defs', only.join(',')] : [])], { cwd: resolve(HERE, '..', '..'), stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
      let err = '';
      running.add(p);
      p.on('message', (n) => said(p, Number(n)));
      p.stderr!.on('data', (c) => { err += String(c); });
      p.on('close', (code) => {
        running.delete(p); said(p, 1);
        done(code === 0 && existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) as { problems: string[]; drawn: string[]; rtl: string[]; defs: string[] }
        : { problems: [`the comparison did not run (worker ${i}, exit ${code}): ${err.trim().split('\n').slice(-2).join(' | ').slice(0, 300)}`], drawn: [], rtl: [], defs: [] });
      });
    })));
    const problems = [...new Set(shares.flatMap((s) => s.problems))];
    // The premise: every component the base has came back from some share. One that was skipped was not compared.
    const drawn = new Set(shares.flatMap((s) => s.drawn)), wanted = [...new Set(shares.flatMap((s) => s.defs))];
    const missed = wanted.filter((id) => !drawn.has(id));
    if (!problems.length && (!wanted.length || missed.length)) problems.push(`not compared: ${missed.join(', ') || 'any component'}`);
    const rtl = new Set(shares.flatMap((s) => s.rtl)).size;
    if (!problems.length && !only && !rtl) problems.push('not compared: any right-to-left set');
    return { problems, drawn: drawn.size, rtl };
  } finally { rmSync(dir, { recursive: true, force: true }); }
};

/** The base's component ids, read by running the base's own engine. */
export const defsAt = (repo: string, base: string): string[] | null => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-addition-ids-'));
  try {
    if (exportBase(repo, base, dir)) return null;
    const r = spawnSync(process.execPath, [...process.execArgv, '--input-type=module', '-e', `const m = await import(${JSON.stringify(join(dir, 'packages/engine/index-components.ts'))}); console.log(JSON.stringify(m.componentDefs.map((d) => d.id)));`], { encoding: 'utf8', cwd: resolve(HERE, '..', '..') });
    return r.status === 0 ? JSON.parse(r.stdout) as string[] : null;
  } catch { return null; } finally { rmSync(dir, { recursive: true, force: true }); }
};

// Run as a script by `lint-executor-revision.ts`, whose check is synchronous: `--repo <dir> --base <sha>`.
if (isEntry(import.meta.url)) {
  const arg = (k: string): string => process.argv[process.argv.indexOf(k) + 1] ?? '';
  console.log(JSON.stringify(await measureAddition(arg('--repo'), arg('--base'))));
}
