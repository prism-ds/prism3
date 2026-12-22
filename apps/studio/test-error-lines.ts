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
 *     `apps/plugin/`) is placed in the typed SCOPE, scanned or held for a named issue (none held since #4708 scanned
 *     `test-chrome.mjs`, whose case catches report through its own `stopped()`). Each
 *     known catch, found by words of its own, routes its error through `firstLineAndWhy`, and no line of a scanned suite
 *     formats an error by its first line alone: a split on a newline taking `[0]`, `.shift()`, `.at(0)` or
 *     `.slice(0, 1)`, with any binding, `/\r?\n/` and a limit argument included, a slice up to the first newline, or a
 *     declaration destructuring the split's first element alone (#4733, #4790). The pattern is pinned by hand-typed lines
 *     it must match and lines it must not. These catches run only against a built bundle in Chromium, so they are read
 *     here, not run.
 *
 * LEFT OUT OF `FIRST_ONLY`, on purpose (#4790). The pattern reads one line at a time, so:
 *   · a cut on a local that holds the message, `const msg = String(e); … msg.split('\n')[0]`. The subject and the cut sit
 *     on different lines, and matching the cut on any bare identifier would flag every first-line split in the suites,
 *     error or not. The per-catch arms above, which pin each known catch by its words, are what hold this case;
 *   · a slice whose `indexOf` subject nests parentheses more than two deep. Two levels cover `String(e?.message ?? e)`
 *     and `String((e as Error).message)`; deeper would need a parser, not a pattern;
 *   · destructuring without a declaration, `[head] = e.message.split('\n');`. Requiring `const`, `let` or `var` keeps an
 *     index assignment of the whole split, `lines[i] = e.message.split('\n');`, from matching;
 *   · spellings no suite or issue has shown (`substring`, `splice`, a slice to a stored index). Each joins with its own
 *     typed line when one turns up, rather than being guessed at here.
 *   · `bounded()`'s THREW PATH (test-bounded.mjs), run against a stand-in page: a caller's action, `hooks.click(…)`
 *     among them, can throw with a WHY line, and the failure it reports keeps that line whole (#4733).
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
 *     in SCOPE`;
 *   · `FIRST_ONLY` put back to its #4730 form → each `#4733 the first-line-only pattern matches …` arm, by spelling;
 *   · `FIRST_ONLY` put back to its #4789 form → each `#4790 the first-line-only pattern matches …` arm, by spelling;
 *   · `BALANCED` widened to `.*` → `#4790 the first-line-only pattern does not match a length cap, then an indexOf on
 *     another value`; `TAKES_FIRST`'s `.slice(0, 1)` widened to any count → `… does not match a slice that keeps two
 *     lines`; the destructure's brackets let take a comma → `… does not match a destructure that keeps a second line`;
 *   · `bounded()`'s threw path put back to `String(out?.message ?? out).split('\n')[0]` → `#4733 bounded() reports a
 *     thrown input with its why line, whole`;
 *   · #3149's case catch in test-chrome put back to `String(e?.message ?? e).split('\n')[0]` → `#4708 every case catch in
 *     studio/test-chrome.mjs reports through stopped()` and `#4710 no line of studio/test-chrome.mjs formats an error by
 *     its first line alone`;
 *   · a case catch in another wording (#2194's `the case stopped at "${step}"`, or #3013's `${where}: ${step}:`) kept to
 *     its first line, `${String(e?.message ?? e).slice(0, 200)}` → `#4708 every case catch in studio/test-chrome.mjs
 *     reports through stopped()`, naming the line;
 *   · the exempt askPair dead-page line reworded → `#4708 the case catch exempt as printing no error (…) is one held line`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeBounded } from './test-bounded.mjs';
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
  // #2229: the stall test reads the guard's own refusal; its one catch returns the whole message.
  'studio/test-hooks-stall.mjs': 'scan',
  'studio/test-export-parity.mjs': 'scan',
  'studio/test-plays-the-data.ts': 'scan',
  'plugin/test-build-verdict.mjs': 'scan',
  'plugin/test-start-screen.mjs': 'scan',
  'plugin/test-style-guides-page.mjs': 'scan',
  // Scanned since #4708, which routed its three first-line catches through `stopped()` and `firstLineAndWhy`.
  'studio/test-chrome.mjs': 'scan',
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
  ['#4710', 'studio/test-plays-the-data.ts', 'a shapes run that stopped', ': the shapes were read to the end ('],
  ['#4710', 'plugin/test-build-verdict.mjs', "Update file's checklist", "Update file's checklist could not be driven — "],
  ['#4710', 'plugin/test-start-screen.mjs', 'the shape slider nudge', 'return { v0: null, v1: null, moved: false, err: '],
  ['#4708', 'studio/test-chrome.mjs', "the Update file button's reading", '}).catch((e) => `unreadable ('],
];
for (const [tag, file, what, words] of CATCHES) {
  const at = lines(file).filter((l) => l.includes(words));
  ok(at.length === 1 && at[0]!.includes('firstLineAndWhy('),
    `${tag} the catch for ${what} (${file}) keeps the why line: its one line routes the error through firstLineAndWhy (${at.length} line(s): ${at.map((l) => l.trim().slice(0, 100)).join(' | ') || 'none'})`);
}

// #4708: test-chrome's case-level catches report through its own `stopped()`, which keeps the WHY line and the call log's
// reason (more than `firstLineAndWhy`). A case catch is read two ways, so no wording hides one: every `ok(false, …)` in
// the body of a `catch (id) {` block (the body runs to the first line indented no deeper than the `catch`), and every
// `ok(false, …)` that says a case stopped, in any wording ("at a step that threw", "at "${step}"", "—", "the no-card
// case …"), wherever it sits. Each routes its error through `stopped(`. A catch that prints no error at all is exempt by
// a typed list, each entry held to one line. The count is over a typed floor, the count measured when #4708's fix
// landed, so catches reworded or restructured out of view cannot pass as none found.
{
  const CASE_CATCH_FLOOR = 205;
  const NO_ERROR_PRINTED: string[] = [
    // askPair's dead page after its click (#2167): the context is closed and the arm skipped; the click's own catch,
    // just below it, reports the error through stopped().
    'askPair: the page rendered no frame after the click failed',
  ];
  const src = lines('studio/test-chrome.mjs');
  const indent = (l: string): number => /^\s*/.exec(l)![0].length;
  const net = (l: string): number => (l.match(/\{/g) ?? []).length - (l.match(/\}/g) ?? []).length;
  const held = new Map<number, string>();
  src.forEach((l, i) => {
    const m = /\bcatch \(([A-Za-z_$][\w$]*)\) \{/.exec(l);
    if (!m) return;
    const rest = l.slice(m.index + m[0].length);
    const body: Array<[number, string]> = [[i, rest]];
    if (net(rest) >= 0) {
      for (let j = i + 1; j < src.length && (src[j]!.trim() === '' || indent(src[j]!) > indent(l)); j++) body.push([j, src[j]!]);
    }
    for (const [j, b] of body) if (/\bok\(false,/.test(b)) held.set(j + 1, m[1]!);
  });
  src.forEach((l, i) => { if (/\bok\(false,/.test(l) && /\bcase stopped\b/.test(l) && !held.has(i + 1)) held.set(i + 1, ''); });
  const exempt = NO_ERROR_PRINTED.map((w) => [w, [...held.keys()].filter((n) => src[n - 1]!.includes(w))] as const);
  for (const [w, at] of exempt) {
    ok(at.length === 1, `#4708 the case catch exempt as printing no error ("${w}") is one held line (${at.length} found)`);
  }
  const cases = [...held].filter(([n]) => !exempt.some(([, at]) => at.includes(n)));
  const bare = cases.filter(([n, id]) => !src[n - 1]!.includes(`stopped(${id || ''}`));
  ok(cases.length >= CASE_CATCH_FLOOR && bare.length === 0, `#4708 every case catch in studio/test-chrome.mjs reports through stopped() (${cases.length} catches, floor ${CASE_CATCH_FLOOR}${
    bare.length ? `; not through it: ${bare.map(([n]) => `line ${n}: ${src[n - 1]!.trim().slice(0, 100)}`).join('; ')}` : ''})`);
}

// No scanned line formats an error by its first line alone, in any of the spellings below. The subject is an error's
// `.message` or any value closed in parentheses (`String(err)`, `(x as Error)`), under any binding name (#4733); the cut
// is a split on '\n', "\n", /\n/ or /\r?\n/, with or without a limit, taking [0] (spaces inside the brackets allowed),
// .shift(), .at(0) or .slice(0, 1) (#4790), or a slice up to the first '\n' whose indexOf may sit on a subject closed
// in up to two levels of parentheses, `String(e?.message ?? e)` among them (#4790). A declaration that destructures the
// split's first element alone, `const [head] = e.message.split('\n');`, counts too (#4790).
const NL = String.raw`(?:['"${'`'}](?:\\r)?\\n['"${'`'}]|\/(?:\\r\?)?\\n\/)`;
const SPLIT = String.raw`\.split\(\s*${NL}\s*(?:,\s*\d+\s*)?\)`;
const SUBJECT = String.raw`(?:\.message\b|\b[A-Za-z_$][\w$]*\))`;
const TAKES_FIRST = String.raw`(?:\[\s*0\s*\]|\.shift\(\)|\.at\(\s*0\s*\)|\.slice\(\s*0\s*,\s*1\s*\))`;
// The slice's second argument up to its indexOf: no parenthesis left open, nested at most two deep, so a length cap
// (`slice(0, 120)`) closes the slice before any later indexOf on the line can be reached.
const BALANCED = String.raw`(?:[^()]|\((?:[^()]|\([^()]*\))*\))*`;
const FIRST_ONLY = new RegExp(String.raw`${SUBJECT}.*(?:${SPLIT}\s*${TAKES_FIRST}|\.slice\(\s*0\s*,${BALANCED}\.indexOf\(\s*${NL}\s*\)\s*\))`
  + String.raw`|\b(?:const|let|var)\s+\[\s*[A-Za-z_$][\w$]*\s*\]\s*=.*${SUBJECT}.*${SPLIT}\s*(?:[;,]|$)`);
for (const [file, how] of Object.entries(SCOPE)) {
  if (how !== 'scan') continue;
  const firstOnly = lines(file).flatMap((l, i) => (FIRST_ONLY.test(l) ? [`line ${i + 1}: ${l.trim().slice(0, 100)}`] : []));
  ok(firstOnly.length === 0, `${file === 'studio/test-smoke.mjs' ? '#4698' : '#4710'} no line of ${file} formats an error by its first line alone${firstOnly.length ? ` — ${firstOnly.join('; ')}` : ''}`);
}
// The pattern itself, on each spelling it is meant to catch, so a pattern that stopped matching cannot pass as none found.
// Hand-typed lines (docs/34), one arm per spelling, so the arm that fails names the spelling the pattern stopped matching.
ok(FIRST_ONLY.test("ok(false, `x — ${String(e?.message ?? e).split('\\n')[0]}`);"), '#4698 the first-line-only pattern matches the spelling the catches used');
const SPELLINGS: Array<[string, string, string]> = [
  ['#4710', "split('\\n')[0] on e.message", "ok(false, `x — ${e.message.split('\\n')[0]}`);"],
  ['#4710', 'split("\\n")[0] on String(e)', "ok(false, `x — ${String(e).split(\"\\n\")[0]}`);"],
  ['#4710', 'split(/\\n/)[0]', "ok(false, `x — ${String(e?.message ?? e).split(/\\n/)[0]}`);"],
  ['#4710', "split('\\n').shift()", "ok(false, `x — ${e.message.split('\\n').shift()}`);"],
  ['#4710', 'split(/\\n/).shift()', "ok(false, `x — ${String(e).split(/\\n/).shift()}`);"],
  ['#4710', 'an x binding cast to Error', "ok(false, `x (${(x as Error).message.split('\\n')[0]})`);"],
  ['#4733', 'split(/\\r?\\n/)[0]', "ok(false, `x — ${String(e).split(/\\r?\\n/)[0]}`);"],
  ['#4733', "split('\\r\\n')[0]", "ok(false, `x — ${e.message.split('\\r\\n')[0]}`);"],
  ['#4733', 'a binding named err', "ok(false, `x — ${String(err).split('\\n')[0]}`);"],
  ['#4733', 'a binding named error, cast', "ok(false, `x — ${(error as Error).message.split('\\n')[0]}`);"],
  ['#4733', "split('\\n', 1)[0], a limit argument", "ok(false, `x — ${e.message.split('\\n', 1)[0]}`);"],
  ['#4733', "split('\\n').at(0)", "ok(false, `x — ${e.message.split('\\n').at(0)}`);"],
  ['#4733', "slice(0, indexOf('\\n'))", "ok(false, `x — ${e.message.slice(0, e.message.indexOf('\\n'))}`);"],
  ['#4790', "slice(0, indexOf('\\n')) on String(e?.message ?? e)", "ok(false, `x — ${String(e?.message ?? e).slice(0, String(e?.message ?? e).indexOf('\\n'))}`);"],
  ['#4790', "slice(0, indexOf('\\n')) on String((e as Error).message), two levels deep", "ok(false, `x — ${String((e as Error).message).slice(0, String((e as Error).message).indexOf('\\n'))}`);"],
  ['#4790', "split('\\n')[ 0 ], spaces inside the brackets", "ok(false, `x — ${e.message.split('\\n')[ 0 ]}`);"],
  ['#4790', "split('\\n').slice(0, 1)", "ok(false, `x — ${e.message.split('\\n').slice(0, 1)}`);"],
  ['#4790', "const [head] = split('\\n'), destructured", "const [head] = e.message.split('\\n');"],
];
for (const [tag, what, line] of SPELLINGS) ok(FIRST_ONLY.test(line), `${tag} the first-line-only pattern matches ${what} (${line})`);
// And it stays quiet on lines that keep the why line, or that cut a string without taking its first line.
const NOT_FIRST_ONLY: Array<[string, string, string]> = [
  ['#4710', 'a catch that goes through firstLineAndWhy', 'ok(false, `x — ${firstLineAndWhy(e)}`);'],
  ['#4733', 'a cap on the length, not on the first line', 'ok(false, `x — ${e.message.slice(0, 120)}`);'],
  ['#4733', 'a later line, not the first', "const why = e.message.split('\\n')[1];"],
  ['#4733', 'every line, counted', "const n = String(e).split('\\n').length;"],
  ['#4733', 'a split on another separator', "const head = String(e).split(',')[0];"],
  ['#4733', "the last line, .at(-1)", "const last = e.message.split('\\n').at(-1);"],
  ['#4790', 'a slice that keeps two lines, .slice(0, 2)', "const two = e.message.split('\\n').slice(0, 2);"],
  ['#4790', 'a destructure that keeps a second line', "const [head, why] = e.message.split('\\n');"],
  ['#4790', 'a destructure of a split that drops the first line', "const [head] = e.message.split('\\n').slice(1);"],
  ['#4790', 'a length cap, then an indexOf on another value', "report(e.message.slice(0, 120), text.indexOf('\\n'));"],
  ['#4790', 'an index assignment of the whole split', "lines[i] = e.message.split('\\n');"],
];
for (const [tag, what, line] of NOT_FIRST_ONLY) ok(!FIRST_ONLY.test(line), `${tag} the first-line-only pattern does not match ${what} (${line})`);

// bounded()'s threw path (test-bounded.mjs). A caller passes its own action, `hooks.click(…)` among them, so a thrown
// input can carry a WHY line; the failure it reports keeps that line whole (#4733). Run, not read: a stand-in page that
// renders a frame (its evaluate answers) and opens no debugger, and an action that throws in Playwright's shape at once.
const reported: string[] = [];
const { bounded } = makeBounded({ ok: (cond: boolean, label: string) => { if (!cond) reported.push(label); }, onDead: async () => {}, inputMs: 5000 });
const standIn = { mainFrame: () => ({ evaluate: async () => true }), context: () => ({ newCDPSession: async () => { throw new Error('no debugger here'); } }) };
const went = await bounded(standIn, 'the Remove click', async () => { throw timedOut; });
const boundedSaid = reported.join(' | ');
ok(!went && reported.length === 1 && boundedSaid.startsWith('the Remove click: the input threw after ')
  && boundedSaid.includes(': locator.click: Timeout 5000ms exceeded. · why it never became actionable: the page still renders frames; it is covered at its center by <div class="p3-cover">;'),
  `#4733 bounded() reports a thrown input with its why line, whole (${boundedSaid.slice(0, 260)})`);

console.log(`\n${executed - failed}/${executed} passed`);
// 61 since #2229 placed test-hooks-stall.mjs in SCOPE: one more scanned suite, one more arm.
if (executed !== 61) { console.error(`expected 61 arms, ran ${executed}`); process.exit(1); }
if (failed) process.exit(1);
