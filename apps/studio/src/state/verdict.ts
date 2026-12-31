/**
 * The contrast verdict (UI redesign S1.3, `docs/superpowers/ui-redesign/implementation-plan.md` §3.5).
 * DOM-free, so `test-verdict-count.ts` imports it in Node.
 *
 * WHAT IT COUNTS (v4 review Q2; #6057): every contrast check the engine holds the brand to, in every mode it ships, as
 * the engine lists them (`contrastChecks`, which its own `modeChecks` counts too). That is each role with a floor on its
 * own ground, and since #6057 each second ground a role is also held on, as a pair of its own. Until then those were
 * left out, so "All pairs" was said over a pair the engine reported. A pair fails when its ratio is below its floor.
 *
 * WHICH MODES ARE DERIVED: the engine's own mode registry (`BUILTIN_MODES`) says. A built-in mode whose
 * kind is not `standard` (high contrast and wireframe) is generated from light or dark and never edited
 * by hand; the mode control hatches it. A custom mode is customizable, so it is not derived, except an added brand's
 * high contrast, which the engine generates from that brand's light and dark (#4472): the resolved theme lists it with a
 * high-contrast `base`, which no mode in the input can have.
 *
 * COST. One `resolveAllModes` per resolved theme. It is cached by the theme object's identity, and the
 * store makes a new theme object on every successful rebuild, so the bar and Color › Contrast share one
 * count per edit.
 */
import { BUILTIN_MODES, contrastChecks, resolveAllModes, type Theme } from '@prism3/engine';

export type ModeCount = { readonly mode: string; readonly n: number; readonly f: number };
export type Verdict = {
  /** Contrast checks summed over every mode. */
  readonly total: number;
  /** Of those, how many sit below their floor. */
  readonly fail: number;
  /** Per mode, in the order asked for. */
  readonly per: readonly ModeCount[];
  /** How many modes have at least one pair below its floor. */
  readonly modesFailing: number;
};

let cache: { theme: Theme; modes: string; v: Verdict } | null = null;
let resolved: { theme: Theme; all: ReturnType<typeof resolveAllModes> } | null = null;

let runs = 0;
/** How many times `resolvedModes` has resolved a theme (a cache miss). `test-store.ts` reads it to hold one resolve per
 *  edit (#4234). */
export const resolveRuns = (): number => runs;
/** Every mode's resolved roles for `theme`, cached by the theme's identity. The store's resolve fills it (it hands these
 *  to `resolvePreview`, #4234), the verdict reads it, and so does any preview that needs a role's resolved color (S2: the
 *  Palettes preview reads the page color it draws its specimens on), so one edit costs one resolve however many readers
 *  there are. */
export const resolvedModes = (theme: Theme): ReturnType<typeof resolveAllModes> => {
  if (resolved && resolved.theme === theme) return resolved.all;
  runs++;
  resolved = { theme, all: resolveAllModes(theme) };
  return resolved.all;
};

/** The verdict for `theme`, over `modes` in that order (the order the mode control shows). */
export const verdictOf = (theme: Theme, modes: readonly string[]): Verdict => {
  const key = modes.join(' ');
  if (cache && cache.theme === theme && cache.modes === key) return cache.v;
  const byMode = new Map(resolvedModes(theme).map((m) => [m.mode as string, m]));
  const per = modes.map((mode) => {
    const m = byMode.get(mode), checks = m ? contrastChecks(m, theme.colorFormat) : [];
    return { mode, n: checks.length, f: checks.filter((c) => c.ratio + 1e-9 < c.min).length };
  });
  const v: Verdict = {
    total: per.reduce((s, m) => s + m.n, 0),
    fail: per.reduce((s, m) => s + m.f, 0),
    per,
    modesFailing: per.filter((m) => m.f > 0).length,
  };
  cache = { theme, modes: key, v };
  return v;
};

/** Is `mode` generated from another (high contrast, wireframe) rather than edited? What the engine generates for an added
 *  brand, a dark of a mode that has none included (#5642), is read off the theme last resolved, which the store resolves
 *  on every edit. */
export const isDerived = (mode: string): boolean => BUILTIN_MODES.some((d) => d.name === mode && d.kind !== 'standard')
  || !!resolved?.theme.customModes?.find((c) => c.name === mode)?.generated;
/** The mode a derived one is made from, which is where its settings are: the file's Light or Dark, or in an added brand the
 *  one it holds itself. */
export const madeFrom = (mode: string): string => {
  const customs = resolved?.theme.customModes ?? [], custom = customs.find((c) => c.name === mode);
  const dark = BUILTIN_MODES.find((d) => d.name === (custom?.base ?? mode))?.family === 'dark';
  const own = custom?.brand === undefined ? [] : customs.filter((c) => c.brand === custom.brand && !c.generated);
  if (own.length) return (own.find((c) => (c.base === 'dark') === dark) ?? own[0]!).name;
  return dark && resolved?.all.some((m) => m.mode === 'dark') ? 'dark' : 'light';
};
/** The built-in mode `mode` stands in: a custom mode's base, or itself. */
export const baseOf = (mode: string): string => resolved?.theme.customModes?.find((c) => c.name === mode)?.base ?? mode;

const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;

/** The verdict's line on the top bar (concept v6's `verdictText`, verbatim). */
export const verdictLine = (v: Verdict): string =>
  v.fail ? `${v.fail} of ${v.total} below floor, ${plural(v.modesFailing, 'mode')}` : `All ${v.total} pairs at or above floor`;
