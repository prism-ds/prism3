/**
 * THE PROOF THAT A NEW COMPONENT CHANGES NO EXISTING ONE CATCHES A SMALL CHANGE (#5976, choice 4 B).
 *
 * `addition-proof.ts` exports a base and compares it with this tree. Each case here exports HEAD, makes one small edit in
 * that export, and asks the real comparison about three components. The edit stands for a change hidden in a PR that only
 * says it adds one: which side holds it makes no difference to a comparison. The control has no edit and must pass, or a
 * case that fails says nothing about its edit.
 *
 * What each case must say is typed. `lint-executor-revision.ts`'s self-check covers the other half, what the code may add.
 *
 * Run: `npx tsx apps/plugin/test-addition-proof.ts`
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDITIVE_TABLE, additionGap, idsOf, measureAddition } from './addition-proof';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (!cond) failed++; console.log(`  ${cond ? '✓' : '✗'} ${label}`); };

// ---- the comparison, over the real executor and engine ------------------------------------------------------------
const DEFS = ['badge', 'divider', 'title'];
const edit = (path: string, from: string, to: string) => (dir: string): void => {
  const p = join(dir, path), was = readFileSync(p, 'utf8');
  if (was.split(from).length !== 2) throw new Error(`${path} holds ${was.split(from).length - 1} of ${JSON.stringify(from)}, not 1: update the edit in this test`);
  writeFileSync(p, was.replace(from, to));
};
const CASES: { name: string; prepare?: (dir: string) => void; says: string[] }[] = [
  { name: 'control: no edit', says: [] },
  { name: 'plan: one padding of one component moves a step', prepare: edit('packages/engine/components/badge.ts', "'size.medium.contained.status.pad-x': 'space.150'", "'size.medium.contained.status.pad-x': 'space.100'"), says: ['badge: its plan changed'] },
  { name: 'engine: the layout helper the executor runs orders a set\'s columns the other way', prepare: edit('packages/engine/anatomy-figma.ts', '    col: colKey ? cols.indexOf(must(valsAt(i)[colKey]', '    col: colKey ? cols.length - 1 - cols.indexOf(must(valsAt(i)[colKey]'), says: ['badge: drawn differently', 'divider: drawn differently', 'title: drawn differently'] },
  { name: 'executor: the padding inside a set is 1px less', prepare: edit('apps/plugin/src/write-components.ts', '  const PAD = 24;\n  const cellOf', '  const PAD = 23;\n  const cellOf'), says: ['badge: drawn differently', 'divider: drawn differently', 'title: drawn differently'] },
  { name: 'fail closed: a base that does not load', prepare: edit('apps/plugin/src/write-components.ts', 'export const SET_GAP = 160;', 'export const SET_GAP = ;'), says: ['the comparison did not run'] },
];
for (const c of CASES) {
  const { problems, drawn } = await measureAddition(REPO, 'HEAD', DEFS, c.prepare);
  const right = c.says.length === 0 ? problems.length === 0 && drawn === 3
    : c.says.every((s) => problems.some((p) => p.startsWith(s))) && problems.every((p) => c.says.some((s) => p.startsWith(s)));
  ok(right, `${c.name}: ${problems.length ? problems.join(' | ').slice(0, 220) : `${drawn} components the same`}`);
}
const none = await measureAddition(REPO, 'HEAD', ['no-such-component']);
ok(none.problems.length === 1 && none.problems[0]!.startsWith('not compared'), `fail closed: a comparison of nothing is not a pass (${none.problems.join(' | ')})`);

// ---- what the code may add -------------------------------------------------------------------------------------------
const list = (ids: string): string => `export const CANVAS_FURNITURE: ReadonlySet<string> = new Set([${ids}]);`;
const T = [`${ADDITIVE_TABLE} (engine, run by the executor)`];
ok(JSON.stringify(idsOf(list("'a', 'b'"))) === '["a","b"]' && idsOf(list("'a', ...more")) === null && idsOf('export const X = 1;') === null, 'ids: only string literals in one Set are a list');
ok(additionGap(T, list("'a'"), list("'a', 'n'"), ['a', 'b']) === null, 'code: a new component on the list is an addition');
ok(/it adds b, which the base already has/.test(additionGap(T, list("'a'"), list("'a', 'b'"), ['a', 'b']) ?? ''), 'code: a component the base has is not');
ok(/takes a out/.test(additionGap(T, list("'a'"), list("'n'"), ['a']) ?? ''), 'code: a component taken off the list is not');
ok(/beside the list: x\.ts#y/.test(additionGap([...T, 'x.ts#y'], list("'a'"), list("'a', 'n'"), ['a']) ?? ''), 'code: any other change is not');
ok(additionGap(T, undefined, list("'a'"), ['a']) !== null, 'code: a list the base does not have is not');

console.log(failed ? `✗ ${failed} of ${executed} failed` : `✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
