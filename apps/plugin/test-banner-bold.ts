/**
 * BANNER IN BOLD, IN THE FILE (#3038): what each nested part is colored in, on a new file and through every change of style.
 *
 *   npx tsx apps/plugin/test-banner-bold.ts
 *
 * Title, Link, Button, Flush icon button and Banner are built by the real executor in the component shim, and the check and the
 * update are the real ones. A set that leaves Bold is the case to watch: Tinted and Outlined write no color on the title, the link
 * or the close button, so Bold's would stay there, white on a light tint.
 *
 * INDEPENDENCE (docs/34): every color a part should hold is typed here from the owner's decisions, and read off the shim's nodes.
 *
 * Mutations this fails by name:
 *   · `boldInks` without the link → `new/bold`, `switch/tinted → bold`;
 *   · `settingInks` returning nothing → `switch/bold → tinted`, `switch/bold → outlined`;
 *   · the update asking for vectors alone where it gives a color back → `switch/bold → tinted, combined shape`, and `outlined`;
 *   · the neutral tone colored too (`hostInkWhen` off) → `new/bold`;
 *   · an update that takes a color somebody set → `hand/kept`; an older record not asked → `hand/older record`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { applyBannerStyle, componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { BASELINE_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Plan = AnatomyPlan['root'];
type Kid = Node & { children?: Kid[] };
type Style = 'tinted' | 'outlined' | 'bold';
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
const STYLES: Record<Style, AnatomyPlan[]> = { tinted: project(defOf('banner')), outlined: project(applyBannerStyle(defOf('banner'), 'outlined')), bold: project(applyBannerStyle(defOf('banner'), 'bold')) };

/** What Banner nests, cut to the members it asks for. */
const at = (id: string, coord: Record<string, string>, size?: string): AnatomyPlan[] => project(defOf(id)).filter((p) => (!size || (p.size ?? p.coord.size) === size) && Object.entries(coord).every(([k, v]) => p.coord[k] === v));
const NESTED = [
  at('title', { ramp: 'body', weight: 'bold' }, 'medium'),
  at('link', { style: 'inline', weight: 'default', tone: 'interactive' }, 'medium'),
  at('button', { appearance: 'text', inset: 'flush', surface: 'default' }, 'small').filter((p) => !p.slots.leading && !p.slots.trailing),
  at('flush-icon-button', { shape: 'flush', surface: 'default' }, 'small'),
];

/** What each part draws in, typed from the decisions. OWN is the color its own component gives it, so nothing of the banner's. The shim
 *  draws an icon swapped inside an instance with no color, where Figma keeps the button's, so `none` reads as the button's own. */
const OWN = { title: 'color/text/primary', link: 'color/text/link/rest', close: 'its own' };
const want = (style: Style, tone: string): string => {
  const solid = style === 'bold' && tone !== 'neutral';
  const words = solid ? `color/text/on-${tone}` : 'color/text/primary';
  return [solid ? `color/foreground/${tone}` : style === 'outlined' ? 'color/background/primary' : tone === 'neutral' ? 'color/foreground/primary' : `color/foreground/${tone}-subtle`,
    solid ? words : OWN.title, words, solid ? words : OWN.link, words, solid ? `color/icon/on-${tone}` : OWN.close].join(' · ');
};

const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
/** What an icon is drawn as: a vector, or one combined shape (#5636). */
const DRAWN = ['VECTOR', 'BOOLEAN_OPERATION'];
const inkOf = (n: Kid | undefined, type?: 'TEXT' | 'VECTOR'): string => {
  const on = type ? (n?.findAll as ((f: (x: Node) => boolean) => Kid[]) | undefined)?.((x) => (type === 'VECTOR' ? DRAWN.includes(String(x.type)) : x.type === type))[0] : n;
  const p = (on?.fills as { color?: { r: number }; boundVariables?: { color?: { id: string } } }[] | undefined)?.[0];
  return p?.boundVariables?.color ? p.boundVariables.color.id.replace(/^V:/, '') : p?.color?.r === 0.8 ? 'red' : 'none';
};
const RED = { type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0, b: 0.1 } };
const toneOf = (m: Kid): string => /tone=(\w+)/.exec(String(m.name))![1]!;
const closeInk = (m: Kid): string => { const c = inkOf(under(m, 'close'), 'VECTOR'); return c === 'none' || c === 'color/interactive/neutral/icon/rest' ? 'its own' : c; };
const shows = (m: Kid): string => [inkOf(m), inkOf(under(m, 'title'), 'TEXT'), inkOf(under(m, 'bodyText')), inkOf(under(m, 'link'), 'TEXT'), inkOf(under(m, 'action'), 'TEXT'), closeInk(m)].join(' · ');

const world = async (start: Style, paste = false, combined = false) => {
  const page: Page = { children: [] };
  const all = [...NESTED.flat(), ...Object.values(STYLES).flat()], nodes = all.flatMap((p) => nodesOf(p.root)), built = new Set(['title', 'link', 'button', 'flush-icon-button']);
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'icon/close', ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && !built.has(c)),
    page, liveRoot: true, liveSets: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  for (const plans of NESTED) await applyComponentPlan(plans, api);
  // On Figma a component's `findAll` reaches inside what it nests; the shim's stops there, so the close button's icon is added to it.
  for (const m of (page.children.find((n) => n.name === 'flush-icon-button') as Kid).children!) {
    const mine = m.findAll as (f?: (x: Node) => boolean) => Kid[];
    Object.defineProperty(m, 'findAll', { configurable: true, enumerable: false, value: (f: (x: Node) => boolean = () => true) => [...mine.call(m, f), ...mine.call(m, (x) => x.type === 'INSTANCE').flatMap((i) => (i.findAll as typeof mine)(f))] });
  }
  const made = paste ? { misses: (await new AsyncFunction('figma', planSetToPluginJs(STYLES[start]))(api)).misses ?? [] } : await applyComponentPlan(STYLES[start], api);
  // The shim draws one vector in every icon, so a close icon somebody drew as one combined shape is made one here, in Flush icon button
  // and in each banner's copy of it.
  if (combined) for (const m of [...(page.children.find((n) => n.name === 'flush-icon-button') as Kid).children!, ...(page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'banner') as Kid).children!.map((b) => under(b, 'close')!)])
    for (const v of (m.findAll as (f: (x: Node) => boolean) => Kid[])((x) => x.type === 'VECTOR')) v.type = 'BOOLEAN_OPERATION';
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (): Kid[] => (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'banner') as Kid).children!;
  const update = async (to: Style) => {
    const targets = [{ def: 'banner', plans: STYLES[to] }], pre = await previewUpdate(host, targets);
    return { pre: pre.sets[0]!, verdict: applyVerdict(await applyUpdate(host, api, targets, previewHashOf(pre), {})) };
  };
  const off = (style: Style): string[] => members().filter((m) => shows(m) !== want(style, toneOf(m))).map((m) => `${m.name}: ${shows(m)}, want ${want(style, toneOf(m))}`);
  return { members, update, off, misses: made.misses };
};

console.log('Banner in Bold, in the file (#3038)');

/* ── a new file, by the plugin and by the pasted script ─────────────────────────────────────────────────── */
for (const paste of [false, true]) for (const style of ['tinted', 'bold'] as const) {
  const w = await world(style, paste), off = w.off(style);
  ok(w.members().length === 10 && !off.length && !w.misses.length, `new/${style}${paste ? ', pasted' : ''}: the fill, title, body, link, action and close button of all ${w.members().length} members (${off[0] ?? 'each as decided'}; ${w.misses[0] ?? 'no miss'})`);
}

/* ── every change of style, with the close icon as Prism3 draws it and as one combined shape (#5636) ─────── */
for (const combined of [false, true]) {
  const w = await world('tinted', false, combined), ids = (): string => JSON.stringify(w.members().map((m) => ['title', 'link', 'action', 'close'].map((n) => under(m, n)?.id))), ids0 = ids();
  let from: Style = 'tinted';
  for (const to of ['bold', 'tinted', 'bold', 'outlined', 'bold'] as const) {
    const r = await w.update(to), off = w.off(to), again = await w.update(to), shapes = w.members().filter((m) => (under(m, 'close')!.findAll as (f: (x: Node) => boolean) => Kid[])((x) => x.type === 'BOOLEAN_OPERATION').length).length;
    ok(!off.length && shapes === (combined ? 10 : 0) && r.verdict.ok && r.pre.counts.handEdited === 0 && ids() === ids0 && again.pre.counts.current === 10, `switch/${from} → ${to}${combined ? ', combined shape' : ''}: every part is as a new file draws it, on the layers it had, and a second run finds nothing (${off[0] ?? 'all 10'}; ${r.verdict.headline}; ${JSON.stringify(again.pre.counts.current)} current)`);
    from = to;
  }
}

/* ── a color somebody set ───────────────────────────────────────────────────────────────────────────────── */
for (const older of [false, true]) {
  const w = await world('bold'), m = w.members()[0]!, title = under(m, 'title')!, text = (title.findAll as (f: (x: Node) => boolean) => Kid[])((x) => x.type === 'TEXT')[0]!;
  const close = under(m, 'close')!, icon = (close.findAll as (f: (x: Node) => boolean) => Kid[])((x) => x.type === 'VECTOR')[0]!;
  if (older) {
    // A file last updated before the record held what is set on a nested part: no Bold then, so a Bold color there is somebody's.
    const blue = icon.fills;
    await w.update('tinted');
    (icon as { fills: unknown }).fills = blue;
    const g = m as unknown as { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, v: string): void };
    const { held: _held, ...rest } = JSON.parse(g.getSharedPluginData(NS, BASELINE_KEY)) as Record<string, unknown>;
    g.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(rest));
    const r = await w.update('outlined');
    ok(inkOf(close, 'VECTOR') === 'color/icon/on-info' && r.pre.handEdits.some((h) => h.member === m.name && /close$/.test(h.path)), `hand/older record: a color set by hand on the close button is kept, and named (${inkOf(close, 'VECTOR')}; ${JSON.stringify(r.pre.handEdits.map((h) => h.path))})`);
  } else {
    (text as { fills: unknown }).fills = [RED];
    const r = await w.update('tinted');
    ok(inkOf(title, 'TEXT') === 'red' && r.pre.handEdits.some((h) => h.member === m.name && /title$/.test(h.path)), `hand/kept: a color set by hand on one title is kept from Bold to Tinted, and named (${inkOf(title, 'TEXT')}; ${JSON.stringify(r.pre.handEdits.map((h) => h.path))})`);
    ok(w.members().slice(1).every((x) => shows(x) === want('tinted', toneOf(x))), 'hand/the rest: the other 9 are Tinted');
  }
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
