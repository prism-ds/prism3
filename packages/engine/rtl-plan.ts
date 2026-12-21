/** Prism3 engine — a component's right-to-left Figma plan, made from its left-to-right one (#5510 step 2).
 *
 *  PURE — no `node:*`, no I/O. INTERNAL: no entry (`index*.ts`) exports it and no executor reads it yet, so it adds
 *  nothing to a bundle. What will use it is a later step of #5510.
 *
 *  THE CONTRACT DRIVES IT. What moves is what each part's `mirror` field says (`component-schema.ts`) and nothing else:
 *  a row that states nothing is left as drawn, never guessed at. The parts whose silence leaves a member wrong are listed
 *  by name in `test.ts` (`RTL_UNSTATED`).
 *
 *    - `reverses`   the box's in-flow children swap order (a row), its start and end alignment swap (a row's main axis, a
 *                   column's cross axis), its left and right padding, corners and stroke weights swap, and a child it
 *                   places out of the flow at an edge moves to the other one.
 *    - `mirrors`    a glyph drawn in the component is drawn mirrored.
 *    - `per-glyph`  the same, when the glyph is in `RTL_MIRRORED_GLYPHS`.
 *    - `never`, or absent: as drawn.
 *
 *  A NESTED INSTANCE IS NOT TOUCHED, whatever its `mirror`: it keeps its left-to-right name, and a glyph is redrawn
 *  under its own. The right-to-left sets live in the core library under an `rtl/` prefix (#5510, owner decision
 *  2026-12-21), so pointing a nested instance at its `rtl/` set, and finding the mirrored icons names of their own, is
 *  a later step's job. This one reads and writes part names only.
 */
import type { AnatomyPlan, FigmaNodePlan } from './anatomy-figma';
import { figmaAnatomySet } from './anatomy-figma';
import type { ComponentDef } from './component-schema';
import { RTL_MIRRORED_GLYPHS } from './icon-set';

/** What a right-to-left node says that a left-to-right plan has no field for. NO EXECUTOR READS THESE YET: both place a
 *  `cornerInset` child at the right and an `atNextStart` child at its sibling's left, always. */
export type RtlFields = {
  /** With `cornerInset`: the child sits in the bottom LEFT corner. */
  cornerEdge?: 'MIN';
  /** With `atNextStart`: the child sits at its next sibling's RIGHT edge, where that sibling's text starts. */
  nextEdge?: 'MAX';
  /** The row was `SPACE_BETWEEN` with one child, which Figma packs at the left. It is `MAX` here; mirroring back restores it. */
  loneSpaceBetween?: true;
};
export type RtlNodePlan = Omit<FigmaNodePlan, 'children'> & RtlFields & { children: RtlNodePlan[] };
export type RtlPlan = Omit<AnatomyPlan, 'root'> & { root: RtlNodePlan };

/** The states a right-to-left set is built at (#5510): direction does not change how the others look. `rtlAnatomySets`
 *  has the one exception. */
export const RTL_STATES: readonly string[] = ['rest', 'disabled'];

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

const swapEdge = <T extends string | undefined>(v: T): T => (v === 'MIN' ? 'MAX' : v === 'MAX' ? 'MIN' : v) as T;

/** A record with the values of each `…Left…` and `…Right…` key swapped, in the same key order. */
const swapSides = <V>(r: Record<string, V>): Record<string, V> =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => {
    const twin = k.replace(/Left|Right/, (s) => (s === 'Left' ? 'Right' : 'Left'));
    const both = r[twin];
    return both === undefined ? [twin, v] : [k, both];
  }));

/** Lifted out of the auto-layout flow, so it holds no place in the row. `atNextStart` is lifted too, and `reverseFlow`
 *  keeps it with the sibling it is placed at. */
const outOfFlow = (n: RtlNodePlan): boolean => !!(n.pin || n.absoluteInset || n.absoluteCenter || n.cornerInset || n.footPin);

/** A row's in-flow children in reverse. A child out of the flow keeps its index, because its order is only what it is
 *  drawn over; an `atNextStart` child moves with the sibling after it. */
const reverseFlow = (children: RtlNodePlan[]): RtlNodePlan[] => {
  const slots: { flow: boolean; nodes: RtlNodePlan[] }[] = [];
  let held: RtlNodePlan[] = [];
  for (const c of children) {
    if (c.atNextStart) held.push(c);
    else if (outOfFlow(c) && !held.length) slots.push({ flow: false, nodes: [c] });
    else { held.push(c); if (!outOfFlow(c)) { slots.push({ flow: true, nodes: held }); held = []; } }
  }
  if (held.length) slots.push({ flow: false, nodes: held });
  const flow = slots.filter((s) => s.flow);
  return slots.flatMap((s) => (s.flow ? flow.pop()! : s).nodes);
};

/**
 * One member's plan mirrored, by `def`'s `mirror` fields. `def` is the def the plan was projected from, brand settings
 * applied. Mirroring a mirrored plan gives the original back.
 */
export const mirrorPlan = (def: ComponentDef, plan: RtlPlan): RtlPlan => {
  const mirrored = (n: RtlNodePlan): RtlNodePlan => {
    const part = def.anatomy?.parts[n.name];
    const out: RtlNodePlan = { ...n, children: n.children.map(mirrored) };
    if (n.type === 'GLYPH' && n.glyphSvg && n.glyphViewBox) {
      const glyph = (part?.glyph ?? '').replace(/\{([^}]+)\}/g, (_, axis: string) => plan.coord[axis] ?? '');
      const [width] = n.glyphViewBox;
      if (part?.mirror === 'mirrors' || (part?.mirror === 'per-glyph' && RTL_MIRRORED_GLYPHS.has(glyph)))
        out.glyphSvg = n.glyphSvg.replace(/( d=")([^"]*)"/g, (_, open: string, d: string) => `${open}${mirrorPath(d, width)}"`);
    }
    if (part?.mirror !== 'reverses') return out;

    out.bound = swapSides(n.bound);
    if (n.paddingPx) out.paddingPx = swapSides(n.paddingPx);
    if (n.layoutMode === 'VERTICAL') { if (n.counterAxisAlignItems) out.counterAxisAlignItems = swapEdge(n.counterAxisAlignItems); }
    else if (n.layoutMode === 'HORIZONTAL') {
      const flow = n.children.filter((c) => !outOfFlow(c) && !c.atNextStart);
      if (n.loneSpaceBetween) { out.primaryAxisAlignItems = 'SPACE_BETWEEN'; delete out.loneSpaceBetween; }
      else if (n.primaryAxisAlignItems === 'SPACE_BETWEEN' && flow.length === 1) { out.primaryAxisAlignItems = 'MAX'; out.loneSpaceBetween = true; }
      else if (n.primaryAxisAlignItems) out.primaryAxisAlignItems = swapEdge(n.primaryAxisAlignItems);
      out.children = reverseFlow(out.children);
    }
    // A child placed out of the flow is placed by this box, so it moves with it.
    for (const c of out.children) {
      if (c.pin) c.pin = { ...c.pin, edge: swapEdge(c.pin.edge) };
      if (c.cornerInset) { if (c.cornerEdge) delete c.cornerEdge; else c.cornerEdge = 'MIN'; }
      if (c.atNextStart) { if (c.nextEdge) delete c.nextEdge; else c.nextEdge = 'MAX'; }
    }
    return out;
  };
  return { ...plan, root: mirrored(plan.root) };
};

/**
 * The right-to-left sets of `defs`, by def id: each def's members at `RTL_STATES`, or every member where it has no state
 * axis, mirrored. ONE EXCEPTION TO THE CUT: a state another def in the list nests is kept on the set it nests, because
 * the instance has no right-to-left member to be made from otherwise
 * (Slider's value inputs are Text fields at `filled`). The whole state is kept, so the grid stays full.
 */
export const rtlAnatomySets = (defs: readonly ComponentDef[]): Map<string, RtlPlan[]> => {
  const sets = new Map(defs.map((def) => [def.id, { def, plans: figmaAnatomySet(def), states: new Set(RTL_STATES) }]));
  const kept = (s: { plans: AnatomyPlan[]; states: Set<string> }): AnatomyPlan[] => s.plans.filter((p) => p.coord.state === undefined || s.states.has(p.coord.state));
  let grew = true;
  const keep = (id: string | undefined, state: string | undefined): void => {
    const states = id === undefined ? undefined : sets.get(id)?.states;
    if (states && state !== undefined && !states.has(state)) { states.add(state); grew = true; }
  };
  const nests = (n: FigmaNodePlan): void => {
    keep(n.nestTarget, n.nestVariant?.state);
    keep(n.nestPrefer, n.nestVariant?.state);
    for (const i of n.nestItemPrefer ?? []) keep(i.prefer, i.variant.state);
    n.children.forEach(nests);
  };
  while (grew) { grew = false; for (const s of sets.values()) for (const p of kept(s)) nests(p.root); }
  return new Map([...sets].map(([id, s]) => [id, kept(s).map((p) => mirrorPlan(s.def, p))]));
};
