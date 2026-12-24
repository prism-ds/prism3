/**
 * Prism3 engine — A SAVED BRAND WHOSE NAMES GIVE TWO TOKENS ONE CSS NAME (Q6102.1, owner decision A, 2026-12-24, on #6102).
 *
 * `buildTree` refuses such a brand (`refuseSharedNames`, `tree.ts`): an interactive palette `primary-subtle`, a curve
 * `role-enter`, or two colors `a-b` and `a--b`. One saved before that opens with the clashing name changed, everything in
 * the brand that used it following, and `stored-brand.ts` reports the change so Studio can say so. New input is refused.
 *
 * THE ENGINE SAYS WHICH TWO TOKENS CLASH; this only finds the brand's own name in one of their paths. So a clash that
 * depends on another setting is read the same way, and there is no second list of built-in names here.
 *
 * THE NAME: the old one as the stylesheet spells it, with `-2`, or the first number after it that nothing in its group uses.
 * Of two names the brand set, the one with the odd hyphen moves, else the later. It reads the brand and nothing else, so it
 * is the same every time.
 *
 * WHAT FOLLOWS A NAME. A color: every `palette`, every `<color>.<step>`, the palette levers, `roleColors` and
 * `modePalettes`, and an interactive palette that takes its name from it. An interactive palette: the anchors, overrides,
 * hover sets and glass roles keyed by it. A curve: the easing roles, a mode's easings and every `easing.<curve>`. A gradient
 * is referred to by nothing. Studio's own renames read `apps/studio/src/state/name-refs.ts`.
 */
import { brandTheme, type BrandInput } from './theme';
import { cssNameOf } from './css-name';
import { buildTree, SHARED_NAME } from './tree';

export type NameKind = 'color' | 'column' | 'gradient' | 'curve';
export type NameRename = { readonly what: NameKind; readonly from: string; readonly to: string };

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const objs = (v: unknown): Loose[] => (Array.isArray(v) ? v.filter(isObj) : []);
const css = (n: string): string => cssNameOf([n]);

const columnName = (e: Loose): string => String(e.name ?? e.palette);
const motionOf = (b: Loose): Loose => (isObj(b.motionPersonality) ? b.motionPersonality : {});
/** The names the brand set, by group, in the order it holds them. */
const namesOf = (b: Loose, what: NameKind): string[] => what === 'color' ? objs(b.brandColors).map((c) => String(c.name))
  : what === 'column' ? objs(b.interactivePalettes).map(columnName)
  : what === 'gradient' ? objs(b.gradients).map((g) => String(g.name))
  : Object.keys(isObj(motionOf(b).curves) ? motionOf(b).curves as Loose : {});

/** Whether any name could clash. The plugin's main thread reads the brand often, so a brand with none is not built to be asked. */
const mayClash = (b: Loose): boolean => (['color', 'column', 'gradient', 'curve'] as const).some((what) => namesOf(b, what).some((n) =>
  css(n) !== n || (what === 'column' && /^(primary|neutral|destructive)-/.test(n)) || (what === 'curve' && n.startsWith('role-'))));

/** `o` with its keys passed through `to`, in the same order. */
const rekey = (o: Loose, to: (k: string) => string): Loose => Object.fromEntries(Object.entries(o).map(([k, v]) => [to(k), v]));
/** Every value in `v` replaced by `to(value, key)`, in place. */
const each = (v: unknown, to: (x: unknown, key: string) => unknown): void => {
  if (!v || typeof v !== 'object') return;
  for (const [k, x] of Object.entries(v)) { (v as Loose)[k] = to(x, k); each((v as Loose)[k], to); }
};
/** `f` over each mode's entry of a field keyed by mode. */
const byMode = (field: unknown, f: (entry: Loose, mode: string, all: Loose) => void): void => {
  if (isObj(field)) for (const [m, e] of Object.entries(field)) if (isObj(e)) f(e, m, field);
};

const renameColumn = (b: Loose, from: string, to: string): void => {
  const key = (k: string): string => (k === from ? to : k);
  const role = (k: string): string => k.replace(/^((?:inverse\.)?interactive\.)([^.]+)(?=\.)/, (_, lead: string, col: string) => lead + key(col));
  byMode(b.modeAnchors, (e, m, all) => { all[m] = rekey(e, key); });
  byMode(b.overrides, (e, m, all) => { all[m] = rekey(e, role); });
  byMode(b.outlineHoverFill, (e) => { if (isObj(e.sets)) e.sets = rekey(e.sets, key); });
  byMode(b.glassRoles, (g) => { if (typeof g.role === 'string') g.role = role(g.role); });
};
const renameColor = (b: Loose, from: string, to: string): void => {
  const is = (v: unknown): unknown => (v === from ? to : v);
  // An unnamed interactive palette is named after its color, unless another one carries that name itself.
  const cols = objs(b.interactivePalettes);
  if (cols.some((e) => e.name === undefined && e.palette === from) && !cols.some((e) => e.name === from)) renameColumn(b, from, to);
  for (const c of objs(b.brandColors)) c.name = is(c.name);
  for (const k of ['actionPalette', 'linkPalette', 'accentPalette']) if (k in b) b[k] = is(b[k]);
  if (isObj(b.roleColors)) for (const [k, v] of Object.entries(b.roleColors)) b.roleColors[k] = is(v);
  byMode(b.modePalettes, (e, m, all) => { all[m] = Object.fromEntries(Object.entries(e).map(([k, v]) => [is(k), is(v)])); });
  each(b, (v, k) => (k === 'palette' ? is(v) : v));
  each(b, (v) => (typeof v === 'string' && v.startsWith(`${from}.`) && /^\d+$/.test(v.slice(from.length + 1)) ? to + v.slice(from.length) : v));
};
const renameCurve = (b: Loose, from: string, to: string): void => {
  const m = motionOf(b), is = (v: unknown): unknown => (v === from ? to : v);
  m.curves = rekey(m.curves as Loose, (k) => (k === from ? to : k));
  if (isObj(m.easingRoles)) for (const [k, v] of Object.entries(m.easingRoles)) m.easingRoles[k] = is(v);
  byMode(b.modeLevers, (e) => { if (isObj(e.easings)) for (const [k, v] of Object.entries(e.easings)) e.easings[k] = is(v); });
  each(m, (v) => (v === `easing.${from}` ? `easing.${to}` : v));
};
const RENAME: Readonly<Record<NameKind, (b: Loose, from: string, to: string) => void>> = {
  color: renameColor,
  // The palette keeps its name: only what the interactive palette is called moves.
  column: (b, from, to) => { renameColumn(b, from, to); for (const e of objs(b.interactivePalettes)) if (columnName(e) === from) e.name = to; },
  gradient: (b, from, to) => { for (const g of objs(b.gradients)) if (g.name === from) g.name = to; },
  curve: renameCurve,
};

/** The brand's own name in a token path, as `[group, name]`, or null when the token is Prism3's. */
const ownName = (b: Loose, path: string): [NameKind, string] | null => {
  const m = /\.core\.palette\.([^.]+)\./.exec(path), c = /\.interactive\.([^.]+)\./.exec(path), g = /^[^.]+\.gradient\.([^.]+)/.exec(path), e = /\.motion\.easing\.([^.]+)$/.exec(path);
  const hit: [NameKind, string | undefined] = c ? ['column', c[1]] : m ? ['color', m[1]] : g ? ['gradient', g[1]] : ['curve', e?.[1]];
  return hit[1] !== undefined && namesOf(b, hit[0]).includes(hit[1]) ? [hit[0], hit[1]] : null;
};

/** Renames each clashing name in `b`, which it changes, and returns what it renamed, in order. */
export const renameClashingNames = (b: Loose): NameRename[] => {
  const out: NameRename[] = [];
  // Each refusal names one clash, so this asks the engine again after each rename.
  for (let i = 0; i < 32 && mayClash(b); i++) {
    let hit: RegExpExecArray | null = null;
    try { buildTree(brandTheme(b as unknown as BrandInput)); break; } catch (e) { hit = SHARED_NAME.exec((e as Error).message); }
    const own = hit ? [ownName(b, hit[1]!), ownName(b, hit[2]!)].filter((x): x is [NameKind, string] => x !== null) : [];
    const pick = own.find(([, n]) => css(n) !== n) ?? own[own.length - 1];
    if (!pick) break;
    const [what, from] = pick, used = new Set(namesOf(b, what).map(css));
    let n = 2;
    while (used.has(`${css(from)}-${n}`)) n++;
    const to = `${css(from)}-${n}`;
    RENAME[what](b, from, to);
    out.push({ what, from, to });
  }
  return out;
};
