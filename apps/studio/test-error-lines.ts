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
 * #4710 carried the same gap past the smoke: seven catches in `test-export-parity.mjs` wrap `exportFrom`, which drives the
 * page through `hooks.click`, and one each in `test-plays-the-data.ts`, `plugin/test-build-verdict.mjs` and
 * `plugin/test-start-screen.mjs` printed the first line alone. They go through `firstLineAndWhy` too.
 *
 * Two halves, so neither can pass for the other:
 *   · THE HELPER, on errors built here in Playwright's shape with the words typed: a multi-line error keeps its WHY
 *     line whole and last, an error without one reads as its first line alone, color codes and indentation do not hide
 *     the line, and a thrown string works the same.
 *   · EACH CATCH PATH, read off the suites: every suite that imports `test-hooks.mjs` (read off `apps/studio/` and
 *     `apps/plugin/`) is placed in the typed SCOPE, scanned or held for a named issue (`test-chrome.mjs`, #4708). Each
 *     known catch, found by words of its own, routes its error through `firstLineAndWhy`, and no line of a scanned suite
 *     formats an error by its first line alone, spelled `.split('\n')[0]`, `.split(/\n/)[0]` or `.split(…).shift()`.
 *     These catches run only against a built bundle in Chromium, so they are read here, not run.
 *
 * INDEPENDENT OF THE SUBJECT (docs/34). The expected strings are typed below, never built with `WHY` or the helper.
 *
 * Mutations that fail here by name (each after a `wip:` commit):
 *   · `firstLineAndWhy` returning `lines[0]` alone → `#4698 a timed-out click keeps its why line, whole and last`;
 *   · one smoke catch put back to `String(e?.message ?? e).split('\n')[0]` → `#4698 the catch for the Remove click keeps
 *     the why line` (or the catch whose words it carries) and `#4698 no line of test-smoke.mjs formats an error by its first
 *     line alone`;
 *   · one export-parity catch put back to `e.message.split('\n')[0]` → `#4710 the catch for the metadata-On export
 *     (studio/test-export-parity.mjs) keeps the why line` and `#4710 no line of studio/test-export-parity.mjs formats an
 *     error by its first line alone`;
 *   · a new suite importing `test-hooks.mjs` left out of SCOPE → `#4710 every suite that imports test-hooks.mjs is placed
 *     in SCOPE`.
 */
import { readFileSync, readdirSync } from 'node:fs';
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

// EACH CATCH PATH. Every suite that imports test-hooks.mjs drives the page through `hooks.click`, so any catch in it may
// hold a WHY line. SCOPE is typed here; the suites are read off the two directories, so a new hooked suite fails below
// until it is placed in SCOPE, and one that left would fail as gone (a scope asserted represented, not counted).
const HERE = dirname(fileURLToPath(import.meta.url));
const SCOPE: Record<string, 'scan' | string> = {
  'studio/test-smoke.mjs': 'scan',
  'studio/test-export-parity.mjs': 'scan',
  'studio/test-plays-the-data.ts': 'scan',
  'plugin/test-build-verdict.mjs': 'scan',
  'plugin/test-start-screen.mjs': 'scan',
  'plugin/test-style-guides-page.mjs': 'scan',
  // Not scanned yet: its three first-line catches are #4708's, filed and open. Scan it in the PR that fixes them.
  'studio/test-chrome.mjs': '#4708',
};
const IMPORTS_HOOKS = /\bfrom\s+['"](?:\.\/|\.\.\/studio\/)test-hooks\.mjs['"]/;
const hooked = ['studio', 'plugin'].flatMap((d) => readdirSync(join(HERE, '..', d))
  .filter((f) => /^test-.*\.(?:mjs|ts)$/.test(f) && f !== 'test-error-lines.ts')
  .filter((f) => IMPORTS_HOOKS.test(readFileSync(join(HERE, '..', d, f), 'utf8')))
  .map((f) => `${d}/${f}`)).sort();
const typed = Object.keys(SCOPE).sort();
ok(JSON.stringify(hooked) === JSON.stringify(typed),
  `#4710 every suite that imports test-hooks.mjs is placed in SCOPE, and SCOPE names no other (read ${hooked.length}: ${hooked.join(', ')}; typed ${typed.length}${
    hooked.filter((f) => !typed.includes(f)).map((f) => `; unplaced ${f}`).join('')}${typed.filter((f) => !hooked.includes(f)).map((f) => `; gone ${f}`).join('')})`);
const lines = (f: string): string[] => readFileSync(join(HERE, '..', f), 'utf8').split('\n');

// Each known catch, found by words of its own, routes its error through firstLineAndWhy.
const CATCHES: Array<[string, string, string, string]> = [
  ['#4698', 'studio/test-smoke.mjs', 'an unreadable download', 'unread.push(`${name}: '],
  ['#4698', 'studio/test-smoke.mjs', 'the settle read before a click', '.catch((e) => ({ ok: false, why: '],
  ['#4698', 'studio/test-smoke.mjs', 'a click that did not land', 'did not land — '],
  ['#4698', 'studio/test-smoke.mjs', 'the Remove click', 'thrown8.push(`Remove: '],
  ['#4710', 'studio/test-export-parity.mjs', 'the web export', '`${id}: the web export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the plugin export', '`${id}: the plugin export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the web theme export', '`${id}: the web ${theme} export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the plugin theme export', '`${id}: the plugin ${theme} export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the spaced-id web export', '`spaced id: the web ${theme} export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the spaced-id plugin export', '`spaced id: the plugin ${theme} export ran — '],
  ['#4710', 'studio/test-export-parity.mjs', 'the metadata-On export', 'export with metadata On ran — '],
  ['#4710', 'studio/test-plays-the-data.ts', 'a Motion run that stopped', ': the run reached its end ('],
  ['#4710', 'plugin/test-build-verdict.mjs', "Update file's checklist", "Update file's checklist could not be driven — "],
  ['#4710', 'plugin/test-start-screen.mjs', 'the shape slider nudge', 'return { v0: null, v1: null, moved: false, err: '],
];
for (const [tag, file, what, words] of CATCHES) {
  const at = lines(file).filter((l) => l.includes(words));
  ok(at.length === 1 && at[0]!.includes('firstLineAndWhy('),
    `${tag} the catch for ${what} (${file}) keeps the why line: its one line routes the error through firstLineAndWhy (${at.length} line(s): ${at.map((l) => l.trim().slice(0, 100)).join(' | ') || 'none'})`);
}

// No scanned line formats an error by its first line alone, in any of the spellings below.
const FIRST_ONLY = /(\.message\b|\be\)|\bx\)).*\.split\(\s*(?:['"`]\\n['"`]|\/\\n\/)\s*\)\s*(?:\[0\]|\.shift\(\))/;
for (const [file, how] of Object.entries(SCOPE)) {
  if (how !== 'scan') continue;
  const firstOnly = lines(file).flatMap((l, i) => (FIRST_ONLY.test(l) ? [`line ${i + 1}: ${l.trim().slice(0, 100)}`] : []));
  ok(firstOnly.length === 0, `${file === 'studio/test-smoke.mjs' ? '#4698' : '#4710'} no line of ${file} formats an error by its first line alone${firstOnly.length ? ` — ${firstOnly.join('; ')}` : ''}`);
}
// The pattern itself, on each spelling it is meant to catch, so a pattern that stopped matching cannot pass as none found.
ok(FIRST_ONLY.test("ok(false, `x — ${String(e?.message ?? e).split('\\n')[0]}`);"), '#4698 the first-line-only pattern matches the spelling the catches used');
const SPELLINGS = [
  "ok(false, `x — ${e.message.split('\\n')[0]}`);",
  "ok(false, `x — ${String(e).split(\"\\n\")[0]}`);",
  "ok(false, `x — ${String(e?.message ?? e).split(/\\n/)[0]}`);",
  "ok(false, `x — ${e.message.split('\\n').shift()}`);",
  "ok(false, `x — ${String(e).split(/\\n/).shift()}`);",
  "ok(false, `x (${(x as Error).message.split('\\n')[0]})`);",
];
const missed = SPELLINGS.filter((l) => !FIRST_ONLY.test(l));
ok(missed.length === 0, `#4710 the first-line-only pattern matches the split('\\n')[0], split(/\\n/)[0] and .shift() spellings${missed.length ? ` — missed: ${missed.join(' | ')}` : ''}`);
ok(!FIRST_ONLY.test('ok(false, `x — ${firstLineAndWhy(e)}`);'), '#4710 the first-line-only pattern does not match a catch that goes through firstLineAndWhy');

console.log(`\n${executed - failed}/${executed} passed`);
if (executed !== 28) { console.error(`expected 28 arms, ran ${executed}`); process.exit(1); }
if (failed) process.exit(1);
