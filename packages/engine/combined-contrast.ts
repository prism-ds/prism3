/**
 * COMBINED CONTRAST (#3038): what a nested component shows, measured on the fill its HOST lays under it.
 *
 * Run by `lint-paint.ts` as arm 9. Every other contrast check measures a component on its own ground, so a banner filled with
 * a solid color could nest a button, a link and a close icon that each pass alone and none of which can be read there.
 *
 * WHAT IT DOES. It draws every member of every component set, opens each nested component where the host puts it, in every
 * state it can reach there, and pairs each text, glyph and focus ring with the fills behind it. Each pair is measured in every
 * corpus brand and mode: text 4.5:1, a glyph or a ring 3:1. It does this for the default brand settings and again for each
 * option of a setting that recolors a component, so a new option is covered on the day it is added.
 *
 * INDEPENDENCE (docs/34). ACTUAL is variable names read off the projected plans, and the colors those names resolve to in the
 * token tier. EXPECTED is WCAG's two floors, typed here. No definition's claim about a pairing is read. `MUST_MEASURE` types
 * the parts that have to be reached, and every `hostInk` entry a definition declares has to be reached too.
 *
 * WHAT IT READS WITH CARE, each a false failure in the trial run:
 *   · a see-through fill is blended, at the alpha that ships, over each ground its component can sit on, and a fill bound to
 *     the transparent primitive paints nothing;
 *   · a nested component whose state the host sets (Choice tile's radio) is read in that state only, so a ring its host draws
 *     instead is not invented;
 *   · a ring is drawn outside its component, so it is measured on the host's fill, not the component's own;
 *   · a layer clipped to no height (Pagination's hidden number) shows nothing.
 *
 * ITS LIMITS. Where the host lays no fill, nothing is measured: the nested component's own contract covers it. A fill behind is
 * an ANCESTOR's, so a layer placed over a sibling is not seen, nor is a gradient or a color a provider owns. An inactive
 * control is exempt (WCAG 1.4.3, 1.4.11), except for an ink a host pushes into it, held to 3:1. What a designer puts in a slot
 * is theirs. The axes a host exposes, other than the state, are read at their starting value.
 */
import { componentDefs } from './components/index';
import { figmaAnatomySet, nestVariantMatch, planComponentName, type AnatomyPlan, type FigmaNodePlan } from './anatomy-figma';
import { HOST_INK_KEYS, type ComponentDef } from './component-schema';
import { brandMaterializer } from './component-defs-export';
import { leverManifest } from './levers';
import { corpus, MINIMAL_BRAND } from './token-contract';
import { INVERSE_WASH_GROUNDS, QUIET_STATUS_GROUNDS, paintedOver, resolveAllModes } from './modes';
import { contrast, formatRatio, hexToRgb, type RGB } from './color';

type Kind = (typeof HOST_INK_KEYS)[number];
type Pushed = { [K in Kind]?: string };
type Build = (d: ComponentDef) => ComponentDef;
type Set_ = { def: ComponentDef; members: Map<string, AnatomyPlan> };
type Row = { at: string; part: string; state: string; kind: Kind; ink: string; pushed: boolean; stack: readonly string[]; inverse: boolean; inactive: boolean };
type Tier = { at: string; wash: string; format: 'hex' | 'rgb'; roles: Record<string, { hex: string; alpha?: number; path: string } | undefined> };

const FLOOR: Record<Kind, number> = { text: 4.5, icon: 3, ring: 3 };
const INACTIVE_FLOOR = 3;

/** The parts this has to reach, typed here: a walk that stopped opening nested components would otherwise pass on nothing. */
const MUST_MEASURE: readonly string[] = [
  'banner/title text', 'banner/link text', 'banner/link ring', 'banner/action text', 'banner/action icon', 'banner/action ring', 'banner/close icon', 'banner/close ring',
  'counter/decrement icon', 'counter/increment icon', 'counter/decrement ring', 'number-input/decrement icon', 'number-input/increment icon',
];

/** Pairs that are right although they measure low, each with the reason. One that stops failing is stale, and fails. */
const EXPLAINED: Readonly<Record<string, string>> = {
  'slider/thumb ring border.focus on track.fill': 'the ring goes around the thumb and crosses the thin rail at two points; the rest of it is on the page, which its role is measured against',
};

const role = (v: string): string => v.replace(/^color\//, '').replace(/\//g, '.');

/** Every nested text, glyph and ring of every set, as `build` materializes it. */
const drawn = (build: Build, defs: readonly ComponentDef[]): Row[] => {
  const sets = new Map<string, Set_ | undefined>();
  const setOf = (id: string): Set_ | undefined => {
    if (!sets.has(id)) {
      const raw = defs.find((d) => d.id === id), def = raw && build(raw);
      sets.set(id, def?.figmaProperties && def.anatomy ? { def, members: new Map(figmaAnatomySet(def, { swapTarget: 'placeholder' }).map((p) => [planComponentName(p), p])) } : undefined);
    }
    return sets.get(id);
  };
  const rows = new Map<string, Row>();
  type Where = { at: string; part: string; state: string; inverse: boolean; inactive: boolean };
  /** `stack`: the fills behind this node, outermost first. `outside`: those behind the component it is in. `where` is absent in the host itself. */
  const walk = (owner: ComponentDef, n: FigmaNodePlan, stack: readonly string[], outside: readonly string[], ink: Pushed, base: Omit<Where, 'part'>, where?: Where): void => {
    if (n.zeroOpacity || (n.clipsContent && n.bound.height === 'space/0')) return;
    const put = (kind: Kind, own: string | undefined, behind: readonly string[]): void => {
      const v = ink[kind] ?? own;
      if (!where || !v || !behind.length) return;
      const r: Row = { ...where, kind, ink: role(v), pushed: ink[kind] !== undefined, stack: behind };
      rows.set(JSON.stringify(r), r);
    };
    if (n.type === 'TEXT') return put('text', n.paints?.fills, stack);
    if (n.type === 'GLYPH' || n.type === 'INSTANCE_SWAP' || n.nestTarget?.startsWith('icon/')) return n.fixedPaint ? undefined : put('icon', n.descendantFills, stack);
    if (n.type === 'NESTED_INSTANCE' && n.nestTarget) {
      const [id = '', only] = n.nestTarget.split('/');
      const set = setOf(id);
      if (!set) return;
      const wanted: Record<string, string> = { ...n.nestVariant, ...(only ? { [set.def.figmaProperties!.variantAxes![0]!]: only } : {}) };
      const memberAt = (at: Record<string, string>): AnatomyPlan | undefined => set.members.get(nestVariantMatch(at, [...set.members.keys()]) ?? '');
      if (id === 'focus-ring') return put('ring', memberAt(wanted)?.root.paints?.strokes, owner.anatomy!.parts[n.name]?.drawnInside ? stack : outside);
      const states = set.def.figmaProperties!.stateAxis, axis = states?.name ?? 'state', start = wanted[axis] ?? 'rest';
      // The states it can reach here: the one it is built in where the host sets it or it is off, else all of them.
      const nesting = (owner.anatomy!.parts[n.name]?.nesting ?? {}) as { follow?: readonly string[]; expose?: readonly string[]; variantWhen?: object; variantWhere?: unknown };
      const held = !nesting.expose?.includes('state') && (!!nesting.follow?.includes('state') || JSON.stringify([Object.values(nesting.variantWhen ?? {}), nesting.variantWhere ?? null]).includes('"state":'));
      const inner: Pushed = { text: ink.text ?? n.nestTextInk, icon: ink.icon ?? n.descendantFills ?? n.nestCodeInk?.icon, ring: ink.ring ?? n.nestCodeInk?.ring };
      for (const st of !states ? [undefined] : held || start === 'disabled' ? [start] : states.values) {
        const member = memberAt(st === undefined ? wanted : { ...wanted, [axis]: st });
        if (!member) continue;   // a member a sparse set leaves out, or a provider's own artwork
        const here: Where = { ...base, part: where?.part ?? n.name, at: `${where?.at ?? base.at}/${n.name}`, state: [where?.state ?? base.state, st].filter(Boolean).join(' › '), inactive: (where ?? base).inactive || st === 'disabled' };
        walk(set.def, member.root, stack, stack, inner, base, here);
      }
      return;
    }
    const behind = n.paints?.fills ? [...stack, role(n.paints.fills)] : stack;
    for (const c of n.children) walk(owner, c, behind, outside, ink, base, where);
  };
  for (const { id } of defs) for (const p of setOf(id)?.members.values() ?? []) {
    const state = String(p.coord.state ?? 'rest');
    walk(setOf(id)!.def, p.root, [], [], {}, { at: id, state, inverse: p.coord.surface === 'inverse', inactive: state === 'disabled' });
  }
  return [...rows.values()].filter((r) => !r.inactive || r.pushed);
};

/** The color a role shows over `under`: nothing at all for the transparent primitive, a blend for a see-through one. */
const shows = (t: Tier, under: RGB, key: string): RGB | undefined => {
  const r = t.roles[key];
  if (!r) return undefined;
  if (/\.transparent$/.test(r.path)) return under;
  return r.alpha === undefined ? hexToRgb(r.hex) : paintedOver(under, hexToRgb(r.hex), r.alpha, t.format);
};
/** The lowest ratio of a pair in one brand and mode, over every ground the component can sit on. NaN where a role is missing. */
const lowest = (t: Tier, r: Row): number => Math.min(...(r.inverse ? INVERSE_WASH_GROUNDS : QUIET_STATUS_GROUNDS).map((g) => {
  let under: RGB | undefined = t.roles[g] && hexToRgb(t.roles[g]!.hex);
  for (const key of r.stack) under = under && shows(t, under, key);
  const ink = under && shows(t, under, r.ink);
  return under && ink ? contrast(ink, under) : NaN;
}));

const judge = (rows: readonly Row[], tiers: readonly Tier[]): Map<string, string> => {
  const low = new Map<string, string>(), seen = new Map<string, string | undefined>();
  for (const r of rows) {
    const floor = r.inactive ? INACTIVE_FLOOR : FLOOR[r.kind];
    const pair = JSON.stringify([r.ink, r.stack, r.inverse, floor]);
    if (!seen.has(pair)) {
      const all = tiers.map((t) => ({ at: t.at, ratio: lowest(t, r) })), off = all.filter((x) => !(x.ratio >= floor));
      const worst = off.find((x) => Number.isNaN(x.ratio)) ?? off.sort((a, b) => a.ratio - b.ratio)[0];
      seen.set(pair, worst && `${Number.isNaN(worst.ratio) ? 'not measured (a color it names is missing)' : `${formatRatio(worst.ratio)}:1`} in ${worst.at}, needs ${floor}:1; under in ${off.length} of ${all.length} brand-modes`);
    }
    const why = seen.get(pair), key = `${r.at.split('/')[0]}/${r.part} ${r.kind} ${r.ink} on ${r.stack.join(' + ')}`;
    if (why && !low.has(key)) low.set(key, `${why} (${r.at}, ${r.state})`);
  }
  return low;
};

/**
 * THE PLANTED BANNER: filled with the tones' solid colors, with and without the inks that belong on them. Without, each nested
 * part must be named, which is what the arm is for (#3038's table); with, nothing may be. Every name here is typed.
 */
const plantedBanner = (tiers: readonly Tier[]): string[] => {
  const TONES = ['info', 'success', 'warning', 'danger'];
  const banner = componentDefs.find((d) => d.id === 'banner')!, parts = banner.anatomy!.parts;
  const solid = (inks: boolean): ComponentDef => {
    const { hostInk: _own, ...action } = parts.action! as typeof parts.action & { hostInk?: unknown };
    const give = (part: object, hostInk: object): object => (inks ? { ...part, hostInk } : part);
    return {
      ...banner,
      variants: { ...banner.variants, tone: TONES },
      tokens: { ...banner.tokens, ...Object.fromEntries(TONES.flatMap((t) => [[`${t}.fill`, `color.foreground.${t}`], [`${t}.label`, `color.text.on-${t}`], [`${t}.icon`, `color.icon.on-${t}`]])) },
      anatomy: { ...banner.anatomy!, parts: {
        ...parts,
        title: give(parts.title!, { text: 'label' }), link: give(parts.link!, { text: 'label', ring: 'icon' }),
        action: give(action, { text: 'label', icon: 'icon', ring: 'icon' }), close: give(parts.close!, { icon: 'icon', ring: 'icon' }),
      } },
    } as unknown as ComponentDef;
  };
  const lowOf = (inks: boolean): string[] => {
    const defs = componentDefs.map((d) => (d.id === 'banner' ? solid(inks) : d));
    return [...judge(drawn((d) => d, defs).filter((r) => r.at.startsWith('banner/')), tiers).keys()];
  };
  const bare = lowOf(false), inked = lowOf(true);
  const fails = ['title text', 'link text', 'link ring', 'action text', 'action icon', 'action ring', 'close icon', 'close ring']
    .filter((p) => !bare.some((k) => k.startsWith(`banner/${p} `))).map((p) => `combined contrast self-check: a banner filled with a solid tone and given no inks should fail on its ${p}, and does not`);
  if (inked.length) fails.push(`combined contrast self-check: the same banner with the on-tone inks pushed in should pass, and fails on ${inked.slice(0, 3).join('; ')}`);
  return fails;
};

export const combinedContrast = (): { fails: string[]; rows: number; tiers: number; settings: string[]; explained: number } => {
  const tiers: Tier[] = corpus().flatMap(({ id, theme }) => resolveAllModes(theme).map((m) => ({ at: `${id.split(' ')[0]}/${m.mode}`, wash: String(theme.outlineInteraction), format: theme.colorFormat ?? 'hex', roles: m.roles as Tier['roles'] })));
  const colors = (d: ComponentDef): string => JSON.stringify(Object.entries(d.tokens ?? {}).filter(([, r]) => typeof r === 'string' && r.startsWith('color.')));
  const plain = brandMaterializer(MINIMAL_BRAND), before = componentDefs.map((d) => colors(plain(d))).join();
  const usual = tiers.find((t) => t.at.startsWith('minimal/'))!.wash;
  // The outline setting decides which wash roles a brand emits, so each of its options is measured on the brands that took it.
  const builds: { name: string; wash: string; build: Build }[] = [{ name: 'default', wash: usual, build: plain }];
  for (const lever of leverManifest) for (const { value } of lever.options ?? []) {
    const input = structuredClone(MINIMAL_BRAND) as unknown as Record<string, unknown>, path = lever.key.split('.');
    let at = input;
    for (const k of path.slice(0, -1)) at = (at[k] ??= {}) as Record<string, unknown>;
    at[path[path.length - 1]!] = value;
    const build = brandMaterializer(input as unknown as typeof MINIMAL_BRAND);
    if (componentDefs.map((d) => colors(build(d))).join() !== before) builds.push({ name: `${lever.key}: ${value}`, wash: lever.key === 'outlineInteraction' ? String(value) : usual, build });
  }
  const fails: string[] = [], low = new Map<string, string>(), reached = new Set<string>(), given = new Set<string>(), all = new Set<string>();
  const declared = new Set<string>();
  for (const { name, wash, build } of builds) {
    const on = tiers.filter((t) => t.wash === wash);
    if (!on.length) { fails.push(`combined contrast: no corpus brand takes '${name}', so what it draws was not measured`); continue; }
    for (const d of componentDefs.map(build)) for (const [n, p] of Object.entries(d.anatomy?.parts ?? {})) for (const k of Object.keys(p.hostInk ?? {})) declared.add(`${d.id}/${n} ${k}`);
    const rows = drawn(build, componentDefs);
    for (const r of rows) {
      const part = `${r.at.split('/')[0]}/${r.part} ${r.kind}`;
      reached.add(part); all.add(JSON.stringify(r));
      if (r.pushed) given.add(part);
    }
    for (const [k, why] of judge(rows, on)) if (!low.has(k)) low.set(k, `${why}${name === 'default' ? '' : `, under '${name}'`}`);
  }
  for (const [k, why] of low) if (!(k in EXPLAINED)) fails.push(`combined contrast: ${k} is ${why}`);
  for (const k of Object.keys(EXPLAINED)) if (!low.has(k)) fails.push(`combined contrast: '${k}' is explained and no longer measures low — remove the entry`);
  for (const p of MUST_MEASURE) if (!reached.has(p)) fails.push(`combined contrast: ${p} was not measured — the nested component was not opened, or its host lays no fill`);
  for (const p of declared) if (!given.has(p)) fails.push(`combined contrast: ${p} declares hostInk and no pushed color of it was measured`);
  fails.push(...plantedBanner(tiers.filter((t) => t.wash === usual)));
  return { fails, rows: all.size, tiers: tiers.length, settings: builds.map((b) => b.name), explained: Object.keys(EXPLAINED).length };
};
