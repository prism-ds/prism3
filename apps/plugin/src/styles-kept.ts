/**
 * A STYLE SOMEBODY CHANGED BY HAND IS KEPT (#678, owner decision Q-HE4 A), its description included: what `write-differs.ts` does for variables, over the four kinds of style Theme writes.
 *
 * KEPT WHOLE. What Theme left is one hash a style, so a changed one is known as changed, not by which setting. Its effects, fills, grid or text settings stay as they are, every one.
 * ITS DESCRIPTION IS ASKED APART, as a variable's is (`variable-details.ts`): words somebody wrote stay on a style whose look is written, and the other way round.
 *
 * ASKED OF THE LIVE STYLE, as the first of its settings would be written. A writer sets all of one style's in one turn, so nothing can come between.
 *
 * THE WRITERS DON'T KNOW. They are handed a stand-in that reads Figma's own style and drops what isn't to be written. `write-styles.ts` reads a shadow back to find a field Figma lost, so the stand-in
 * answers with what it was given: a kept style is no failed write, which would leave Theme due for good. That file also draws every component's styles, so it stays as it is.
 */
import type { HandValues } from './hand-values';
import { holdsAlready } from './older-file';
import { styleValue } from './file-moved';
import type { StyleKind } from './theme-detail';
import type { ThemeHost } from './theme-ports';
import type { VariableDetails } from './variable-details';
import { holdsLook, holdsRow } from './write-differs';
import type { TextStyleNode, TextStylesApi } from './write-text-styles';
import { textApiOf } from './theme-ports';

type Obj = Record<string, any>;
/** What a style looks like: every setting Theme writes on one, by its name there. */
const LOOK: ReadonlySet<string> = new Set(['effects', 'paints', 'layoutGrids', 'fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textCase', 'textDecoration', 'textDecorationThickness', 'textDecorationOffset']);
const reals = new WeakMap<object, object>();
/** Figma's own style under a stand-in, to read what it holds. */
export const realStyle = <T extends object>(s: T): T => (reals.get(s) as T | undefined) ?? s;

export type KeptStyles = { readonly host: ThemeHost; readonly text: TextStylesApi };
export const keptStyles = (host: ThemeHost, hands: HandValues | null, details: VariableDetails): KeptStyles => {
  /** A style whose look is what Theme wants already is no edit, whoever made it so. */
  const plain = new WeakSet<object>(), standIns = new WeakMap<object, object>();
  const standIn = <T extends object>(kind: StyleKind, real: T, made = false): T => {
    const had = standIns.get(real);
    if (had) return had as T;
    const s = real as Obj, given = new Map<string, unknown>();
    let keep: boolean | undefined;
    const theirs = (field?: string, want?: unknown): boolean => (keep ??= !made && !!hands && !plain.has(real) && !(field && ['effects', 'paints', 'layoutGrids'].includes(field) && holdsAlready(s, field, want))
      && hands.theirs(s.id, '', styleValue(s as never), () => s.name));
    const out = new Proxy({}, {
      has: (_, k) => k in s,
      get: (_, k: string) => {
        if (given.has(k)) return given.get(k);
        const x = s[k];
        if (k === 'setBoundVariable') return (...a: unknown[]) => { if (!theirs()) x.apply(s, a); };
        return typeof x === 'function' ? x.bind(s) : x;
      },
      set: (_, k: string, x) => {
        if (k === 'description') {
          const key = `${kind}/${s.name}`;   // as the stamp knows a style, since a duplicate gives it another id (#7173)
          if (made) details.made(key);
          if (!details.asked(key, () => s.name, 'description', s.description, x, true) && s.description !== x) s.description = x;
        } else if (LOOK.has(k) && theirs(k, x)) given.set(k, x);
        else s[k] = x;
        return true;
      },
    }) as T;
    reals.set(out, real);
    standIns.set(real, out);
    return out;
  };
  const list = <T extends object>(kind: StyleKind, read: () => Promise<readonly T[]>) => async (): Promise<T[]> => (await read()).map((s) => standIn(kind, s));
  const wrapped = {
    root: host.root, variables: host.variables,
    getLocalEffectStylesAsync: list('effect', () => host.getLocalEffectStylesAsync()), createEffectStyle: () => standIn('effect', host.createEffectStyle(), true),
    getLocalPaintStylesAsync: list('paint', () => host.getLocalPaintStylesAsync()), createPaintStyle: () => standIn('paint', host.createPaintStyle(), true),
    getLocalGridStylesAsync: list('grid', () => host.getLocalGridStylesAsync()), createGridStyle: () => standIn('grid', host.createGridStyle(), true),
    getLocalTextStylesAsync: list('text', () => host.getLocalTextStylesAsync()), createTextStyle: () => standIn('text', host.createTextStyle(), true),
    loadFontAsync: (f: { family: string; style: string }) => host.loadFontAsync(f), listAvailableFontsAsync: () => host.listAvailableFontsAsync(),
  } as unknown as ThemeHost;
  const holds: NonNullable<TextStylesApi['holds']> = (s, row, font, vars) => {
    const real = realStyle(s) as TextStyleNode;
    if (holdsLook(real, row, font, vars)) plain.add(real);
    return holdsRow(real, row, font, vars);
  };
  return { host: wrapped, text: { ...textApiOf(wrapped), holds } };
};
