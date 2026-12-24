/**
 * REMAP'S APPLY (#5563): the matches somebody made, written to the layers. Each value goes onto the role it was matched to:
 * a color, a length or a corner onto a variable, text and shadows onto a style.
 *
 *   · A VERSION FIRST. It is saved before the first write, through `version-title.ts`; a host that can't save one ends the
 *     run with nothing written.
 *   · ONLY WHAT WAS SCANNED. Each layer is read again, with the scan's own reader (`valuesOf`), just before it is written. A
 *     value that is gone, or on something else by now, is left as it is, and so is a layer that has moved into an instance, an
 *     `Original ·` copy or a FINAL page, or been hidden or locked when those were left out. A layer's values are all checked
 *     before any of them is written, since one write can change how the next reads.
 *   · NOTHING IS DETACHED. No instance is touched. A paint held by a style moves to a variable only when every color in that style
 *     has a match: writing one of several would let go of the rest.
 *   · ONE BAD LAYER ENDS NOTHING. A refused write is counted with its reason, and the run goes on.
 *   · PAUSES AND STOP, as the scan's (`scanTick`): between two layers, never inside one. The run holds the file (`run-guard.ts`)
 *     and is one undo step (`guarded`, `main.ts`).
 *
 * MAIN THREAD. The host is structural, so `test-remap-apply.ts` drives it with `NodeShim`.
 */
import { boundIn, colorHex } from '@prism3/engine/figma';
import { within } from './agent-writes';
import { failureDetail } from './apply-summary';
import { marksOf, valuesOf, type Mark, type Node } from './layer-scan';
import type { RemapEdit, RemapMiss, RemapRef, RemapResult } from './layer-scan-types';
import type { MainToUi } from './messages';
import { scanTick, type ScanWait } from './pace';
import { saveVersion, type VersionHost } from './version-title';

type Font = { family: string; style: string };
type Paint = Record<string, unknown>;
type Variable = { readonly id: string; resolveForConsumer?(n: unknown): { value: unknown } };
export type RemapHost = VersionHost & {
  getNodeByIdAsync(id: string): Promise<{ readonly id: string } | null>;
  getStyleByIdAsync(id: string): Promise<{ readonly id: string; readonly type?: string; readonly fontName?: unknown } | null>;
  loadFontAsync(font: Font): Promise<void>;
  variables: {
    getVariableByIdAsync(id: string): Promise<Variable | null>;
    setBoundVariableForPaint(paint: never, field: 'color', variable: never): unknown;
  };
};
/** How long one font may take to load. One that isn't installed can hang. */
const FONT_MS = 10_000;

type Job = { edit: RemapEdit; ref: RemapRef };
type Why = RemapMiss['why'];
class Miss extends Error { constructor(readonly why: Why, readonly detail: string | null = null) { super(why); } }
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const idOf = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

export async function applyRemap(
  host: RemapHost, edits: readonly RemapEdit[], include: { hidden: boolean; locked: boolean },
  opts: { name: string; progress?: (p: { done: number; total: number; version: string }) => void; stopped?: () => boolean; fontMs?: number } & ScanWait,
): Promise<RemapResult> {
  // The matches by layer, so each layer is read once and written once.
  const jobs = new Map<string, Job[]>();
  for (const edit of edits) for (const ref of edit.refs) jobs.set(ref.id, [...(jobs.get(ref.id) ?? []), { edit, ref }]);
  const res: RemapResult = { version: null, changed: 0, unchanged: 0, partly: 0, notReached: 0, stopped: false, misses: [] };
  if (!jobs.size) return res;
  const version = res.version = (await saveVersion(host, { run: 'remap', name: opts.name, matches: edits.length })).title;

  /** Each role, looked up once; null when it is no longer in the file. */
  const roles = new Map<string, Promise<Variable | { readonly id: string; readonly fontName?: unknown } | null>>();
  const roleOf = async (e: RemapEdit): Promise<Variable & { readonly fontName?: unknown }> => {
    if (!roles.has(e.to)) roles.set(e.to, (e.category === 'text' || e.category === 'effect' ? host.getStyleByIdAsync(e.to) : host.variables.getVariableByIdAsync(e.to)).catch(() => null));
    const role = await roles.get(e.to)!;
    if (!role) throw new Miss('gone');
    return role;
  };
  const faces = new Map<string, Promise<boolean>>();
  const load = (f: unknown): Promise<boolean> => {
    const { family, style } = (f ?? {}) as Partial<Font>;
    if (typeof family !== 'string' || typeof style !== 'string') return Promise.resolve(true);
    const key = `${family} ${style}`;
    if (!faces.has(key)) faces.set(key, within(Promise.resolve().then(() => host.loadFontAsync({ family, style })), opts.fontMs ?? FONT_MS).then(() => true, () => false));
    return faces.get(key)!;
  };
  // Every style's font is asked for at once, so fonts that never load cost one wait together.
  await Promise.all(edits.filter((e) => e.category === 'text').map((e) => roleOf(e).then((s) => load(s.fontName), () => false)));

  /** One field's paints, each matched one on its variable, written in one go: a second write would find the style already gone. */
  const paint = async (n: Node, field: 'fills' | 'strokes', mine: readonly Job[]): Promise<void> => {
    const at = mine[0]!.ref.at;
    const run = at ? (n.getStyledTextSegments as (f: string[]) => Paint[])(['fills', 'fillStyleId', 'fontName']).find((r) => (r.start as number) <= at[0] && (r.end as number) >= at[1]) : n;
    if (!run) throw new Miss('changed');
    const style = idOf(run[field === 'fills' ? 'fillStyleId' : 'strokeStyleId']);
    const list = run[field] as readonly Paint[];
    const jobFor = (p: Paint): Job | undefined => (p.visible === false || p.type !== 'SOLID' ? undefined : mine.find(({ edit }) =>
      edit.value === colorHex(p.color as Parameters<typeof colorHex>[0], typeof p.opacity === 'number' ? p.opacity : 1) && edit.was === (style ?? boundIn(p.boundVariables, 'color'))));
    if (style && list.some((p) => p.visible !== false && !jobFor(p))) throw new Miss('style');
    let clear = false;
    const next = await Promise.all(list.map(async (p) => {
      const job = jobFor(p);
      if (!job) return p;
      const v = await roleOf(job.edit);
      // The paint starts from the color the variable has on this layer, its opacity too, which is what Figma draws until the
      // binding is read again (`write-components.ts` `paint`, #2379 and #1614).
      const c = v.resolveForConsumer?.(n).value as { r: number; g: number; b: number; a?: number } | undefined;
      const a = c?.a ?? 1;
      clear ||= a < 1;
      return host.variables.setBoundVariableForPaint({ ...p, opacity: a, ...(c ? { color: { r: c.r, g: c.g, b: c.b } } : {}) } as never, 'color', v as never) as Paint;
    }));
    const write = (): void => { if (at) (n.setRangeFills as (a: number, b: number, p: unknown) => void)(at[0], at[1], next); else (n as Record<string, unknown>)[field] = next; };
    if (at && !(await load(run.fontName))) throw new Miss('font', fontText(run.fontName));
    write();
    // A see-through color keeps its opacity only when it is written again over its own binding (#2774).
    if (clear) write();
  };
  const other = async (n: Node, { edit, ref }: Job): Promise<void> => {
    const role = await roleOf(edit);
    if (edit.category === 'effect') return (n.setEffectStyleIdAsync as (id: string) => Promise<void>)(role.id);
    if (edit.category === 'text') {
      if (!(await load(role.fontName))) throw new Miss('font', fontText(role.fontName));
      return ref.at ? (n.setRangeTextStyleIdAsync as (a: number, b: number, id: string) => Promise<void>)(...ref.at, role.id) : (n.setTextStyleIdAsync as (id: string) => Promise<void>)(role.id);
    }
    for (const f of ref.fields) (n.setBoundVariable as (f: string, v: unknown) => void)(f, role);
  };

  const reasons = new Map<string, { why: Why; detail: string | null; ids: Set<string> }>();
  const miss = (id: string, e: unknown): void => {
    const [why, detail] = e instanceof Miss ? [e.why, e.detail] : ['refused' as const, failureDetail(e)];
    const key = `${why}|${detail}`;
    reasons.set(key, { why, detail, ids: (reasons.get(key)?.ids ?? new Set<string>()).add(id) });
  };
  const shut = (m: Mark): boolean => !(m === 'hidden' && include.hidden) && !(m === 'locked' && include.locked);
  /** Write one layer's matches; how many landed and how many did not. */
  const one = async (id: string, all: readonly Job[]): Promise<{ landed: number; missed: number }> => {
    const got = { landed: 0, missed: 0 };
    const fail = (e: unknown, n = 1): void => { got.missed += n; miss(id, e); };
    let n: Node | null = null, still: Job[] = [];
    try {
      n = (await host.getNodeByIdAsync(id)) as Node | null;
      if (n && !n.removed && !marksOf(n).some(shut)) {
        const now = valuesOf(n, { icon: false, button: false });
        still = all.filter(({ edit, ref }) => ref.fields.every((field) => now.some((f) => f.category === edit.category && f.field === field && same(f.value, edit.value) && (f.style ?? f.variable) === edit.was && same(f.at, ref.at))));
      }
    } catch { /* a layer that can't be read is not the one that was scanned */ }
    if (still.length < all.length) fail(new Miss('changed'), all.length - still.length);
    const colors = new Map<string, Job[]>();
    for (const j of still) if (j.edit.category === 'color') for (const f of j.ref.fields) { const k = `${f}|${j.ref.at ?? ''}`; colors.set(k, [...(colors.get(k) ?? []), j]); }
    // Text before color: a style on part of a layer can join its runs, never move them.
    for (const j of still) if (j.edit.category !== 'color') await other(n!, j).then(() => { got.landed++; }, fail);
    for (const [k, mine] of colors) await paint(n!, k.split('|')[0] as 'fills' | 'strokes', mine).then(() => { got.landed++; }, (e) => fail(e, mine.length));
    return got;
  };

  let done = 0;
  const report = (): void => opts.progress?.({ done, total: jobs.size, version });
  const tick = scanTick(() => !!opts.stopped?.(), opts, report);
  report();
  for (const [id, all] of jobs) {
    const wait = tick();
    if (wait && await wait) { res.stopped = true; break; }
    const { landed, missed } = await one(id, all);
    done++;
    if (landed) { res.changed++; if (missed) res.partly++; } else res.unchanged++;
  }
  report();
  res.notReached = jobs.size - done;
  res.misses = [...reasons.values()].map(({ why, detail, ids }) => ({ why, detail, layers: ids.size })).sort((a, b) => b.layers - a.layers);
  return res;
}
const fontText = (f: unknown): string => { const { family, style } = f as Font; return `${family} ${style}`; };

const count = (x: number): string => x.toLocaleString('en-US');
/** DRAFT (#5563): why a value stayed, as History's receipt and the page say it: what happened, then the detail under it. */
const MISS_WORDS: Record<Why, (detail: string | null) => [string, string]> = {
  font: (d) => ['Font will not load', `${d} is not on this computer`],
  changed: () => ['Changed since the scan', 'Edited on the canvas after the scan'],
  style: () => ['Part of a style with more than one color', 'Match every color in the style to change it'],
  gone: () => ['The role is no longer in this file', 'Scan again to match it'],
  refused: (d) => ['Figma refused the change', d ?? ''],
};
/** The run's verdict: one row in History, and the page's result. `read` is how many layers the scan read. */
export const remapVerdict = (r: RemapResult, name: string, read: number): Extract<MainToUi, { type: 'remap-result' }> => {
  const left = read - r.changed - r.unchanged;
  const summary = `${name} · ${count(r.changed)} ${r.changed === 1 ? 'layer' : 'layers'} changed, ${count(left)} left, ${count(r.unchanged)} not changed`;
  const misses = r.misses.map((m) => { const [what, detail] = MISS_WORDS[m.why](m.detail); return { what, detail, layers: m.layers }; });
  return { type: 'remap-result', ok: true, headline: r.stopped ? `Stopped · ${summary}` : summary, summary, result: { version: r.version, changed: r.changed, left, unchanged: r.unchanged, partly: r.partly, notReached: r.notReached, stopped: r.stopped, misses },
    causes: misses.map((m) => ({ kind: 'note' as const, subject: null, what: `${m.what}: ${count(m.layers)} ${m.layers === 1 ? 'layer' : 'layers'}`, reasons: m.detail ? [m.detail] : [] })) };
};
