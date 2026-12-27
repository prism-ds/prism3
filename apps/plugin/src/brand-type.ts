/**
 * THE BRAND'S TYPE ON THE COVER PAGE (#6684) — which text style a text on the cover or in "About this library" takes, and
 * what it takes in a file without one.
 *
 * THE ORDER, best first (owner decision, 2026-12-26):
 *   1. a text style of the text's group (display, title or body) at the size nearest the one asked for, at the heaviest
 *      or the regular weight that size has;
 *   2. the group's font by its variables, in the weight the brand has;
 *   3. Inter, which the caller draws.
 * A brand can turn sizes off and names its own weights, so neither is assumed. The cover asked for `display/strong` until
 * #6684: the default brand's one display weight is `max`, so no variable was found and the name stayed in Inter, unsaid.
 *
 * A LAYER IS DRAWN IN THE STYLE'S OWN VALUES FIRST (`wear`), then given the style (`attach`): Figma takes a style only with
 * a wait, and a draw that waits can be cut short (#5815).
 */
import { resolveWeightIntent } from '@prism3/engine/components';
import { fontKey, type FNode } from './file-components';

export type Face = { family: string; style: string };
export type TypeStyle = { id: string; name: string; fontName?: Face; fontSize?: number; lineHeight?: unknown; letterSpacing?: unknown; textCase?: unknown };
export type TypeVariable = { id: string; name: string; resolveForConsumer?(node: unknown): { value: unknown } };
/** The file's text styles and variables, read once a draw. */
export interface BrandType { readonly styles: readonly TypeStyle[]; readonly vars: readonly TypeVariable[] }
export interface TypeApi {
  variables?: { getLocalVariablesAsync(): Promise<readonly TypeVariable[]> };
  getLocalTextStylesAsync?(): Promise<readonly unknown[]>;
}
type TypeNode = FNode & { readonly id?: unknown; textCase?: unknown; readonly textStyleId?: unknown; setBoundVariable?(field: string, variable: unknown): void; setTextStyleIdAsync?(id: string): Promise<void> };
type Weight = 'bold' | 'regular';
/** What a text asks for: a group, the size it wants and the weight. */
export interface Want { readonly group: 'display' | 'title' | 'body'; readonly px: number; readonly weight: Weight }
/** One way to set a text: its values, then the style to give it or the variables to bind. */
export interface Look { font: Face; size: number; lineHeight?: unknown; letterSpacing?: unknown; textCase?: unknown; style?: string; bind?: readonly [family: TypeVariable, style: TypeVariable] }

const inGroup = <S extends TypeStyle>(styles: readonly S[], group: string): { s: S; tier: string; role: string }[] =>
  styles.flatMap((s) => { const seg = s.name.split('/'), i = seg.length - 3; return i >= 0 && seg[i] === group ? [{ s, tier: seg[i + 1], role: seg[i + 2] }] : []; });
const roleOf = (weight: Weight, roles: readonly string[]): string | undefined => {
  try { return resolveWeightIntent(weight, roles as Parameters<typeof resolveWeightIntent>[1]); } catch { return undefined; }
};

/** The file's text style in `group`: the tier asked for or the size nearest the px (the larger of two as near), at the heaviest (or the regular) weight
 *  that size has (`resolveWeightIntent`, the rule a panel's heading takes, #5205). */
export const styleFor = <S extends TypeStyle>(styles: readonly S[], group: string, size: string | number, weight: Weight): S | undefined => {
  const at = inGroup(styles, group);
  const off = (x: (typeof at)[number]): number => Math.abs(Number(x.s.fontSize ?? 0) - Number(size));
  const tier = typeof size === 'string' ? size : [...at].sort((a, b) => off(a) - off(b) || Number(b.s.fontSize ?? 0) - Number(a.s.fontSize ?? 0))[0]?.tier;
  const here = at.filter((x) => x.tier === tier), role = roleOf(weight, here.map((x) => x.role));
  return (here.find((x) => x.role === role) ?? here[0])?.s;
};

/** The variable a tail names, as `furniture-templates.ts` finds the backdrop's. */
export const byTail = <V extends { name: string }>(all: readonly V[], tail: string): V | null => all.find((v) => v.name === tail || v.name.endsWith(`/${tail}`)) ?? null;

/** What the file holds of the brand's type. A read Figma refuses reads as none. */
export const brandType = async (api: TypeApi): Promise<BrandType> => {
  const none = (): [] => [];
  return { vars: (await api.variables?.getLocalVariablesAsync().catch(none)) ?? [], styles: ((await api.getLocalTextStylesAsync?.().catch(none)) ?? []) as readonly TypeStyle[] };
};

/** The ways the brand gives to set a text, best first: the nearest style, its group's smaller sizes (for a name too long for
 *  the first), then the group's font by its variables, resolved on `at`. Empty where the file has none of them. */
export const looksFor = ({ styles, vars }: BrandType, at: unknown, want: Want): Look[] => {
  const { group, px, weight } = want, near = styleFor(styles, group, px, weight)?.fontSize ?? 0;
  const sizes = [...new Set(inGroup(styles, group).map((x) => Number(x.s.fontSize ?? 0)))].filter((n) => n <= near).sort((a, b) => b - a);
  const looks = sizes.map((n) => styleFor(styles, group, n, weight)!).filter((s) => s.fontName)
    .map((s): Look => ({ font: { family: s.fontName!.family, style: s.fontName!.style }, size: Number(s.fontSize), lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, textCase: s.textCase, style: s.id }));
  const cuts = `core/font/style/${group}/`;
  const role = roleOf(weight, vars.flatMap((v) => { const i = `/${v.name}`.indexOf(`/${cuts}`); return i < 0 ? [] : [v.name.slice(i + cuts.length)]; }));
  const fam = byTail(vars, `core/font/family/${group}`), cut = role ? byTail(vars, cuts + role) : null;
  // Figma refuses to resolve one with no layer to read it on, as on an empty page.
  const valueOf = (v: TypeVariable | null): unknown => { try { return v?.resolveForConsumer?.(at)?.value; } catch { return undefined; } };
  const family = valueOf(fam), style = valueOf(cut);
  if (fam && cut && typeof family === 'string' && typeof style === 'string') looks.push({ font: { family, style }, size: px, bind: [fam, cut] });
  return looks;
};

/** Load each look's face into `loaded`. One that isn't installed is left out. */
export const loadLooks = async (api: { loadFontAsync?(font: Face): Promise<unknown> }, faces: readonly Face[], loaded: Set<string> = new Set()): Promise<Set<string>> => {
  for (const f of faces) if (api.loadFontAsync && !loaded.has(fontKey(f))) try { await api.loadFontAsync(f); loaded.add(fontKey(f)); } catch { /* the caller names it */ }
  return loaded;
};

/** Set a text in a look's values, its face loaded, and bind the variables of one that has them. Never waits. */
export const wear = (t: TypeNode, look: Look): void => {
  t.fontName = { ...look.font };
  t.fontSize = look.size;
  for (const k of ['lineHeight', 'letterSpacing', 'textCase'] as const) if (look[k] !== undefined) t[k] = look[k];
  if (look.bind) try { t.setBoundVariable?.('fontFamily', look.bind[0]); t.setBoundVariable?.('fontStyle', look.bind[1]); } catch { /* the face stays, unbound */ }
};

/** Text styles by layer id, for a print that reads each layer as already in its style. */
export type Styles = ReadonlyMap<unknown, string>;
export const layerKey = (n: { readonly id?: unknown }): unknown => n.id ?? n;
export const stylesOf = (worn: ReadonlyMap<TypeNode, Look>): Styles => new Map([...worn].flatMap(([t, l]) => (l.style ? [[layerKey(t), l.style] as const] : [])));

/**
 * GIVE EACH TEXT THE STYLE IT WAS DRAWN IN, a wait each. A text somebody set differently meanwhile is theirs and is passed
 * over. Returns the ones Figma refused, still as drawn: the next run tries them again.
 */
export const attach = async (worn: ReadonlyMap<TypeNode, Look>): Promise<Styles> => {
  const type = (t: TypeNode): string => { try { return JSON.stringify([t.fontName, t.fontSize, t.lineHeight, t.letterSpacing, t.textCase, t.textStyleId || '']); } catch { return ''; } };
  const drawn = new Map([...worn.keys()].map((t) => [t, type(t)])), refused = new Map<unknown, string>();
  for (const [t, look] of worn) if (look.style && type(t) === drawn.get(t)) {
    try { await t.setTextStyleIdAsync?.(look.style); } catch { if (type(t) === drawn.get(t)) refused.set(layerKey(t), look.style); }
  }
  return refused;
};
