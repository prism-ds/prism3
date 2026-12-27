/**
 * THE PROOF THAT A NEW COMPONENT CHANGES NO EXISTING ONE CATCHES A SMALL CHANGE (#5976, choice 4 B).
 *
 * `addition-proof.ts` exports a base and compares it with this tree. Each case here exports HEAD, makes one small edit in
 * that export, and asks the real comparison about a few components. The edit stands for a change hidden in a PR that only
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
const CASES: { name: string; defs?: string[]; prepare?: (dir: string) => void; says: string[] }[] = [
  { name: 'control: no edit', says: [] },
  { name: 'plan: one padding of one component moves a step', prepare: edit('packages/engine/components/badge.ts', "'size.medium.contained.status.pad-x': 'space.150'", "'size.medium.contained.status.pad-x': 'space.100'"), says: ['badge: its plan changed'] },
  // One comparison for four ways a PR can touch what others share, because each names its own component.
  { name: 'plan: a nested part, a slot, a text style and an icon each move', defs: ['checkbox-row', 'tag-group', 'title', 'icon'], prepare: (dir) => {
    edit('packages/engine/components/checkbox-row.ts', "variant: { selection: 'unchecked', state: 'rest', status: 'default' }", "variant: { selection: 'checked', state: 'rest', status: 'default' }")(dir);
    edit('packages/engine/components/tag-group.ts', 'slotSettings: { minChildren: 1,', 'slotSettings: { minChildren: 2,')(dir);
    edit('packages/engine/components/title.ts', "'size.small.label.regular.text': 'type.label.sm.default'", "'size.small.label.regular.text': 'type.label.md.default'")(dir);
    edit('packages/engine/icon-glyphs.ts', "'arrow-down': \"M12.9999 16.1716", "'arrow-down': \"M12.9999 16.1717")(dir);
  }, says: ['checkbox-row: its plan changed', 'tag-group: its plan changed', 'title: its plan changed', 'icon: its plan changed', 'rtl/checkbox-row: its right-to-left set changed'] },
  { name: 'right to left: a mirrored row keeps its start edge, and no left-to-right set moves', defs: ['checkbox-row'], prepare: edit('packages/engine/rtl-layout.ts', 'out.primaryAxisAlignItems = swapEdge(n.primaryAxisAlignItems)', 'out.primaryAxisAlignItems = n.primaryAxisAlignItems'), says: ['rtl/checkbox-row: its right-to-left set changed'] },
  { name: 'engine: the layout helper the executor runs orders a set\'s columns the other way', prepare: edit('packages/engine/anatomy-figma.ts', '    col: colKey ? cols.indexOf(must(valsAt(i)[colKey]', '    col: colKey ? cols.length - 1 - cols.indexOf(must(valsAt(i)[colKey]'), says: ['badge: drawn differently', 'divider: drawn differently', 'title: drawn differently'] },
  { name: 'executor: the padding inside a set is 1px less', prepare: edit('apps/plugin/src/write-components.ts', '  const PAD = 24;\n  const cellOf', '  const PAD = 23;\n  const cellOf'), says: ['badge: drawn differently', 'divider: drawn differently', 'title: drawn differently'] },
  { name: 'fail closed: a base that does not load', prepare: edit('apps/plugin/src/write-components.ts', 'export const SET_GAP = 160;', 'export const SET_GAP = ;'), says: ['the comparison did not run'] },
];
for (const c of CASES) {
  const { problems, drawn } = await measureAddition(REPO, 'HEAD', c.defs ?? DEFS, c.prepare);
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
ok(additionGap(T, list("'a'"), list("'a', 'n'"), ['a', 'b'], ['a', 'b', 'n']) === null, 'code: a new component on the list is an addition');
ok(/it adds b, which the base already has/.test(additionGap(T, list("'a'"), list("'a', 'b'"), ['a', 'b'], ['a', 'b']) ?? ''), 'code: a component the base has is not');
ok(/adds rtl\/a, which is not a component's id/.test(additionGap(T, list("'a'"), list("'a', 'n', 'rtl/a'"), ['a'], ['a', 'n']) ?? ''), "code: an existing set's name that is no component's id is not");
ok(/takes a out/.test(additionGap(T, list("'a'"), list("'n'"), ['a'], ['a', 'n']) ?? ''), 'code: a component taken off the list is not');
ok(/beside the list: x\.ts#y/.test(additionGap([...T, 'x.ts#y'], list("'a'"), list("'a', 'n'"), ['a'], ['a', 'n']) ?? ''), 'code: any other change is not');
ok(additionGap(T, undefined, list("'a'"), ['a'], ['a']) !== null, 'code: a list the base does not have is not');

console.log(failed ? `✗ ${failed} of ${executed} failed` : `✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
