/**
 * What a token's value is in a mode, for the Tokens page (#6063). DOM-free, so `test-token-value.ts` holds every cell to
 * the files Export downloads.
 *
 * ONE WAY TO FIND A VALUE. A mode re-points a token at any step of its chain: a preset's transition names its easing, that
 * names an easing role, and Dark's own curve is set on the role. So every hop is read in the mode, and a mode with no value
 * of its own at a hop reads the base's there. The page had a reader per kind of token, each following a different part of
 * the chain, and each fell back to Light, or to nothing, for the part it missed.
 */
import { familyOf, numOf, remPxOf, subNode, type TreeNode } from '@prism3/engine';
import { emToPercentLabel } from '../em-percent';

export const TOK_ALIAS = /^\{.+\}$/;
/** More hops than any chain the engine emits (`aliasFaults` refuses a longer one), so a cycle ends. */
const MAX_HOPS = 32;

/** The mode's own entry on a leaf, or undefined: its own `modes` record, never the base's. */
const entryOf = (node: TreeNode, mode: string, base: string): unknown => (mode === base ? undefined : node?.$extensions?.prism3?.modes?.[mode]);
/** The `$value` a leaf itself carries in a mode, unresolved: the mode's own, else the base's. An entry is a
 *  `{ $value, … }` record, or for an older shadow the layers themselves. */
export const valueAt = (node: TreeNode, mode: string, base: string): unknown => {
  const e = entryOf(node, mode, base) as { $value?: unknown } | undefined;
  return e === undefined ? node?.$value : e.$value ?? e;
};
/** The leaf that holds a token's value in a mode, each hop read in the mode, with that value as its `$value`. Its details
 *  (`px`, `em`, a fallback stack) are the mode entry's own where the value is, so a base's never sits beside a mode's
 *  value. Undefined for a link to nothing. */
export const leafIn = (tree: TreeNode, node: TreeNode, mode: string, base: string): TreeNode | undefined => {
  let cur = node;
  for (let i = 0; cur && i < MAX_HOPS; i++) {
    const v = valueAt(cur, mode, base), e = entryOf(cur, mode, base);
    if (typeof v !== 'string' || !TOK_ALIAS.test(v)) return { ...cur, $value: v, ...(e === undefined ? {} : { $extensions: { prism3: e } }) };
    cur = subNode(tree, v);
  }
  return undefined;
};
/** A token's whole value in a mode, every link in it followed: a composite's parts too. */
export const valueIn = (tree: TreeNode, node: TreeNode, mode: string, base: string): unknown => {
  const follow = (v: unknown, depth: number): unknown => {
    if (depth > MAX_HOPS) return undefined;
    if (typeof v === 'string' && TOK_ALIAS.test(v)) return follow(leafIn(tree, subNode(tree, v), mode, base)?.$value, depth + 1);
    if (Array.isArray(v)) return v.map((x) => follow(x, depth + 1));
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, follow(x, depth + 1)])) : v;
  };
  return follow(leafIn(tree, node, mode, base)?.$value, 0);
};

/** A shadow layer array as a compact CSS box-shadow string. `inset` leads, as in `resolve-preview.ts`'s `cssBoxShadow` (#3603). */
const shadowText = (layers: readonly Record<string, unknown>[]): string =>
  layers.map((l) => `${l.inset ? 'inset ' : ''}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread ?? '0'} ${l.color}`).join(', ');
const curve = (v: unknown): string => (Array.isArray(v) ? `cubic-bezier(${v.join(',')})` : String(v));

/** A token's value in a mode as the Tokens page prints it. An em dash only for a link to nothing. */
export const tokenText = (tree: TreeNode, node: TreeNode, mode: string, base: string): string => {
  const v = valueIn(tree, node, mode, base) as any;
  if (v === undefined || v === null) return '—';
  switch (node.$type) {
    case 'typography': {
      // Family, weight, size, line height, tracking: the primary face only.
      const raw = leafIn(tree, node, mode, base)?.$value as Record<string, unknown>;
      const part = (k: string): TreeNode | undefined => (raw[k] === undefined ? undefined : leafIn(tree, subNode(tree, raw[k]), mode, base));
      const [f, w, s, l, t] = ['fontFamily', 'fontWeight', 'fontSize', 'lineHeight', 'letterSpacing'].map(part);
      const em = t?.$extensions?.prism3?.em;
      return [f && familyOf(tree, f).split(',')[0]!.trim(), w && String(numOf(tree, w)), s && `${Math.round(remPxOf(tree, s))}px`, l && `${numOf(tree, l)} lh`,
        em != null && `${em}em · ${emToPercentLabel(em)}`].filter(Boolean).join(' · ');
    }
    case 'shadow': return Array.isArray(v) ? shadowText(v) || '—' : String(v);
    case 'gradient': return Array.isArray(v) ? v.map((s) => `${s.color} ${Math.round(s.position * 1000) / 10}%`).join(', ') : String(v);
    case 'transition': return [v.duration, curve(v.timingFunction), v.delay].filter((x) => x !== undefined).join(' ');
    default: {
      const px = leafIn(tree, node, mode, base)?.$extensions?.prism3?.px;
      if (px != null) return `${px}px`;
      // A spring, or any other set of named numbers: each by its name.
      return typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).map(([k, x]) => `${k} ${typeof x === 'object' ? JSON.stringify(x) : x}`).join(' · ') : String(v);
    }
  }
};
