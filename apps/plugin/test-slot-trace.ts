/**
 * TRACE BRANCH ONLY (#5789): tracing changes nothing, and its marker lands on the step that did it.
 *
 *   npx tsx apps/plugin/test-slot-trace.ts
 *
 * trace/untraced  what the host was asked to do, in order, the file and the run's result, against the digest `trace-dump.ts` gave on
 *                 the commit before any tracing went in. A digest typed here, so the traced code can't supply its own answer.
 * trace/on off    the same three, tracing on against tracing off.
 * trace/counts    the trace's own count of each watched call against the host's log of them.
 * trace/marks …   the stand-in made to replace the slot in one named step: the id marker is on that step in all 10 members, and
 *                 nowhere else. Not a claim about what Figma does.
 */
import { createHash } from 'node:crypto';
import { runBannerUpdate, type RunOpts } from './trace-world';
import { slotTrace } from './src/slot-trace';
import type { Node } from './component-shim';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
let out = '';
slotTrace.use({ sink: (s) => { out += `${s}\n`; } });
type Run = Awaited<ReturnType<typeof runBannerUpdate>>;
const text = (r: Run): string => [`== ${r.log.length} host writes`, ...r.log, `== ${r.file.length} nodes`, ...r.file, '== result', r.result].join('\n') + '\n';
const traced = async (o: RunOpts = {}): Promise<{ r: Run; report: string }> => { out = ''; slotTrace.use({ on: true }); const r = await runBannerUpdate(o); slotTrace.end(); return { r, report: out }; };

const UNTRACED = 'a37e3f4155c1370d3875d48257765ca856d35d189b9d0da39669ec6289911c37';
const on = await traced();
slotTrace.use({ on: false });
const off = await runBannerUpdate();
const sha = (s: string): string => createHash('sha256').update(s).digest('hex');
ok(on.r.log.length > 4000 && on.r.verdict.ok, `premise: the update ran whole, ${on.r.log.length} host writes (${on.r.verdict.headline})`);
ok(sha(text(on.r)) === UNTRACED, `trace/untraced: every host write in order, the file and the result are what they were before the tracing went in (${sha(text(on.r)).slice(0, 12)})`);
ok(text(on.r) === text(off), 'trace/on off: tracing on and off give the same host writes, file and result');

const NAMES: [string, string][] = [['createSlot', 'createSlot'], ['appendChild', 'appendChild'], ['insertChild', 'insertChild'], ['remove', 'remove'], ['swapComponent', 'swapComponent'],
  ['addProperty', 'addComponentProperty'], ['editProperty', 'editComponentProperty'], ['deleteProperty', 'deleteComponentProperty']];
const counted = (rep: string, k: string): number => Number(new RegExp(`Calls:.*\\b${k} (\\d+)`).exec(rep)?.[1] ?? 0);
const hosted = (r: Run, m: string): number => r.log.filter((l) => new RegExp(`^\\S+\\.${m}\\(`).test(l)).length;
const refsHost = on.r.log.filter((l) => /^\S+\.componentPropertyReferences = /.test(l)).length;
const off2 = NAMES.filter(([t, h]) => counted(on.report, t) !== hosted(on.r, h)).map(([t, h]) => `${t}: ${counted(on.report, t)} traced, ${hosted(on.r, h)} at the host`);
ok(off2.length === 0 && counted(on.report, 'appendChild') === 30 && counted(on.report, 'refWrite') === refsHost && refsHost > 0, `trace/counts: every watched call the host received is in the trace, ${refsHost} reference writes included (${off2.join('; ') || 'none missed'}; refs ${counted(on.report, 'refWrite')})`);
ok(/changed in 0 of 10/.test(on.report) && !on.report.includes('ID CHANGED HERE') && on.report.length < 12000, `trace/quiet: a slot that keeps its id is marked nowhere, in a report of ${on.report.length} characters`);

/** The slot taken out and another put in its place, as a host that re-makes it would: a new id, and the old handle dead. */
let made = 0;
const remake = (slot: Node): void => {
  const p = slot.parent as Node, kids = p.children as Node[], i = kids.indexOf(slot);
  if (i < 0) return;
  const now = Object.assign(Object.create(Object.getPrototypeOf(slot) as object), Object.fromEntries(Object.entries(slot).filter(([k]) => k !== 'parent'))) as Node;
  now.id = `N:${9000 + ++made}`; now.parent = p;
  kids[i] = now; slot.parent = null; slot.removed = true;
};
const slotIn = (n: Node): Node | undefined => (n.type === 'SLOT' ? n : ((n.children as Node[] | undefined) ?? []).map(slotIn).find(Boolean));
const inComponent = (n: Node | null): boolean => { for (let u = n; u; u = u.parent as Node | null) if (u.type === 'COMPONENT') return true; return false; };
const cases: { name: string; step: RegExp; o: () => RunOpts }[] = [
  { name: 'moved into the loose frame', step: /appendChild textColumn/, o: () => ({ sabotage: (m, _n, a, go) => { const v = go(); if (m === 'appendChild' && (a[0] as Node)?.type === 'SLOT') remake(a[0] as Node); return v; } }) },
  { name: 'written on while outside', step: /textColumn's own writes on body content/, o: () => ({ wrote: (n, k) => { if (k === 'layoutAlign' && n.type === 'SLOT' && n.parent && !inComponent(n)) remake(n); } }) },
  { name: 'back in the member', step: /insertChild content/, o: () => ({ sabotage: (m, _n, a, go) => { const v = go(); const s = m === 'insertChild' && (a[1] as Node)?.name === 'textColumn' ? slotIn(a[1] as Node) : undefined; if (s) remake(s); return v; } }) },
  { name: 'by the host, on a timer', step: /changed on its own, before: after a timer \(build 10\/10\)/, o: () => ({ timer: (n, set) => { if (n === 10) for (const m of set.children as Node[]) { const s = slotIn(m); if (s) remake(s); } } }) },
  { name: 'at its reference write', step: /write reference visible on body content/, o: () => ({ wrote: (n, k) => { if (k === 'componentPropertyReferences' && n.type === 'SLOT' && inComponent(n) && String(n.id).length < 6 && !(n as { hit?: boolean }).hit) { (n as { hit?: boolean }).hit = true; remake(n); } } }) },
];
for (const c of cases) {
  const { report } = await traced(c.o());
  const marked = report.split('\n').filter((l) => l.includes('*** ID CHANGED HERE'));
  const members = report.split('\n').filter((l) => /^ {2}tone=.*ID CHANGED at step/.test(l)).length;
  ok(/changed in 10 of 10/.test(report) && members === 10 && marked.length >= 1 && marked.every((l) => c.step.test(l)), `trace/marks ${c.name}: the marker is on that step, in all 10 members (${members}; ${marked[0]?.trim().slice(0, 150) ?? 'no marker'})`);
}
console.log(`\n${executed} assertions, ${failed} failed`);
if (failed) process.exit(1);
