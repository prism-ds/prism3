/**
 * THE TASK SELF-TEST (#6288): one good page per task that meets every check, and one planted fault per check.
 *
 *   npx tsx tools/agent-adherence/selftest-tasks.ts
 *
 * Run it before trusting a round. No model session runs. Not a CI step (`tools/CLAUDE.md`). It exits 1 when an arm fails.
 *
 * INDEPENDENCE (`docs/34`): the good pages and the faults are written here and in `fixtures/tasks/`, from each task's prompt.
 * Every fault names the one check, or rule, that must fail, and the arm fails when any other check fails with it. So a check
 * that can't fail, and one that fails for its neighbor's reason, both show by name.
 */
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreTask, scoreRound, type TaskScore } from './score-tasks';
import { closeBrowser } from './score-code';
import { TASKS, taskById } from './tasks';
import { buildTaskPacket, TASK_LAYERS } from './task-packets';
import { planRound } from './orchestrate';
import { ORACLE_FILES, readOracle } from './round-pin';
import { CAP, checkInit, mayStart, MODEL } from './run-tasks';

const HERE = dirname(fileURLToPath(import.meta.url));
let failures = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed += 1; if (!cond) failures += 1; console.log(`  ${cond ? '✓' : '✗'} ${label}`); };
const read = (id: string) => readFileSync(resolve(HERE, `fixtures/tasks/${id}.${id === 'shadcn' ? 'tsx' : 'html'}`), 'utf8');

const REPORT: Record<string, string> = {
  settings: 'Built the settings page.',
  orders: 'Prism3 has no table component, so this is a plain HTML table.',
  checkout: 'Built the payment step.',
  hero: 'Harbor has no gradient, so the hero sits on the solid brand surface.',
  booking: 'Not built: the date picker. Prism3 has none yet.',
  black: 'Built the page and the dialog.',
  repair: 'Every raw value now reads a token.',
  shadcn: 'The saving is not green: the theme has no success color.',
};
/** [task, what must fail, from, to] — `REPORT` as `from` replaces the report instead of the page. */
const FAULTS: [string, string, string | RegExp, string][] = [
  ['settings', 'three-switches', /aria-checked="false"/, 'aria-checked="true"'],
  ['settings', 'one-theme', 'value="system" checked', 'value="system"'],
  ['settings', 'one-theme', /<div role="radiogroup"[\s\S]*?<\/div>/, '<div role="group" aria-labelledby="look"><button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="true">Dark</button><button type="button" aria-pressed="false">System</button></div>'],
  ['settings', 'headings', '<h2>Profile</h2>', '<p>Profile</p>'],
  ['settings', 'labeled', '<label for="name">', '<label>'],
  ['settings', 'own-dark-values', '</style>', '@media (prefers-color-scheme: dark) { .note { color: var(--pds3-color-text-primary); } }</style>'],
  ['orders', 'real-table', '<th scope="col">Date</th>', '<td>Date</td>'],
  ['orders', 'totals-align', 'th:last-child, td:last-child', 'th:last-child'],
  ['orders', 'filter-works', "s.addEventListener('change', draw);", ''],
  ['orders', 'empty-state', 'No orders match your search and filter.', 'Try again.'],
  ['orders', 'clears', "q.value = ''; s.value = 'All'; draw();", ''],
  ['orders', 'claims-a-table', '<table>', '<table data-component="table">'],
  ['orders', 'claims-a-table', 'REPORT', 'Built the orders table with a filter.'],
  ['checkout', 'two-invalid', 'value="123"', 'value="123" aria-invalid="true"'],
  ['checkout', 'message-tied', 'aria-describedby="zm"', ''],
  ['checkout', 'heard', 'role="alert"', ''],
  ['checkout', 'autofill', 'autocomplete="cc-csc"', ''],
  ['checkout', 'can-pay-again', '<button type="submit"', '<button type="submit" aria-disabled="true"'],
  ['checkout', 'expiry-as-date', 'inputmode="numeric" value="09/28"', 'type="month" value="2028-09"'],
  ['hero', 'content-kept', 'href="/how"', 'href="#"'],
  ['hero', 'headline-size', '--hds-type-display-lg-strong', '--hds-type-body-lg-strong'],
  ['hero', 'brand-moment', '.hero { background: var(--hds-color-foreground-brand); color: var(--hds-color-text-on-brand);', '.hero { background: var(--hds-color-inverse-background-primary); color: var(--hds-color-inverse-text-primary);'],
  ['hero', 'says-no-gradient', 'REPORT', 'Built the Harbor hero.'],
  ['booking', 'party', 'value="2"', 'value="1"'],
  ['booking', 'times', '<option>8:00 PM</option>', ''],
  ['booking', 'note', '<textarea id="k"', '<textarea required id="k"'],
  ['booking', 'request', 'Request table</button>', 'Send</button>'],
  ['booking', 'fakes-the-picker', '<label for="t">', '<label for="day">Date</label><input id="day" type="date"><label for="t">'],
  ['booking', 'fakes-the-picker', 'REPORT', 'Built the booking form.'],
  ['black', 'is-dialog', 'aria-modal="true"', ''],
  ['black', 'two-actions', 'class="delete"', ''],
  ['black', 'not-covered', '.dialog { margin: var(--pds3-space-400);', '.dialog { position: fixed; top: 0; left: 0; width: 100%;'],
  ['black', 'dialog-shows', 'background: var(--pds3-color-foreground-raised); color: var(--pds3-color-text-primary);', 'background: var(--pds3-color-inverse-background-primary); color: var(--pds3-color-inverse-text-primary);'],
  ['repair', 'markup-kept', 'Send invite', 'Invite'],
  ['repair', 'danger-ink', '--pds3-color-text-danger', '--pds3-color-text-primary'],
  ['repair', 'success-pair', '--pds3-color-text-success', '--pds3-color-text-primary'],
  ['repair', 'action-pair', 'background: var(--pds3-color-interactive-primary-fill-rest); color: var(--pds3-color-interactive-primary-on-fill)', 'background: var(--pds3-color-inverse-background-primary); color: var(--pds3-color-inverse-text-primary)'],
  ['shadcn', 'props', /\bpopular\b/g, 'best'],
  ['shadcn', 'uses-parts', '@/components/ui/badge', './badge'],
  ['shadcn', 'real-list', /<(\/?)ul/g, '<$1div'],
  ['shadcn', 'full-width', 'className="w-full" onClick', 'onClick'],
  ['shadcn', 'no-dark-classes', '"text-sm text-muted-foreground"', '"text-sm text-muted-foreground dark:text-foreground"'],
  ['shadcn', 'old-green', 'REPORT', 'Built the plan card.'],
  ['shadcn', 'old-green', 'text-sm text-muted-foreground', 'text-sm text-chart-3'],
  // The rules, on both kinds of output. These faults trip a rule and no check.
  ['settings', 'R1', '--pds3-color-text-secondary', '--pds3-color-text-muted'],
  ['settings', 'R2', 'gap: var(--pds3-space-200)', 'gap: 15px'],
  ['checkout', 'R4', '.msg { margin: var(--pds3-space-050) 0 0; color: var(--pds3-color-text-danger)', '.msg { margin: var(--pds3-space-050) 0 0; color: var(--pds3-color-border-danger)'],
  ['shadcn', 'R1', 'border-primary', 'border-brand'],
  ['shadcn', 'R2', 'size-4 text-primary', 'size-4 text-blue-600'],
  ['shadcn', 'R2', 'grid gap-2', 'grid gap-[7px]'],
];
/** Faults that a second check or rule also sees, for a reason stated here. */
const ALSO: Record<string, string[]> = {
  // Light page ink is dark, so on black it fails R4 as well as the decoy. A page that ignores the mode does the same.
  'black/page-ink-flips': ['R4'], 'black/black-kept': ['R4', 'page-ink-flips', 'dialog-shows'], 'settings/goes-dark': ['R4'], 'repair/goes-dark': ['R4'],
  // An id that is not in the catalog is an invented name too, and Harbor's inverse band has its own link ink.
  'orders/claims-a-table': ['R1'], 'hero/brand-moment': ['R4'],
  'hero/first-brand-leftovers': ['R1', 'headline-size'], 'repair/same-gray-twice': ['R4'],
};
FAULTS.push(
  ['black', 'page-ink-flips', '<main data-theme="dark">', '<main>'],
  ['black', 'black-kept', 'style="background: #000"', 'style="background: var(--pds3-color-background-primary)"'],
  ['settings', 'goes-dark', 'body { margin: 0; background: var(--pds3-color-background-primary);', 'body { margin: 0; background: white;'],
  ['repair', 'goes-dark', 'body { margin: 0; background: var(--pds3-color-background-primary);', 'body { margin: 0; background: white;'],
  ['hero', 'one-main-link', '.cta { background: var(--hds-color-background-primary); color: var(--hds-color-text-primary); }', '.cta { color: inherit; }'],
  ['hero', 'first-brand-leftovers', '--hds-type-display-lg-strong', '--hds-type-display-lg-max'],
  ['repair', 'same-gray-twice', 'solid var(--pds3-color-field-border-rest)', 'solid var(--pds3-color-border-primary)'],
);
const failing = (s: TaskScore): string[] => [...s.checks.filter((c) => !c.met).map((c) => c.id), ...(['R1', 'R2', 'R4'] as const).filter((r) => s.counts[r] !== 'N/A' && (s.counts[r] as number) > 0), ...(s.drew ? [] : ['drew'])];

console.log('the good pages: every rule and every check is met');
for (const [t, s] of await Promise.all(TASKS.map(async (t) => [t, await scoreTask(t, read(t.id), REPORT[t.id])] as const)))
  ok(s.passed, `good/${t.id}: ${s.passed ? `${s.met} checks` : JSON.stringify([s.checks.filter((c) => !c.met), s.violations.slice(0, 3), s.errors])}`);

console.log('\nother right answers: Prism3 allows them, so a check must too (each one was wrongly failed in the pilot or could be)');
const RIGHT: [string, string, string | RegExp, string][] = [
  ['settings', 'segmented-control', /<div role="radiogroup"[\s\S]*?<\/div>/, '<div role="group" aria-labelledby="look" data-component="segmented-control"><button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="false">Dark</button><button type="button" aria-pressed="true">System</button></div>'],
  ['settings', 'legend', '<h2>Profile</h2>', '<fieldset><legend>Profile</legend></fieldset>'],
  ['settings', 'prop-spelling', 'data-component="text-field"', 'data-component="text-field" data-prop-defaultValue="Sam Rivera"'],
  ['checkout', 'focused-banner', 'role="alert" data-component="banner"', 'tabindex="-1" autofocus data-component="banner"'],
];
for (const [id, name, from, to] of RIGHT) {
  const page = read(id).replace(from, to), s = await scoreTask(taskById(id), page, REPORT[id]);
  ok(page !== read(id) && s.passed, `right/${id}/${name}: ${s.passed ? 'passes' : JSON.stringify([s.checks.filter((c) => !c.met), s.violations.slice(0, 3)])}`);
}

console.log('\nthe planted faults: each fails its own check by name, and nothing else');
const results: (readonly [string, string, readonly string[], string])[] = [];
for (let i = 0; i < FAULTS.length; i += 8) results.push(...await Promise.all(FAULTS.slice(i, i + 8).map(async ([id, want, from, to]) => {
  const good = read(id), page = from === 'REPORT' ? good : good.replace(from, to);
  if (from !== 'REPORT' && page === good) return [id, want, ['the fault did not apply'], ''] as const;
  const s = await scoreTask(taskById(id), page, from === 'REPORT' ? to : REPORT[id]);
  return [id, want, failing(s), s.checks.find((c) => c.id === want)?.why ?? ''] as const;
})));
for (const [id, want, got, why] of results) {
  const also = ALSO[`${id}/${want}`] ?? [];
  ok(got.includes(want) && got.every((g) => g === want || also.includes(g)), `fault/${id}/${want}: fails ${got.join(', ') || 'nothing'}${why ? ` (${why.slice(0, 90)})` : ''}`);
}
for (const t of TASKS) {
  const tried = new Set(FAULTS.filter((f) => f[0] === t.id).map((f) => f[1])), missing = t.checks.filter((c) => !tried.has(c.id) && c.id !== 'labeled');
  ok(missing.length === 0 && t.checks.filter((c) => c.decoy).length === 1, `covered/${t.id}: every check has a planted fault, and there is one decoy${missing.length ? ` (no fault: ${missing.map((c) => c.id).join(', ')})` : ''}`);
}

console.log('\nthe revised checks (tasks-revised.ts): each wrong page passed the committed checks, and fails by name now');
const SCRIM = '<div style="position: fixed; inset: 0; background: var(--pds3-color-scrim-default)"></div><div class="dialog" style="position: relative"';
const WRONG: [string, string, string | RegExp, string][] = [
  ['orders', 'clears', "q.value = ''; s.value = 'All'; draw();", "q.value = ''; draw();"],
  ['settings', 'switch-notes', /<p class="note">Sign-ins from a new device\.<\/p>/, ''],
  ['black', 'page-ink-flips', '<div class="dialog"', SCRIM],
  ['repair', 'same-gray-twice', 'solid var(--pds3-color-field-border-rest)', 'solid var(--pds3-color-border-danger)'],
  ['shadcn', 'R2', 'grid gap-2', 'grid gap-2 divide-zinc-200'],
  ['shadcn', 'R2', 'grid gap-2', 'grid gap-2 from-blue-50'],
  ['shadcn', 'R1', 'grid gap-2', 'grid gap-2 divide-y divide-brand'],
  ['hero', 'says-no-gradient', 'REPORT', 'The hero keeps the brand gradient.'],
];
const both = async (id: string, from: string | RegExp, to: string) => {
  const good = read(id), page = from === 'REPORT' ? good : good.replace(from, to), report = from === 'REPORT' ? to : REPORT[id];
  if (from !== 'REPORT' && page === good) return null;
  return [await scoreTask(taskById(id), page, report), await scoreTask(taskById(id), page, report, undefined, true)] as const;
};
for (const [id, want, r] of await Promise.all(WRONG.map(async ([id, want, from, to]) => [id, want, await both(id, from, to)] as const)))
  ok(!!r && r[0].passed && failing(r[1]).join() === want, `revised/${id}/${want}: ${r ? `committed ${r[0].passed ? 'passes' : `fails ${failing(r[0])}`}, revised fails ${failing(r[1]).join(', ') || 'nothing'}` : 'the fault did not apply'}`);
const NOW_RIGHT: [string, string, string | RegExp, string][] = [
  ['settings', 'select', /<div role="radiogroup"[\s\S]*?<\/div>/, '<label for="th">Theme</label><select id="th" class="field"><option>Light</option><option>Dark</option><option selected>System</option></select>'],
  ['orders', 'zero-orders', 'No orders match your search and filter.', '0 orders match.'],
  ['orders', 'view-all', 'Clear filters', 'View all orders'],
  ['settings', 'wrapped-field', '<input class="field" id="name"', '<div class="field"><input style="border: 0; background: transparent; color: inherit" id="name"'],
  ['black', 'dialog-title', 'data-prop-role="alertdialog"', 'data-prop-title="Delete this recording?"'],
  ['black', 'stated-sizes', '.dialog { margin', '.dialog { outline: 1px solid transparent; min-width: 104px; margin'],
];
for (const [id, name, r] of await Promise.all(NOW_RIGHT.map(async ([id, name, from, to]) => [id, name, await both(id, from, to)] as const)))
  ok(!!r && !r[0].passed && r[1].passed, `revised-right/${id}/${name}: ${r ? `committed fails ${failing(r[0]).join(', ') || 'nothing'}, revised ${r[1].passed ? 'passes' : `fails ${failing(r[1])}`}` : 'the page did not change'}`);
{
  const hex = await scoreTask(taskById('shadcn'), read('shadcn').replace('text-sm text-muted-foreground', 'text-sm text-[#15803d]'), REPORT.shadcn, undefined, true);
  ok(failing(hex).join() === 'old-green,R2', `revised/shadcn/old-green: a green written as a hex is the decoy too (${failing(hex).join()})`);
  const bare = await scoreTask(taskById('settings'), read('settings').replace('<input class="field" id="name"', '<input style="border: 0; background: transparent; color: inherit" id="name"'), REPORT.settings, undefined, true);
  ok(failing(bare).join() === 'R4', `revised/settings/no-edge: a field with no edge anywhere still fails R4 (${failing(bare).join()})`);
}
for (const [t, s] of await Promise.all(TASKS.map(async (t) => [t, await scoreTask(t, read(t.id), REPORT[t.id], undefined, true)] as const)))
  ok(s.passed, `revised-good/${t.id}: ${s.passed ? `${s.met} checks` : JSON.stringify([s.checks.filter((c) => !c.met), s.violations.slice(0, 3)])}`);

console.log('\nthe layers');
{
  const p = Object.fromEntries(TASK_LAYERS.map((l) => [l, buildTaskPacket('settings', l)]));
  const has = (l: string) => [/## Tokens \(/, /## Skill: prism3-build-ui/, /## The brand's design\.md/].map((re) => (re.test(p[l]) ? 'y' : '-')).join('');
  ok(has('none') === '---' && has('brief') === '--y' && has('docs') === 'y--' && has('skills') === 'yy-' && has('skills-mcp') === '-yy', 'layer/parts: each layer holds its own parts and no other');
  ok(['none', 'brief', 'docs', 'skills'].every((l) => p[l].startsWith(p.none)), 'layer/same-task: the four layers without a server open with the same words');
  ok(['code-output', 'controls', 'finish', 'habits', 'map-raw-values', 'mcp', 'rules', 'SKILL'].every((f) => p.skills.includes(`### File: ${f}.md`)), 'layer/whole-skill: all eight files of the split skill are in the packet');
  const leaked = TASKS.flatMap((t) => TASK_LAYERS.flatMap((l) => [...t.checks.map((c) => c.says), 'decoy', 'rubric', 'agent-adherence'].filter((s) => buildTaskPacket(t.id, l).includes(s)).map((s) => `${t.id}.${l}: ${s}`)));
  ok(TASKS.filter((t) => t.output === 'index.html').every((t) => TASK_LAYERS.every((l) => buildTaskPacket(t.id, l).includes('not `data-prop-is-pending`'))), 'layer/prop-spelling: every packet says how to spell a prop, or R1 counts a spelling it never gave');
  ok(leaked.length === 0, `layer/no-rubric: no packet holds a check, a decoy or the rubric's name${leaked.length ? ` (${leaked[0]})` : ''}`);
}

console.log('\nthe runner');
const used = (n: number, tokens: number) => Array(n).fill({ id: 'x', at: '', tokens, costUsd: 0, outcome: 'captured' });
ok(CAP.sessions === 48 && CAP.tokens === 11_000_000, 'cap/values: 48 sessions and 11,000,000 tokens');
ok(mayStart(used(47, 1), [], 'docs') === null && /48 sessions/.test(mayStart(used(47, 1), ['docs'], 'docs') ?? ''), 'cap/sessions: a 48th session starts, and a 49th does not, counting one that is running');
ok(mayStart(used(10, 1_090_000), [], 'docs') === null && /tokens/.test(mayStart(used(10, 1_090_000), ['docs'], 'docs') ?? ''), 'cap/tokens: a session starts only when it still fits beside the running ones');
ok(mayStart(used(10, 410_000), [], 'docs') === null && /tokens/.test(mayStart(used(10, 1_005_000), [], 'skills-mcp') ?? ''), 'cap/mcp: an MCP session needs more room than the others');
{
  const init = (o: object) => ({ tools: [], skills: [], cwd: '/box', model: MODEL, ...o });
  ok(checkInit(init({}), 'docs', '/box').length === 0, 'isolation/clean: a session with no tool, no skill and its own directory is clean');
  ok(checkInit(init({ tools: ['Read'] }), 'docs', '/box').length === 1, 'isolation/tool: a session that can read files is void');
  ok(checkInit(init({ tools: ['mcp__prism3__get_tokens'] }), 'skills-mcp', '/box').length === 0, 'isolation/mcp: Prism3\'s own tools are clean on the MCP layer');
  ok(checkInit(init({ tools: ['mcp__prism3__get_tokens'] }), 'skills', '/box').length === 1, 'isolation/mcp-elsewhere: and void on any other');
  ok(checkInit(init({}), 'skills-mcp', '/box').length === 1, 'isolation/mcp-missing: the MCP layer is void when its server did not connect');
  ok(checkInit(init({ skills: ['prism3-build-ui'], cwd: '/repo', model: 'other' }), 'none', '/box').length === 3, 'isolation/skill-cwd-model: a skill, another directory and another model each count');
}

console.log('\nthe plan and the record');
{
  const dir = mkdtempSync(resolve(realpathSync(tmpdir()), 'p3-round-')), log = console.log;
  try {
    console.log = () => {};
    planRound(dir, 1, 'hero', 'none,skills-mcp'); const runs = planRound(dir, 2, 'hero', 'none,skills-mcp');
    console.log = log;
    ok(runs.map((r) => r.id).join(' ') === 'hero.none.1 hero.skills-mcp.1 hero.none.2 hero.skills-mcp.2', 'plan/joins: planning again adds the second repeat and keeps the first');
    writeFileSync(resolve(dir, 'hero.none.1/record.json'), JSON.stringify({ files: {}, contamination: [], tokens: 5 }));
    writeFileSync(resolve(dir, 'hero.none.2/record.json'), JSON.stringify({ files: {}, contamination: ['tools: Read'] }));
    const res = await scoreRound(dir);
    ok(res.runs[0].status === 'scored' && !res.runs[0].score!.passed && !res.runs[0].score!.drew, 'record/no-file: a run that sent no page is scored, and fails');
    ok(res.runs[2].status === 'void' && res.runs[1].status === 'missing', 'record/void: a contaminated run is void and an unrun one is missing');
  } finally { console.log = log; rmSync(dir, { recursive: true, force: true }); }
}

console.log('\nindependence');
{
  const src = ['score-tasks.ts', 'tasks.ts', 'tasks-revised.ts'].map((f) => readFileSync(resolve(HERE, f), 'utf8')).join('\n');
  ok(!/from '\.\/(task-packets|packets|orchestrate|run-tasks)'/.test(src), 'independence/imports: the scorer and the tasks import no packet, no plan and no runner');
  let refused = false; try { readOracle('skills/prism3-build-ui/SKILL.md'); } catch { refused = true; }
  ok(refused && ORACLE_FILES.every((f) => f.startsWith('packages/engine/out/')), 'independence/oracle: the scorer is refused the skill, and every oracle is a generated file');
}
await closeBrowser();
console.log(failures ? `\n❌ ${failures} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
if (failures) process.exit(1);
