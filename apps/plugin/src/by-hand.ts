/**
 * WHAT A PERSON SET ON A LAYER THAT NO AS-BUILT RECORD HOLDS (#5709), for the deletes: the icons' (`icon-retire.ts`), the
 * sizes' (`size-removal.ts`) and the variants an update merges away (#5896: against the one that stays, `setByHandOver`). An update may stay silent about these; a delete takes them with the layer.
 *
 * NO NEW RECORD. Prism3 leaves each field read here (`BLANK`, `DEFAULT`, `UNSTYLED`) at Figma's own default on everything it builds (`claimDefaults` in
 * `write-components.ts` writes blend mode, rotation and truncation; the rest it never touches), so any other value is a
 * person's. That covers a file built before this too, where a new record would have had nothing to say.
 *
 * A field that throws when read counts as set: a host that won't say is no proof that nobody did. One that reads
 * `undefined` is one the layer's type doesn't have. An instance is read, and its insides, its main's, are not.
 */
import { layerPart } from '@prism3/engine/components';
import { BLANK, DEFAULT, UNHELD, UNREAD, UNSTYLED, overStyle } from './member-baseline';

type N = Record<string, unknown> & { type?: unknown; children?: readonly N[] };

/** Nothing set: no value, or an empty list or object. `figma.mixed` is a symbol, so it is something. */
const none = (v: unknown): boolean => !v || (typeof v === 'object' && !Object.keys(v).length);
const TURNED = 0.001;
const DEFAULTS: Record<string, unknown> = { ...DEFAULT, ...UNSTYLED };

/** The fields read on a layer beside those three lists. `turn`: rotated, flipped or skewed (a flip reads as no rotation), or the
 *  angle on a host with no transform to read. */
const MORE: Record<string, (n: N, root: boolean) => unknown> = {
  turn: (n) => { const t = n.relativeTransform as number[][] | undefined, off = t ? [t[0][0] - 1, t[0][1], t[1][0], t[1][1] - 1] : [Number(n.rotation ?? 0)]; return off.some((x) => Math.abs(x) > TURNED) && off; },
  // #6823: a uniform width profile is a stroke of one width, which is no profile at all.
  variableWidthStrokeProperties: (n) => { const w = n.variableWidthStrokeProperties as { widthProfile?: string } | null | undefined; return !!w && w.widthProfile !== 'UNIFORM' && w; },
  brush: (n) => { const b = n.complexStrokeProperties as { type?: string } | undefined; return !!b && b.type !== 'BASIC' && b; },
  bound: (n) => { const b = n.boundVariables as Record<string, unknown> | undefined; return (b?.visible || b?.characters) && [b.visible, b.characters]; },
  // The variant's own links are in its record.
  reactions: (n, root) => !root && n.type !== 'INSTANCE' && n.reactions,
};
const FIELDS = [...new Set([...BLANK, ...Object.keys(DEFAULTS), ...Object.keys(MORE)])];
/** What one field of a layer holds beyond Figma's default, or '' for nothing. A field the host won't say is something. */
const heldAt = (n: N, k: string, root: boolean): string => {
  try {
    if (k in UNSTYLED && (n.type !== 'TEXT' || n.textStyleId)) return '';
    const v = k in MORE ? MORE[k](n, root) : n[k];
    if (k in DEFAULTS ? v === undefined || v === DEFAULTS[k] || (k === 'blendMode' && v === 'NORMAL') : none(v)) return '';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  } catch { return UNREAD; }
};
/** The live layer at a record's path (`nodesByPath`'s names), or null. Figma refuses to read a layer deleted since, which is null too. */
export const layerAt = (live: unknown, path: string): { id?: string } | null => {
  try {
    let n = live as { id?: string; children?: readonly unknown[] } | undefined;
    if (path !== '.') for (const seg of path.split('/')) {
      const seen = new Map<string, number>();
      n = (n?.children as { id?: string; name?: string; type?: string; children?: readonly unknown[] }[] | undefined)?.find((c) => {
        const at = layerPart(c).replace(/^↳ /, ''), k = (seen.get(at) ?? 0) + 1;
        seen.set(at, k);
        return (k === 1 ? at : `${at}#${k}`) === seg;
      });
      if (!n) return null;
    }
    return n ?? null;
  } catch { return null; }
};
/** #7100: WHAT A PERSON PUTS ON A LAYER THAT GOES WHEN THE LAYER DOES: a note, an export setting, a dev status. Each one set, with what it holds.
 *  A layer that stays keeps them, so only one an update takes away is asked. One Figma won't read is not counted here: it won't on
 *  any variant, and each would read as edited. Nor is what an instance only shows because its component has it: its own list says which note or
 *  export setting is its own, and Figma takes a dev status on nothing nested, so one read on an instance is its component's. */
export const marksOn = (node: unknown): (readonly [mark: 'annotations' | 'exportSettings' | 'devStatus' | 'blendMode' | 'rotation', holds: string])[] => {
  const n = node as N;
  let own: unknown;
  try { const l = n.type === 'INSTANCE' ? n.overrides : undefined; if (Array.isArray(l)) own = (l as { id?: unknown; overriddenFields?: unknown }[]).find((o) => o?.id === n.id)?.overriddenFields ?? []; } catch { /* not listed: what it holds is taken as its own */ }
  // #7099: and an instance's blend mode and rotation, which no record holds since no update writes them there. On any other layer one does.
  const turned = (): number => { try { return n.type === 'INSTANCE' ? Math.round(Number(n.rotation ?? 0) * 1000) / 1000 : 0; } catch { return 0; } }, turn = turned();
  const marks = (['annotations', 'exportSettings', 'devStatus', ...(n.type === 'INSTANCE' ? ['blendMode' as const] : [])] as const).flatMap((k) => {
    const v = heldAt(n, k, false);
    return v && v !== UNREAD && (k === 'devStatus' ? n.type !== 'INSTANCE' : !Array.isArray(own) || own.includes(k)) ? [[k, v] as const] : [];
  });
  // A rotation is the instance's own: its component's turns nothing that is placed.
  return Math.abs(turn) > TURNED ? [...marks, ['rotation', String(turn)] as const] : marks;
};
/** Whether anything here was set by hand on `node` or a layer of it. Reads only, and awaits nothing. */
export const setByHand = (node: unknown, root = true): boolean => {
  const n = node as N;
  try { return FIELDS.some((k) => heldAt(n, k, root)) || (n.type !== 'INSTANCE' && (n.children ?? []).some((c) => setByHand(c, false))); } catch { return true; }
};

/** #6823: what `setByHand` answered yes to, as `layer: field`, for the run log. */
export const heldByHand = (node: unknown): string[] => {
  try { return [...layersOf(node as N)].flatMap(([path, n]) => FIELDS.filter((k) => heldAt(n, k, !path)).map((k) => `${path.slice(1) || 'the component'}: ${k}`)); } catch { return ['its layers can\'t be read']; }
};

/** #5896: a paint's opacity where a variable gives its color. The record leaves it out, since Figma reads it off the variable:
 *  with the same variables in the same order in both, it is the same in both. */
const tints = (n: N): { of: string; at: string } => {
  const l = (['fills', 'strokes'] as const).flatMap((k) => (Array.isArray(n[k]) ? (n[k] as { opacity?: number; boundVariables?: { color?: { id?: string } } }[]).map((p) => [k, p.boundVariables?.color?.id ?? '', p.opacity ?? 1] as const) : [])).filter((p) => p[1]);
  return { of: JSON.stringify(l.map((p) => p.slice(0, 2))), at: JSON.stringify(l.map((p) => Math.round(p[2] * 1000))) };
};
/** #5896: is a layer out of the flow where its twin is, and a side nobody lets hug or fill as long? Each is measured from what it
 *  is pinned to. Up to a pixel is Figma's where it centers or scales a layer in a box of another size. `sized`: the two
 *  variants are two sizes, so a length may differ by the plan, and only the place is compared. */
const placedAs = (a: N, b: N, root: boolean, sized: boolean): boolean => (['x', 'y'] as const).every((k) => {
  const across = k === 'x', side = across ? 'width' : 'height', num = (n: unknown, f: string): number => Number((n as N | undefined)?.[f]);
  const loose = (n: N): boolean => !root && (n.layoutPositioning === 'ABSOLUTE' || !(n.parent as N | undefined)?.layoutMode || (n.parent as N).layoutMode === 'NONE');
  const fixed = (n: N): boolean => n[across ? 'layoutSizingHorizontal' : 'layoutSizingVertical'] === 'FIXED' && !(n.boundVariables as N | undefined)?.[side];
  const near = (x: number, y: number, by = 0.02): boolean => !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x - y) <= by;
  if (!sized && fixed(a) && fixed(b) && !near(num(a, side), num(b, side))) return false;
  if (!loose(a) || !loose(b)) return true;
  const pin = String((b.constraints as Record<string, unknown> | undefined)?.[across ? 'horizontal' : 'vertical'] ?? 'MIN');
  const [at, bt, al, bl, ab, bb] = [num(a, k), num(b, k), num(a, side), num(b, side), num(a.parent, side), num(b.parent, side)];
  const by = (ab === bb && al === bl) || !/^(CENTER|SCALE)$/.test(pin) ? 0.02 : 1.02;
  if (pin === 'MAX') return near(ab - al - at, bb - bl - bt, by);
  if (pin === 'CENTER') return near(at + al / 2 - ab / 2, bt + bl / 2 - bb / 2, by);
  if (pin === 'SCALE') return near(at, bt * ab / bb, by) && near(al, bl * ab / bb, by);
  return near(at, bt, by) && (pin !== 'STRETCH' || near(ab - al - at, bb - bl - bt, by));
});
const layersOf = (n: N, path = '', out = new Map<string, N>()): Map<string, N> => {
  out.set(path, n);
  if (n.type !== 'INSTANCE') for (const c of n.children ?? []) { let at = `${path}/${String(c.name)}`; while (out.has(at)) at += '#'; layersOf(c, at, out); }
  return out;
};
/** One field of a layer: `style` as `overStyle` reads a text, one of `UNHELD` as it is, and the rest as above. */
const held = (n: N, k: string, root: boolean): string => {
  if (k === 'style') return n.type === 'TEXT' ? overStyle(n) : '';
  if (!k.startsWith('=')) return heldAt(n, k, root);
  try { const v = n[k.slice(1)]; return v === undefined ? '' : typeof v === 'symbol' ? 'mixed' : JSON.stringify(v); } catch { return UNREAD; }
};
const ASKED = [...FIELDS, 'style', ...UNHELD.map((k) => `=${k}`)];

/**
 * #5896: WHAT `node` HOLDS THAT THE VARIANT IT WOULD MERGE INTO DOESN'T, as `layer: field`. Merging loses nothing where that
 * one's own layer holds the same, so a value Figma itself gives every layer, or a field it won't say on any, is no edit. A layer
 * only this one has (Link's bar) is compared with all of that one's layers: what each of them holds is Figma's.
 */
export const setByHandOver = (node: unknown, into: unknown, sized = false): string[] => {
  try {
    const theirs = layersOf(into as N), all = [...theirs];
    return [...layersOf(node as N)].flatMap(([path, n]) => {
      const twin = theirs.get(path), root = !path, like = all.filter(([, x]) => x.type === n.type);
      const odd = ASKED.filter((k) => {
        const v = held(n, k, root);
        if (twin) return held(twin, k, root) !== v && (!!v || k.startsWith('='));
        return !!v && (k.startsWith('=') ? like.length > 0 && !like.some(([p, x]) => held(x, k, !p) === v) : !all.every(([p, x]) => held(x, k, !p) === v));
      }).map((k) => k.replace('=', ''));
      if (twin) {
        const a = tints(n), b = tints(twin);
        if (a.of === b.of && a.at !== b.at) odd.push('the opacity of a color bound to a variable');
        if (!placedAs(n, twin, root, sized)) odd.push('its place or size');
      }
      return odd.map((k) => `${path.slice(1) || 'the variant'}: ${k}`);
    });
  } catch { return ['the variant: a layer that can\'t be read']; }
};
/** #5896: the fields the host won't say on `node` or a layer of it. */
export const unsaidOn = (node: unknown): string[] => {
  try { return [...new Set([...layersOf(node as N)].flatMap(([path, n]) => ASKED.filter((k) => held(n, k, !path) === UNREAD)).map((k) => k.replace('=', '')))]; } catch { return ['its layers']; }
};
