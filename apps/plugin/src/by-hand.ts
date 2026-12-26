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
import { BLANK, DEFAULT, UNSTYLED } from './member-baseline';

type N = Record<string, unknown> & { type?: unknown; children?: readonly N[] };

/** Nothing set: no value, or an empty list or object. `figma.mixed` is a symbol, so it is something. */
const none = (v: unknown): boolean => !v || (typeof v === 'object' && !Object.keys(v).length);
const TURNED = 0.001;

const setOn = (n: N, root: boolean): boolean => {
  const off = (want: Record<string, unknown>): boolean => Object.entries(want).some(([k, d]) => n[k] !== undefined && n[k] !== d && !(k === 'blendMode' && n[k] === 'NORMAL'));
  const brush = n.complexStrokeProperties as { type?: string } | undefined, bound = n.boundVariables as Record<string, unknown> | undefined;
  // Rotated, flipped or skewed: a flip reads as no rotation. Else the angle, on a host with no transform to read.
  const t = n.relativeTransform as number[][] | undefined;
  const turned = t ? [t[0][0] - 1, t[0][1], t[1][0], t[1][1] - 1].some((x) => Math.abs(x) > TURNED) : Math.abs(Number(n.rotation ?? 0)) > TURNED;
  return turned || BLANK.some((k) => !none(n[k])) || off(DEFAULT) || (n.type === 'TEXT' && !n.textStyleId && off(UNSTYLED))
    || (!!brush && brush.type !== 'BASIC') || !!bound?.visible || !!bound?.characters
    // The variant's own links are in its record.
    || (!root && n.type !== 'INSTANCE' && !none(n.reactions));
};
/** Whether anything below was set by hand on `node` or a layer of it. Reads only, and awaits nothing. */
export const setByHand = (node: unknown, root = true): boolean => {
  const n = node as N;
  try { return setOn(n, root) || (n.type !== 'INSTANCE' && (n.children ?? []).some((c) => setByHand(c, false))); } catch { return true; }
};
