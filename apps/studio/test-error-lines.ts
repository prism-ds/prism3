/**
 * A smoke catch that reports an error briefly keeps its "why it never became actionable:" line (#4698).
 *
 *   npx tsx apps/studio/test-error-lines.ts
 *
 * #4679 added a line to a timed-out action's error, read off the page at the timeout: what covered the control, what
 * moved it, or that the page rendered no frame. Four catches in `test-smoke.mjs` printed only an error's first line,
 * so an action that timed out inside one of them failed as a bare "Timeout 5000ms exceeded.", the line dropped. Each
 * now goes through `firstLineAndWhy` (`test-hooks.mjs`): the first line, then the WHY line whole.
 *
 * Two halves, so neither can pass for the other:
 *   · THE HELPER, on errors built here in Playwright's shape with the words typed: a multi-line error keeps its WHY
 *     line whole and last, an error without one reads as its first line alone, color codes and indentation do not hide
 *     the line, and a thrown string works the same.
 *   · EACH CATCH PATH, read off `test-smoke.mjs`: each of the four catches, found by words of its own, routes its error
 *     through `firstLineAndWhy`, and no line in the file formats an error by its first line alone. The smoke catches run
 *     only against a built bundle in Chromium, so they are read here, not run.
 *
 * INDEPENDENT OF THE SUBJECT (docs/34). The expected strings are typed below, never built with `WHY` or the helper.
 *
 * Mutations that fail here by name (each after a `wip:` commit):
 *   · `firstLineAndWhy` returning `lines[0]` alone → `#4698 a timed-out click keeps its why line, whole and last`;
 *   · one smoke catch put back to `String(e?.message ?? e).split('\n')[0]` → `#4698 the catch for the Remove click keeps
 *     the why line` (or the catch whose words it carries) and `#4698 no line of test-smoke.mjs formats an error by its first
 *     line alone`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firstLineAndWhy } from './test-hooks.mjs';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// THE HELPER.
const reading = 'the page still renders frames; it is covered at its center by <div class="p3-cover">';
const timedOut = new Error([
  'locator.click: Timeout 5000ms exceeded.',
  'Call log:',
  "  - waiting for locator('[data-p3=\"bp-remove\"]').nth(1)",
  '  -   locator resolved to <button data-p3="bp-remove">Remove</button>',
  '  - attempting click action',
  '  -   <div class="p3-cover"></div> intercepts pointer events',
  `why it never became actionable: ${reading}`,
].join('\n'));
const said = firstLineAndWhy(timedOut);
ok(said === `locator.click: Timeout 5000ms exceeded. · why it never became actionable: ${reading}`,
  `#4698 a timed-out click keeps its why line, whole and last (${said.slice(-120)})`);
const plain = firstLineAndWhy(new Error('ENOENT: no such file or directory\n    at open (node:fs)'));
ok(plain === 'ENOENT: no such file or directory', `#4698 an error with no why line reads as its first line alone (${plain})`);
const colored = firstLineAndWhy(new Error(`\u001b[31mlocator.scrollIntoViewIfNeeded: Timeout 3000ms exceeded.\u001b[39m\nCall log:\n    why it never became actionable: the page renders no frame`));
ok(colored === 'locator.scrollIntoViewIfNeeded: Timeout 3000ms exceeded. · why it never became actionable: the page renders no frame',
  `#4698 color codes and indentation do not hide the why line (${colored})`);
const thrown = firstLineAndWhy('page.evaluate: Target closed\nwhy it never became actionable: the page renders no frame');
ok(thrown === 'page.evaluate: Target closed · why it never became actionable: the page renders no frame', `#4698 a thrown string keeps its why line too (${thrown})`);

// EACH CATCH PATH, in test-smoke.mjs.
const SMOKE = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'test-smoke.mjs'), 'utf8').split('\n');
const CATCHES: Array<[string, string]> = [
  ['an unreadable download', 'unread.push(`${name}: '],
  ['the settle read before a click', '.catch((e) => ({ ok: false, why: '],
  ['a click that did not land', 'did not land — '],
  ['the Remove click', 'thrown8.push(`Remove: '],
];
for (const [what, words] of CATCHES) {
  const at = SMOKE.filter((l) => l.includes(words));
  ok(at.length === 1 && at[0]!.includes('firstLineAndWhy(e)'),
    `#4698 the catch for ${what} keeps the why line: its one line routes the error through firstLineAndWhy (${at.length} line(s): ${at.map((l) => l.trim().slice(0, 100)).join(' | ') || 'none'})`);
}
const FIRST_ONLY = /(\.message\b|\be\)).*\.split\(\s*['"`]\\n['"`]\s*\)\s*\[0\]/;
const firstOnly = SMOKE.flatMap((l, i) => (FIRST_ONLY.test(l) ? [`line ${i + 1}: ${l.trim().slice(0, 100)}`] : []));
ok(firstOnly.length === 0, `#4698 no line of test-smoke.mjs formats an error by its first line alone${firstOnly.length ? ` — ${firstOnly.join('; ')}` : ''}`);
// The pattern itself, on the spelling the four catches used, so a pattern that stopped matching cannot pass as none found.
ok(FIRST_ONLY.test("ok(false, `x — ${String(e?.message ?? e).split('\\n')[0]}`);"), '#4698 the first-line-only pattern matches the spelling the catches used');

console.log(`\n${executed - failed}/${executed} passed`);
if (executed !== 10) { console.error(`expected 10 arms, ran ${executed}`); process.exit(1); }
if (failed) process.exit(1);
