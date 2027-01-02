/**
 * THE FIRST-LINE RULE THROUGH A NESTED TEXT AND A COLUMN'S FIRST CELL (#2456, PR 1 of the title row).
 *
 * `PartDef.firstLine` (#3360) centers a glyph on a text's first line by padding the shorter of two cells. Until #2456 the
 * text had to be the row's own text, in a cell that was the row's own child. Now the text may be a nested component
 * (its line is read off the one text layer its instance holds), and its cell may be the first child of a column, so the
 * pad sits on a heading's cell and hides with it. No shipped def uses either reach yet, so the subject is a FIXTURE host
 * and a fixture nested title, never registered: a row of [glyphCell, content], content a column of [titleBox, body],
 * titleBox holding a nested title that follows the host's `size`.
 *
 * WHAT RUNS. Both executors, into the same host model (`component-shim.ts`, with its layout model on): the plugin's
 * `applyComponentPlan`, and the engine's paste payload (`planSetToPluginJs`) run as the script it is. Then the round
 * trip on live nodes and on snapshots, and in-place updates over a file built the way a def drew this row before.
 *
 * INDEPENDENCE (docs/34). The glyph's size, both type metrics and so both lines are typed HERE, and every expected pad
 * and middle is worked from them. The measured side is where the built nodes sit. Neither executor is the other's oracle.
 *
 * Mutations, each failing by name: the lookup through the instance dropped from an executor →
 * `first line through a nest (<executor>)`; its column lookup dropped → the same; the pad put on the column →
 * `title off (<executor>)`; the kept-ids check dropped → `update/hand edit kept`; the snapshot's TEXT layers dropped →
 * `snapshot reads as live` and `update/file built before`; Toast's message back to a text of its own → `toast/drawn`;
 * the nested Title not following List item's size, or nested bold → `list item/drawn`; `editsHeld` answering none →
 * `list item/edited in List`.
 *
 * Run: `npx tsx apps/plugin/test-first-line.ts`
 */
import { componentDefs, componentSpec, diffAnatomy, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, validateComponentDef, type AnatomyPlan, type ComponentDef, type HostNode } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { materializerFor } from './src/brand-def';
import { EXECUTOR_REVISION } from './src/executor-revision';
import { reaches } from './src/executor-reach';
import { snapshotMember } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { hostPorts, previewUpdate, previewVerdict, type UpdateHost, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { toastOwnText } from './toast-own-text';
import { listItemOwnText } from './list-item-own-text';
import { bannerOwnText } from './banner-own-text';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); }
};

// ---- the numbers, typed here -----------------------------------------------------------------------------------------
const GLYPH = 20;
/** The nested title's two sizes: one line shorter than the glyph and fractional (14 × 115%), one taller, in px. */
const LINE: Record<string, number> = { small: 16.1, large: 26 };
const STYLE: Record<string, string> = { small: 'label/md/emphasis', large: 'body/lg/default' };
const BODY_STYLE = 'body/md/default', BODY_LINE = 24;
/** Toast's message (#3165): 14px on a 21px line. */
const MESSAGE_STYLE = 'body/sm/default', MESSAGE_LINE = 21;
/** List item's four sizes: the text's style and its line, the bullet, the icon and the marker column by type, in px. */
const ITEM: Record<string, { style: string; font: number; line: number; bullet: number; icon: number; column: number; iconColumn: number }> = {
  'x-small': { style: 'body/xs/default', font: 12, line: 18, bullet: 6, icon: 16, column: 16, iconColumn: 24 },
  small: { style: MESSAGE_STYLE, font: 14, line: 21, bullet: 6, icon: 20, column: 20, iconColumn: 32 },
  medium: { style: BODY_STYLE, font: 16, line: 24, bullet: 8, icon: 24, column: 24, iconColumn: 40 },
  large: { style: 'body/lg/default', font: 18, line: 27, bullet: 8, icon: 32, column: 32, iconColumn: 48 },
};
const METRICS = {
  [STYLE.small]: { fontSize: 14, lineHeight: { unit: 'PERCENT' as const, value: 115 } },
  [STYLE.large]: { fontSize: 18, lineHeight: { unit: 'PIXELS' as const, value: 26 } },
  [BODY_STYLE]: { fontSize: 16, lineHeight: { unit: 'PIXELS' as const, value: BODY_LINE } },
  [MESSAGE_STYLE]: { fontSize: 14, lineHeight: { unit: 'PIXELS' as const, value: MESSAGE_LINE } },
};
const near = (a: unknown, b: number): boolean => typeof a === 'number' && Math.abs(a - b) <= 0.01;
const textPad = (size: string): number => Math.max(0, (GLYPH - LINE[size]) / 2);
const glyphPad = (size: string): number => Math.max(0, (LINE[size] - GLYPH) / 2);

// ---- the fixtures ----------------------------------------------------------------------------------------------------
const rest = (id: string) => ({
  id, name: id, aliases: [], category: 'feedback', status: 'draft', summary: 'A fixture.', description: 'A fixture, never registered.',
  props: [{ name: 'size', type: "enum: 'small' | 'large'", values: ['small', 'large'], default: 'small', required: false, description: 'Size.' },
    ...['label', 'extra', 'title', 'body'].map((name) => ({ name, type: 'string', required: false, description: 'Text.' }))],
  states: [], variants: { size: ['small', 'large'] }, axisKinds: { size: 'authoring' },
  paintKeys: ['{slot}'], accessibility: { role: 'group' }, docs: { usage: 'Fixture.', do: [], dont: [] },
  ai: { primaryPurpose: 'Fixture.', whenToUse: 'Never.', avoidWhen: 'Always.' },
});
const codeOnly = [{ class: 'implementation', disposition: 'refused', description: 'Fixture, not a component.' }];
const box = (direction: string, x: string, more: object) => ({ kind: 'box', role: 'presentation', layout: { direction, align: 'start', justify: 'start', sizing: { x, y: 'hug' } }, ...more });
/** The nested title: its only content is one text, on a root that pads nothing. `second` adds another text. */
const titleDef = (second = false): ComponentDef => ({
  ...rest('fixture-title'),
  tokens: { 'size.small.type': 'type.label.md.emphasis', 'size.large.type': 'type.body.lg.default', label: 'color.text.primary' },
  anatomy: { root: 'root', codeOnly, parts: {
    root: { ...box('column', 'hug', { children: second ? ['label', 'extra'] : ['label'] }), role: 'target' },
    label: { kind: 'text', type: 'size.{size}.type', paintSlot: 'label' },
    ...(second ? { extra: { kind: 'text', type: 'size.{size}.type', paintSlot: 'label' } } : {}),
  } },
  figmaProperties: { variantAxes: ['size'], booleans: {}, texts: { label: { part: 'label', default: 'Title' }, ...(second ? { extra: { part: 'extra', default: 'More' } } : {}) } },
  composition: { composesWith: [] },
}) as unknown as ComponentDef;
const nest = (follow: boolean) => ({ kind: 'nest', nests: 'fixture-title', nesting: follow ? { kind: 'nest-fixed', variant: { size: 'large' }, follow: ['size'] } : { kind: 'nest-exposed', variant: { size: 'large' }, expose: ['size'] } });
/** The host. `before` is the row as a def drew it before this rule reached it, Banner's shape: the title the host's own
 *  text, its cell padded by a bound token, no `firstLine`. `follow: false` nests the large title at every size, its own size exposed. */
const hostDef = (o: { before?: boolean; follow?: boolean; row?: object; parts?: Record<string, object> } = {}): ComponentDef => ({
  ...rest('fixture-title-row'),
  tokens: { 'glyph-size': 'icon.size.sm', gap: 'space.150', 'title-type': 'type.label.md.emphasis', 'body-type': 'type.body.md.default', label: 'color.text.primary', body: 'color.text.primary', icon: 'color.icon.primary', 'title-offset': 'space.050' },
  anatomy: { root: 'row', codeOnly, parts: {
    row: { ...box('row', 'fill', { gap: 'gap', children: ['glyphCell', 'content'], placementWidth: 320 }), role: 'target', ...(o.before ? {} : { firstLine: { glyph: 'glyph-size', text: 'title', glyphCell: 'glyphCell', textCell: 'titleBox' } }), ...o.row },
    glyphCell: box('row', 'hug', { children: ['glyph'] }),
    glyph: { kind: 'vector', glyph: 'status-info', size: 'glyph-size' },
    content: box('column', 'hug', { grow: true, children: ['titleBox', 'body'] }),
    titleBox: box('column', 'fill', { crossAxisFill: true, optional: true, children: ['title'], ...(o.before ? { paddingTop: 'title-offset' } : {}) }),
    title: o.before ? { kind: 'text', type: 'title-type', paintSlot: 'label' } : nest(o.follow ?? true),
    body: { kind: 'text', type: 'body-type', paintSlot: 'body', wrap: true },
    ...o.parts,
  } },
  figmaProperties: { variantAxes: ['size'], booleans: { title: { part: 'titleBox', default: true } }, texts: { body: { part: 'body', default: 'Body' }, ...(o.before ? { title: { part: 'title', default: 'Title', figmaName: '↳ title text' } } : {}) } },
  composition: { composesWith: o.before ? [] : ['fixture-title'] },
}) as unknown as ComponentDef;

const plansOf = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
type PlanNode = AnatomyPlan['root'];
const targets = (n: PlanNode): string[] => [...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(targets)];
/** An empty file holding what `defs` bind. The nested title is a real set only once it is built into the file. */
const file = (defs: ComponentDef[], holds: string[] = [], more: { metrics?: typeof METRICS; box?: Record<string, number>; px?: Record<string, number>; live?: boolean } = {}) => {
  const plans = defs.flatMap(plansOf);
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...plans.flatMap((p) => targets(p.root))])].filter((c) => c !== 'fixture-title' && c !== 'title' && !defs.some((d) => d.id === c)).concat(holds),
    page, liveRoot: true, identities: true, scaleConstrained: true, layoutModel: true, ...(more.live ? { wrapNode: figmaInstances(page) } : {}),
    styleMetrics: { ...METRICS, ...more.metrics }, textLineBox: { [STYLE.small]: LINE.small, [STYLE.large]: LINE.large, [BODY_STYLE]: BODY_LINE, [MESSAGE_STYLE]: MESSAGE_LINE, ...more.box },
    // What Toast's and Banner's nested buttons, and Banner's link, let them set.
    compTexts: { button: { label: 'Button' }, link: { label: 'Label' } }, componentProps: { 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: '73:1' } } },
    varOverrides: { 'icon/size/sm': GLYPH, ...more.px }, varPx: { 'icon/size/sm': GLYPH, 'space/050': 4, ...more.px },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  }) as any;
  const host = {
    ...api,
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) },
  } as unknown as ApplyHost;
  const set = (name = 'fixture-title-row') => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name) as Node;
  return { api, host, set, members: (): Node[] => (set()?.children as Node[] | undefined) ?? [] };
};
type File = ReturnType<typeof file>;
type Build = (f: File, d: ComponentDef) => Promise<string[]>;
const AsyncFn = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (f: unknown) => Promise<{ misses?: string[] }>;
const EXECUTORS: [string, Build][] = [
  ['plugin', async (f, d) => (await applyComponentPlan(plansOf(d), f.api)).misses],
  ['paste', async (f, d) => (await new AsyncFn('figma', planSetToPluginJs(plansOf(d)))(f.api)).misses ?? ['the payload reported no misses array']],
];
const kid = (n: Node | undefined, name: string): Node | undefined => ((n?.children as Node[] | undefined) ?? []).find((c) => c.name === name);
const at = (m: Node, ...path: string[]): Node | undefined => path.reduce<Node | undefined>((n, k) => kid(n, k), m);
const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))?.[1] ?? '';
const yIn = (n: Node, member: Node): number => { let y = 0; for (let c: Node | null = n; c && c !== member; c = c.parent as Node | null) y += (c.y as number) || 0; return y; };
/** Every way a member's row is off the expected pads or its two middles apart; `line` names the title's size in it. */
const offLine = (m: Node, line = sizeOf(m)): string[] => {
  const cell = at(m, 'glyphCell'), glyph = at(m, 'glyphCell', 'glyph'), content = at(m, 'content'), tb = at(m, 'content', 'titleBox'), title = at(m, 'content', 'titleBox', 'title');
  if (!cell || !glyph || !content || !tb || !title) return [`${String(m.name)}: a part is missing`];
  const gMid = yIn(glyph, m) + (glyph.height as number) / 2, tMid = yIn(title, m) + LINE[line] / 2;
  return [
    ...(near(tb.paddingTop, textPad(line)) ? [] : [`${String(m.name)}: titleBox pads ${String(tb.paddingTop)}, not ${textPad(line)}`]),
    ...(near(cell.paddingTop, glyphPad(line)) ? [] : [`${String(m.name)}: glyphCell pads ${String(cell.paddingTop)}, not ${glyphPad(line)}`]),
    ...(near(gMid, tMid) && (glyph.height as number) === GLYPH ? [] : [`${String(m.name)}: glyph middle ${gMid}, first line's ${tMid}`]),
  ];
};
const list = (xs: string[]): string => (xs.length ? ` — ${xs.slice(0, 3).join('; ')}` : '');

console.log('the first-line rule through a nest and a column cell (#2456)\n');
const title = titleDef(), row = hostDef();

// ---- the def ---------------------------------------------------------------------------------------------------------
{
  const errs = [title, row, hostDef({ before: true })].flatMap((d) => validateComponentDef(d).errors);
  ok(errs.length === 0, `#2456 premise: the fixtures validate clean${list(errs)}`);
  const says = (d: ComponentDef, re: RegExp): boolean => validateComponentDef(d).errors.some((e) => re.test(e));
  const content = row.anatomy!.parts.content as unknown as Record<string, unknown>, tb = row.anatomy!.parts.titleBox as unknown as Record<string, unknown>;
  const refused: [string, ComponentDef, RegExp][] = [
    ['a text cell that is not the column\'s first child', hostDef({ parts: { content: { ...content, children: ['body', 'titleBox'] } } }), /firstLine textCell 'titleBox' is not one of its own/],
    ['a column that pads itself', hostDef({ parts: { content: { ...content, paddingTop: 'title-offset' } } }), /firstLine column 'content' pads itself/],
    ['a column packed to its end', hostDef({ parts: { content: { ...content, layout: { direction: 'column', align: 'start', justify: 'end', sizing: { x: 'hug', y: 'hug' } } } } }), /firstLine column 'content' pads itself or packs/],
    ['a text cell under a row, not a column', hostDef({ parts: { content: { ...content, layout: { direction: 'row', align: 'start', justify: 'start', sizing: { x: 'hug', y: 'hug' } } } } }), /firstLine textCell 'titleBox' is not one of its own/],
    ['a text cell with its own padding', hostDef({ parts: { titleBox: { ...tb, paddingTop: 'title-offset' } } }), /firstLine textCell 'titleBox' declares its own padding/],
    ['a nest whose padding the host overrides', hostDef({ parts: { title: { ...nest(true), nestPaddingBlock: 'title-offset' } } }), /firstLine text 'title' is a nest whose padding/],
    ['a box as the text', hostDef({ parts: { title: box('row', 'hug', { children: [] }) } }), /firstLine text 'title' is not a 'text' child of 'titleBox', nor a 'nest'/],
  ];
  const missed = refused.filter(([, d, re]) => !says(d, re)).map(([what]) => what);
  ok(missed.length === 0, `#2456 validator: refuses ${refused.length} rows whose first line would not sit at the row's top (${missed.join('; ') || 'all refused by name'})`);
  // The spec sheet names the computed pad on the cell that carries it, one level down.
  const pads = componentSpec(row).redlines.flatMap((r) => r.parts).filter((p) => (p.values as Record<string, { source?: string }>).paddingTop?.source === 'computed').map((p) => p.part);
  ok(JSON.stringify([...new Set(pads)].sort()) === JSON.stringify(['row/content/titleBox', 'row/glyphCell']), `#2456 spec: the computed pad is on the glyph's cell and the title's, under its column (${[...new Set(pads)].join(', ')})`);
}

// ---- both executors, from an empty file --------------------------------------------------------------------------------
for (const [name, build] of EXECUTORS) {
  const f = file([title, row]);
  const misses = [...await build(f, title), ...await build(f, row)];
  const members = f.members();
  const off = members.flatMap((m) => offLine(m));
  ok(members.length === 2 && misses.length === 0 && off.length === 0,
    `#2456 first line through a nest (${name}): the glyph centers on the nested title's first line, the pad on the title's cell under its column, with a ${LINE.small}px and a ${LINE.large}px line beside a ${GLYPH}px glyph (${members.length} members, ${misses.length} misses${list([...misses, ...off])})`);
  // The pad is the heading's: with the title off, the column is exactly its body, starting at the row's top.
  const small = members.find((m) => sizeOf(m) === 'small');
  const content = small && at(small, 'content'), tb = small && at(small, 'content', 'titleBox');
  if (tb) tb.visible = false;
  ok(!!content && !!tb && near(content.height, BODY_LINE) && !content.paddingTop, `#2456 title off (${name}): no pad is left over the body (the column is ${String(content?.height)}px, one ${BODY_LINE}px body line)`);
  if (tb) tb.visible = true;
  // Read back, live and from a snapshot: the Update check and the verify after a write read the snapshot.
  const ports = await hostPorts(f.host as unknown as UpdateHost);
  const read = (nodes: HostNode[]) => diffAnatomy(plansOf(row), nodes, planComponentName, ports).filter((d) => d.field === 'firstLine').map((d) => `${d.member}: ${d.actual}`);
  const snaps = async (): Promise<HostNode[]> => Promise.all(members.map(async (m) => (await snapshotMember(m)) as unknown as HostNode));
  const live = read(members as unknown as HostNode[]), snap = read(await snaps());
  ok(live.length === 0 && snap.length === 0, `#2456 snapshot reads as live (${name}): the round trip finds the nested line on both, and it agrees (${live.length} live, ${snap.length} snapshot${list([...live, ...snap])})`);
  if (tb) tb.paddingTop = 0;
  const wrong = [read(members as unknown as HostNode[]), read(await snaps())];
  ok(wrong.every((w) => w.length === 1 && /size=small/.test(w[0])), `#2456 read-back can fail (${name}): a title's cell with its pad gone is named, live and from a snapshot (${wrong.map((w) => w.length).join(', ')})`);

  // A nested component with two texts has no single first line: one miss a member, named, and no pad guessed.
  const g = file([titleDef(true), row]);
  await build(g, titleDef(true));
  const two = await build(g, row);
  ok(two.length === 2 && two.every((m) => m === 'row.firstLine -> title holds 2 text layers, not one') && g.members().every((m) => !at(m, 'content', 'titleBox')?.paddingTop),
    `#2456 two texts (${name}): a nest holding two text layers is one named miss a member, and nothing is padded (${two.join(' | ')})`);
}

// ---- in-place updates ---------------------------------------------------------------------------------------------------
const update = async (f: File, def: string, plans: AnatomyPlan[]) => {
  const t: UpdateTarget[] = [{ def, plans }];
  const pre = await previewUpdate(f.host as unknown as UpdateHost, t);
  const res = await applyUpdate(f.host, f.api, t, previewHashOf(pre));
  const post = await previewUpdate(f.host as unknown as UpdateHost, t);
  return { pre: pre.sets[0], res, post: post.sets[0], faults: [...res.outcomes[0].misses, ...res.outcomes[0].content, ...res.outcomes[0].identity] };
};
const pd = (n: Node) => n as unknown as { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, c: string): void };
/** The file as the revision before this one left it: every member's stamp names revision 90. */
const stampBefore = (f: File, set: Node): void => { for (const m of set.children as Node[]) pd(m).setSharedPluginData(NS, STAMP_KEY, pd(m).getSharedPluginData(NS, STAMP_KEY).replace(/\|\d+$/, '|90')); };
{
  // A FILE BUILT BEFORE THE CHANGE, in Banner's shape: the title the host's own text, its cell padded by a bound 4px token.
  const was = hostDef({ before: true });
  const f = file([title, was, row]);
  await applyComponentPlan(plansOf(title), f.api);
  const first = await applyComponentPlan(plansOf(was), f.api);
  stampBefore(f, f.set());
  const bound = (m: Node) => (at(m, 'content', 'titleBox')?.boundVariables as Record<string, unknown> | undefined)?.paddingTop;
  ok(first.misses.length === 0 && f.members().length === 2 && f.members().every((m) => !!bound(m) && at(m, 'content', 'titleBox', 'title')?.type === 'TEXT'),
    `#2456 update/premise: the file holds 2 members drawn before the rule, the title a text in a cell padded by a token${list(first.misses)}`);
  const ids = () => f.members().map((m) => [m, at(m, 'glyphCell'), at(m, 'glyphCell', 'glyph'), at(m, 'content'), at(m, 'content', 'titleBox'), at(m, 'content', 'body')].map((n) => String(n?.id)).join(','));
  const before = ids();
  const u = await update(f, 'fixture-title-row', plansOf(row));
  const off = f.members().flatMap((m) => offLine(m));
  ok(u.pre.counts.update === 2 && applyVerdict(u.res).ok && u.faults.length === 0 && off.length === 0 && f.members().every((m) => !bound(m)),
    `#2456 update/file built before: one Update centers the glyph on the nested title's first line and takes the token off its cell (${JSON.stringify(u.pre.counts)}${list([...u.faults, ...off])})`);
  ok(JSON.stringify(ids()) === JSON.stringify(before), '#2456 update/kept: every member and layer but the title itself, now an instance, keeps its id');
  ok(u.post.counts.current === 2 && u.post.handEdits.length === 0, `#2456 update/settled: the next check reads both members current, no hand edit (${JSON.stringify(u.post.counts)})`);

  // THE NESTED LINE MOVES, AND ONE CELL IS A DESIGNER'S. Every member now nests the large title, so `small` pads for the
  // large line; the `large` member's title cell, set to 9 by hand, stays 9 though its row and column are updated.
  const hand = f.members().find((m) => sizeOf(m) === 'large')!, moved = f.members().find((m) => sizeOf(m) === 'small')!;
  at(hand, 'content', 'titleBox')!.paddingTop = 9;
  const next = plansOf(hostDef({ follow: false, parts: { row: { ...(row.anatomy!.parts.row as object), gap: 'title-offset' } } }));
  const v = await update(f, 'fixture-title-row', next);
  const re = offLine(moved, 'large');
  ok(re.length === 0 && textPad('small') !== textPad('large'), `#2456 update/nested size moved: the pads follow the title the row nests now (${v.pre.counts.update} updated${list(re)})`);
  const gapOf = (m: Node) => JSON.stringify((m.boundVariables as Record<string, unknown>).itemSpacing);
  ok(at(hand, 'content', 'titleBox')!.paddingTop === 9 && gapOf(hand) === gapOf(moved) && /space\/050/.test(gapOf(hand)) && v.pre.handEdits.some((h) => h.path === 'content/titleBox'),
    `#2456 update/hand edit kept: a pad a designer set on the title's cell, under its column, is reported and stays, on a member the update rewrote (${String(at(hand, 'content', 'titleBox')!.paddingTop)}; ${v.pre.handEdits.map((h) => h.path).join(', ') || 'none reported'})`);
}
// THE SHIPPED TITLE (PR 2), drawn by both executors from an empty file, for every example brand. EXPECTED is typed here: the
// 28 members, each one text in its ramp's style at its size and weight, as tall as that style's line and nothing more. The
// file holds the brand's own styles, so one the brand does not ship is a miss. Mutation: a second child or a padding on
// Title's root → `shipped title`.
{
  const def = componentDefs.find((d) => d.id === 'title')!;
  const LINES: Record<string, number> = { 'label/sm': 14, 'label/md': 16, 'label/lg': 21, 'body/xs': 18, 'body/sm': 21, 'body/md': 24, 'body/lg': 27 };
  const STEP: Record<string, string> = { 'x-small': 'xs', small: 'sm', medium: 'md', large: 'lg' };
  const HEAVIEST: Record<string, string> = { label: 'emphasis', body: 'strong' };
  const brands = Object.entries(EXAMPLE_BRANDS_JSON as Record<string, BrandInput>);
  const styles = Object.keys(LINES).flatMap((s) => ['default', HEAVIEST[s.split('/')[0]]].map((w) => `${s}/${w}`));
  for (const [name] of EXECUTORS) {
    const off: string[] = [];
    let drawn = 0;
    for (const [brand, input] of brands) {
      const plans = plansOf(materializerFor(input)(def));
      const page: Page = { children: [] };
      const api = makeShim({ vars: ['color/text/primary', 'color/inverse/text/primary', 'space/0'], styles, effects: [], comps: [], page, liveRoot: true, identities: true, layoutModel: true,
        textLineBox: Object.fromEntries(styles.map((s) => [s, LINES[s.slice(0, s.lastIndexOf('/'))]])) }) as never;
      const misses = name === 'plugin' ? (await applyComponentPlan(plans, api)).misses : (await new AsyncFn('figma', planSetToPluginJs(plans))(api)).misses ?? ['no misses array'];
      const members = (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'title')?.children as Node[] | undefined) ?? [];
      drawn += members.length;
      off.push(...misses.map((m) => `${brand}: ${m}`));
      for (const m of members) {
        const c = Object.fromEntries(String(m.name).split(', ').map((x) => x.split('=')));
        const step = `${c.ramp}/${STEP[c.size]}`, want = `${step}/${c.weight === 'bold' ? HEAVIEST[c.ramp] : 'default'}`;
        const kids = m.children as Node[], text = kids[0];
        const style = plans.find((p) => planComponentName(p) === m.name)?.root.children[0].textStyle;
        if (kids.length !== 1 || text?.type !== 'TEXT' || style !== want || !near(m.height, LINES[step]) || !near(text.height, LINES[step]))
          off.push(`${brand} ${String(m.name)}: ${kids.length} layers, ${style}, ${String(m.height)}px over a ${String(text?.height)}px text, not ${want} at ${LINES[step]}px`);
      }
    }
    ok(brands.length >= 3 && drawn === 28 * brands.length && off.length === 0, `#2456 shipped title (${name}): all 28 members draw for ${brands.length} example brands, each as tall as its one line of text (${drawn} drawn${list(off)})`);
  }
}
// TOAST, THE FIRST SHIPPED HOST: its message is a nested Title, beside the success glyph. EXPECTED is typed here: the glyph's
// cell padded by half of 21 − 20, its middle on the message's first line, and the Title at the row's top on both members.
{
  const shipped = componentDefs.find((d) => d.id === 'title')!, toast = componentDefs.find((d) => d.id === 'toast')!;
  const says = (t: Node | undefined): string => Object.entries((t?.componentProperties ?? {}) as Record<string, { value: unknown }>).filter(([k]) => k.startsWith('title text')).map(([, v]) => String(v.value)).join();
  const offToast = (m: Node): string[] => {
    const t = at(m, 'content', 'titleCell', 'title'), cell = at(m, 'content', 'glyphCell'), glyph = at(m, 'content', 'glyphCell', 'successGlyph'), success = /intent=success/.test(String(m.name));
    if (t?.type !== 'INSTANCE' || says(t) !== 'Status message' || (t.mainComponent as Node | undefined)?.name !== 'ramp=body, weight=regular, surface=inverse, size=small') return [`${String(m.name)}: the message is ${String(t?.type)} ${String((t?.mainComponent as Node | undefined)?.name)} "${says(t)}"`];
    if (success !== !!glyph || success !== !!cell) return [`${String(m.name)}: ${glyph ? 'a glyph' : 'no glyph'}`];
    const top = yIn(t, m) - yIn(at(m, 'content')!, m), mid = glyph && yIn(glyph, m) + (glyph.height as number) / 2, line = yIn(t, m) + MESSAGE_LINE / 2;
    return [...(near(top, 0) && near(t.height, MESSAGE_LINE) ? [] : [`${String(m.name)}: the message is ${String(t.height)}px tall, ${top}px down`]),
      ...(!cell || near(cell.paddingTop, (MESSAGE_LINE - GLYPH) / 2) ? [] : [`${String(m.name)}: the glyph's cell pads ${String(cell.paddingTop)}`]), ...(mid === undefined || near(mid, line) ? [] : [`${String(m.name)}: glyph middle ${mid}, first line's ${line}`])];
  };
  for (const [name, build] of EXECUTORS) {
    const f = file([shipped, toast], ['icon/close']);
    const misses = [...await build(f, shipped), ...await build(f, toast)], members = (f.set('toast')?.children as Node[] | undefined) ?? [], off = members.flatMap(offToast);
    ok(members.length === 2 && misses.length === 0 && off.length === 0, `#2456 toast/drawn (${name}): both variants hold the shared Title reading "Status message", the success glyph centered on its first line (${members.length} members${list([...misses, ...off])})`);
  }
  // A file that holds the Toast built before, whose message was its own text.
  const old = async (holdsTitle: boolean) => {
    const f = file([shipped, toastOwnText, toast], ['icon/close']);
    if (holdsTitle) await applyComponentPlan(plansOf(shipped), f.api);
    await applyComponentPlan(plansOf(toastOwnText), f.api);
    return f;
  };
  const f = await old(true), kept = () => (f.set('toast').children as Node[]).map((m) => [m, at(m, 'content'), at(m, 'content', 'glyphCell'), at(m, 'content', 'glyphCell', 'successGlyph'), at(m, 'controls', 'action'), at(m, 'controls', 'close')].map((n) => String(n?.id)).join()).join(' | ');
  const before = kept(), u = await update(f, 'toast', plansOf(toast)), off = (f.set('toast').children as Node[]).flatMap(offToast);
  ok(u.pre.counts.update === 2 && applyVerdict(u.res).ok && u.faults.length === 0 && off.length === 0 && kept() === before, `#2456 toast/older file: one Update gives both variants the Title, and every other layer keeps its id (${JSON.stringify(u.pre.counts)}${list([...u.faults, ...off])})`);
  ok(u.post.counts.current === 2 && u.post.handEdits.length === 0 && !u.post.updatesOff, `#2456 toast/older file, next check: both read current, no edit is listed and updates stay on (${JSON.stringify(u.post.counts)})`);
  // The same file from before Title shipped: Update builds no other component, so it says what to build and writes nothing.
  const g = await old(false), own = (): string => (g.set('toast').children as Node[]).map((m) => at(m, 'content', 'message')).map((n) => `${String(n?.type)} ${String(n?.id)}`).join(), was = own();
  await update(g, 'toast', plansOf(toast)).catch(() => undefined);
  const pre = (await previewUpdate(g.host as unknown as UpdateHost, [{ def: 'toast', plans: plansOf(toast) }])).sets[0];
  ok(pre.blockers.join() === 'Not in this file: title. Build title first, then run Update file again' && own() === was && was.startsWith('TEXT '),
    `#2456 toast/no Title in the file: Update names Title as what to build first and leaves the message as it was (${pre.blockers.join('; ')})`);
}
// LIST ITEM, THE SECOND SHIPPED HOST, and List, which nests it. EXPECTED is typed in `ITEM`: on all 12 members the text is a
// Title at body, regular and the item's size, exposed, starting at the marker column's edge, with the marker's middle on its
// first line, and the item as tall as the taller of the two.
{
  const px = Object.fromEntries([['icon/size/2xs', 16], ['icon/size/sm', 20], ['icon/size/md', 24], ['icon/size/lg', 32], ['space/0', 0], ['space/050', 4], ['space/075', 6], ['space/100', 8], ['space/150', 12], ['space/200', 16], ['space/250', 20], ['space/300', 24], ['space/400', 32], ['space/500', 40], ['space/600', 48],
    ['type/body/xs/line-box', 18], ['control/size/sm/line-box', 21], ['control/size/md/line-box', 24], ['control/size/lg/line-box', 27]] as [string, number][]);
  const styles = Object.values(ITEM);
  const lines = { metrics: Object.fromEntries(styles.map((x) => [x.style, { fontSize: x.font, lineHeight: { unit: 'PIXELS' as const, value: x.line } }])), box: Object.fromEntries(styles.map((x) => [x.style, x.line])), px };
  const defs = ['title', 'list-item', 'list'].map((id) => componentDefs.find((d) => d.id === id)!), [shipped, item, whole] = defs;
  const fresh = (): File => file([shipped, listItemOwnText, item, whole], ['icon/check'], { ...lines, live: true });
  const prop = (n: Node | undefined, name: string): string => Object.entries((n?.componentProperties ?? {}) as Record<string, { value: unknown }>).filter(([k]) => k.startsWith(name)).map(([, v]) => String(v.value)).join();
  const coordOf = (m: Node): Record<string, string> => Object.fromEntries(String(m.name).split(', ').map((x) => x.split('=')));
  const PART: Record<string, string> = { unordered: 'bullet', ordered: 'number', icon: 'icon' };
  const offItem = (m: Node): string[] => {
    const { type, size } = coordOf(m), want = ITEM[size], box = at(m, 'markerBox'), mark = at(m, 'markerBox', PART[type]), t = at(m, 'textCell', 'title');
    const main = coordOf((t?.mainComponent as Node | undefined) ?? ({ name: '' } as Node));
    if (t?.type !== 'INSTANCE' || prop(t, 'title text') !== 'List item' || !box || !mark || main.ramp !== 'body' || main.weight !== 'regular' || main.surface !== 'default' || main.size !== size) return [`${String(m.name)}: the text is ${String(t?.type)} ${JSON.stringify(main)} "${prop(t, 'title text')}"`];
    const tall = type === 'icon' ? Math.max(want.icon, want.line) : want.line, mid = type === 'icon' ? yIn(box, m) + (box.paddingTop as number ?? 0) + want.icon / 2 : yIn(mark, m) + (type === 'ordered' ? want.line : want.bullet) / 2, line = yIn(t, m) + want.line / 2;
    return [
      ...(t.isExposedInstance === true ? [] : [`${String(m.name)}: the Title is not exposed`]),
      ...(near(mid, line) ? [] : [`${String(m.name)}: marker middle ${mid}, first line's ${line}`]),
      ...(near(box.width, type === 'icon' ? want.iconColumn : want.column) ? [] : [`${String(m.name)}: a marker column ${String(box.width)}px wide`]),
      ...(near(m.height, tall) ? [] : [`${String(m.name)}: ${String(m.height)}px tall, not ${tall}`]),
    ];
  };
  /** Each List member's three items: List item's own member at the list's type and size, and the numbers 1 to 3. */
  const offList = (m: Node): string[] => {
    const rows = ['item1', 'item2', 'item3'].map((n) => at(m, 'items', n));
    const bad = rows.filter((r, i) => r?.type !== 'INSTANCE' || JSON.stringify(Object.entries(coordOf(r.mainComponent as Node)).sort()) !== JSON.stringify(Object.entries(coordOf(m)).sort()) || prop(r, 'number') !== `${i + 1}.`);
    return bad.length ? [`${String(m.name)}: ${bad.map((r) => `${String(r?.name)} ${String((r?.mainComponent as Node | undefined)?.name)} ${prop(r, 'number')}`).join(', ')}`] : [];
  };
  for (const [name, build] of EXECUTORS) {
    const f = fresh(), misses = [...await build(f, shipped), ...await build(f, item), ...await build(f, whole)];
    const items = (f.set('list-item')?.children as Node[] | undefined) ?? [], lists = (f.set('list')?.children as Node[] | undefined) ?? [], off = [...items.flatMap(offItem), ...lists.flatMap(offList)];
    ok(items.length === 12 && lists.length === 12 && misses.length === 0 && off.length === 0, `#2456 list item/drawn (${name}): all 12 members nest the shared Title at their own size, the marker centered on its first line, and List's 12 hold them (${items.length} and ${lists.length} members${list([...misses, ...off])})`);
  }
  // A file that holds the List item and List built before: one Update over both, as Update file runs it.
  const targetsNow = [{ def: 'list-item', plans: plansOf(item) }, { def: 'list', plans: plansOf(whole) }] as UpdateTarget[];
  const old = async (holdsTitle = true): Promise<File> => {
    const f = fresh();
    for (const d of [...(holdsTitle ? [shipped] : []), listItemOwnText, whole]) { const r = await applyComponentPlan(plansOf(d), f.api); if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`); }
    return f;
  };
  const both = async (f: File, more: object = {}) => {
    const pre = await previewUpdate(f.host as unknown as UpdateHost, targetsNow);
    const res = await applyUpdate(f.host, f.api, targetsNow, previewHashOf(pre), more as never);
    return { pre, res, post: (await previewUpdate(f.host as unknown as UpdateHost, targetsNow)).sets };
  };
  const ids = (f: File): string => ['list-item', 'list'].flatMap((s) => [f.set(s), ...(f.set(s).children as Node[]).flatMap((m) => [m, at(m, 'markerBox'), ...Object.values(PART).map((p) => at(m, 'markerBox', p)), at(m, 'textCell'), ...['item1', 'item2', 'item3'].map((n) => at(m, 'items', n))])]).map((n) => String(n?.id)).join();
  const settled = (post: { counts: { current: number }; handEdits: unknown[]; updatesOff?: unknown }[]): boolean => post.length === 2 && post.every((p) => p.counts.current === 12 && !p.handEdits.length && !p.updatesOff);
  {
    const f = await old(), before = ids(f), u = await both(f), off = [...(f.set('list-item').children as Node[]).flatMap(offItem), ...(f.set('list').children as Node[]).flatMap(offList)];
    ok(u.pre.sets[0].counts.update === 12 && applyVerdict(u.res).ok && !u.res.outcomes.some((o) => o.skipped.length || o.kept.length || o.misses.length) && off.length === 0 && ids(f) === before,
      `#2456 list item/older file: one Update gives all 12 variants the Title, List's items follow, and every other layer keeps its id (${applyVerdict(u.res).headline}; ${JSON.stringify(u.pre.sets.map((p) => p.counts))}${list(off)})`);
    ok(settled(u.post), `#2456 list item/older file, next check: both sets read 12 current, no edit is listed and updates stay on (${JSON.stringify(u.post.map((p) => [p.counts, p.handEdits.slice(0, 1), p.updatesOff ?? null]))})`);
    ok(applyVerdict(u.res).lines.some((l) => l.includes('"label"')) || previewVerdict(u.pre).lines.join().includes('"label"'), '#2456 list item/older file: the check or the result names the `label` property that goes');
  }
  {
    const f = await old(false), was = (f.set('list-item').children as Node[]).map((m) => String(at(m, 'textCell', 'label')?.id)).join();
    const pre = (await previewUpdate(f.host as unknown as UpdateHost, targetsNow)).sets[0];
    await both(f).catch(() => undefined);
    ok(pre.blockers.join() === 'Not in this file: title. Build title first, then run Update file again' && (f.set('list-item').children as Node[]).map((m) => String(at(m, 'textCell', 'label')?.id)).join() === was,
      `#2456 list item/no Title in the file: Update names Title as what to build first and leaves every text as it was (${pre.blockers.join('; ')})`);
  }
  // THE SET'S DEFAULT WORDS CHANGED: they would go with the property, so the set waits and the result names it (#6417).
  {
    const f = await old(), set = f.set('list-item'), key = Object.keys(set.componentPropertyDefinitions as object).find((k) => k.startsWith('label#'))!;
    (set.editComponentProperty as (k: string, v: { defaultValue: string }) => string)(key, { defaultValue: 'One rule' });
    const u = await both(f), said = applyVerdict(u.res).lines;
    ok(said.some((l) => l.startsWith('list-item: not updated. It waits') && l.includes('"label"')) && (set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[key]?.defaultValue === 'One rule',
      `#2456 list item/default words changed on the set: it waits, with those words on it, and the result names the property (${said.join(' | ').slice(0, 300)})`);
  }
  // EDITED BY HAND ON THE SET. Each edit is still on its node, or the run names it: nothing goes without a word. A variant with
  // an edit anywhere is left whole, the existing rule where an update changes a variant's layers.
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  for (const [what, path, write] of [
    ['a recolored text', ['textCell', 'label'], (n: Node) => { n.fills = RED; }],
    ['a hidden text', ['textCell', 'label'], (n: Node) => { n.visible = false; }],
    ['a recolored bullet', ['markerBox', 'bullet'], (n: Node) => { n.fills = RED; }],
    ['a recolored item', [], (n: Node) => { n.fills = RED; }],
  ] as [string, string[], (n: Node) => void][]) {
    const f = await old(), m = (f.set('list-item').children as Node[])[0], node = at(m, ...path)!, id = String(node.id);
    write(node);
    const look = JSON.stringify([node.fills, node.visible]), u = await both(f), o = u.res.outcomes.find((x) => x.def === 'list-item')!, now = at(m, ...path);
    const said = applyVerdict(u.res).lines;
    ok(u.pre.sets[0].handEdits.some((h) => h.member === m.name) && String(now?.id) === id && JSON.stringify([now?.fills, now?.visible]) === look && o.updated.length === 11 && o.skipped.map((k) => k.member).join() === m.name && !u.post.some((x) => x.updatesOff)
      && said.some((l) => l.startsWith(`list-item: ${String(m.name)} kept as you edited it`)) && said.some((l) => l.startsWith('Saved a version first')),
      `#2456 list item/hand edit, ${what}: the check lists it, the other 11 variants get the Title, and that one is left whole and named, and the set's updates stay on (#6418) (${o.updated.length} updated; ${said.find((l) => l.includes('kept as you edited it')) ?? 'not said'})`);
  }
  // EDITED BY HAND ON AN ITEM INSIDE THE LIST SET. The text layer the item inherits is the one List item's update takes away, so
  // List item waits, the run names the List variant, and the words stay. Expected: nothing in List item is written, however
  // often it runs, until the text is reset. Mutation: `editsHeld` not asked in the check and the apply → `edited in List`.
  const textOf = (f: File, n = 0): Node => ((at((f.set('list').children as Node[])[n], 'items', 'item1')!.findAll as (p: (x: Node) => boolean) => Node[])((x) => x.type === 'TEXT' && x.name === 'label'))[0];
  const titledIn = (f: File): number => (f.set('list-item').children as Node[]).filter((m) => at(m, 'textCell', 'title')).length;
  for (const [what, write, reads, undo] of [
    ['typed words', (f) => { const i = at((f.set('list').children as Node[])[0], 'items', 'item1')!; (i.setProperties as (v: object) => void)({ [Object.keys(i.componentProperties as object).find((k) => k.startsWith('label'))!]: 'Our own words' }); }, (t) => t.characters === 'Our own words',
      (f) => { const i = at((f.set('list').children as Node[])[0], 'items', 'item1')!; (i.setProperties as (v: object) => void)({ [Object.keys(i.componentProperties as object).find((k) => k.startsWith('label'))!]: 'List item' }); }],
    ['a recolored text', (f) => { textOf(f).fills = RED; }, (t) => JSON.stringify(t.fills) === JSON.stringify(RED), (f) => { delete textOf(f)._ink; }],
    ['a hidden text', (f) => { textOf(f).visible = false; }, (t) => t.visible === false, (f) => { delete textOf(f)._shown; }],
  ] as [string, (f: File) => void, (t: Node) => boolean, (f: File) => void][]) {
    const f = await old(), member = String((f.set('list').children as Node[])[0].name);
    write(f);
    const premise = reads(textOf(f)), runs = [await both(f), await both(f)];
    const waits = runs.map((u) => u.res.outcomes.find((o) => o.def === 'list-item')?.refused ?? 'not held');
    ok(premise && runs.every((u) => u.pre.sets[0].blockers.length === 1) && waits.every((w) => w.startsWith('It waits, because it would lose text edited by hand') && w.includes(`list: ${member}.`)) && titledIn(f) === 0 && reads(textOf(f)),
      `#2456 list item/edited in List, ${what}: two runs with Keep leave List item as it was and name the List variant, and the edit is still there (${waits[1].slice(0, 160)})`);
    undo(f);
    const u = await both(f);
    ok(titledIn(f) === 12 && applyVerdict(u.res).ok && !u.res.outcomes.some((o) => o.refused), `#2456 list item/edited in List, ${what}, reset: the next run gives all 12 variants the Title (${titledIn(f)}; ${applyVerdict(u.res).headline})`);
  }
  {
    // CLOSED PART-WAY, then an item edited whose variant still has its own text: the rest wait, and the words stay.
    const f = await old(), cell = at((f.set('list-item').children as Node[])[6], 'textCell')!, was = [cell.appendChild, cell.insertChild];
    cell.appendChild = cell.insertChild = () => { throw new Error('closed'); };
    await both(f).catch(() => undefined);
    [cell.appendChild, cell.insertChild] = was as [Node['appendChild'], Node['insertChild']];
    const part = titledIn(f), lists = f.set('list').children as Node[], left = lists.findIndex((m) => !!at((f.set('list-item').children as Node[]).find((x) => x.name === (at(m, 'items', 'item1')!.mainComponent as Node).name), 'textCell', 'label'));
    if (left >= 0) textOf(f, left).fills = RED;
    const u = await both(f), held = u.res.outcomes.find((o) => o.def === 'list-item')?.refused ?? 'not held';
    ok(part > 0 && part < 12 && held.includes(String(lists[left]?.name)) && titledIn(f) === part && JSON.stringify(textOf(f, left)?.fills) === JSON.stringify(RED),
      `#2456 list item/edited in List after a stop: with ${part} of 12 variants done, the other ${12 - part} wait and the edit stays (${held.slice(0, 120)})`);
  }
  {
    // EDITED BETWEEN THE CHECK AND THE WRITE: the run reads the items again before List item is written.
    const f = await old();
    let edited = false;
    const u = await both(f, { progress: () => undefined, stop: () => { if (!edited) { edited = true; textOf(f).fills = RED; } return false; } });
    ok(edited && u.pre.sets[0].blockers.length === 0 && !!u.res.outcomes.find((o) => o.def === 'list-item')?.refused && titledIn(f) === 0 && JSON.stringify(textOf(f).fills) === JSON.stringify(RED),
      `#2456 list item/edited in List while the update starts: List item is left as it was, and the edit stays (${u.res.outcomes.find((o) => o.def === 'list-item')?.refused?.slice(0, 80) ?? 'not held'})`);
  }
}
// BANNER, THE THIRD SHIPPED HOST. It keeps its own cells: the row lines its three parts up on their first baseline (#5047), so
// EXPECTED, typed here, is a Title at body, medium, bold in the title's own box on all 10 members, one 24px line tall as the text
// was, stretched across the column over the body, in a row that aligns by baseline.
{
  const shipped = componentDefs.find((d) => d.id === 'title')!, banner = componentDefs.find((d) => d.id === 'banner')!;
  const STRONG = 'body/md/strong', TITLE = 'ramp=body, weight=bold, surface=default, size=medium';
  const lines = { metrics: { [STRONG]: { fontSize: 16, lineHeight: { unit: 'PIXELS' as const, value: BODY_LINE } } }, box: { [STRONG]: BODY_LINE }, px: { 'icon/size/md': 24, 'icon/size/sm': 20, 'space/0': 0, 'space/050': 4, 'space/150': 12, 'space/200': 16 }, live: true };
  const fresh = (): File => file([shipped, bannerOwnText, banner], ['icon/close'], lines);
  const prop = (n: Node | undefined, name: string): string => Object.entries((n?.componentProperties ?? {}) as Record<string, { value: unknown }>).filter(([k]) => k.startsWith(name)).map(([, v]) => String(v.value)).join();
  const BOX = ['content', 'textColumn', 'titleBox'], titleOf = (m: Node): Node | undefined => at(m, ...BOX, 'title');
  const offBanner = (m: Node): string[] => {
    const t = titleOf(m), box = at(m, ...BOX);
    if (t?.type !== 'INSTANCE' || prop(t, 'title text') !== 'Title' || (t.mainComponent as Node | undefined)?.name !== TITLE) return [`${String(m.name)}: the title is ${String(t?.type)} ${String((t?.mainComponent as Node | undefined)?.name)} "${prop(t, 'title text')}"`];
    return [
      ...(m.counterAxisAlignItems === 'BASELINE' ? [] : [`${String(m.name)}: the row aligns ${String(m.counterAxisAlignItems)}`]),
      ...(near(t.height, BODY_LINE) && near(box?.height, BODY_LINE) && !box?.paddingTop ? [] : [`${String(m.name)}: the title is ${String(t.height)}px in a ${String(box?.height)}px box`]),
      ...(t.layoutAlign === 'STRETCH' ? [] : [`${String(m.name)}: the title does not fill its column (${String(t.layoutAlign)})`]),
      ...(t.isExposedInstance === true ? [`${String(m.name)}: the Title is exposed`] : []),
    ];
  };
  const members = (f: File): Node[] => (f.set('banner')?.children as Node[] | undefined) ?? [];
  for (const [name, build] of EXECUTORS) {
    const f = fresh(), misses = [...await build(f, shipped), ...await build(f, banner)], off = members(f).flatMap(offBanner);
    ok(members(f).length === 10 && misses.length === 0 && off.length === 0, `#2456 banner/drawn (${name}): all 10 variants hold the shared Title reading "Title", bold body, one ${BODY_LINE}px line, in a row aligned by baseline, and not exposed (${members(f).length} members${list([...misses, ...off])})`);
  }
  // A file that holds the Banner built before, whose title was its own text ON A LAYER OF THE SAME NAME.
  const targetsNow = [{ def: 'banner', plans: plansOf(banner) }] as UpdateTarget[];
  const old = async (holdsTitle = true): Promise<File> => {
    const f = fresh();
    for (const d of [...(holdsTitle ? [shipped] : []), bannerOwnText]) { const r = await applyComponentPlan(plansOf(d), f.api); if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`); }
    return f;
  };
  const run = async (f: File, more: object = {}) => {
    const pre = await previewUpdate(f.host as unknown as UpdateHost, targetsNow);
    const res = await applyUpdate(f.host, f.api, targetsNow, previewHashOf(pre), more as never);
    return { pre: pre.sets[0], check: pre, res, said: applyVerdict(res).lines, post: (await previewUpdate(f.host as unknown as UpdateHost, targetsNow)).sets[0] };
  };
  // The neutral icon's cell is new to such a file (#3038), so it had no id to keep.
  const walk = (n: Node, path = ''): string[] => (n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? [])).filter((c) => c.name !== 'title' && c.name !== 'neutralIconCell').flatMap((c) => [`${path}/${String(c.name)}:${String(c.id)}`, ...walk(c, `${path}/${String(c.name)}`)]);
  const ids = (f: File): string => members(f).map((m) => `${String(m.id)} ${walk(m).join()}`).join('\n');
  const titled = (f: File): number => members(f).filter((m) => titleOf(m)?.type === 'INSTANCE').length;
  {
    const f = await old(), before = ids(f), u = await run(f), off = members(f).flatMap(offBanner);
    ok(u.pre.counts.update === 10 && applyVerdict(u.res).ok && !u.res.outcomes.some((o) => o.skipped.length || o.kept.length || o.misses.length) && off.length === 0 && ids(f) === before && before.length > 1000,
      `#2456 banner/older file: one Update gives all 10 variants the Title, and every other layer keeps its id (${applyVerdict(u.res).headline}; ${JSON.stringify(u.pre.counts)}${list(off)})`);
    ok(u.post.counts.current === 10 && !u.post.handEdits.length && !u.post.updatesOff, `#2456 banner/older file, next check: all 10 read current, no edit is listed and updates stay on (${JSON.stringify([u.post.counts, u.post.handEdits.slice(0, 1), u.post.updatesOff ?? null])})`);
    ok(u.said.some((l) => l.includes('"↳ title text"')) && u.said.some((l) => l.startsWith('Saved a version first')), `#2456 banner/older file: the result names the title text property that goes, and a version was saved first (${u.said.join(' | ').slice(0, 260)})`);
  }
  {
    const f = await old(false), own = (): string => members(f).map((m) => `${String(titleOf(m)?.type)} ${String(titleOf(m)?.id)}`).join(), was = own();
    const pre = (await previewUpdate(f.host as unknown as UpdateHost, targetsNow)).sets[0];
    await run(f).catch(() => undefined);
    ok(pre.blockers.join() === 'Not in this file: title. Build title first, then run Update file again' && own() === was && was.startsWith('TEXT '), `#2456 banner/no Title in the file: Update names Title as what to build first and leaves every title as it was (${pre.blockers.join('; ')})`);
  }
  {
    const f = await old(), set = f.set('banner'), key = Object.keys(set.componentPropertyDefinitions as object).find((k) => k.startsWith('↳ title text#'))!;
    (set.editComponentProperty as (k: string, v: { defaultValue: string }) => string)(key, { defaultValue: 'Our own title' });
    const u = await run(f);
    ok(u.said.some((l) => l.startsWith('banner: not updated. It waits') && l.includes('"↳ title text"')) && (set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[key]?.defaultValue === 'Our own title', `#2456 banner/default words changed on the set: it waits, with those words on it, and the result names the property (${u.said.join(' | ').slice(0, 300)})`);
  }
  // EDITED BY HAND ON THE SET: the edit is still on its node, that variant is left whole and named, and the other 9 get the Title.
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  for (const [what, path, write] of [
    ['a recolored title', [...BOX, 'title'], (n: Node) => { n.fills = RED; }],
    ['a hidden title', [...BOX, 'title'], (n: Node) => { n.visible = false; }],
    ['a restyled title', [...BOX, 'title'], (n: Node) => { n.textStyleId = 'S:body/md/default'; }],
    // Unlinked, the words are the layer's own. The stand-in would go on writing them to the property, so the layer is given its own here.
    ['a title with words of its own, unlinked', [...BOX, 'title'], (n: Node) => { n.componentPropertyReferences = {}; Object.defineProperty(n, 'characters', { configurable: true, enumerable: true, writable: true, value: 'Our own title' }); }],
    ['a recolored body', ['content', 'textColumn', 'bodyRow', 'bodyText'], (n: Node) => { n.fills = RED; }],
    ['a recolored banner', [], (n: Node) => { n.fills = RED; }],
  ] as [string, string[], (n: Node) => void][]) {
    const f = await old(), m = members(f)[0], node = at(m, ...path)!, id = String(node.id), read = (n?: Node): string => JSON.stringify([n?.fills, n?.visible, n?.textStyleId, n?.characters]);
    write(node);
    const look = read(node), runs = [await run(f), await run(f)], o = runs[0].res.outcomes[0], now = at(m, ...path);
    ok(runs[0].pre.handEdits.some((h) => h.member === m.name) && String(now?.id) === id && read(now) === look && titleOf(m)?.type === 'TEXT' && o.updated.length === 9 && titled(f) === 9 && o.skipped.map((k) => k.member).join() === m.name && !runs[1].pre.updatesOff
      && runs[0].said.some((l) => l.startsWith(`banner: ${String(m.name)} kept as you edited it`)) && runs[0].said.some((l) => l.startsWith('Saved a version first')),
      `#2456 banner/hand edit, ${what}: the check lists it, the other 9 variants get the Title, and that one is left whole and named through two runs, and the set's updates stay on (#6418) (${o.updated.length} updated, ${titled(f)} titled, now ${String(now?.type)} ${read(now) === look}; ${runs[0].said.find((l) => l.includes('kept as you edited it')) ?? 'not said'})`);
  }
  {
    // STOPPED AT EACH PAUSE, with one variant edited by hand, then run again: the edit stays each time and the others finish.
    const bad: string[] = [], parts = new Set<number>();
    let stops = 0;
    for (let stop = 1; stop <= 80; stop++) {
      const f = await old(), hand = members(f)[4];
      titleOf(hand)!.fills = RED;
      let n = 0;
      await run(f, { chunk: 1, yieldTo: async () => { if (++n >= stop) throw new Error('stopped'); } }).catch(() => undefined);
      if (n < stop) break;
      stops++; parts.add(titled(f));
      const mid = JSON.stringify(titleOf(hand)?.fills) === JSON.stringify(RED);
      await run(f).catch((e: Error) => { bad.push(`stop ${stop}: ${e.message}`); });
      const left = members(f).filter((m) => m !== hand).flatMap(offBanner);
      if (!mid || JSON.stringify(titleOf(hand)?.fills) !== JSON.stringify(RED) || left.length) bad.push(`stop ${stop}: edit ${mid}, ${left.slice(0, 1).join()}`);
    }
    ok(stops >= 5 && parts.size >= 3 && !bad.length, `#2456 banner/stopped: stopped at each of its ${stops} pauses (${[...parts].sort((a, b) => a - b).join(', ')} of 10 done by then) and run again, the edited variant keeps its edit and the other 9 finish${list(bad)}`);
  }
}
// THE SHIPPED USERS, in a file the revision before this one built: nothing they draw moved, so neither comes due for it, or for any up to 134. 135 reaches both, for an icon a
// file can hold (#5636), and finds nothing else to change.
for (const id of ['field-message', 'menu-item']) {
  const def = componentDefs.find((d) => d.id === id)!;
  const f = file([def]);
  await applyComponentPlan(plansOf(def), f.api);
  stampBefore(f, f.set(id));
  const count = (f.set(id).children as Node[]).length;
  const s = (await previewUpdate(f.host as unknown as UpdateHost, [{ def: id, plans: plansOf(def) }])).sets[0];
  ok(EXECUTOR_REVISION > 90 && count > 0 && !reaches(id, 90, 134) && s.counts.update === count && s.changes.every((c) => c.field === 'stamp'), `#2456 shipped/${id}: no revision from 91 to 134 offers a set revision 90 built, and nothing on its ${count} members but the stamp differs (${JSON.stringify(s.changes.map((c) => c.field))})`);
}

console.log(`\n${failed ? `❌ ${failed} FAILED` : '✅ ALL PASS'} — ${executed} assertions executed`);
if (failed) process.exit(1);
