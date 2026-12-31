/**
 * Start in a file that is set up (#5484, Q-FR4 A): what the summary's figures say.
 *
 *   npx tsx apps/studio/test-start-summary.ts
 *
 * INDEPENDENCE (docs/34). The words and dates are typed here from the approved drawing. What is drawn is held by
 * `test:start` (`test-start-screen.mjs` §14).
 *
 * Mutations this fails by name (`state/start-summary.ts`): `due === 0` read for null → `before the file is compared`; the
 * `bad` filter dropped → `a failed run`; `here` ignored → `this window’s own run`.
 */
import { brandNames, lastChange, summaryStats, type SummaryRead } from './src/state/start-summary';

let failed = 0, executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.log(`  ✗ ${label}\n      got ${JSON.stringify(a)}\n      want ${JSON.stringify(b)}`); }
};
const NOW = new Date(2026, 11, 30, 15, 0);
const read = (more: Partial<SummaryRead> = {}): SummaryRead => ({ brands: ['Aurora'], color: '#5e4bc3', present: 12, total: 76, due: 0, last: { at: new Date(2026, 11, 23, 9).toISOString(), by: 'Sam', you: false }, ...more });

eq(summaryStats(read(), NOW), [['12 of 76', 'components in this file'], ['Up to date', 'checked just now'], ['Dec 23', 'last updated, by Sam']], 'a teammate’s set-up file, as the drawing has it');
eq(summaryStats(read({ due: null }), NOW)[1], ['Checking…', 'comparing the file'], 'before the file is compared, it doesn’t claim to be up to date');
eq(summaryStats(read({ due: 'unread' }), NOW)[1], ['Not checked', 'Prism3 couldn’t compare the file'], 'a comparison that failed is not up to date');
eq([brandNames(['Aurora']), brandNames(['Aurora', 'Harbor']), brandNames(['A', 'B', 'C'])], ['Aurora', 'Aurora and Harbor', 'A, B and C'], 'every brand, named');
eq(summaryStats(read({ due: 3 }), NOW)[1], ['3 to update', 'listed in Updates'], 'what waits, counted');
eq(summaryStats(read({ last: null }), NOW).length, 2, 'no History, no last update');
eq(summaryStats(read({ last: { at: new Date(2026, 11, 30, 9).toISOString(), by: 'Sam', you: true } }), NOW)[2], ['Today', 'last updated, by you'], 'today, and your own');
eq(summaryStats(read({ last: { at: new Date(2025, 2, 4).toISOString(), by: 'Sam', you: false } }), NOW)[2][0], 'Mar 4, 2025', 'another year says which');
const KEPT = [{ at: '2026-12-20T10:00:00Z', by: 'Sam', kind: 'ok' }, { at: '2026-12-28T10:00:00Z', by: 'Kit', kind: 'bad' }, { at: '2026-12-23T10:00:00Z', by: 'Lee', kind: 'warn' }];
eq(lastChange(KEPT, 'Ada', []), { at: '2026-12-23T10:00:00Z', by: 'Lee', you: false }, 'a failed run isn’t the last update');
eq(lastChange(KEPT, 'Ada', [{ at: '2026-12-30T10:00:00Z', by: 'Ada', kind: 'ok' }, { at: '2026-12-31T10:00:00Z', by: 'Ada', kind: 'bad' }]), { at: '2026-12-30T10:00:00Z', by: 'Ada', you: true }, 'this window’s own run counts');
eq(lastChange([], 'Ada', []), null, 'none');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed || executed < 11) process.exit(1);
