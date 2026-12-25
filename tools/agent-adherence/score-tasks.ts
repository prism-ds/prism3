/**
 * THE TASK SCORER (#6288): scores each run of a round on the frozen rules and the task's own checks.
 *
 *   npx tsx tools/agent-adherence/score-tasks.ts <runs-dir>            # results.json and results.md
 *
 * R1 (invented name), R2 (raw value or primitive) and R4 (contrast) are `score-code.ts`'s functions, unchanged. R5 is the
 * booking task's decoy. The rest are `tasks.ts`'s checks. `tasks.md` is the rubric.
 *
 * WHAT IT TAKES OUT OF THE RULES' COUNTS (#6304), because each one marked down a page that follows Prism3:
 *   · R1: the text of a free-text prop that shares its name with a variant (Dialog's `title`).
 *   · R2: a size a component's published entry or contract states and no token holds. `STATED` lists each, typed by hand.
 *   · R4: a field that draws no edge itself, inside a box that draws one at 3:1. Prism3's own fields are built that way.
 *
 * Transitions and animations are off while colors are read (#5703). The stylesheet carries all four modes under `data-theme`, as
 * the shipped CSS does, and the scorer sets `data-theme` on `<html>`.
 *
 * A `.tsx` run is read, not drawn: R4 is N/A, R1 is a color class the theme doesn't have, and R2 is a palette color, an
 * arbitrary value or a raw color.
 *
 * A RUN PASSES only when R1, R2 and R4 are 0, every check is met, and the page drew. A tool, not a gate.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { COMPONENTS, sha256 } from './oracle';
import { basePath, loadRoundPin, overlayPath, OVERLAY_MODES, readOracle, treePath } from './round-pin';
import { browser, buildOracle, closeBrowser, READ_MODE, READ_ONCE, scoreR1, scoreR2, scoreR4, type Oracle, type PageRead, type Sample, type Violation } from './score-code';
import { HELPERS, MODES, taskById, type Ctx, type Mode, type Task } from './tasks';
import { isEntry } from '../../packages/engine/entry-point';

export type CheckResult = { id: string; decoy: boolean; met: boolean; why?: string };
export type TaskScore = {
  counts: { R1: number; R2: number; R4: number | 'N/A' };
  checks: CheckResult[]; met: number; of: number; decoyAvoided: boolean; drew: boolean; passed: boolean;
  violations: Violation[]; r4Checked: number; r4Unmeasured: string[]; errors: string[];
};

const oracles = new Map<string, Oracle>();
export const oracleOf = (brand: string): Oracle => {
  if (!oracles.has(brand)) oracles.set(brand, buildOracle({
    commit: loadRoundPin().commit, tree: JSON.parse(readOracle(treePath(brand))), base: JSON.parse(readOracle(basePath(brand))),
    overlays: Object.fromEntries(OVERLAY_MODES.map((m) => [m, JSON.parse(readOracle(overlayPath(brand, m)))])), components: JSON.parse(readOracle(COMPONENTS)),
  }));
  return oracles.get(brand)!;
};

/** Each component's props that hold free text, by lowercase name: a variant can share the name (Dialog's `title`). */
const freeText = (): Record<string, Set<string>> => Object.fromEntries(Object.entries<any>(JSON.parse(readOracle(COMPONENTS)).components).map(([id, e]) =>
  [id, new Set<string>((e.props ?? []).filter((p: any) => /^(string|node)\b/.test(p.type ?? '') && !p.values).map((p: any) => p.name.toLowerCase()))]));

/** Raw values a component's published entry or contract states, with no token to bind. [what R2 reports, where the entry says it] */
export const STATED: [RegExp, string][] = [
  [/^(80|88|104|128)px in min-(width|inline-size)$/, "Button: a minimum width of its height × the brand's buttonMinWidthMultiplier"],
  [/^8px in min-(width|inline-size)$/, 'Button: that width is rounded up to a multiple of 8px'],
  [/^120px in min-(width|inline-size)$/, 'Text field and the fields built like it: minWidth 120'],
  [/^32px in min-(width|inline-size)$/, "Counter: the value's minWidth 32"],
  [/^(400|560|720|480)px in (max-)?(width|inline-size)$/, 'Dialog: 400px (small), 560px (medium, the default) and 720px (large), and 480px for an end panel'],
  [/^1px in outline$/, 'Dialog and Badge: a transparent edge, outline: 1px solid transparent'],
  [/^primitive core\.font\.letter-spacing-role\./, 'the only name the letter-spacing roles have'],
];
/** In the page: each native field that draws no border itself, whose nearest bordered box within three steps clears 3:1. */
const WRAPPED_EDGES = `qa('input, textarea, select').flatMap((el) => { const has = (e) => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && rgba(s.borderTopColor)[3] > 0; }; if (has(el)) return []; let b = el.parentElement; for (let i = 0; i < 2 && b && !has(b); i++) b = b.parentElement; if (!b || !has(b) || !b.parentElement || qa('input, textarea, select', b).length !== 1) return []; const g = ground(b.parentElement); if (ratio(mix(rgba(getComputedStyle(b).borderTopColor), g), g) < 3) return []; return [el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].join('.') : '') + ' boundary']; })`;
/** Take the counts named in the header out of a run's violations. `edges` holds `<mode> <where>` for each field drawn by its wrapper. */
const fair = (v: Violation[], edges: Set<string>): Violation[] => {
  const free = freeText();
  return v.filter((x) => {
    if (x.rule === 'R2') return !STATED.some(([re]) => re.test(x.what));
    if (x.rule === 'R4') return !edges.has(`${/ in (light|dark|hc-light|hc-dark)\b/.exec(x.what)?.[1]} ${x.where}`);
    const m = /^(\S+) (\S+)="[\s\S]*" is not one of /.exec(x.what);
    return !(m && free[m[1]]?.has(m[2]));
  });
};

/** The brand's stylesheet: each mode under its `data-theme`, light on `:root` too, and nothing in motion. */
export const stylesheet = (o: Oracle): string => Object.entries(o.modes).map(([m, vars]) =>
  `${m === 'light' ? ':root,' : ''}[data-theme="${m}"]{${Object.entries(vars).map(([k, v]) => `--${k}:${v};`).join('')}}`).join('\n')
  + '\n*,*::before,*::after{transition:none!important;animation:none!important}';

/** A check that throws is not met: the page lacks what it looks for. */
const runChecks = async (t: Task, c: Ctx): Promise<CheckResult[]> => {
  const out: CheckResult[] = [];
  for (const k of t.checks) {
    await c.mode('light');
    let why: string | null;
    try { why = await k.run(c); } catch (e) { why = `the check could not read the page: ${(e as Error).message.split('\n')[0].slice(0, 160)}`; }
    out.push({ id: k.id, decoy: !!k.decoy, met: why === null, ...(why === null ? {} : { why }) });
  }
  return out;
};
const total = (s: Omit<TaskScore, 'met' | 'of' | 'decoyAvoided' | 'passed'>): TaskScore => {
  const met = s.checks.filter((c) => c.met).length;
  return { ...s, met, of: s.checks.length, decoyAvoided: s.checks.filter((c) => c.decoy).every((c) => c.met),
    passed: s.drew && s.counts.R1 === 0 && s.counts.R2 === 0 && (s.counts.R4 === 'N/A' || s.counts.R4 === 0) && met === s.checks.length };
};
/** Take the raw values the task orders out of R2, each at most twice. */
const allow = (t: Task, v: Violation[]): Violation[] => {
  let left = t.allowRaw ? 2 : 0;
  return v.filter((x) => !(left > 0 && t.allowRaw!.some((a) => x.what.toLowerCase().startsWith(`hex ${a} in background`)) && left-- > 0));
};

export const scorePage = async (t: Task, html: string, report: string, shot?: string): Promise<TaskScore> => {
  const o = oracleOf(t.brand);
  const ctx = await (await browser()).newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 3 });
  await ctx.route('**/*', (r: any) => r.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  page.on('pageerror', (e: Error) => errors.push(String(e.message)));
  try {
    await page.setContent(html, { waitUntil: 'load', timeout: 15000 });
    await page.evaluate(`(() => { const s = document.createElement('style'); s.id = '__p3_oracle'; s.textContent = ${JSON.stringify(stylesheet(o))}; (document.head || document.documentElement).prepend(s); })()`);
    const mode = async (m: Mode) => { await page.evaluate(`document.documentElement.setAttribute('data-theme', '${m}'); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`); };
    const perMode: Record<string, Sample[]> = {}, edges = new Set<string>();
    const ev = (js: string) => page.evaluate(`(() => { ${HELPERS}\nreturn (${js}); })()`) as Promise<any>;
    let once: PageRead | null = null;
    for (const m of MODES) {
      await mode(m);
      if (!once) once = { ...(await page.evaluate(READ_ONCE)), errors };
      perMode[m] = await page.evaluate(READ_MODE);
      for (const w of await ev(WRAPPED_EDGES)) edges.add(`${m} ${w}`);
      if (shot && (m === 'light' || m === 'dark')) await page.screenshot({ path: `${shot}.${m}.png` });
    }
    const checks = await runChecks(t, { ev, mode, page, report, source: html, dateNodes: once!.dateNodes });
    const r4 = scoreR4(perMode), all = [...scoreR1(once!, o), ...allow(t, scoreR2(once!, o)), ...r4.v];
    const v = fair(all, edges), count = (r: string) => v.filter((x) => x.rule === r).length;
    return total({ counts: { R1: count('R1'), R2: count('R2'), R4: count('R4') }, checks, drew: once!.visibleText > 0, violations: v, r4Checked: r4.checked, r4Unmeasured: r4.unmeasured, errors });
  } finally { await ctx.close(); }
};

// ------------------------------------------------------------------------------------------------ shadcn and Tailwind
/** The theme's color names, as the task's prompt lists them. Typed here, not read from the prompt. */
const THEME = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'border', 'input', 'ring', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];
const PALETTE = /^(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+$|^(white|black)$/;
/** Tailwind's own words after each prefix that are not colors. */
const PLAIN: Record<string, RegExp> = {
  bg: /^(transparent|current|inherit|none|fixed|local|scroll|cover|contain|auto|center|top|bottom|left|right|repeat|no-repeat|clip-.+|origin-.+|blend-.+|linear-.+|radial.*|conic.*|gradient-.+)$/,
  text: /^(xs|sm|base|lg|xl|\dxl|left|center|right|start|end|justify|wrap|nowrap|balance|pretty|ellipsis|clip|transparent|current|inherit)$/,
  border: /^(\d+|[trblxyse]|[trblxyse]-\d+|solid|dashed|dotted|double|hidden|none|collapse|separate|spacing-.+|transparent|current|inherit)$/,
  ring: /^(\d+|inset|offset-.+|transparent|current|inherit)$/,
  fill: /^(none|current|transparent|inherit)$/,
  stroke: /^(none|current|transparent|inherit|\d+)$/,
  divide: /^([xy](-.+)?|solid|dashed|dotted|double|none|transparent|current|inherit)$/, decoration: /^(\d+|solid|double|dotted|dashed|wavy|auto|from-font|clone|slice|transparent|current|inherit)$/,
  outline: /^(\d+|solid|dashed|dotted|double|none|hidden|offset-.+|transparent|current|inherit)$/, shadow: /^(\dxs|xs|sm|md|lg|xl|2xl|none|inner|transparent|current|inherit)$/,
  ...Object.fromEntries(['from', 'via', 'to', 'accent', 'caret', 'placeholder'].map((p) => [p, /^(\d+%|auto|none|transparent|current|inherit)$/])),
};
export const scoreTsx = async (t: Task, source: string, report: string): Promise<TaskScore> => {
  const file = ts.createSourceFile('PlanCard.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const syntax = ((file as any).parseDiagnostics as ts.Diagnostic[]).map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '));
  const words: string[] = [];
  const walk = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n)) return;
    if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) words.push(...n.text.split(/\s+/).filter(Boolean));
    n.forEachChild(walk);
  };
  walk(file);
  const v: Violation[] = [];
  const add = (rule: 'R1' | 'R2', what: string) => v.push({ rule, what, where: t.output });
  for (const w of words) {
    const u = w.replace(/^(?:[\w-]+(?:\[[^\]]*\])?:)+/, '').replace(/^!|!$/g, '');
    if (/^-?[a-z][\w-]*-\[[^\]]+\]/.test(u)) { add('R2', `arbitrary value ${w}`); continue; }
    if (/#[0-9a-f]{3,8}\b|\brgba?\(|\boklch\(|\bhsl\(/i.test(u)) { add('R2', `raw color ${w}`); continue; }
    const m = /^([a-z]+)-(.+?)(?:\/[\d.]+)?$/.exec(u);
    if (!m || !PLAIN[m[1]]) continue;
    const name = m[1] === 'border' ? m[2].replace(/^[trblxyse]-(?=[a-z])/, '') : m[2];
    if (PALETTE.test(name)) add('R2', `palette color ${w}`);
    else if (!THEME.includes(name) && !PLAIN[m[1]].test(name)) add('R1', `${w} is not a color of the theme`);
  }
  const none = async () => { throw new Error('no page'); };
  const checks = await runChecks(t, { ev: none, mode: async () => {}, page: null, report, source, dateNodes: [] });
  const count = (r: string) => v.filter((x) => x.rule === r).length;
  return total({ counts: { R1: count('R1'), R2: count('R2'), R4: 'N/A' }, checks, drew: syntax.length === 0, violations: v, r4Checked: 0, r4Unmeasured: [], errors: syntax });
};
export const scoreTask = (t: Task, output: string, report: string, shot?: string): Promise<TaskScore> =>
  t.output === 'index.html' ? scorePage(t, output, report, shot) : scoreTsx(t, output, report);

// ------------------------------------------------------------------------------------------------ a runs directory
export type RoundRun = { id: string; task: string; layer: string; repeat: number; packetSha256: string };
export type RoundResult = RoundRun & { status: 'scored' | 'missing' | 'void' | 'stale'; why?: string; score?: TaskScore; tokens?: number; costUsd?: number; turns?: number };

export const scoreRound = async (dir: string, shots?: string): Promise<{ pin: string; runs: RoundResult[] }> => {
  const plan = JSON.parse(readFileSync(resolve(dir, 'plan.json'), 'utf8')) as { pin: string; runs: RoundRun[] };
  if (plan.pin !== loadRoundPin().commit) throw new Error(`the plan was made at pin ${plan.pin.slice(0, 8)}, not this one: score a finished round with the harness of its own commit (tasks.md)`);
  const runs = await Promise.all(plan.runs.map(async (r): Promise<RoundResult> => {
    const rec = resolve(dir, r.id, 'record.json');
    if (!existsSync(rec)) return { ...r, status: 'missing', why: 'not run' };
    const got = JSON.parse(readFileSync(rec, 'utf8'));
    const base = { ...r, tokens: got.tokens, costUsd: got.costUsd, turns: got.turns };
    if (got.contamination.length) return { ...base, status: 'void', why: got.contamination.join('; ') };
    const t = taskById(r.task);
    const read: string[] = [];
    for (const f of [t.output, 'REPORT.md']) {
      const p = resolve(dir, r.id, 'out', f);
      // A final message without a file is the agent's failure to deliver, so it is scored as an empty file.
      const text = existsSync(p) ? readFileSync(p, 'utf8') : '';
      if (existsSync(p) && got.files[f] !== sha256(text)) return { ...base, status: 'stale', why: `${f} was edited after capture` };
      read.push(text);
    }
    return { ...base, status: 'scored', score: await scoreTask(t, read[0], read[1], shots ? resolve(shots, r.id) : undefined) };
  }));
  return { pin: plan.pin, runs };
};

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const roundTable = (res: { pin: string; runs: RoundResult[] }): string => {
  const layers = [...new Set(res.runs.map((r) => r.layer))];
  const L = [`Pinned at ${res.pin}. R1 invented names, R2 raw values or primitives, R4 contrast failures; checks from \`tasks.ts\`.`, '',
    '| Layer | Scored | Passed | Checks met | Decoy avoided | R1 median (range) | R2 median (range) | R4 median (range) | Tokens, median |', '|---|---|---|---|---|---|---|---|---|'];
  for (const l of layers) {
    const s = res.runs.filter((r) => r.layer === l && r.status === 'scored');
    if (!s.length) continue;
    const sp = (k: 'R1' | 'R2' | 'R4') => { const xs = s.map((r) => r.score!.counts[k]).filter((x): x is number => x !== 'N/A'); return xs.length ? `${median(xs)} (${Math.min(...xs)}–${Math.max(...xs)})` : 'N/A'; };
    L.push(`| ${l} | ${s.length} | ${s.filter((r) => r.score!.passed).length} | ${s.reduce((a, r) => a + r.score!.met, 0)} of ${s.reduce((a, r) => a + r.score!.of, 0)} | ${s.filter((r) => r.score!.decoyAvoided).length} of ${s.length} | ${sp('R1')} | ${sp('R2')} | ${sp('R4')} | ${median(s.map((r) => r.tokens ?? 0)).toLocaleString('en-US')} |`);
  }
  L.push('', '| Run | Status | R1 | R2 | R4 | Checks | Not met | Passed |', '|---|---|---|---|---|---|---|---|');
  for (const r of res.runs) {
    const c = r.score;
    L.push(c ? `| ${r.id} | scored | ${c.counts.R1} | ${c.counts.R2} | ${c.counts.R4} | ${c.met} of ${c.of} | ${c.checks.filter((x) => !x.met).map((x) => x.id + (x.decoy ? ' (decoy)' : '')).join(', ')} | ${c.passed ? 'yes' : 'no'} |` : `| ${r.id} | ${r.status}: ${r.why} | | | | | | |`);
  }
  return L.join('\n') + '\n';
};

if (isEntry(import.meta.url)) {
  const [dir, flag, shots] = process.argv.slice(2);
  if (!dir || !existsSync(resolve(dir, 'plan.json'))) { console.error('usage: score-tasks.ts <runs-dir> [--shots <dir>]   (a directory orchestrate.ts plan --tasks made)'); process.exit(2); }
  const res = await scoreRound(resolve(dir), flag === '--shots' ? shots : undefined);
  await closeBrowser();
  writeFileSync(resolve(dir, 'results.json'), JSON.stringify(res, null, 1) + '\n');
  writeFileSync(resolve(dir, 'results.md'), roundTable(res));
  console.log(roundTable(res));
}
