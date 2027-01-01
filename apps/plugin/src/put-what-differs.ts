/**
 * AN UPDATE WRITES ONLY WHAT DIFFERS (#6595). A due variant had every property of every layer set again, and 84% of those
 * writes set what was there: in Figma each costs 8 to 25 times what reading it does. So each value is read in the step that
 * would set it, with nothing awaited between, and set only where it differs. Nothing read is kept.
 *
 * A LAYER LEFT AS IT IS IS STILL PRISM3'S. What tells a person's edit from Prism3's own writes (`run-edits.ts`, `wrote`) is told
 * before the first look at a layer, whether or not anything on it is then set. Told only after a real write, a layer its parent
 * moves would read as somebody's edit, and the variant would be left.
 *
 * ONLY WHAT IS PLAINLY THE SAME IS LEFT. A wrong "same" leaves a set wrong and a wrong "different" costs a write, so each of these
 * is set as before:
 *   · a value that can't be read, or that Figma gives as mixed;
 *   · a plain value under a variable or a style, which setting it takes off;
 *   · a text's words and type where a run of it is set over its style, which setting them clears;
 *   · a side bound to a variable on a layer that hugs or fills, where binding also fixes its size;
 *   · whether a layer fills what holds it, once its own sizing was set: in Figma the fill is what fixes that side, so it comes last;
 *   · A VALUE AN INSTANCE MAY ONLY HAVE FROM ITS COMPONENT. Set on the instance it stays; left, it goes where the component goes. It
 *     is the instance's own only where its component reads otherwise, so that is asked too. Its place and whether it shows are
 *     never its component's.
 *
 * A build makes its layers and reads nothing: it sets everything, Figma's defaults included (#865).
 */
import { overStyle } from './member-baseline';

type Host = Record<string, unknown>;
type Bound = Record<string, { readonly id?: unknown } | undefined>;
const host = (n: unknown): Host => n as Host;
const SIDES = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];

/** What Figma fills in on a paint or an effect that leaves it out. */
const FILLED_IN: Host = { visible: true, opacity: 1, blendMode: 'NORMAL' };
const empty = (v: unknown): boolean => v === undefined || (!!v && typeof v === 'object' && !Object.keys(v).length);
/** Does a field read as the value to be set? A number is the one set, or that one as Figma holds it, at float32. */
export const alike = (held: unknown, want: unknown): boolean => {
  if (typeof held === 'number' && typeof want === 'number') return held === want || held === Math.fround(want);
  if (!held || !want || typeof held !== 'object' || typeof want !== 'object') return held === want;
  if (Array.isArray(held) || Array.isArray(want)) return Array.isArray(held) && Array.isArray(want) && held.length === want.length && held.every((v, i) => alike(v, want[i]));
  const a = host(held), b = host(want);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (k === 'boundVariables' && empty(a[k]) && empty(b[k])) || alike(a[k] ?? FILLED_IN[k], b[k] ?? FILLED_IN[k]));
};

const STYLED: Record<string, string> = { fills: 'fillStyleId', strokes: 'strokeStyleId', effects: 'effectStyleId' };
/** Fields of ours a variable can hold, whose plain write takes it off. */
const BINDABLE = new Set(['visible', 'opacity', 'characters', 'itemSpacing', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
  'strokeWeight', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'width', 'height', 'paragraphSpacing']);
const TYPED = new Set(['characters', 'paragraphSpacing', 'leadingTrim', 'textStyleId']);
/** What a text's runs can differ in, which the whole text then gives as mixed. */
const RUNS = ['fontName', 'fontSize', 'textStyleId', 'fills', 'textCase', 'textDecoration', 'letterSpacing', 'lineHeight', 'hyperlink'];
const PLACE = new Set(['x', 'y', 'visible']);
/** What sizes a layer, and what filling then overrides, each with its off. */
const SIZING = new Set(['layoutMode', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutSizingHorizontal', 'layoutSizingVertical', 'textAutoResize']);
const FILLS: Host = { layoutAlign: 'INHERIT', layoutGrow: 0 };
const boundOn = (n: unknown): Bound => (host(n).boundVariables ?? {}) as Bound;
const isBound = (n: unknown, field: string): boolean => { const b = boundOn(n); return (field === 'strokeWeight' ? [field, ...SIDES] : [field]).some((k) => !!b[k]); };

const reads = (n: unknown, prop: string, value: unknown): boolean => {
  const style = STYLED[prop];
  return alike(host(n)[prop], value) && !(style && host(n)[style]) && !(BINDABLE.has(prop) && isBound(n, prop))
    && !(TYPED.has(prop) && overStyle(n) !== '') && !(prop === 'characters' && RUNS.some((k) => typeof host(n)[k] === 'symbol'));
};
type Side = 'width' | 'height';
/** Is that side a size of its own, rather than hugging or filling? Where the host doesn't say, its auto layout does. */
const fixed = (n: unknown, side: Side): boolean => {
  const x = host(n), said = x[side === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'];
  if (said !== undefined) return said === 'FIXED';
  if (x.layoutMode !== 'HORIZONTAL' && x.layoutMode !== 'VERTICAL') return true;
  return x[(x.layoutMode === 'HORIZONTAL') === (side === 'width') ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] !== 'AUTO';
};
const readsBound = (n: unknown, field: string, id: unknown): boolean => {
  if (id === null) return !isBound(n, field);
  const b = boundOn(n), on = (k: string): boolean => b[k]?.id === id;
  return (on(field) || (field === 'strokeWeight' && SIDES.every(on))) && ((field !== 'width' && field !== 'height') || fixed(n, field));
};
const readsSize = (n: unknown, w: number, h: number): boolean => alike(host(n).width, w) && alike(host(n).height, h) && !isBound(n, 'width') && !isBound(n, 'height');

export type Put = ReturnType<typeof putter>;
/** `differs` false sets everything. */
export const putter = (differs: boolean) => {
  /** The component each instance is of, where the run knows it. */
  const mains = new WeakMap<object, unknown>();
  /** The layers this run has set a size or a way of sizing on. */
  const sized = new WeakSet<object>();
  const held = (node: unknown, same: (n: unknown) => boolean, main: unknown = mains.get(node as object), nested = host(node).type === 'INSTANCE'): boolean => {
    if (!differs) return false;
    try { return same(node) && (!nested || (!!main && !same(main))); } catch { return false; }
  };
  return {
    mainOf: (node: object): unknown => mains.get(node),
    of: (node: object, main: unknown): void => { if (main) mains.set(node, main); else mains.delete(node); },
    /** Whether the node holds `value`, so a caller with a wait to make can leave it out. */
    has: (node: unknown, prop: string, value: unknown): boolean => held(node, (n) => reads(n, prop, value), undefined, false),
    /** True where it was set. */
    set: <N extends object, K extends keyof N>(node: N, key: K, value: N[K]): boolean => {
      const prop = String(key);
      if (held(node, (n) => reads(n, prop, value), mains.get(node as object), host(node).type === 'INSTANCE' && !PLACE.has(prop))) {
        if (!(prop in FILLS) || !sized.has(node) || value === FILLS[prop]) return false;
        host(node)[prop] = FILLS[prop];   // off and on again, as a layer built new takes it
      }
      if (SIZING.has(prop)) sized.add(node);
      host(node)[prop] = value;
      return true;
    },
    /** On a layer inside an instance. `mains`: the same layer in its component. */
    setInside: (layer: unknown, prop: string, value: unknown, main: unknown): void => {
      if (!held(layer, (n) => reads(n, prop, value), main, true)) host(layer)[prop] = value;
    },
    bind: (node: { setBoundVariable?(field: string, v: never): void }, field: string, variable: { readonly id?: unknown } | null): void => {
      const side = field === 'width' || field === 'height';
      if (!(variable && variable.id === undefined) && !(side && sized.has(node)) && held(node, (n) => readsBound(n, field, variable && variable.id))) return;
      if (side) sized.add(node);
      node.setBoundVariable?.(field, variable as never);
    },
    /** `sides`: the ones this is to set. The caller sets how the other is sized right after. */
    size: (node: { resize?(w: number, h: number): void }, w: number, h: number, sides: readonly Side[] = ['width', 'height']): void => {
      if (held(node, (n) => readsSize(n, w, h)) && sides.every((side) => fixed(node, side))) return;
      sized.add(node);
      node.resize?.(w, h);
    },
    /** A lock nobody has on is left off. */
    unlock: (node: { unlockAspectRatio?(): void }): void => {
      if (!held(node, (n) => (host(n).targetAspectRatio ?? null) === null && host(n).constrainProportions !== true)) node.unlockAspectRatio?.();
    },
  };
};
