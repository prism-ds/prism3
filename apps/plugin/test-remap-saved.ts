/**
 * Remap's saved matches (#5563): what the file keeps of a run, and what it reads back.
 *
 *   npx tsx apps/plugin/test-remap-saved.ts
 *
 * INDEPENDENCE (docs/34). Every match, run and expected record is typed here; the byte limit is Figma's own, 100 kB an entry.
 *
 * Mutations this fails by name (`remap-saved.ts`): a match made again kept beside the old one → `again/…`; `answer` left out of
 * the key → `place/…`; the cut by size dropped → `size/…`; the format not checked, or a match that
 * doesn't say what its role was taken → `bad/…`; what the role was before dropped → `gave/…`; `count` not raised → `runs/…`.
 */
import { MATCHES_MAX, keepMatches, readMatches } from './src/remap-saved';
import type { SavedMatch } from './src/layer-scan-types';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)?.slice(0, 400)}`); }
};
const m = (value: SavedMatch['value'], role: string, answer = 'near|v1', group = 'fill', gave = ['#fefefe']): SavedMatch => ({ group, value, answer, role, gave });
const run = (name: string, changed: number, day = 20) => ({ name, changed, at: `2026-12-${day}T10:00:00.000Z` });

eq(readMatches(''), { matches: [], runs: [], count: 0 }, '#5563 bad/a file with no record has no matches');
const one = keepMatches('', run('Cart', 96), [m('#ffffff', 'b/color/background/primary'), m(16, 'b/space/200', 'exact|s', 'space')]);
eq(readMatches(one), { matches: [m('#ffffff', 'b/color/background/primary'), m(16, 'b/space/200', 'exact|s', 'space')], runs: [run('Cart', 96)], count: 1 }, '#5563 runs/a run keeps its matches and its own line');
const two = readMatches(keepMatches(one, run('Payment', 64, 21), [m('#ffffff', 'b/color/background/secondary'), m('#ffffff', 'b/color/text/primary', 'near|v1', 'ink')]));
eq(two.matches.map((x) => [x.group, x.value, x.role]), [['fill', '#ffffff', 'b/color/background/secondary'], ['ink', '#ffffff', 'b/color/text/primary'], ['space', 16, 'b/space/200']], '#5563 again/a match made again replaces the old one; the same color as text is its own; the rest stay');
eq([two.runs.map((r) => r.name), two.count], [['Payment', 'Cart'], 2], '#5563 runs/the newest run is first');
eq(readMatches(keepMatches(one, run('x', 1), [m('#ffffff', 'b/other', 'near|v9')])).matches.filter((x) => x.value === '#ffffff').length, 2, '#5563 place/one value given different roles in different places keeps both');
const gave = (role: string, now: string): unknown => readMatches(keepMatches(one, run('x', 1), [m('#ffffff', role, 'near|v1', 'fill', [now])])).matches[0]!.gave;
eq([gave('b/color/background/primary', '#101010'), gave('b/color/background/secondary', '#101010')], [['#101010', '#fefefe'], ['#101010']], '#5563 gave/the same role matched where it is another color keeps both; another role starts again');
let raw = '';
for (let i = 0; i < 5; i++) raw = keepMatches(raw, run(`f${i}`, i, 10 + i), [m(i, 'r')]);
eq([readMatches(raw).runs.map((r) => r.name), readMatches(raw).count], [['f4', 'f3', 'f2'], 5], '#5563 runs/three runs are listed, and every one is counted');

const many = readMatches(keepMatches(one, run('big', 9), Array.from({ length: 900 }, (_, i) => m(i, 'r'))));
eq([many.matches.length, many.matches[0]!.value], [MATCHES_MAX, 0], '#5563 size/the newest are kept, up to the most a file keeps');
const long = keepMatches('', run('big', 9), Array.from({ length: 300 }, (_, i) => m(i, `é${'x'.repeat(600)}`)));
eq([Buffer.byteLength(long) < 100_000, readMatches(long).matches.length > 50], [true, true], '#5563 size/a record is never larger than Figma takes');

eq(['nonsense', '[]', '{"format":2,"matches":[{"group":"fill","value":"#fff","answer":"","role":"r"}]}'].map((x) => readMatches(x).matches.length), [0, 0, 0], '#5563 bad/a record of another kind reads as none');
eq(readMatches(JSON.stringify({ format: 1, count: 'x', runs: [{ name: 'a' }, run('ok', 2)], matches: [null, { group: 'fill' }, m('#000000', 'r'), { ...m('#111111', 'r'), role: '' }, { ...m('#222222', 'r'), gave: [] }, { ...m('#333333', 'r'), gave: undefined }] })), { matches: [m('#000000', 'r')], runs: [run('ok', 2)], count: 1 }, '#5563 bad/what does not read as a match or a run is dropped alone');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
