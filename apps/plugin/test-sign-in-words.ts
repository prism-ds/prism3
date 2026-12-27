/**
 * THE SIGN-IN BUTTON'S WORDS AND SMALL HEIGHT REACH A FILE THAT ALREADY HAS IT (#5730, owner decisions 2026-12-22 and
 * 2026-12-26), and what a person changed by hand is kept or named.
 *
 *   · `words/file`       the file holds the set as `main` drew it: Google's words at a fixed 14px on 20px at every size, small's
 *                        words at 12px for the other two.
 *   · `words/written`    Update writes every member in place: Google's words take the label style's size, bound to the variable
 *                        that style binds, at 20/14 of it; small takes the 14px style. Mutations: the binding
 *                        not written, or taken off again by the pass that clears leftover bindings → this row.
 *   · `words/ids kept`   no set, member or layer is made again.
 *   · `words/placed`     a placed button whose words and width were changed by hand keeps both.
 *   · `words/hand edit`  words and a size typed on the set's own Google button are kept, and the check names that button.
 *   · `words/current`    a second check finds nothing to update.
 *   · `words/read back`  a label holding the right number with no binding, or the old fixed line, reads as different. Mutation:
 *                        the read-back's `followed` returning nothing → this row.
 *   · `small/compact`   a compact brand's small button moves from its 28px variable to a fixed 36px, the variable taken off, and
 *                        reads back as planned through the update's own ports. Mutations: the number not written, or written before
 *                        the leftover binding is cleared → `small/compact`; `hostPorts`' `styleSize` answering nothing → `words/ports`;
 *                        answering the size and no variable → `words/ports unbound`.
 *   · `density/…`        a brand that turns compact, then back, on the plugin's own plans for each: small becomes a fixed 36px, then
 *                        follows its height again; every id and a placed button's words and width are kept. A check run before
 *                        the theme's own update still sees the change. Mutations: `applyLeastHeight` settling nothing, or the
 *                        number not written → `density/compact`; the read-back's bound arm out → `density/read back`.
 *   · `words/no style`   a file without the text style says so by name, and still draws the words.
 *
 * SUBJECT: the real executor and the real update. ORACLE: the stand-in's own nodes, against the decision's numbers, typed here.
 */
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { componentDefs, applySpacingDensity, diffAnatomy, type HostNode, figmaAnatomySet, planComponentName, planBoundVars, planEffectStyles, planPaintVars, type AnatomyPlan } from '@prism3/engine/components';
import { makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { materializeForBrand } from './src/brand-def';
import { applyUpdate, previewHashOf } from './src/update-apply';
import { hostPorts, previewUpdate } from './src/update-plan';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); }
};

const ID = 'sign-in-button';
const PX: Record<string, number> = { small: 14, medium: 14, large: 18 };
const STYLE_PX: Record<string, number> = { 'label/sm/emphasis': 12, 'label/md/emphasis': 14, 'label/lg/emphasis': 18 };
const plans = figmaAnatomySet(componentDefs.find((d) => d.id === ID)!, { swapTarget: SWAP_TARGET });
const labelOf = (p: AnatomyPlan) => p.root.children.find((c) => c.type === 'TEXT')!;
/** Today's plans with `main`'s facts put back. */
const old = plans.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan, l = labelOf(q);
  if (l.literalFont) delete l.literalFont.sizeStyle;
  if (q.size === 'small' && l.textStyle) l.textStyle = 'label/sm/emphasis';
  return q;
});

type PlanNode = AnatomyPlan['root'];
const planComps = (n: PlanNode): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(planComps)];
const uniq = (x: string[]): string[] => [...new Set(x)];
const world = async (built: AnatomyPlan[], styles = Object.keys(STYLE_PX), small = 36, later: AnatomyPlan[] = []) => {
  const page: Page = { children: [] };
  const api = makeShim({
    page, liveRoot: true, identities: true, scaleConstrained: true, instanceLayers: /^sign-in-button$/,
    vars: uniq([...[...plans, ...built, ...later].flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), ...Object.values(STYLE_PX).map((px) => `core/font/size/${px}`)]),
    varPx: { 'size/sm/height': small, 'size/md/height': 44, 'size/lg/height': 56 },
    styles, effects: uniq(plans.flatMap((p) => planEffectStyles(p.root))),
    comps: uniq([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))]),
    styleMetrics: Object.fromEntries(Object.entries(STYLE_PX).map(([k, px]) => [k, { fontSize: px, lineHeight: { unit: 'PERCENT' as const, value: 115 } }])),
    styleSizeVars: Object.fromEntries(Object.entries(STYLE_PX).map(([k, px]) => [k, `core/font/size/${px}`])),
  }) as any;
  const { misses } = await applyComponentPlan(built, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } };
  return { api, host, misses, set: () => page.children.find((n) => n.type === 'COMPONENT_SET') as Node };
};
type World = Awaited<ReturnType<typeof world>>;
const kids = (n: Node): Node[] => (n.children as Node[] | undefined) ?? [];
const named = (n: Node, name: string): Node => kids(n).find((c) => c.name === name)!;
const sizeOf = (m: Node): string => /size=(\w+)/.exec(String(m.name))![1]!;
const isGoogle = (m: Node): boolean => /provider=google/.test(String(m.name));
const bindingOf = (n: Node, field: string): string | undefined => {
  const b = (n.boundVariables as Record<string, { id: string } | { id: string }[] | undefined>)[field];
  return (Array.isArray(b) ? b[0] : b)?.id.replace(/^V:/, '');
};
const lineOf = (l: Node): number => { const lh = l.lineHeight as { unit: string; value: number }; return lh.unit === 'PIXELS' ? lh.value : lh.value / 100 * (l.fontSize as number); };
/** What is wrong with one member's words and small height, or nothing. */
const offOf = (m: Node): string => {
  const l = named(m, 'label'), z = sizeOf(m), px = PX[z]!;
  if (l.fontSize !== px) return `words ${String(l.fontSize)}px`;
  if (!isGoogle(m)) return '';
  const fn = l.fontName as { family: string };
  return bindingOf(l, 'fontSize') !== `core/font/size/${px}` ? `size bound to ${bindingOf(l, 'fontSize') ?? 'nothing'}` : Math.abs(lineOf(l) - px * 20 / 14) > 0.01 ? `line ${lineOf(l)}` : fn.family !== 'Google Sans' ? `face ${fn.family}` : '';
};
const off = (set: Node, but?: Node): string[] => kids(set).filter((m) => m !== but).flatMap((m) => { const w = offOf(m); return w ? [`${String(m.name)}: ${w}`] : []; });
const ids = (n: Node): string[] => [String(n.id), ...(n.type === 'INSTANCE' ? [] : kids(n).flatMap(ids))];
const targets = [{ def: ID, plans }];
const update = async (w: World) => { const pre = await previewUpdate(w.host, targets); return { pre: pre.sets[0]!, out: (await applyUpdate(w.host, w.api, targets, previewHashOf(pre))).outcomes[0]! }; };
// The provider's logo is a stand-in with no size here, so its aspect lock is the build's one miss.
const real = (misses: readonly string[]): string[] => misses.filter((x) => !x.startsWith('mark.aspectLock -> '));

console.log('sign-in words — the three providers\' words match in a file that already has the set (#5730)');
{
  const w = await world(old);
  const members = kids(w.set());
  const fixed = members.filter((m) => isGoogle(m) && named(m, 'label').fontSize === 14 && !bindingOf(named(m, 'label'), 'fontSize') && lineOf(named(m, 'label')) === 20).length;
  const twelve = members.filter((m) => !isGoogle(m) && sizeOf(m) === 'small' && named(m, 'label').fontSize === 12).length;
  ok(members.length === 96 && fixed === 36 && twelve === 20 && !real(w.misses).length, `words/file: 96 members as main drew them, 36 with Google's words fixed at 14 on 20 and 20 small ones at 12px (${members.length}, ${fixed}, ${twelve}; ${real(w.misses)[0] ?? 'no miss'})`);

  const find = (name: string): Node => members.find((m) => String(m.name) === name)!;
  const place = (name: string): Node => (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[]).find((c) => c.name === name)!.createInstance();
  // A PLACED COPY, its words translated and its width dragged; and words and a size typed on one of the set's own buttons.
  const placed = place('provider=google, style=light, size=large, state=rest'), WORDS = 'Weiter mit Google';
  const words = named(placed, 'label');
  await w.api.loadFontAsync(words.fontName);
  (words as { characters: string }).characters = WORDS;
  (placed.resize as (a: number, b: number) => void)(320, 56);
  const edited = find('provider=google, style=dark, size=medium, state=rest'), typed = named(edited, 'label');
  (typed as { characters: string }).characters = 'Google';
  (typed as { fontSize: number }).fontSize = 15;
  const before = [String(w.set().id), ...members.flatMap(ids)].join();

  const { pre, out } = await update(w);
  ok(!pre.blockers.length && pre.counts.add === 0 && pre.counts.drop === 0 && !pre.replacements.length && !real(out.misses).length,
    `words/check: nothing is added, dropped, replaced or refused, and nothing fails to write (${JSON.stringify(pre.counts)}; ${real(out.misses)[0] ?? 'no miss'})`);
  const wrong = off(w.set(), edited);
  ok(wrong.length === 0, `words/written: Apple's, Google's and Facebook's words are 14, 14 and 18px, Google's follow the label style's own size at 20/14 of it (${wrong.length} wrong: ${wrong.slice(0, 2).join('; ') || 'none'})`);
  ok([String(w.set().id), ...kids(w.set()).flatMap(ids)].join() === before, 'words/ids kept: the set, its members and every layer are the ones the file had');
  ok(named(placed, 'label') === words && words.characters === WORDS && placed.width === 320 && String((placed.mainComponent as Node).id) === String(find('provider=google, style=light, size=large, state=rest').id),
    `words/placed: the placed button keeps the words and the width a person gave it, on the same variant (${String(words.characters)}, ${String(placed.width)})`);
  ok(typed.characters === 'Google' && typed.fontSize === 15 && pre.handEdits.length === 1 && pre.handEdits[0]!.member === edited.name && pre.handEdits[0]!.path === 'label' && out.kept.length === 1,
    `words/hand edit: words and a size typed on the set's own button are kept, and the check names that button (${String(typed.characters)}, ${String(typed.fontSize)}; ${JSON.stringify(pre.handEdits.map((h) => `${h.member}/${h.path}`))})`);
  const typeOff = diffAnatomy(plans, kids(w.set()) as unknown as HostNode[], planComponentName, await hostPorts(w.host)).filter((d) => d.field === 'literalFont');
  ok(typeOff.length === 1 && typeOff[0]!.member === edited.name, `words/ports: read through the update's own ports, every Google label but the one typed on is as planned (${typeOff.length}: ${typeOff.slice(0, 2).map((d) => `${d.member} ${d.actual}`).join('; ')})`);
  const post = (await previewUpdate(w.host, targets)).sets[0]!;
  ok(post.counts.current === 95 && post.handEdits.length === 1, `words/current: a second check reads the other 95 as up to date and still names the edited one (${JSON.stringify(post.counts)})`);

  // The right number and line, with its variable taken off: only the variable `hostPorts` reads off the style tells it apart.
  const loose = find('provider=google, style=light, size=large, state=rest'), label = named(loose, 'label');
  (label.setBoundVariable as (field: string, v: null) => void)('fontSize', null);
  const unbound = diffAnatomy(plans, kids(w.set()) as unknown as HostNode[], planComponentName, await hostPorts(w.host)).filter((d) => d.field === 'literalFont' && d.member !== edited.name);
  ok(label.fontSize === 18 && !bindingOf(label, 'fontSize') && unbound.length === 1 && unbound[0]!.member === loose.name,
    `words/ports unbound: a Google label still at 18px whose size is no longer bound is named, and no other (${unbound.length}: ${unbound.slice(0, 2).map((d) => `${d.member} ${d.actual}`).join('; ')})`);
}
{
  // A COMPACT BRAND'S FILE, as `main` built it: small bound to its 28px variable. The set is materialized as the plugin does.
  const compact = figmaAnatomySet(applySpacingDensity(componentDefs.find((d) => d.id === ID)!, 'compact'), { swapTarget: SWAP_TARGET });
  const was = compact.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; if (q.root.minHeight) { delete q.root.minHeight; q.root.bound.minHeight = 'size/sm/height'; } return q; });
  const w = await world(was, undefined, 28), smalls = (): Node[] => kids(w.set()).filter((m) => sizeOf(m) === 'small');
  const before = smalls().filter((m) => bindingOf(m, 'minHeight') === 'size/sm/height').length, id = kids(w.set()).flatMap(ids).join();
  const at = [{ def: ID, plans: compact }], pre = await previewUpdate(w.host, at);
  const o = (await applyUpdate(w.host, w.api, at, previewHashOf(pre))).outcomes[0]!;
  const bad = smalls().filter((m) => m.minHeight !== 36 || bindingOf(m, 'minHeight'));
  const others = kids(w.set()).filter((m) => sizeOf(m) !== 'small' && !/^size\/(md|lg)\/height$/.test(bindingOf(m, 'minHeight') ?? ''));
  const post = (await previewUpdate(w.host, at)).sets[0]!;
  ok(before === 32 && bad.length === 0 && others.length === 0 && !real(o.misses).length && post.counts.current === 96 && kids(w.set()).flatMap(ids).join() === id,
    `small/compact: 32 small buttons leave their 28px variable for a fixed 36px in place, the rest keep theirs, and a second check finds nothing (${before}; ${bad.length} wrong${bad[0] ? `: ${String(bad[0].minHeight)}, bound to ${bindingOf(bad[0], 'minHeight') ?? 'nothing'}` : ''}; ${real(o.misses)[0] ?? 'no miss'}; ${JSON.stringify(post.counts)})`);
}
{
  // THE BRAND'S DENSITY CHANGES, both ways. The plans are the plugin's own for each brand. 36 and 28 are typed here.
  const base = (exampleBrands as Record<string, unknown>).prism3 as BrandInput;
  const plansAt = (density: 'compact' | 'comfortable'): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === ID)!, { ...base, density }), { swapTarget: SWAP_TARGET });
  const compact = plansAt('compact'), comfortable = plansAt('comfortable');
  const w = await world(comfortable, undefined, 36, compact);
  const members = kids(w.set()), before = [String(w.set().id), ...members.flatMap(ids)].join();
  const NAME = 'provider=google, style=light, size=small, state=rest', member = (): Node => kids(w.set()).find((m) => String(m.name) === NAME)!;
  const placed = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[]).find((c) => c.name === NAME)!.createInstance();
  const words = named(placed, 'label'), WORDS = 'Weiter mit Google';
  await w.api.loadFontAsync(words.fontName);
  (words as { characters: string }).characters = WORDS;
  (placed.resize as (a: number, b: number) => void)(320, 36);
  const kept = (): boolean => named(placed, 'label') === words && words.characters === WORDS && placed.width === 320 && String((placed.mainComponent as Node).id) === String(member().id);
  /** Each member whose minimum is not `small`'s at small, and its own token's at the others. */
  const offHeight = (small: { px?: number; token?: string }): string[] => kids(w.set()).flatMap((m) => {
    const z = sizeOf(m), token = z === 'small' ? small.token : z === 'medium' ? 'size/md/height' : 'size/lg/height', got = bindingOf(m, 'minHeight');
    return got === token && (token || m.minHeight === small.px) ? [] : [`${String(m.name)}: ${got ?? `fixed ${String(m.minHeight)}`}`];
  });
  ok(members.length === 96 && !real(w.misses).length && !offHeight({ token: 'size/sm/height' }).length, `density/file: a default brand's file, every size on its own height (${offHeight({ token: 'size/sm/height' })[0] ?? real(w.misses)[0] ?? 'right'})`);

  // The variable still reads 36 here, the number the fixed height wants: only the binding tells the two apart.
  const seen = (await previewUpdate(w.host, [{ def: ID, plans: compact }])).sets[0]!;
  const heights = seen.changes.filter((c) => c.field === 'minHeight').reduce((k, c) => k + c.members, 0);
  ok(heights === 32, `density/seen: with the variable still at 36px, the check names the height on all 32 small variants (${heights}; ${seen.changes.filter((c) => c.field === 'minHeight').map((c) => `${c.from} → ${c.to}`)[0] ?? 'not named'})`);

  // The host reports a bound height as its number, which the stand-in file does not, so the read-back is asked directly.
  const one = compact.find((p) => p.size === 'small')!;
  const floorOf = (n: object): string | null => diffAnatomy([one], [{ name: planComponentName(one), type: 'COMPONENT', children: [], ...n } as unknown as HostNode], planComponentName, { varName: (id: string) => id, styleName: () => null } as never).find((d) => d.field === 'minHeight')?.actual ?? null;
  const reads = [floorOf({ minHeight: 36, boundVariables: {} }), floorOf({ minHeight: 36, boundVariables: { minHeight: { id: 'size/sm/height' } } }), floorOf({ minHeight: 28, boundVariables: {} })];
  ok(reads[0] === null && reads[1]?.startsWith('bound to') === true && reads[2] === '28', `density/read back: a fixed 36 reads right, and a 36 that is still bound or another number does not (${reads.join(' | ')})`);

  const go = async (to: AnatomyPlan[]) => { const t = [{ def: ID, plans: to }], pre = await previewUpdate(w.host, t), out = (await applyUpdate(w.host, w.api, t, previewHashOf(pre))).outcomes[0]!, post = (await previewUpdate(w.host, t)).sets[0]!; return { pre: pre.sets[0]!, out, post }; };
  for (const [row, to, small, says] of [
    ['density/compact', compact, { px: 36 }, 'a brand that turns compact gets a fixed 36px at small, bound to nothing'],
    ['density/back', comfortable, { token: 'size/sm/height' }, 'and back at the default density small follows its height again'],
  ] as const) {
    const { pre, out, post } = await go(to), wrong = offHeight(small);
    ok(!wrong.length && !real(out.misses).length && !pre.blockers.length && !pre.replacements.length && !pre.counts.add && !pre.counts.drop && post.counts.current === 96 && !post.handEdits.length,
      `${row}: ${says}, in place, and a second check finds nothing to update (${wrong.length} wrong: ${wrong[0] ?? 'none'}; ${real(out.misses)[0] ?? 'no miss'}; ${JSON.stringify(post.counts)})`);
    ok([String(w.set().id), ...kids(w.set()).flatMap(ids)].join() === before && kept(), `${row} kept: every id, and the placed button's own words and width (${String(words.characters)}, ${String(placed.width)})`);
  }
}
{
  // The read-back sees each half of a follow that did not happen: the binding, then the line.
  const plan = labelOf(plans.find((p) => p.coord.provider === 'google' && p.size === 'large')!);
  const ports = { varName: (id: string) => id, styleName: () => null, styleSize: (n: string) => (STYLE_PX[n] ? { size: STYLE_PX[n]!, variable: `V:${STYLE_PX[n]}` } : null) };
  const good = { fontName: { family: 'Google Sans', style: 'Medium' }, fontSize: 18, lineHeight: { unit: 'PERCENT', value: 142.85714721679688 }, boundVariables: { fontSize: [{ id: 'V:18' }] } };
  const big = plans.find((p) => labelOf(p) === plan)!;
  const read = (n: object, p: object = ports): string | null =>
    diffAnatomy([{ ...big, root: plan }], [{ name: 'label', type: 'TEXT', children: [], ...n } as unknown as HostNode], () => 'label', p as never).find((d) => d.field === 'literalFont')?.actual ?? null;
  const says = [read({ ...good, boundVariables: {} }), read({ ...good, lineHeight: { unit: 'PIXELS', value: 20 } }), read({ ...good, boundVariables: { fontSize: [{ id: 'V:14' }] } }), read(good, { ...ports, styleSize: undefined })];
  ok(read(good) === null && says.every((x) => !!x), `words/read back: a label bound as the style is reads right, and one with no binding, another size's, the old fixed line or no way to read the style does not (${says.join(' | ')}; right: ${read(good)})`);
}
{
  const w = await world(plans, ['label/md/emphasis']);
  const said = uniq(real(w.misses).filter((x) => x.startsWith('label.')));
  const l = named(kids(w.set()).find((m) => isGoogle(m) && sizeOf(m) === 'large')!, 'label');
  ok(said.join() === 'label.textStyle -> label/lg/emphasis' && l.fontSize === 14 && Math.round(lineOf(l)) === 20 && l.characters === 'Continue with Google',
    `words/no style: with no large label style, the missing style is named and Google's words are drawn at the 14/20 it publishes (${said.join('; ')}; ${String(l.fontSize)}/${lineOf(l)})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ sign-in words: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
