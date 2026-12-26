/**
 * WHAT A PERSON SET ON A LAYER THAT NO AS-BUILT RECORD HOLDS (#5709), for the deletes: the icons' (`icon-retire.ts`), the
 * sizes' (`size-removal.ts`) and the variants an update merges away (#5896). An update may stay silent about these; a delete takes them with the layer.
 *
 * NO NEW RECORD. Prism3 leaves each field below at Figma's own default on everything it builds (`claimDefaults` in
 * `write-components.ts` writes blend mode, rotation and truncation; the rest it never touches), so any other value is a
 * person's. That covers a file built before this too, where a new record would have had nothing to say.
 *
 * A field that throws when read counts as set: a host that won't say is no proof that nobody did. One that reads
 * `undefined` is one the layer's type doesn't have. An instance is read, and its insides, its main's, are not.
 */
type N = Record<string, unknown> & { type?: unknown; children?: readonly N[] };

/** Nothing set: no value, or an empty list or object. `figma.mixed` is a symbol, so it is something. */
const none = (v: unknown): boolean => !v || (typeof v === 'object' && !Object.keys(v).length);
const BLANK = ['annotations', 'devStatus', 'exportSettings', 'locked', 'isMask', 'layoutGrids', 'explicitVariableModes', 'cornerSmoothing', 'dashPattern',
  'fillStyleId', 'strokeStyleId', 'variableWidthStrokeProperties', 'itemReverseZIndex', 'animations', 'animationStyles', 'hyperlink', 'openTypeFeatures'];
const DEFAULT: Record<string, string> = { blendMode: 'PASS_THROUGH', strokeCap: 'NONE', strokeJoin: 'MITER', counterAxisAlignContent: 'AUTO', textTruncation: 'DISABLED', leadingTrim: 'NONE' };
/** On a text with no text style, whose style would hold these. Over a style, `overStyle` reads them. */
const UNSTYLED: Record<string, unknown> = { textCase: 'ORIGINAL', textDecoration: 'NONE', paragraphSpacing: 0, listSpacing: 0 };
/** Every field above, for a look that must see one set while it waits (`faceOf`). */
export const HAND_FIELDS: readonly string[] = [...BLANK, ...Object.keys(DEFAULT), ...Object.keys(UNSTYLED)];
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
