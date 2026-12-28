/**
 * A COMPONENT THE OVERVIEW PLACED, READ AGAINST ITS COMPONENT (#4488, review of #6813). What a person changed on it, or on a
 * layer inside it, is theirs; what its component brings isn't, so a rebuilt component is no edit. Each layer is read beside
 * the component's own layer and only what differs is kept.
 *
 * WHAT FIGMA LISTS AS CHANGED (`overrides`) is read too, whatever the field, so a change to one no print knows of is still a
 * person's. Its value is the placed layer's own, which a rebuild doesn't reach. A field Figma moves by itself (a size, a
 * place) is left to the readers below, and a host that lists nothing can't be read.
 *
 * A SIZE is read only on an axis the layer holds itself (FIXED): a hugged or filled one is measured from what is there.
 * A VARIANT and a PROPERTY are read where they differ from the set's default, so a new axis or property at its default is
 * nothing. Where the component can't be read, or its layers don't line up, nothing can be told: `known` is false, and what
 * holds it is kept.
 */
import type { SgNode } from './style-guide';

/** What a person can add that no print of a table reads (`carriesNotes`). */
const NOTES = ['annotations', 'reactions', 'exportSettings', 'devStatus', 'locked', 'hyperlink', 'dashPattern', 'isMask', 'rotation', 'textDecoration'] as const;
/** What is compared as it stands. Paints, type and sizes are read by the caller's own readers (`how`). */
const PLAIN = ['visible', 'characters', 'explicitVariableModes', 'boundVariables', 'layoutSizingHorizontal', 'layoutSizingVertical', 'layoutPositioning', 'constraints', 'textAutoResize', 'layoutWrap', 'counterAxisSpacing', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight'] as const;

/** Listed as changed when layout alone moved it, held elsewhere, or a note, read as one. */
const NOT_A_CHANGE: ReadonlySet<string> = new Set(['x', 'y', 'width', 'height', 'relativeTransform', 'absoluteTransform', 'parent', 'pluginData', 'sharedPluginData', 'expanded', 'componentProperties', 'annotations', 'reactions', 'hyperlink']);
/** Read through what it is bound to (`how.look`), since a theme moves the value alone: listed, it is named and no more. */
const BOUND: ReadonlySet<string> = new Set(['fills', 'strokes', 'fontName', 'fontSize', 'fontWeight', 'textStyleId', 'fillStyleId', 'strokeStyleId', 'effects', 'effectStyleId']);
/** A text's runs as a person sets them. A styled run's letter spacing and line height are its style's. */
const runs = (n: SgNode): unknown => {
  let segs: unknown;
  try { segs = (n as { getStyledTextSegments?(f: readonly string[]): unknown }).getStyledTextSegments?.(['textCase', 'textDecoration', 'textStyleId', 'letterSpacing', 'lineHeight', 'listOptions', 'indentation']); } catch { return undefined; }
  return Array.isArray(segs) ? segs.map((s: Record<string, unknown>) => { const { characters: _, letterSpacing, lineHeight, ...rest } = s; return s.textStyleId ? rest : { ...rest, letterSpacing, lineHeight }; }) : undefined;
};

export interface PlacedReading { readonly edits: readonly string[]; readonly noted: boolean; readonly known: boolean }
export interface PlacedReaders {
  /** One layer's look: its paints, its bound type and the fields a print reads, as one string each. */
  look(n: SgNode): readonly string[];
  stable(v: unknown): string;
  /** Whether a layer holds its own size on an axis. */
  fixed(n: SgNode, axis: 'w' | 'h'): boolean;
}

type Defs = Record<string, { type?: string; defaultValue?: unknown }>;
const field = (n: SgNode, k: string): unknown => { try { return (n as Record<string, unknown>)[k]; } catch { return undefined; } };
const bare = (k: string): string => k.split('#')[0];
const axes = (name: string): Map<string, string> => new Map(name.split(', ').map((p) => p.split('=') as [string, string]).filter((p) => p.length === 2));

export const readPlaced = async (inst: SgNode, how: PlacedReaders): Promise<PlacedReading> => {
  const main = await (inst.getMainComponentAsync?.() as Promise<SgNode | null> | undefined)?.catch(() => null);
  if (!main) return { edits: [], noted: true, known: false };
  const parent = field(main, 'parent') as SgNode | null | undefined, set = parent?.type === 'COMPONENT_SET' ? parent : null;
  const edits: string[] = [`of=${String((set ?? main).name)}`, `name=${String(inst.name)}`];
  if (set) {
    const usual = (field(set, 'defaultVariant') as SgNode | undefined) ?? (set.children as SgNode[])[0];
    const was = axes(String(usual?.name ?? ''));
    for (const [k, v] of axes(String(main.name))) if (was.has(k) && was.get(k) !== v) edits.push(`variant ${k}=${v}`);
  }
  const defs = (field(set ?? main, 'componentPropertyDefinitions') ?? {}) as Defs;
  const defaults = new Map(Object.entries(defs).map(([k, d]) => [bare(k), d.defaultValue]));
  for (const [k, p] of Object.entries((inst.componentProperties ?? {}) as Record<string, { type?: string; value?: unknown }>))
    if (p.type !== 'VARIANT' && how.stable(p.value) !== how.stable(defaults.get(bare(k)))) edits.push(`property ${bare(k)}=${how.stable(p.value)}`);
  const list = (inst as { overrides?: unknown }).overrides as readonly { id: string; overriddenFields: readonly string[] }[] | undefined;
  const listed = new Map(Array.isArray(list) ? list.map((o) => [String(o.id), o.overriddenFields]) : []);
  let noted = false, known = Array.isArray(list);
  const walk = (a: SgNode, b: SgNode, at: string, root: boolean): void => {
    const differs = (k: string, x: string, y: string): void => { if (x !== y) edits.push(`${at} ${k}=${x}`); };
    // The instance takes the set's name and its component the variant's: the instance's own name is read above.
    if (!root) differs('name', String(a.name), String(b.name));
    for (const k of PLAIN) differs(k, how.stable(field(a, k)), how.stable(field(b, k)));
    const [mine, its] = [how.look(a), how.look(b)];
    mine.forEach((x, i) => differs(`look${i}`, x, its[i] ?? ''));
    for (const axis of ['w', 'h'] as const) if (how.fixed(a, axis)) differs(axis, String(Math.round(Number(field(a, axis === 'w' ? 'width' : 'height') ?? 0))), String(Math.round(Number(field(b, axis === 'w' ? 'width' : 'height') ?? 0))));
    for (const k of [...(listed.get(String(a.id)) ?? [])].sort()) if (!NOT_A_CHANGE.has(k)) edits.push(`${at} ~${k}=${BOUND.has(k) ? '' : how.stable(k === 'styledTextSegments' ? runs(a) : field(a, k))}`);
    if (NOTES.some((k) => how.stable(field(a, k)) !== how.stable(field(b, k)))) noted = true;
    const [x, y] = [(a.children ?? []) as SgNode[], (b.children ?? []) as SgNode[]];
    if (x.length !== y.length) { known = false; return; }
    x.forEach((k, i) => walk(k, y[i], `${at}.${i}`, false));
  };
  walk(inst, main, '', true);
  return { edits, noted: noted || !known, known };
};
