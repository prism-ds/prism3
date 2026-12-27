/**
 * WHAT A PERSON SET ON A LAYER THAT NO AS-BUILT RECORD HOLDS (#5709), for the deletes: the icons' (`icon-retire.ts`), the
 * sizes' (`size-removal.ts`) and the variants an update merges away (#5896). An update may stay silent about these; a delete takes them with the layer.
 *
 * NO NEW RECORD. Prism3 leaves each field read here (`BLANK`, `DEFAULT`, `UNSTYLED`) at Figma's own default on everything it builds (`claimDefaults` in
 * `write-components.ts` writes blend mode, rotation and truncation; the rest it never touches), so any other value is a
 * person's. That covers a file built before this too, where a new record would have had nothing to say.
 *
 * A field that throws when read counts as set: a host that won't say is no proof that nobody did. One that reads
 * `undefined` is one the layer's type doesn't have. An instance is read, and its insides, its main's, are not.
 */
import { BLANK, DEFAULT, UNSTYLED, overStyle } from './member-baseline';

type N = Record<string, unknown> & { type?: unknown; children?: readonly N[] };

/** Nothing set: no value, or an empty list or object. `figma.mixed` is a symbol, so it is something. */
const none = (v: unknown): boolean => !v || (typeof v === 'object' && !Object.keys(v).length);
const TURNED = 0.001;
const DEFAULTS: Record<string, unknown> = { ...DEFAULT, ...UNSTYLED };

/** The fields read on a layer beside those three lists. `turn`: rotated, flipped or skewed (a flip reads as no rotation), or the
 *  angle on a host with no transform to read. */
const MORE: Record<string, (n: N, root: boolean) => unknown> = {
  turn: (n) => { const t = n.relativeTransform as number[][] | undefined, off = t ? [t[0][0] - 1, t[0][1], t[1][0], t[1][1] - 1] : [Number(n.rotation ?? 0)]; return off.some((x) => Math.abs(x) > TURNED) && off; },
  brush: (n) => { const b = n.complexStrokeProperties as { type?: string } | undefined; return !!b && b.type !== 'BASIC' && b; },
  bound: (n) => { const b = n.boundVariables as Record<string, unknown> | undefined; return (b?.visible || b?.characters) && [b.visible, b.characters]; },
  // The variant's own links are in its record.
  reactions: (n, root) => !root && n.type !== 'INSTANCE' && n.reactions,
};
const FIELDS = [...BLANK, ...Object.keys(DEFAULTS), ...Object.keys(MORE)];
/** What one field of a layer holds beyond Figma's default, or '' for nothing. A field the host won't say is something. */
const heldAt = (n: N, k: string, root: boolean): string => {
  try {
    if (k in UNSTYLED && (n.type !== 'TEXT' || n.textStyleId)) return '';
    const v = k in MORE ? MORE[k](n, root) : n[k];
    if (k in DEFAULTS ? v === undefined || v === DEFAULTS[k] || (k === 'blendMode' && v === 'NORMAL') : none(v)) return '';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  } catch { return 'unread'; }
};
/** Whether anything here was set by hand on `node` or a layer of it. Reads only, and awaits nothing. */
export const setByHand = (node: unknown, root = true): boolean => {
  const n = node as N;
  try { return FIELDS.some((k) => heldAt(n, k, root)) || (n.type !== 'INSTANCE' && (n.children ?? []).some((c) => setByHand(c, false))); } catch { return true; }
};

/**
 * #5896: WHAT `node` HOLDS THAT THE VARIANT IT WOULD MERGE INTO DOESN'T, as `layer: field`. Merging loses nothing where that
 * one's own layer holds the same, so a value Figma itself gives every layer, or a field it won't say on any, is no edit. A layer
 * only this one has (Link's bar) is compared with all of that one's layers: what each of them holds is Figma's.
 */
export const setByHandOver = (node: unknown, into: unknown): string[] => {
  const layers = (n: N, path: string, out = new Map<string, N>()): Map<string, N> => {
    out.set(path, n);
    if (n.type !== 'INSTANCE') for (const c of n.children ?? []) { let at = `${path}/${String(c.name)}`; while (out.has(at)) at += '#'; layers(c, at, out); }
    return out;
  };
  // As `overStyle` reads a text, beside the fields.
  const held = (n: N, k: string, root: boolean): string => (k === 'style' ? (n.type === 'TEXT' ? overStyle(n) : '') : heldAt(n, k, root));
  try {
    const theirs = layers(into as N, ''), all = [...theirs];
    return [...layers(node as N, '')].flatMap(([path, n]) => [...FIELDS, 'style'].filter((k) => {
      const v = held(n, k, !path), twin = theirs.get(path);
      return !!v && !(twin ? held(twin, k, !path) === v : all.every(([p, x]) => held(x, k, !p) === v));
    }).map((k) => `${path.slice(1) || 'the variant'}: ${k}`));
  } catch { return ['the variant: a layer that can\'t be read']; }
};
