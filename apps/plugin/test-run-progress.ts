/**
 * #3170 PART 2 — WHAT THE PANEL HEARS WHILE A WRITE RUNS, AND "STOP AFTER <SET>" (the owner's Q3170.1–6, all A).
 *
 *   npx tsx apps/plugin/test-run-progress.ts
 *
 * The panel learns something only when the main thread posts to it, and the main thread can post only where a write
 * hands it back. So each write the panel starts posts `run-progress` at its boundaries and hands the thread back there,
 * and again inside a long set. This file holds that, and the Stop, two ways:
 *
 * THROUGH THE REAL `main.ts`, over the component shim with a page list (as `test-update-fresh.ts` builds it): Divider,
 * Badge and Tag are built, every member's stamp is set back to revision 0 (what a file built by an older plugin holds,
 * as `test-update-apply.ts`'s corpus does), the scoped check is asked for its hash, and `update-sets` is posted as the
 * panel posts it. What `main.ts` posts back is read off the UI channel.
 *   · `progress/check`: the first reading is the check before any write, naming no set, over the three sets;
 *   · `progress/check-first`: with pages that answer a search of their own (the run's paged read, #3177), the check
 *     reading is posted before the host's first page read, so the strip speaks for the whole read;
 *   · `progress/boundaries`: then one `work` reading per set, each naming its set, `done` counting the sets before it;
 *   · `progress/finish`: the last reading says the three are done, before the verdict;
 *   · `progress/inside`: a long set (Tag, 45 members) is heard from again inside it, with its own reading, once about
 *     `WRITE_PACE_MS` (200 ms) of work has run, and `progress/writing` holds the stretch between (#6595; mutation: `main.ts`
 *     giving the update `yieldTo: hand` → it fails). `progress/one pace`: reading and marking the variants keep that
 *     pace too (mutation: `main.ts` giving no `marking` → it fails). `stop/last moment`: a Stop heard in the
 *     hand-back before a set leaves that set (mutation: the second `opts.stop` of the boundary dropped → it fails). The clock is the test's: `Date.now` steps `STEP_MS` a call while the update runs,
 *     so the count does not hang on this machine's speed. `progress/paced` holds the budget the other way: with a clock
 *     that does not move, no set is heard from inside;
 *   · `progress/agent`, `progress/agent-check`: an agent's update and its check (its own sink) post no reading to the
 *     panel, and post theirs to the agent's own sink instead, the check, each set and the finish (#4656: the bridge
 *     times out a run it hears nothing from);
 *   · `stop/boundary`: `update-stop`, sent while the first set is written, stops the run at the next boundary: the first
 *     set is written, the two after it keep every member's stamp and record as they were, and the run says so;
 *   · `stop/before`: sent before the first write, nothing is written and no version is saved;
 *   · `stop/idle`: sent with nothing running, it stops nothing later;
 *   · `#5147 agent-stop/update`, `#5147 agent-stop/update-other`: a person's Stop from the Updates drawer (`agent-stop`) on
 *     an AGENT's real applied update, sent through the agent link, halts it at its boundary before the first set and its
 *     result says `stopped: { by: 'person' }`; a Stop naming another run stops nothing (#4992 S5, board B9);
 *   · `apply/panel`, `apply/agent`: the panel's Apply Theme posts its check reading; an agent's posts its check and each
 *     stage to its own sink, none to the panel (#4656).
 *
 * OVER THE FILE SHIM (`runApplyTheme`, as `test-mcp-paste.ts` runs it): Apply Theme's seven stages, in order, each
 * announced before it writes (`apply/stages`); a paced apply writes exactly what an unpaced one does (`apply/same`); and
 * THE CADENCE (#3208, `apply/cadence <stage>`): the shim counts every host call (`FileShim.calls`), the pace reads the
 * count at each stage and each tick, and no stage of any example brand's apply, into an empty file or again over its own,
 * makes more than `CADENCE` (32) calls between two chances to hand the thread back. Through `main.ts`, the panel's Apply
 * Theme is heard from inside its stages once about `PACE_MS` of work has run (`apply/inside`), and not with a clock that
 * stands still (`apply/paced`).
 *
 * #4476, THROTTLED (`throttle/…`): with `Date.now` stepping as work and every timer run at the next whole minute (a hidden
 * window), rebuilding Tag and updating the three sets each wait within four times their work plus three minutes
 * (`throttle/build`, `throttle/update`), and their last readings say `throttled` (`…-note`); a prompt host's update says
 * nothing of it (`throttle/update-foreground`). Mutations: `main.ts`'s build given no `yieldTo` → `throttle/build`; the
 * update's `breathe` back to a bare `setTimeout(0)` → `throttle/update`; `throttled` never posted → the `…-note` arms.
 * Both waits are the test's clock, never the runner's (#4874): a window opens only once every earlier build's settle
 * probe has ended (`settled`, read off the telemetry line `main.ts` prints after it), because that probe ticks on the
 * same global `setTimeout` and, still running, was counted as the next run's minutes; a runner stalled between the two
 * runs kept it running and failed `throttle/update` on a PR that never touched it. Mutations (#4874): the throttled
 * stretch never growing (`stretch = PACE_MS` in `pace.ts`), or capped at 150 ms → `throttle/build`, `throttle/update`;
 * a host held between the build and the update (2 s, then 30 ms in every timer callback) → still green, where it failed
 * `throttle/update` before (210 s for 5.7 s of work, the CI failure to the second).
 * #4918, EACH WAIT BOUNDED: the update reads as throttled only at its last hand-back, so no wait took the throttled
 * path and an extra 2 minutes on a hand-back taken while already throttled went unnoticed. `throttled` now records
 * every wait's length and `throttle/update-wait` bounds each to a whole minute (60 s, hand-typed); `throttle/hand-back`
 * drives `handBack` over its own clock (`HandBackClock`) to the throttled state and bounds the next hand-back, taken
 * while already throttled, to the same whole minute. Mutation (#4918): `pace.ts` adding 2 minutes to `clock.wait`
 * while `now` is true → `throttle/hand-back` fails by name.
 *
 * INDEPENDENCE (docs/34): the sets, the stage order, the 32 and the 50 ms are literals typed here; the written state is
 * read off the shims' own nodes and variables, never off the run's report.
 *
 * MUTATIONS, each failing by name: the work reading not posted (`opts.progress?.(work)` dropped in `update-apply.ts`)
 * → `progress/boundaries`; the finish reading dropped → `progress/finish`; `paced` handing back at every call (the
 * budget test dropped; since #4476 `handBack` in `pace.ts`) → `progress/paced`; `paced` never saying `again` (`handBack`'s
 * `before`) → `progress/inside`; the reading posted for an
 * agent's run (`panel` true) → `progress/agent`; an agent's readings dropped (#4656: `agentReadings` posting
 * nothing) → `progress/agent`, `progress/agent-check`, `apply/agent`; the boundary stop read dropped → `stop/boundary`; the agent's pacing given
 * no `stop`, or its `agentStop.took()` after a halt dropped (`main.ts`) → `#5147 agent-stop/update`; the stop before the
 * version dropped → `stop/before`; `update-stop` setting the flag with nothing running → `stop/idle`; a stage not
 * announced → `apply/stages`; the check reading moved after `runHost` → `progress/check-first`; #3208: a stage's
 * per-row tick dropped (the float pass A tick, the color alias tick, the text-style tick, each in its executor) →
 * `apply/cadence <that stage>`; `themePace`'s tick never handing back → `apply/inside`; handing back at every tick (the
 * `PACE_MS` test dropped) → `apply/paced`.
 */
import { makeShim } from './component-shim';
import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, componentDefs, applyOutlineInteraction } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import type { Node } from './component-shim';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import type { BrandInput } from '@prism3/engine';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { handBack } from './src/pace';
import { FileShim } from './file-shim';
import { envelope, sendSnippet } from './agent-snippets';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = JSON.stringify;

/* ── Apply Theme over the file shim ─────────────────────────────────────────────────────────────────────────────── */

console.log('Apply Theme\'s stages, and a chance to hand back inside each (#3170, #3208), over the file shim');
const BRAND = (exampleBrands as Record<string, BrandInput>)[Object.keys(exampleBrands)[0]];
const STAGES = ['float', 'color', 'styles', 'grid', 'type-vars', 'text-styles', 'motion'];
/** #3208: the most host calls any stage may make between two chances to hand the thread back. A component write offers
 *  one after every member; Apply Theme offers one after every variable or style, and the heaviest is a variable written
 *  across every mode of its collection (25 calls measured on the example brands, the `layout` breakpoints). A stage that
 *  writes a whole collection, or its aliases, in one turn is hundreds over: 1,571 in the color stage, measured before. */
const CADENCE = 32;
/** Every face each brand's text styles ask for, so the text-style stage writes its rows rather than skipping them. */
const facesOf = (b: BrandInput) => [...new Map(themePlans(b).textPlan.map((r) => [`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle }])).values()];
{
  const events: (string | [string, string, number])[] = [];
  let stage = '';
  const paced = new FileShim();
  paced.faces = facesOf(BRAND);
  const r = await runApplyTheme(BRAND, paced as any, undefined, {
    check: () => { events.push('check'); },
    stage: async (s, done) => { stage = s; events.push(['stage', s, done]); },
    tick: async () => { events.push(['tick', stage, 0]); },
  });
  ok(r.guarded.ok, 'apply/control: the paced apply wrote cleanly');
  const stages = events.filter((e): e is [string, string, number] => Array.isArray(e) && e[0] === 'stage');
  ok(events[0] === 'check' && J(stages.map((e) => e[1])) === J(STAGES) && J(stages.map((e) => e[2])) === J([0, 1, 2, 3, 4, 5, 6]),
    `apply/stages: the check first, then the seven stages in order, each with the stages done before it (${J(events.filter((e) => !Array.isArray(e) || e[0] === 'stage'))})`);
  const plain = new FileShim();
  plain.faces = facesOf(BRAND);
  await runApplyTheme(BRAND, plain as any);
  const state = (f: FileShim) => J({ c: f.collections.map((x) => [x.name, x.modes]), v: f.vars.map((x) => [x.name, x.valuesByMode, x.scopes]), s: f.styles });
  ok(state(paced) === state(plain), 'apply/same: a paced apply writes exactly what an unpaced one does');
}
// THE CADENCE (#3208). The shim counts every host call (`FileShim.calls`); the pace reads the count at each stage and at
// each tick, so a gap is the calls one turn made. Every example brand, into an empty file and again over its own apply
// (the second run renames nothing and creates nothing, so its rows are lighter, but its reads differ). The calls before
// the first stage (the font preload and the pre-flight's reads) are the check, not a stage, and are not held here.
for (const [name, brand] of Object.entries(exampleBrands as Record<string, BrandInput>)) {
  for (const run of ['empty', 'again'] as const) {
    const f = new FileShim();
    f.faces = facesOf(brand);
    if (run === 'again') await runApplyTheme(brand, f as any);
    const worst = new Map<string, number>(STAGES.map((st) => [st, 0]));
    const turns = new Map<string, number>(STAGES.map((st) => [st, 0]));
    let stage = '';
    let at = 0;
    const turn = (): void => { if (stage) { worst.set(stage, Math.max(worst.get(stage)!, f.calls - at)); turns.set(stage, turns.get(stage)! + 1); } at = f.calls; };
    const r = await runApplyTheme(brand, f as any, undefined, {
      check: () => {},
      stage: async (st) => { turn(); stage = st; },
      tick: async () => { turn(); },
    });
    turn();
    if (!r.guarded.ok) { ok(false, `apply/cadence ${name} ${run}: premise, the apply wrote cleanly`); continue; }
    for (const st of STAGES) {
      ok(worst.get(st)! <= CADENCE,
        `apply/cadence ${st}: ${name}, ${run === 'empty' ? 'into an empty file' : 'again over its own apply'}, at most ${CADENCE} host calls between two chances to hand back (worst ${worst.get(st)}, over ${turns.get(st)} turns)`);
    }
  }
}

/* ── the host: the component shim, a page list, and the UI channel, through `main.ts` ──────────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
/** Set while `progress/check-first` runs: a page made then answers a search of its own, as every other page does. */
let pagedSearch: ((this: ShimPage, c?: { types?: string[] }) => Node[]) | null = null;
let pageSeq = 0;
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, children: [],
    appendChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
  };
  if (pagedSearch) (p as ShimPage & { findAllWithCriteria?: unknown }).findAllWithCriteria = pagedSearch;
  pages.push(p);
  return p;
};
mkPage(false).name = 'Page 1';
/** What `main.ts` posted to the panel, and a hook run on each post as it lands. */
const posted: any[] = [];
let onPost: ((m: any) => void) | null = null;
/** #4874: builds whose verdict has landed, and builds whose console telemetry has printed. That line is printed only after
 *  the build's settle probe ends (`main.ts` awaits it after the verdict, #908), so equal counts mean no probe still ticks. */
let verdicts = 0;
let telemetry = 0;
// The file holds every variable, style and component the three sets' plans name, as `test-update-apply.ts`'s world does,
// so each builds clean and the check reads it updatable, never blocked. The plans are drawn twice, on the default wash and
// on the house brand's outline interaction, which `main.ts` builds with: since #5185 slice E it is `solid-tint`, whose Tag
// binds `subtle-fill` where the default wash binds `overlay`.
const HOUSE_OUTLINE = (exampleBrands as Record<string, BrandInput>).prism3.outlineInteraction;
const PLANS = ['divider', 'badge', 'tag'].flatMap((id) => {
  const def = componentDefs.find((d) => d.id === id)!;
  return [def, ...(HOUSE_OUTLINE ? [applyOutlineInteraction(def, HOUSE_OUTLINE)] : [])].flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
});
type PNode = { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: PNode[] };
const planComps = (n: PNode): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(n.children ?? []).flatMap(planComps)];
const shim = makeShim({
  looseHost: 'patches root.findAllWithCriteria to search the pages the suite builds',
  vars: [...new Set([...PLANS.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
  styles: [...new Set(PLANS.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(PLANS.flatMap((p) => planEffectStyles(p.root)))],
  comps: [...new Set([SWAP_TARGET, ...PLANS.flatMap((p) => planComps(p.root as unknown as PNode))])],
  identities: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'progress file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
const onPages = (): Node[] => { const out: Node[] = []; const walk = (n: Node) => { out.push(n); for (const c of (n.children as Node[] | undefined) ?? []) walk(c); }; for (const p of pages) for (const c of p.children) walk(c); return out; };
const shimFind = (root.findAllWithCriteria as (c?: { types?: string[] }) => unknown[]).bind(root);
root.findAllWithCriteria = (c?: { types?: string[] }) => [...shimFind(c), ...onPages().filter((n) => !c?.types || c.types.includes(n.type as string))];
const empty = async () => [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); if ((m as { type?: string } | null)?.type === 'component-result') verdicts++; onPost?.(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => mkPage(false),
  createPageDivider: () => mkPage(true),
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  getNodeByIdAsync: async (id: string) => onPages().find((n) => n.id === id) ?? null,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: shim.getLocalPaintStylesAsync ?? empty,
  getLocalGridStylesAsync: shim.getLocalGridStylesAsync ?? empty,
});
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-10-30T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => {
  if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) { if (/^\[prism3 #701\] wire lookups/.test(a[0])) telemetry++; return; }
  log(...a);
};

const main = await import('./src/main');

/** The test's clock while an update runs: `Date.now` steps `STEP_MS` a call, or stands still at `STEP_MS` 0. */
const realNow = Date.now;
const STEP_MS = 7;
const clockOn = (step: number): void => { let t = realNow(); Date.now = () => (t += step); };
const clockOff = (): void => { Date.now = realNow; };

const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 60_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = realNow();
  while (realNow() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
/** #4874: wait until every build the test has run has ended its settle probe, read off the telemetry line `main.ts` prints
 *  once the probe ends (`verdicts`, `telemetry`). The probe runs after the verdict, unawaited (#908), on the global
 *  `setTimeout`; still running when a throttled window opens, its ticks were counted as that run's waits, and a runner
 *  stalled between the two kept it running (it measures real lag). This waits for an event, not for time: the deadline
 *  only turns a probe that never ends into a premise failure. */
const settled = async (ms = 300_000): Promise<void> => {
  const t0 = realNow();
  while (telemetry < verdicts) {
    if (realNow() - t0 > ms) throw new Error(`premise: ${verdicts - telemetry} build settle probe(s) still running after ${ms / 1000} s`);
    await new Promise((res) => realTimeout(res, 2));
  }
};

console.log('\nThe update\'s readings and its Stop (#3170), through main.ts');
const SETS = ['divider', 'badge', 'tag'];
for (const id of SETS) {
  const r = await send({ type: 'build-components', def: id }, ['component-result']);
  if (r?.type !== 'component-result') throw new Error(`premise: ${id} did not build (${r?.type}: ${r?.headline ?? r?.message})`);
}
const setOf = (id: string): Node => onPages().find((n) => n.type === 'COMPONENT_SET' && String(n.name).toLowerCase() === id) as Node;
const NS = 'prism3';
const membersOf = (id: string): Node[] => (setOf(id)?.children as Node[] | undefined) ?? [];
const stampOf = (m: Node): string => (m.getSharedPluginData as (a: string, b: string) => string)(NS, 'memberStamp');
/** Every member out of date: its stamp's revision set back to 0, as a file built by an older plugin holds it. */
const outOfDate = (): void => { for (const id of SETS) for (const m of membersOf(id)) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, 'memberStamp', stampOf(m).replace(/\|[^|]*$/, '|0')); };
/** What an untouched set must still hold: each member's name, stamp, record and child count. */
const snapshot = (id: string): string => J(membersOf(id).map((m) => [m.name, stampOf(m), (m.getSharedPluginData as (a: string, b: string) => string)(NS, 'asBuilt'), (m.children as Node[] | undefined)?.length ?? 0]));
const hashFor = async (): Promise<string> => {
  const c = await send({ type: 'update-check-request', defs: SETS }, ['update-check']);
  const due = (c?.sets ?? []).filter((s: { update: number }) => s.update > 0).map((s: { def: string }) => s.def);
  if (J([...due].sort()) !== J([...SETS].sort())) throw new Error(`premise: the check reads ${J(due)} out of date, not all three (${J(c)?.slice(0, 300)})`);
  return c.previewHash as string;
};
/** The update wrote all 109 members (14 + 50 + 45; badge 50 since #3199, divider 14 since #3382). Its headline carries "⚠" here only for the template warning: the stand-in
 *  never ran Set up file, so it has no `_Label` component. */
const ALL = 109;
const wroteAll = (v: any): boolean => v?.type === 'component-update-result' && new RegExp(`^[✓⚠] updated ${ALL} in place$`).test(v.headline);
const readings = (from: readonly any[]): any[] => from.filter((m) => m?.type === 'run-progress' && m.run === 'update');
ok(J(SETS.map((id) => membersOf(id).length)) === J([14, 50, 45]), `premise: the three sets are built (${SETS.map((id) => membersOf(id).length).join(', ')} members)`);

// ── one update, start to end ──
{
  outOfDate();
  const hash = await hashFor();
  clockOn(STEP_MS);
  // #6595: when each reading is posted, and when the thread is handed back, on the test's clock.
  const when = new Map<unknown, number>(), handed: number[] = [], timer = globalThis.setTimeout;
  globalThis.setTimeout = ((f: () => void, ms?: number, ...a: unknown[]) => { if (!ms) handed.push(Date.now()); return timer(f, ms, ...a); }) as unknown as typeof setTimeout;
  onPost = (m) => { if (m?.type === 'run-progress') when.set(m, Date.now()); };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  onPost = null;
  globalThis.setTimeout = timer;
  clockOff();
  const all = [...posted];
  const rs = readings(all);
  ok(wroteAll(v), `progress/control: the update ran and answered (${v?.type}: ${v?.headline})`);
  ok(rs[0]?.phase === 'check' && rs[0].item === null && rs[0].done === 0 && rs[0].total === 3,
    `progress/check: the first reading is the check before any write, over the three sets (${J(rs[0])})`);
  const firsts = rs.filter((m, i) => m.phase === 'work' && !rs.slice(0, i).some((p) => p.phase === 'work' && p.item === m.item));
  ok(firsts.length === 3 && J([...firsts.map((m) => m.item)].sort()) === J([...SETS].sort()) && J(firsts.map((m) => m.done)) === J([0, 1, 2]) && firsts.every((m) => m.total === 3),
    `progress/boundaries: one reading per set as it starts, naming it, with the sets done before it (${J(firsts.map((m) => [m.item, m.done, m.total]))})`);
  const last = rs[rs.length - 1];
  const at = (m: unknown): number => all.indexOf(m);
  ok(last?.phase === 'finish' && last.done === 3 && last.total === 3 && at(last) < at(v),
    `progress/finish: the last reading says the three are done, before the verdict (${J(last)})`);
  const tagFirst = firsts.find((m) => m.item === 'tag');
  const heart = rs.filter((m) => m.phase === 'work' && m.item === 'tag' && m !== tagFirst);
  ok(heart.length >= 3 && heart.every((m) => m.done === tagFirst?.done),
    `progress/inside: Tag (${membersOf('tag').length} members) is heard from inside it, its own reading again, once about 200 ms of work has run (${heart.length} times at ${STEP_MS} ms a clock call)`);
  const gaps = heart.slice(1).map((m, i) => when.get(m)! - when.get(heart[i])!);
  ok(gaps.length >= 2 && Math.min(...gaps) >= 200 && Math.max(...gaps) <= 400,
    `#6595 progress/writing: between two hand-backs inside it run 200 ms of work and at most a variant more, so Stop is heard within that (${Math.min(...gaps)} to ${Math.max(...gaps)} ms, ${gaps.length} times)`);
  {
    const from = when.get(tagFirst)!, to = when.get(firsts.find((m) => m.done === tagFirst.done + 1))!, inTag = handed.filter((t) => t > from && t < to), between = inTag.slice(1).map((t, i) => t - inTag[i]);
    // What runs between two timers of one hand-back is a few clock calls: a stretch of work is longer.
    const work = between.filter((x) => x > 6 * STEP_MS);
    // The first starts at the hand-back between two sets, and the pace counts from its own last one, in the set before. So it can be any
    // length up to the most, by how many clock calls came earlier (91 ms on CI, 2027-01-01): the least is asked of the rest.
    const paced = between.slice(1).filter((x) => x > 6 * STEP_MS);
    ok(paced.length >= 8 && Math.min(...paced) >= 200 && Math.max(...work) <= 300,
      `#6595 progress/one pace: reading, marking and writing Tag hand back by one pace, so no stretch is shorter than 200 ms or adds up past 300 (${Math.min(...paced)} to ${Math.max(...work)} ms, ${work.length} stretches)`);
  }
  // A reading inside a set repeats that set's own: never the set before's after the next has started.
  const order = rs.filter((m) => m.phase === 'work').map((m) => m.item);
  ok(order.every((x, i) => i === 0 || x === order[i - 1] || !order.slice(0, i).includes(x)), `progress/inside: each set's readings come together, between its boundary and the next (${J(order.filter((x, i) => x !== order[i - 1]))})`);
}

// ── the check reading comes before the run's read of the file (#3177's paged read, from #3190) ──
// The pages answer a search of their own here, so the run's host reads the file a page per turn, as it does in Figma; each
// page search and each check reading lands on one timeline, and the check must come before the first page is searched.
// Posted after that read, the strip would say nothing for the whole read.
{
  const timeline: string[] = [];
  let recording = false;
  const pageSearch = function (this: ShimPage, c?: { types?: string[] }): Node[] {
    if (recording) timeline.push('read');
    const out: Node[] = [];
    const walk = (n: Node) => { out.push(n); for (const k of (n.children as Node[] | undefined) ?? []) walk(k); };
    for (const k of this.children) walk(k);
    // The shim's own nodes (the components and styles the plans name) sit on no page here: the first page holds them.
    if (this === pages[0]) out.unshift(...(shimFind(c) as Node[]));
    return out.filter((n) => !c?.types || c.types.includes(n.type as string));
  };
  pagedSearch = pageSearch;
  for (const pg of pages) (pg as ShimPage & { findAllWithCriteria?: unknown }).findAllWithCriteria = pageSearch;
  outOfDate();
  const hash = await hashFor();
  onPost = (m) => { if (recording && m?.type === 'run-progress' && m.run === 'update' && m.phase === 'check') timeline.push('check'); };
  recording = true;
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  recording = false;
  onPost = null;
  pagedSearch = null;
  for (const pg of pages) delete (pg as ShimPage & { findAllWithCriteria?: unknown }).findAllWithCriteria;
  const firstRead = timeline.indexOf('read');
  ok(wroteAll(v) && firstRead >= 0, `progress/check-first control: the update ran over a paged host and read its pages (${v?.headline}; ${timeline.filter((x) => x === 'read').length} page searches)`);
  ok(timeline[0] === 'check' && timeline.indexOf('check') < firstRead,
    `progress/check-first: the check reading is posted before the host's first page read (${J(timeline.slice(0, 4))})`);
}

// ── the budget: a clock that does not move hands back at no point inside a set ──
{
  outOfDate();
  const hash = await hashFor();
  clockOn(0);
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  clockOff();
  const work = readings(posted).filter((m) => m.phase === 'work');
  ok(wroteAll(v) && work.length === 3, `progress/paced: under 50 ms of work, a set is not interrupted: one reading per set, none inside (${work.length} work readings)`);
}

// ── an agent's update posts its readings to its own sink, never to the panel (#4656) ──
// The bridge times out a run it hears nothing from, so an agent's update reports over the agent link: the check, one
// reading per set, the finish, each as `run-progress` on the agent's sink (the dispatcher streams it as progress, never as
// a verdict). Expected here, as literals: the three sets, in order, and the readings' shape.
{
  outOfDate();
  const hash = await hashFor();
  posted.length = 0;
  const sunk: any[] = [];
  await (main.ACTIONS.updateComponents as (...a: unknown[]) => Promise<void>)(SETS, hash, { handEdits: 'keep' }, undefined, { post: (m: unknown) => { sunk.push(m); }, data: () => undefined });
  const verdict = sunk.find((m) => m?.type === 'component-update-result');
  const mine = sunk.filter((m) => m?.type === 'run-progress');
  const shape = mine.map((m) => `${m.run} ${m.phase} ${m.item ?? '-'} ${m.done}/${m.total}`);
  // The order the update writes the sets in: nested first, as `progress/boundaries` reads it for the panel.
  const want = ['update check - 0/3', 'update work badge 0/3', 'update work tag 1/3', 'update work divider 2/3', 'update finish - 3/3'];
  ok(wroteAll(verdict) && !posted.some((m) => m?.type === 'run-progress') && JSON.stringify(shape) === JSON.stringify(want),
    `progress/agent: an agent's update writes (${verdict?.headline}) and posts its readings to its own sink, the check, each set and the finish, and none to the panel (${posted.filter((m) => m?.type === 'run-progress').length} to the panel; ${J(shape)})`);
  // And its check, the same way: one reading as each set is read, none to the panel.
  posted.length = 0;
  const checked: any[] = [];
  await (main.ACTIONS.updateComponents as (...a: unknown[]) => Promise<void>)(SETS, null, undefined, undefined, { post: (m: unknown) => { checked.push(m); }, data: () => undefined });
  const reads = checked.filter((m) => m?.type === 'run-progress');
  ok(checked.some((m) => m?.type === 'component-update-result') && !posted.some((m) => m?.type === 'run-progress') && reads.length >= 3
    && reads.every((m) => m.run === 'update' && m.phase === 'check' && m.total === 3) && reads.at(-1)?.done === 3,
    `progress/agent-check: an agent's update check posts a reading to its own sink as it reads the sets, the last 3 of 3, and none to the panel (${J(reads.map((m) => `${m.done}/${m.total}`))})`);
}

// ── Stop pressed as the next set comes up (#6595) ──
{
  outOfDate();
  const hash = await hashFor();
  let second: string | null = null;
  onPost = (m) => {
    if (m?.type === 'run-progress' && m.run === 'update' && m.phase === 'work' && m.done === 1 && !second) {
      second = m.item;
      (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' });
    }
  };
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  onPost = null;
  const last = readings(posted).at(-1);
  ok(!!second && snapshot(second) === before[second] && last?.phase === 'finish' && last.done === 1,
    `#6595 stop/last moment: Stop heard in the hand-back before the second set leaves that set as it was (${second}; ${v?.headline})`);
}

// ── Stop after the set being written ──
{
  outOfDate();
  const hash = await hashFor();
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  let first: string | null = null;
  onPost = (m) => {
    if (m?.type === 'run-progress' && m.run === 'update' && m.phase === 'work' && m.done === 0 && !first) {
      first = m.item;
      (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' });
    }
  };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  onPost = null;
  const rest = SETS.filter((id) => id !== first);
  const last = readings(posted).at(-1);
  ok(!!first && v?.headline?.startsWith('⚠ stopped after') && last?.phase === 'finish' && last.done === 1 && last.total === 3,
    `stop/boundary: Stop during the first set ends the run at the next boundary (${v?.headline}; last reading ${J(last)})`);
  ok(!!first && membersOf(first).every((m) => !stampOf(m).endsWith('|0')), `stop/boundary: the set being written when Stop came (${first}) is finished: every member stamped current`);
  ok(rest.every((id) => snapshot(id) === before[id]), `stop/boundary: the sets after it are untouched, every member's stamp and record as before (${rest.join(', ')})`);
  ok(rest.every((id) => v?.lines?.some((l: string) => l.includes(id))) || rest.every((id) => v?.summary?.includes(id)), `stop/boundary: the verdict names the sets it left (${(v?.lines ?? []).find((l: string) => l.startsWith('Stopped')) ?? v?.summary})`);
}

// ── #6596: a set with nothing to write, through a stop: the check's count and the verdict's ── (mutation: `with changes`
// dropped from `haltedHeadline` → `#6596 stop/counts, said`). Divider is current; Badge and Tag are out of date.
{
  outOfDate();
  await send({ type: 'update-sets', defs: SETS, previewHash: await hashFor(), handEdits: 'keep' }, ['component-update-result']);
  for (const id of ['badge', 'tag']) for (const m of membersOf(id)) (m.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, 'memberStamp', stampOf(m).replace(/\|[^|]*$/, '|0'));
  const hash = (await send({ type: 'update-check-request', defs: SETS }, ['update-check'])).previewHash as string;
  let first: string | null = null;
  onPost = (m) => {
    if (m?.type === 'run-progress' && m.run === 'update' && m.phase === 'work' && m.done === 0 && !first) {
      first = m.item;
      (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' });
    }
  };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  onPost = null;
  const checked = readings(posted).find((m) => m.phase === 'check')?.total;
  const left = (v?.lines ?? []).find((l: string) => l.startsWith('Stopped')) ?? '';
  ok(checked === 3 && readings(posted).at(-1)?.total === 2, `#6596 stop/counts: the check counts the 3 sets given, the run the 2 it has something to write (${checked}, ${readings(posted).at(-1)?.total})`);
  ok(!!first && v?.headline === `⚠ stopped after ${first}: 1 of 2 sets with changes updated` && !left.includes('divider'),
    `#6596 stop/counts, said: the verdict says its count is of the sets with changes, and doesn't list the other as left (${v?.headline}; ${left})`);
}

// ── Stop before the first write ──
{
  outOfDate();
  const hash = await hashFor();
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  const versions = (shim._versions as string[]).length;
  onPost = (m) => { if (m?.type === 'run-progress' && m.phase === 'check') (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' }); };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  onPost = null;
  ok(v?.headline === '⚠ stopped before writing: nothing updated' && SETS.every((id) => snapshot(id) === before[id]) && (shim._versions as string[]).length === versions,
    `stop/before: Stop during the check writes nothing and saves no version (${v?.headline}; ${(shim._versions as string[]).length - versions} versions)`);
}

// ── #6014: a Stop sent before the run's first reading ── (mutation: `updateStopAsked = false` back beside `const panel` in
// `updateComponents` → `#6014 stop/early`). The run's first waits read the sets' defs; the Stop lands in them.
{
  outOfDate();
  const hash = await hashFor();
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  const sent = send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' });
  const early = !posted.some((m) => m?.type === 'run-progress');
  const v = await sent;
  ok(early && v?.headline === '⚠ stopped before writing: nothing updated' && SETS.every((id) => snapshot(id) === before[id]),
    `#6014 stop/early: a Stop that lands before the run's first reading writes nothing (before it: ${early}; ${v?.headline})`);
}

/** Badge's page and Tag's change places, so the run has pages to put in order before its first set. */
const swapPages = (): void => {
  const [bi, ti] = ['badge', 'tag'].map((id) => pages.findIndex((p) => p.children.includes(setOf(id))));
  if (bi < 0 || ti < 0 || bi === ti) throw new Error('premise: Badge and Tag have pages of their own');
  [pages[bi], pages[ti]] = [pages[ti], pages[bi]];
};
// ── #6014: a Stop pressed while Figma saves the version ── (mutation: the `opts.stop` read after `saveVersion` in `applyUpdate`
// dropped → `#6014 stop/version`). The pages would be put in order before the next read heard it.
{
  outOfDate();
  swapPages();
  const order = pages.map((p) => p.id).join();
  const hash = await hashFor();
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  const saved = shim._versions as string[];
  const n = saved.length;
  saved.push = (...v: string[]) => { delete (saved as { push?: unknown }).push; (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' }); return saved.push(...v); };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  ok(saved.length === n + 1 && pages.map((p) => p.id).join() === order && v?.headline === '⚠ stopped before writing: nothing updated' && SETS.every((id) => snapshot(id) === before[id]) && !!v.lines?.some((l: string) => l.startsWith('Saved a version first')),
    `#6014 stop/version: a Stop pressed while the version is saved writes no set and moves no page, and the verdict names the version (${v?.headline}; ${saved.length - n} versions)`);
  const next = await send({ type: 'update-sets', defs: SETS, previewHash: await hashFor(), handEdits: 'keep' }, ['component-update-result']);
  ok(wroteAll(next), `#6014 stop/version, again: the next run writes them all (${next?.headline})`);
}

// ── #6014: a Stop pressed while the run puts pages in order, after the version and before the first set ── (mutations: the
// `opts.stop` read before the sets' loop in `applyUpdate` dropped → `#6014 stop/moving`; `moved` dropped → `#6014 stop/moving, said`)
{
  outOfDate();
  swapPages();
  const hash = await hashFor();
  const before = Object.fromEntries(SETS.map((id) => [id, snapshot(id)]));
  const put = root.insertChild as (i: number, c: ShimPage) => void;
  let moves = 0;
  root.insertChild = (i: number, c: ShimPage) => { if (!moves++) (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' }); put(i, c); };
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  root.insertChild = put;
  ok(moves > 0 && SETS.every((id) => snapshot(id) === before[id]), `#6014 stop/moving: a Stop pressed while the pages are put in order writes no set (${moves} moves; ${v?.headline})`);
  ok(v?.headline === '⚠ stopped before the first set: no sets updated' && !!v.lines?.some((l: string) => l.startsWith('Stopped before the first set, as asked.')) && !JSON.stringify(v).includes('Nothing was written'),
    `#6014 stop/moving, said: the pages did move, so the verdict never says nothing was written (${v?.headline}; ${J(v?.lines)})`);
  const next = await send({ type: 'update-sets', defs: SETS, previewHash: await hashFor(), handEdits: 'keep' }, ['component-update-result']);
  ok(SETS.every((id) => membersOf(id).every((m) => !stampOf(m).endsWith('|0'))), `#6014 stop/moving, again: the next run writes them all (${next?.headline}; ${pages.length} pages)`);
}

// ── a Stop with nothing running stops nothing later ──
{
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-stop' });
  outOfDate();
  const hash = await hashFor();
  const v = await send({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, ['component-update-result']);
  ok(wroteAll(v) && SETS.every((id) => membersOf(id).every((m) => !stampOf(m).endsWith('|0'))), `stop/idle: a Stop sent with nothing running stops nothing later (${v?.headline})`);
}

// ── #5147: a person's Stop on an AGENT's applied update, from the Updates drawer (#4992 S5, board B9) ──
// `test-agent-link.ts`'s `#4932 B9 stop/*` arms run a stand-in update. Here the update is the real one, over the three
// out-of-date sets, sent through the real agent link: the mailbox, the poll, the dispatcher, `main.ts`'s `agent-stop`
// case and the apply's own set-boundary read. The drawer's `agent-stop` is posted as the agent's first reading lands (the
// check, before the first boundary), so the apply stops before it writes. Expected values are literals (docs/34).
// (mutations, each failing by name: the agent's pacing given no `stop` (`{ progress }` alone in `updateComponents`) →
// `#5147 agent-stop/update`; `if (!panel && r.halted) agentStop.took();` dropped → the same arm)
{
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  const agent = (js: string): Promise<any> => new AsyncFn('figma', js)({ root });
  g.PRISM3_DEV = false; // the release build's define (#2530): the dispatcher reads it
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-link', on: true });
  /** Every `agent-progress` the panel is sent. */
  const readings: any[] = [];
  /** Send `cmd` through the mailbox and run it with one poll, posting the drawer's Stop (for `stopFor`) on its first reading. */
  const viaLink = async (id: string, cmd: string, args: unknown, stopFor: string | null): Promise<any> => {
    await agent(sendSnippet(envelope(cmd, args, id)));
    let asked = false;
    onPost = (m) => {
      if (m?.type === 'agent-progress' && m.id === id) readings.push(m);
      if (stopFor && !asked && m?.type === 'agent-progress' && m.id === id) { asked = true; (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-stop', id: stopFor }); }
    };
    try { return await main.agentLink.poll(); } finally { onPost = null; }
  };
  /** One set, Divider: an agent's `update-components` names one def (with none it is `update-file`, #5309). */
  const SET = 'divider';
  const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
  const checked = async (tag: string): Promise<string> => {
    const c = await viaLink(`a5147-check-${tag}`, 'update-components', { def: SET, confirm: false }, null);
    const hash = c?.result?.data?.update?.previewHash;
    if (typeof hash !== 'string') throw new Error(`premise: the agent's check gave no hash (${J(c)?.slice(0, 300)})`);
    return hash;
  };
  outOfDate();
  const before = snapshot(SET);
  const stopped = await viaLink('a5147-stop', 'update-components', { def: SET, confirm: true, previewHash: await checked('stop') }, 'a5147-stop');
  const halted = stopped?.result?.data?.update?.halted;
  ok(stopped?.stopped?.by === 'person' && ISO.test(stopped?.stopped?.at ?? '') && J(Object.keys(stopped?.stopped ?? {})) === '["by","at"]' && stopped?.ok === false
    && halted?.done === 0 && halted?.total === 1 && J(halted?.left) === '["divider"]' && snapshot(SET) === before,
    `#5147 agent-stop/update: a person's Stop from the drawer, sent during an agent's real applied update, halts it at its boundary before the first set (halted ${J(halted)}), Divider untouched, and its result says "stopped": { "by": "person" } and reads not ok (${J({ stopped: stopped?.stopped, ok: stopped?.ok, headline: stopped?.result?.verdict?.headline })})`);
  // The control: a Stop naming another run stops nothing, and the same update writes Divider. Its headline carries "⚠" only for
  // the template warning (`wroteAll`'s note), so its verdict, and the result, read not ok either way: the arm reads the headline.
  const free = await viaLink('a5147-free', 'update-components', { def: SET, confirm: true, previewHash: await checked('free') }, 'an-earlier-run');
  ok(/^[✓⚠] updated 14 in place$/.test(free?.result?.verdict?.headline ?? '') && !('stopped' in (free ?? {})) && !free?.result?.data?.update?.halted && membersOf(SET).length === 14 && membersOf(SET).every((m) => !stampOf(m).endsWith('|0')),
    `#5147 agent-stop/update-other: a Stop naming another run leaves the agent's update to write Divider, every member stamped current, with no "stopped" (${J({ ok: free?.ok, stopped: free?.stopped, halted: free?.result?.data?.update?.halted, headline: free?.result?.verdict?.headline })})`);
  // #5823: the panel hears which set the agent's update is on, beside the reading, never in it, so the agent's envelope is
  // unchanged. (mutation: `item` dropped from `onProgress`'s post in `main.ts` → this arm)
  const on = readings.filter((m) => m.id === 'a5147-free' && m.progress.phase === 'update');
  ok(on.some((m) => m.item === 'divider' && m.progress.done === 0 && m.progress.total === 1) && on.every((m) => !('item' in m.progress)) && (free?.progress ?? []).every((p: any) => !('item' in p)),
    `#5823 agent-item: an agent's applied update tells the panel the set it is on, divider, 0 of 1, outside the reading the agent gets (${J(on)})`);
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-link', on: false });
}

// ── Apply Theme through main.ts: the panel's posts its readings, an agent's none ──
{
  // #6009: this shim lists no variables, so the plugin can't tell whether the file moved, and asks; Replace goes on.
  await send({ type: 'apply-theme', input: BRAND }, ['apply-result']);
  posted.length = 0;
  const v = await send({ type: 'apply-theme', input: BRAND, replace: true }, ['apply-result']);
  const rs = posted.filter((m) => m?.type === 'run-progress' && m.run === 'apply-theme');
  ok(!!v && rs[0]?.phase === 'check' && rs[0].total === 7, `apply/panel: the panel's Apply Theme posts its check reading first, over 7 stages (${J(rs[0])})`);
}
// ── #3208: the panel's Apply Theme is heard from inside its stages, on the update's clock ──
// With the test's clock stepping `STEP_MS` a call, a stage that runs past about 50 ms posts its own reading again; with a
// clock that stands still, each stage posts once, at its boundary.
{
  // The component shim holds no variables: for these two runs the host's variable and style surface is a file shim's, as
  // the apply over the file shim above writes it, and the component shim's own is put back after.
  const API = ['getLocalEffectStylesAsync', 'getLocalPaintStylesAsync', 'getLocalGridStylesAsync', 'getLocalTextStylesAsync', 'createEffectStyle',
    'createPaintStyle', 'createGridStyle', 'createTextStyle', 'loadFontAsync', 'listAvailableFontsAsync'];
  const kept = new Map(['variables', ...API].map((k) => [k, Object.getOwnPropertyDescriptor(shim, k)] as const));
  const graft = (): void => {
    const f = new FileShim();
    f.faces = facesOf(BRAND);
    Object.defineProperty(shim, 'variables', { configurable: true, writable: true, value: f });
    for (const k of API) Object.defineProperty(shim, k, { configurable: true, writable: true, value: (f as any)[k] });
  };
  const inside = async (step: number): Promise<{ v: any; extra: Record<string, number> }> => {
    graft();
    clockOn(step);
    const v = await send({ type: 'apply-theme', input: BRAND }, ['apply-result']);
    clockOff();
    const extra: Record<string, number> = {};
    for (const m of posted.filter((x) => x?.type === 'run-progress' && x.run === 'apply-theme' && x.phase === 'work')) extra[m.item] = (extra[m.item] ?? -1) + 1;
    if (v?.ok === false) console.error(`    the apply refused: ${v.summary}`);
    return { v, extra };
  };
  const on = await inside(STEP_MS);
  const heard = STAGES.filter((st) => (on.extra[st] ?? 0) > 0);
  ok(on.v?.type === 'apply-result' && ['float', 'color'].every((st) => heard.includes(st)),
    `apply/inside: the panel's Apply Theme is heard from again inside its long stages, once about 50 ms of work has run (${J(on.extra)} at ${STEP_MS} ms a clock call)`);
  const off = await inside(0);
  ok(off.v?.type === 'apply-result' && STAGES.every((st) => off.extra[st] === 0),
    `apply/paced: with a clock that stands still, each stage is heard from once, at its boundary (${J(off.extra)})`);
  // #4656: an agent's Apply Theme posts its readings to its own sink, the check and then each of the seven stages, and none
  // to the panel.
  {
    graft();
    posted.length = 0;
    const sunk: any[] = [];
    await (main.ACTIONS.applyTheme as (...a: unknown[]) => Promise<void>)(BRAND, undefined, { post: (m: unknown) => { sunk.push(m); }, data: () => undefined });
    const mine = sunk.filter((m) => m?.type === 'run-progress');
    const stages = mine.filter((m) => m.phase === 'work').map((m) => m.item);
    ok(sunk.some((m) => m?.type === 'apply-result') && !posted.some((m) => m?.type === 'run-progress') && mine[0]?.run === 'apply-theme' && mine[0]?.phase === 'check' && mine[0]?.total === 7
      && JSON.stringify([...new Set(stages)]) === JSON.stringify(STAGES) && mine.every((m) => m.run === 'apply-theme'),
      `apply/agent: an agent's Apply Theme posts its readings to its own sink, the check over 7 stages and then each stage in order, and none to the panel (${J(mine.map((m) => `${m.phase} ${m.item ?? '-'}`))})`);
  }
  for (const [k, d] of kept) { if (d) Object.defineProperty(shim, k, d); else delete shim[k]; }
}

// ── #4476: a build and an update stay bounded while a hidden window throttles every timer to the next whole minute ──
// `Date.now` steps `STEP_MS` a call (the work) and the global `setTimeout` runs at the next whole minute (the hidden
// window). What each run waited and worked is read off the test's own clock, frozen at its verdict (the build's settle
// probe runs after it, on the same timer, and is not the run's). Before #4476 the build handed back at every chunk and
// the update at every set and page, each a minute.
{
  const throttled = async (msg: unknown, kind: string): Promise<{ v: any; work: number; waited: number; waits: number; longest: number; readings: any[] }> => {
    // A fixed phase, half a minute past a whole minute (#4506): the first hand-back waits out the rest of the minute the
    // run started in, so a clock read off the real time made that first wait anything from 0 to 60 s, and the build's
    // wait (that partial minute, a minute to read throttling, and its settle probe's minute) brushed its bound on CI.
    // #4874: and no earlier build's settle probe is still ticking: its timers would land in this window as this run's.
    await settled();
    let t = Math.floor(realNow() / 60_000) * 60_000 + 30_000;
    const s = { work: 0, waited: 0, waits: 0, longest: 0, frozen: false };
    Date.now = () => { t += STEP_MS; if (!s.frozen) s.work += STEP_MS; return t; };
    g.setTimeout = ((fn: () => void, ms?: number) => {
      const from = t;
      t = Math.floor((t + (ms ?? 0)) / 60_000) * 60_000 + 60_000;
      if (!s.frozen) { const wait = t - from; s.waited += wait; s.longest = Math.max(s.longest, wait); s.waits++; }
      return realTimeout(fn, 0);
    }) as unknown as typeof setTimeout;
    onPost = (m) => { if (m?.type === kind) s.frozen = true; };
    try {
      const v = await send(msg, [kind]);
      return { v, work: s.work, waited: s.waited, waits: s.waits, longest: s.longest, readings: [...posted] };
    } finally { Date.now = realNow; g.setTimeout = realTimeout; onPost = null; }
  };
  const b = await throttled({ type: 'build-components', def: 'tag' }, 'component-result');
  const bLast = b.readings.filter((m) => m?.type === 'component-progress').pop();
  ok(b.v?.type === 'component-result' && b.waited <= 4 * b.work + 3 * 60_000,
    `throttle/build: rebuilding Tag waits within four times its work plus three minutes (waited ${Math.round(b.waited / 1000)} s in ${b.waits} waits for ${(b.work / 1000).toFixed(1)} s of work; ${b.v?.headline})`);
  ok(bLast?.throttled === true, `throttle/build-note: the build's last reading says throttled (${J(bLast)})`);
  outOfDate();
  const hash = await hashFor();
  const u = await throttled({ type: 'update-sets', defs: SETS, previewHash: hash, handEdits: 'keep' }, 'component-update-result');
  const uLast = readings(u.readings).pop();
  ok(wroteAll(u.v) && u.waited <= 4 * u.work + 3 * 60_000,
    `throttle/update: the update waits within four times its work plus three minutes (waited ${Math.round(u.waited / 1000)} s in ${u.waits} waits for ${(u.work / 1000).toFixed(1)} s of work; ${u.v?.headline})`);
  ok(uLast?.throttled === true, `throttle/update-note: the update's last reading says throttled (${J(uLast)})`);
  // #4918: every wait of the throttled update is bounded on its own, not only by the total. A whole-minute-aligned
  // clock gives one 0 ms hand-back at most one whole minute (60 s, hand-typed), so an extra 2 minutes on any wait
  // fails here by name.
  ok(u.longest <= 60_000,
    `#4918 throttle/update-wait: every wait of the throttled update is at most one whole minute (longest ${Math.round(u.longest / 1000)} s of ${u.waits} waits for ${(u.work / 1000).toFixed(1)} s of work; ${u.v?.headline})`);
  outOfDate();
  const h = await hashFor();
  clockOn(STEP_MS);
  const f = await send({ type: 'update-sets', defs: SETS, previewHash: h, handEdits: 'keep' }, ['component-update-result']);
  clockOff();
  const fr = readings(posted);
  ok(wroteAll(f) && fr.length > 0 && !fr.some((m) => 'throttled' in m), `throttle/update-foreground: on a prompt host no update reading says throttled (${fr.filter((m) => 'throttled' in m).length} of ${fr.length})`);
}
// ── #4918: a hand-back taken while the run is already throttled stays within one whole minute ────────────────────────
// The two windows above reach the throttled state only at their last hand-back, so no wait takes the throttled path.
// This arm reads `handBack`'s own clock (`HandBackClock`) with the same minute-aligned timer model: two late hand-backs
// (about 30 s, then 60 s) make it read as throttled, then 15 s of work (the throttled stretch's cap, hand-typed) lets a
// hand-back through. Every wait is a whole minute or less; the waits here are literals typed in the test.
{
  let t = 30_000;
  const waits: number[] = [];
  const hand = handBack({
    now: () => (t += STEP_MS),
    wait: (ms: number) => {
      const from = t;
      t = Math.floor((t + ms) / 60_000) * 60_000 + 60_000;
      waits.push(t - from);
      return Promise.resolve();
    },
  });
  t += 1_000; await hand();
  t += 1_000; await hand();
  const reached = hand.throttled;
  t += 15_000; await hand();
  const throttledWait = waits[2] ?? Infinity;
  ok(reached && throttledWait <= 60_000,
    `#4918 throttle/hand-back: a hand-back taken while already throttled waits at most one whole minute (waited ${Math.round(throttledWait / 1000)} s of ${waits.length} waits; throttled ${reached})`);
}

ok(await settled().then(() => telemetry === verdicts, () => false), `premise: every build's settle probe ended (${telemetry} of ${verdicts})`);
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
