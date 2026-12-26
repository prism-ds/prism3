/**
 * REMAP'S APPLY (#5563): the matches somebody made, written to the layers. Each value goes onto the role it was matched to:
 * a color, a length or a corner onto a variable, text and shadows onto a style.
 *
 *   · A VERSION FIRST. It is saved before the first write, through `version-title.ts`; a host that can't save one ends the
 *     run with nothing written.
 *   · ONLY WHAT WAS SCANNED. Each layer is read again, with the scan's own reader (`valuesOf`), just before it is written. A
 *     value that is gone, or on something else by now, is left as it is, and so is a layer that has moved into an instance, an
 *     `Original ·` copy or a FINAL page, or been hidden or locked when those were left out. A layer's values are all checked
 *     before any of them is written, since one write can change how the next reads. Everything a write waits for, each role and
 *     each font, is there before that reading, and nothing waits between it and the layer's last write, so no edit fits between.
 *   · NOTHING IS DETACHED. No instance is touched. A paint held by a style moves to a variable only when every color in that style
 *     has a match: writing one of several would let go of the rest.
 *   · NOTHING IS LOST UNSAID. A text style sets more than the scan matched it by: its case, its underline, its paragraph spacing.
 *     An effect style replaces the whole list, a hidden effect too. A layer that holds one the style would remove is left alone,
 *     with why (`losesText`, `losesEffect`; DRAFT, the owner's question on #6383).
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
type Role = { readonly id: string; readonly fontName?: unknown; resolveForConsumer?(n: unknown): { value: unknown } } & Record<string, unknown>;
type Variable = { readonly id: string; resolveForConsumer?(n: unknown): { value: unknown } };
export type RemapHost = VersionHost & {
  getNodeByIdAsync(id: string): Promise<{ readonly id: string } | null>;
  getStyleByIdAsync(id: string): Promise<{ readonly id: string; readonly type?: string; readonly fontName?: unknown } & Record<string, unknown> | null>;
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

  /** Each role, looked up before the first write; null when it is no longer in the file. */
  const roles = new Map<string, Role | null>();
  await Promise.all(edits.map(async (e) => { roles.set(e.to, (await (e.category === 'text' || e.category === 'effect' ? host.getStyleByIdAsync(e.to) : host.variables.getVariableByIdAsync(e.to)).catch(() => null)) as Role | null); }));
  const roleOf = (e: RemapEdit): Role => { const role = roles.get(e.to); if (!role) throw new Miss('gone'); return role; };
  const faces = new Map<string, Promise<boolean>>();
  /** The faces that have loaded, to be asked with no wait. */
  const ready = new Set<string>();
  const load = (f: unknown): Promise<boolean> => {
    const { family, style } = (f ?? {}) as Partial<Font>;
    if (typeof family !== 'string' || typeof style !== 'string') return Promise.resolve(true);
    const key = `${family} ${style}`;
    if (!faces.has(key)) faces.set(key, within(Promise.resolve().then(() => host.loadFontAsync({ family, style })), opts.fontMs ?? FONT_MS).then(() => { ready.add(key); return true; }, () => false));
    return faces.get(key)!;
  };
  const needs = (f: unknown): void => { const { family, style } = (f ?? {}) as Partial<Font>; if (typeof family === 'string' && !ready.has(`${family} ${style}`)) throw new Miss('font', fontText(f)); };
  // Every style's font is asked for at once, so fonts that never load cost one wait together.
  await Promise.all(edits.filter((e) => e.category === 'text').map((e) => load(roles.get(e.to)?.fontName)));

  /** One field's paints, each matched one on its variable, written in one go: a second write would find the style already gone. */
  const paint = (n: Node, field: 'fills' | 'strokes', mine: readonly Job[]): void => {
    const at = mine[0]!.ref.at;
    const run = at ? runsOf(n).find((r) => (r.start as number) <= at[0] && (r.end as number) >= at[1]) : n;
    if (!run) throw new Miss('changed');
    const style = idOf(run[field === 'fills' ? 'fillStyleId' : 'strokeStyleId']);
    const list = run[field] as readonly Paint[];
    const jobFor = (p: Paint): Job | undefined => (p.visible === false || p.type !== 'SOLID' ? undefined : mine.find(({ edit }) =>
      edit.value === colorHex(p.color as Parameters<typeof colorHex>[0], typeof p.opacity === 'number' ? p.opacity : 1) && edit.was === (style ?? boundIn(p.boundVariables, 'color'))));
    if (style && list.some((p) => p.visible !== false && !jobFor(p))) throw new Miss('style');
    let clear = false;
    const next = list.map((p) => {
      const job = jobFor(p);
      if (!job) return p;
      const v = roleOf(job.edit);
      // The paint starts from the color the variable has on this layer, its opacity too, which is what Figma draws until the
      // binding is read again (`write-components.ts` `paint`, #2379 and #1614).
      const c = v.resolveForConsumer?.(n).value as { r: number; g: number; b: number; a?: number } | undefined;
      const a = c?.a ?? 1;
      clear ||= a < 1;
      return host.variables.setBoundVariableForPaint({ ...p, opacity: a, ...(c ? { color: { r: c.r, g: c.g, b: c.b } } : {}) } as never, 'color', v as never) as Paint;
    });
    const write = (): void => { if (at) (n.setRangeFills as (a: number, b: number, p: unknown) => void)(at[0], at[1], next); else (n as Record<string, unknown>)[field] = next; };
    if (at) needs(run.fontName);
    write();
    // A see-through color keeps its opacity only when it is written again over its own binding (#2774).
    if (clear) write();
  };
  /** The other writes. A style's is Figma's own promise: it is asked for at once and settles later. */
  const other = (n: Node, { edit, ref }: Job): Promise<void> | void => {
    const role = roleOf(edit);
    if (edit.category === 'effect') { losesEffect(n); return (n.setEffectStyleIdAsync as (id: string) => Promise<void>)(role.id); }
    if (edit.category === 'text') {
      needs(role.fontName);
      losesText(n, ref.at, role);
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
      // A color on part of a text layer needs that part's font. Loaded first, then the layer is read.
      if (n && !n.removed && all.some((j) => j.edit.category === 'color' && j.ref.at)) for (const x of runsOf(n)) await load(x.fontName);
      // From here to the layer's last write nothing is waited for.
      if (n && !n.removed && !marksOf(n).some(shut)) {
        const now = valuesOf(n, { icon: false, button: false });
        still = all.filter(({ edit, ref }) => ref.fields.every((field) => now.some((f) => f.category === edit.category && f.field === field && same(f.value, edit.value) && (f.style ?? f.variable) === edit.was && same(f.at, ref.at))));
      }
    } catch { /* a layer that can't be read is not the one that was scanned */ }
    if (still.length < all.length) fail(new Miss('changed'), all.length - still.length);
    const colors = new Map<string, Job[]>();
    for (const j of still) if (j.edit.category === 'color') for (const f of j.ref.fields) { const k = `${f}|${j.ref.at ?? ''}`; colors.set(k, [...(colors.get(k) ?? []), j]); }
    // Colors first: they are done as they are asked for, and a style on part of a layer can join its runs, never move them.
    const started: Promise<void>[] = [];
    const go = (write: () => Promise<void> | void, matches: number): void => {
      try { started.push(Promise.resolve(write()).then(() => { got.landed++; }, (e) => fail(e, matches))); } catch (e) { fail(e, matches); }
    };
    for (const [k, mine] of colors) go(() => paint(n!, k.split('|')[0] as 'fills' | 'strokes', mine), mine.length);
    for (const j of still) if (j.edit.category !== 'color') go(() => other(n!, j), 1);
    await Promise.all(started);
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
const runsOf = (n: Node, fields = ['fills', 'fillStyleId', 'fontName']): Paint[] => (n.getStyledTextSegments as (f: string[]) => Paint[])(fields);
/** What a text style sets that the scan did not match it by: the value that means none, and its name. DRAFT words. */
const ALSO_SET: Record<string, [none: unknown, name: string]> = {
  textCase: ['ORIGINAL', 'Letter case'], textDecoration: ['NONE', 'Underline or strikethrough'], paragraphSpacing: [0, 'Paragraph spacing'], paragraphIndent: [0, 'Paragraph indent'], listSpacing: [0, 'List spacing'],
};
/** The same, for what a layer holds whole and not by its runs. */
const ALSO_SET_WHOLE: typeof ALSO_SET = { leadingTrim: ['NONE', 'Vertical trim'], hangingPunctuation: [false, 'Hanging punctuation'], hangingList: [false, 'Hanging lists'] };
/** Throws when part of the text holds something `style` would take away: set on the layer, and not the same in the style. */
const losesText = (n: Node, at: [number, number] | undefined, style: Record<string, unknown>): void => {
  const lost = (from: Record<string, unknown>, sets: typeof ALSO_SET): string[] =>
    Object.entries(sets).filter(([k, [none]]) => from[k] !== undefined && from[k] !== none && from[k] !== (style[k] ?? none)).map(([, [, name]]) => name);
  const runs = runsOf(n, Object.keys(ALSO_SET)).filter((r) => !at || ((r.start as number) < at[1] && (r.end as number) > at[0]));
  const names = [...new Set([...runs.flatMap((r) => lost(r, ALSO_SET)), ...lost(n as Record<string, unknown>, ALSO_SET_WHOLE)])];
  if (names.length) throw new Miss('loses', names.join(', '));
};
/** Throws when a hidden effect would go with the ones that show. One an old style put there is that style's, and stays in it. */
const losesEffect = (n: Node): void => {
  if (!idOf(n.effectStyleId) && (n.effects as readonly Paint[]).some((e) => e.visible === false)) throw new Miss('loses', 'A hidden effect');
};
const fontText = (f: unknown): string => { const { family, style } = f as Font; return `${family} ${style}`; };

const count = (x: number): string => x.toLocaleString('en-US');
/** DRAFT (#5563): why a value stayed, as History's receipt and the page say it: what happened, then the detail under it. */
const MISS_WORDS: Record<Why, (detail: string | null) => [string, string]> = {
  font: (d) => ['Font will not load', `${d} is not on this computer`],
  changed: () => ['Changed since the scan', 'Edited on the canvas after the scan'],
  style: () => ['Part of a style with more than one color', 'Match every color in the style to change it'],
  loses: (d) => ['Holds something the style would remove', d ?? ''],
  gone: () => ['The role is no longer in this file', 'Scan again to match it'],
  refused: (d) => ['Figma refused the change', d ?? ''],
};
/** The run's verdict: one row in History, and the page's result. `read` is how many layers the scan read. */
export const remapVerdict = (r: RemapResult, name: string, read: number): Extract<MainToUi, { type: 'remap-result' }> => {
  const left = read - r.changed - r.unchanged;
  const summary = `${name} · ${count(r.changed)} ${r.changed === 1 ? 'layer' : 'layers'} changed, ${count(left)} left, ${count(r.unchanged)} not changed`;
  const misses = r.misses.map((m) => { const [what, detail] = MISS_WORDS[m.why](m.detail); return { what, detail, layers: m.layers }; });
  return { type: 'remap-result', ok: true, headline: r.stopped ? `Stopped · ${summary}` : summary, summary, result: { version: r.version, changed: r.changed, left, unchanged: r.unchanged, partly: r.partly, notReached: r.notReached, stopped: r.stopped, kept: 0, misses },
    causes: misses.map((m) => ({ kind: 'note' as const, subject: null, what: `${m.what}: ${count(m.layers)} ${m.layers === 1 ? 'layer' : 'layers'}`, reasons: m.detail ? [m.detail] : [] })) };
};
