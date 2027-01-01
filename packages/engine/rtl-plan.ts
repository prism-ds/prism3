/** Prism3 engine — a brand's right-to-left component sets, made from its left-to-right plans (#5510 steps 2 and 5).
 *
 *  PURE — no `node:*`, no I/O. `rtlSets` is the entry: it takes the components a brand lists (`rtlComponents`,
 *  `rtl-components.ts`) and that brand's own definitions, and gives the sets to build. Both executors draw them
 *  (`anatomy-paste.ts`, the plugin's `write-components.ts`); the plugin offers none yet, which is a later step of #5510.
 *
 *  THE SETS LIVE IN THE CORE LIBRARY, beside the ones they come from (owner, 2026-12-21). They are not in the component
 *  registry, because in code one component serves both directions. So each takes a name of its own:
 *
 *    - `rtl/<component>`   a component a brand can list, whether it listed it or another listed one nests it.
 *    - `_rtl/<component>`  a part they need, which Figma leaves out of a published library: Field label, Field message,
 *                          Switch control, and an icon that has to be drawn mirrored (Textarea's resize grip).
 *
 *  Four steps per set: project the brand's own definition, cut the states and the footer, mirror, then rename and point
 *  each nested instance at the right-to-left set of what it holds. Whatever has none (Checkbox control, the other
 *  icons) keeps its name. Everything is read off the left-to-right plan, so a change to a size or an icon there arrives
 *  here by itself.
 *
 *  THE CONTRACT DRIVES THE MIRROR. What moves is what each part's `mirror` field says (`component-schema.ts`) and nothing
 *  else: a row that states nothing is left as drawn, never guessed at. `unstatedParts` finds the parts whose silence
 *  leaves a member wrong, and `rtlSets` refuses a component that has one. `test.ts` holds every def to having none.
 *
 *    - `reverses`   the box's in-flow children swap order (a row), its start and end alignment swap (a row's main axis, a
 *                   column's cross axis), its left and right padding, corners and stroke weights swap, and a child it
 *                   places out of the flow at an edge moves to the other one.
 *    - `mirrors`    a glyph drawn in the component is drawn mirrored.
 *    - `per-glyph`  the same, when the glyph is in `RTL_MIRRORED_GLYPHS`.
 *    - `never`, or absent: as drawn.
 */
import { ICON_DEF_ID, figmaAnatomySet, iconComponentName, planSetProperties, standaloneComponentName } from './anatomy-figma';
import type { ComponentDef, PartDef } from './component-schema';
import { RTL_MIRRORED_GLYPHS } from './icon-set';
import { currentRtlComponents, RTL_CHOICES, RTL_PART_PREFIX, RTL_SET_PREFIX } from './rtl-components';
import { type RtlNodePlan, type RtlPlan, mirrorLayout, outOfFlow } from './rtl-layout';

export type { RtlFields, RtlNodePlan, RtlPlan } from './rtl-layout';

/** The states a right-to-left set is built at (#5510): direction does not change how the others look, and a page with
 *  Arabic values in its fields needs `filled`. A set that has no state axis, or lacks one of these, has what it has. */
export const RTL_STATES: readonly string[] = ['rest', 'filled', 'disabled'];

const PATH_ARITY: Readonly<Record<string, number>> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/**
 * One SVG path's data mirrored left to right on an artboard `width` wide. Every command is read, relative ones and arcs
 * included, because a brand redraws icons from its own package. The path is rewritten rather than given a `transform`,
 * so the vector Figma imports carries no flip of its own. Numbers are replaced where they stand, so data with its
 * separators written out comes back unchanged when mirrored twice. THROWS on data it cannot read.
 */
export const mirrorPath = (d: string, width: number): string => {
  let out = '', i = 0, cmd = '', first = true;
  const take = (re: RegExp): string | undefined => { re.lastIndex = i; const m = re.exec(d); if (!m) return undefined; i = re.lastIndex; return m[0]; };
  const put = (t: string): void => { out += /[\d.]$/.test(out) && /^[\d.]/.test(t) ? ` ${t}` : t; };
  const text = (n: number): string => String(Math.round(n * 1e6) / 1e6 || 0);
  while (true) {
    out += take(/[\s,]*/y) ?? '';
    if (i >= d.length) return out;
    const letter = take(/[A-Za-z]/y);
    if (letter !== undefined) { cmd = letter; out += letter; }
    const lc = cmd.toLowerCase(), arity = PATH_ARITY[lc];
    if (arity === undefined || (first && lc !== 'm') || (letter === undefined && arity === 0)) throw new Error(`mirrorPath: cannot read the path at character ${i}: ${d.slice(0, 40)}`);
    // A path's first move is absolute in either case.
    const x = (n: number): number => (cmd === lc && !first ? -n : width - n);
    for (let k = 0; k < arity; k++) {
      out += take(/[\s,]*/y) ?? '';
      const raw = take(lc === 'a' && (k === 3 || k === 4) ? /[01]/y : /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y);
      if (raw === undefined) throw new Error(`mirrorPath: '${cmd}' needs ${arity} numbers at character ${i}: ${d.slice(0, 40)}`);
      const n = Number(raw);
      if (lc === 'a') put(k === 2 ? text(-n) : k === 4 ? String(1 - n) : k === 5 ? text(x(n)) : raw);
      else put(lc !== 'v' && k % 2 === 0 ? text(x(n)) : raw);
    }
    // Pairs after a move are lines, relative when the move is.
    if (lc === 'm') { cmd = cmd === 'm' ? 'l' : 'L'; first = false; }
  }
};

const mirrorSvg = (svg: string, width: number): string => svg.replace(/( d=")([^"]*)"/g, (_, open: string, d: string) => `${open}${mirrorPath(d, width)}"`);

/** Whether `part` draws `glyph` mirrored. `mirrors` holds whatever glyph the part names, so an icon a brand puts in its
 *  place mirrors too. */
const flips = (part: PartDef | undefined, glyph: string): boolean =>
  part?.mirror === 'mirrors' || (part?.mirror === 'per-glyph' && RTL_MIRRORED_GLYPHS.has(glyph));

/**
 * One member's plan mirrored, by `def`'s `mirror` fields: its layout (`mirrorLayout`), and each glyph that flips. `def` is
 * the def the plan was projected from, brand settings applied. Mirroring a mirrored plan gives the original back.
 */
export const mirrorPlan = (def: ComponentDef, plan: RtlPlan): RtlPlan => mirrorLayout(def, plan, (n, part) => {
  if (n.type !== 'GLYPH' || !n.glyphSvg || !n.glyphViewBox) return {};
  const glyph = (part?.glyph ?? '').replace(/\{([^}]+)\}/g, (_, axis: string) => plan.coord[axis] ?? '');
  return flips(part, glyph) ? { glyphSvg: mirrorSvg(n.glyphSvg, n.glyphViewBox[0]) } : {};
});

const ICON = `${ICON_DEF_ID}/`;
/** The icon a nested instance draws, by its glyph name, or `undefined` when it nests something else. */
const iconOf = (n: RtlNodePlan): string | undefined => (n.nestTarget?.startsWith(ICON) ? n.nestTarget.slice(ICON.length) : undefined);

/**
 * The parts of `def` that hold something at a start or an end, or will once resized or added to, and state no
 * `mirror`, over `plans` (its left-to-right members): a mirrored member would leave each as drawn, and so be wrong.
 */
export const unstatedParts = (def: ComponentDef, plans: readonly RtlPlan[]): string[] => {
  const out = new Set<string>();
  const walk = (n: RtlNodePlan, root: RtlNodePlan): void => {
    n.children.forEach((c) => walk(c, root));
    if (def.anatomy?.parts[n.name]?.mirror !== undefined) return;
    const flow = n.children.filter((c) => !outOfFlow(c) && !c.atNextStart);
    // A left stroke as wide as its box fills it (Step item's vertical line), so it has no side.
    const uneven = [n.bound, n.paddingPx ?? {}].some((r: Record<string, unknown>) =>
      Object.keys(r).some((k) => k.includes('Left') && r[k] !== r[k.replace('Left', 'Right')] && !(k === 'strokeLeftWeight' && r[k] === r.width)));
    const row = n.layoutMode === 'HORIZONTAL' && (flow.length > 1
      || (flow.length === 1 && n.primaryAxisAlignItems !== 'CENTER' && n.primaryAxisSizingMode === 'FIXED' && !flow[0]!.layoutGrow));
    const column = n.layoutMode === 'VERTICAL' && n.counterAxisAlignItems !== 'CENTER' && flow.some((c) => c.layoutAlign !== 'STRETCH')
      && (n.counterAxisSizingMode === 'FIXED' || flow.length > 1);
    const icon = iconOf(n);
    // What packs nothing today but will: a child placed at an edge, a root row a wider parent stretches around its one
    // child, and a slot a designer adds to.
    const edge = n.children.some((c) => c.pin?.edge === 'MIN' || c.pin?.edge === 'MAX' || c.cornerInset || c.atNextStart);
    const stretched = n === root && n.layoutMode === 'HORIZONTAL' && flow.length === 1 && n.primaryAxisAlignItems !== 'CENTER' && !flow[0]!.layoutGrow;
    const slot = n.type === 'CONTENT_SLOT' && (n.layoutMode === 'VERTICAL' ? n.counterAxisAlignItems : n.primaryAxisAlignItems) !== 'CENTER';
    if (uneven || row || column || edge || stretched || slot || (icon !== undefined && (RTL_MIRRORED_GLYPHS.has(icon) || n.cornerInset))) out.add(n.name);
  };
  plans.forEach((p) => walk(p.root, p.root));
  return [...out];
};

/** One right-to-left set to build. */
export type RtlSet = {
  /** The Figma name: `rtl/text-field`, `_rtl/field-label`, `_rtl/icon/resize-grip`. */
  name: string;
  /** The component it is made from, whose page it sits on. */
  source: string;
  /** The left-to-right Figma name it mirrors: `source`, or `icon/<glyph>`. */
  mirrors: string;
  /** A part, kept out of the published library by its `_`. */
  hidden: boolean;
  /** Its members, each under the set's own `component`. An icon's is one standalone component, as the icon set's are. */
  plans: RtlPlan[];
};

/** The components a brand may list, by id. A list, so an inherited key (`constructor`) finds nothing. */
const LISTED: readonly string[] = Object.keys(RTL_CHOICES);
/** The parts a listed component nests that are hidden, and never listed themselves. Switch control is one because its
 *  thumb sits at a side (#6818): Checkbox control and Radio control look the same from either side, and are used as is. */
export const RTL_PARTS: readonly string[] = ['field-label', 'field-message', 'switch-control'];

/**
 * The right-to-left sets for the components in `ids`, with everything they need, nested sets before the sets that hold
 * them. `defs` is the catalog with the brand's settings applied, and `opts` is what its left-to-right sets are projected
 * with. No `ids`, no sets. THROWS on a component that cannot be listed, or whose `mirror` data is incomplete, by name.
 */
export const rtlSets = (ids: readonly string[] | undefined, defs: readonly ComponentDef[], opts: { swapTarget?: string } = {}): RtlSet[] => {
  const sets = new Map<string, RtlSet>();
  const defOf = (id: string): ComponentDef => {
    const def = defs.find((d) => d.id === id);
    if (!def) throw new Error(`rtlSets: '${id}' is not a component`);
    return def;
  };
  /** `icon/<glyph>` drawn mirrored, whichever glyph it is: the part that nests it said so. */
  const icon = (glyph: string): string => {
    const mirrors = iconComponentName(glyph);
    if (!sets.has(mirrors)) {
      const component = `${RTL_PART_PREFIX}${ICON_DEF_ID}`;
      const plan = figmaAnatomySet(defOf(ICON_DEF_ID), opts).find((p) => p.coord.name === glyph);
      if (!plan) throw new Error(`rtlSets: '${mirrors}' is not in the icon set`);
      const flip = (n: RtlNodePlan): RtlNodePlan => ({ ...n, ...(n.glyphSvg && n.glyphViewBox ? { glyphSvg: mirrorSvg(n.glyphSvg, n.glyphViewBox[0]) } : {}), children: n.children.map(flip) });
      sets.set(mirrors, { name: standaloneComponentName(component, glyph), source: ICON_DEF_ID, mirrors, hidden: true, plans: [{ ...plan, component, root: flip(plan.root) }] });
    }
    return sets.get(mirrors)!.name;
  };
  /** The name to use for a nested component: its right-to-left set's, made on the way if it can have one, or its own. */
  const nameOf = (id: string): string => (LISTED.includes(id) || RTL_PARTS.includes(id) ? add(id) : id);
  const add = (id: string): string => {
    const hidden = RTL_PARTS.includes(id), name = `${hidden ? RTL_PART_PREFIX : RTL_SET_PREFIX}${id}`;
    if (sets.has(id)) return name;
    const def = defOf(id), parts = def.anatomy?.parts ?? {};
    const cut = Object.entries(RTL_CHOICES[id]?.cut ?? {});
    const plans = figmaAnatomySet(def, opts).filter((p) => (p.coord.state === undefined || RTL_STATES.includes(p.coord.state))
      && cut.every(([axis, values]) => values.includes(p.coord[axis]!)));
    const unstated = unstatedParts(def, plans);
    if (unstated.length) throw new Error(`rtlSets: '${id}' can't be built right to left yet; its ${unstated.join(', ')} ${unstated.length > 1 ? "don't" : "doesn't"} say how to mirror`);
    const point = (n: RtlNodePlan): RtlNodePlan => {
      const out: RtlNodePlan = { ...n, children: n.children.map(point) };
      const glyph = iconOf(n);
      if (n.type === 'TEXT') out.textAlignHorizontal ??= 'RIGHT';
      if (glyph !== undefined) { if (flips(parts[n.name], glyph)) out.nestTarget = icon(glyph); }
      else if (n.nestTarget) out.nestTarget = nameOf(n.nestTarget);
      if (n.nestPrefer) out.nestPrefer = nameOf(n.nestPrefer);
      if (n.nestItemPrefer) out.nestItemPrefer = n.nestItemPrefer.map((i) => ({ ...i, prefer: nameOf(i.prefer) }));
      if (n.slotPreferred) out.slotPreferred = n.slotPreferred.map(nameOf);
      if (n.slotPreferredWhenBuilt) out.slotPreferredWhenBuilt = n.slotPreferredWhenBuilt.map(nameOf);
      return out;
    };
    // The panel lists the properties as the left-to-right set does (owner, 2026-12-22, Q-RC1 A).
    const propertyOrder = planSetProperties(plans).map((x) => x.name);
    const built = plans.map((p) => { const m = mirrorPlan(def, p); return { ...m, component: name, propertyOrder, root: point(m.root) }; });
    // Set here, after `point` has made what these plans nest, so the map's order is a build order.
    sets.set(id, { name, source: id, mirrors: id, hidden, plans: built });
    return name;
  };
  for (const id of currentRtlComponents(ids ?? [])) {
    if (!LISTED.includes(id)) throw new Error(`rtlSets: '${id}' has no right-to-left version`);
    add(id);
  }
  return [...sets.values()];
};
