/** Prism3 engine — Color: the canonical status hues, the palette names the engine always mints, the red-territory
 *  test the danger palette is carved by, and the disabled-ink contrast floor.
 *
 *  Split out of `theme.ts` (#3698 R5), which re-exports its public names unchanged.
 */
import { autoPlaceStep, generateRamp, peakChromaL, type Step } from './ramp';
import { ACHROMATIC_C, hex, maxChroma, oklchToRgb } from './color';
import type { BrandInput, OffWhitePage, OKLCH } from './theme-types';

// ---- canonical status hues (engine-supplied; a brand need not specify them) ----
export const STATUS_DEFAULTS: Record<'success' | 'warning' | 'danger' | 'info', OKLCH & { chroma: number }> = {
  success: { l: 0.55, c: 0.15, h: 145, chroma: 0.15 },
  warning: { l: 0.55, c: 0.15, h: 75, chroma: 0.15 },
  danger: { l: 0.55, c: 0.17, h: 27, chroma: 0.17 },
  info: { l: 0.55, c: 0.13, h: 245, chroma: 0.13 },
};

// Palette names the engine always mints — a brandColor may not collide with these, else
// `new Map(palettes)` / `palette[name] = node` (last-wins) would let a brandColor named
// `neutral`/`primary` REPLACE the ramp the whole surface model is built on, or a status name
// silently replace the brandColor — gates stay green on corrupted output (CR-03). Includes the
// tree.ts base swatches (`white`/`black`/`transparent`/`*-alpha`).
export const RESERVED_PALETTES = new Set(['primary', 'neutral', 'success', 'warning', 'info', 'danger', 'white', 'black', 'transparent', 'black-alpha', 'white-alpha']);
/** Whether `name` is a palette the engine always mints, so a brand color may not take it (#3562: the studio's
 *  rename checks this rather than keeping its own list). */
export const isReservedPalette = (name: string): boolean => RESERVED_PALETTES.has(name);
// A brandColor name is a palette slug: it becomes a `{root.palette.<name>.<step>}` alias path,
// so it must be a single lowercase kebab segment — no dots (break alias paths), spaces, or
// symbols (also closes the CR-07 XSS vector at the source: an HTML-metachar name can't validate).
export const PALETTE_NAME_RE = /^[a-z][a-z0-9-]*$/;

/** Angular distance between two hues (degrees, 0..180). */
export const hueDist = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
// A hue in the red window still needs enough chroma to READ as red — below this it's a warm
// grey/greige, not a danger signal (M-05). Reusing such a primary for `danger` would collapse
// destructive signaling to a near-neutral. ~0.08 is the floor where a red starts to register.
export const RED_CHROMA_FLOOR = 0.08;
/** Is this primary a SATURATED red — close enough in hue AND chromatic enough to BE the danger
 *  hue? A red-ish but desaturated (greige) primary is not red: danger must carve its own. */
export const inRedTerritory = (hue: number, chroma: number): boolean =>
  hueDist(hue, STATUS_DEFAULTS.danger.h) <= 20 && chroma >= RED_CHROMA_FLOOR;

/** Generate a vivid, unanchored status ramp from a canonical hue. */
export const statusRamp = (hue: number, chroma: number): Step[] =>
  generateRamp({ hue, chroma, peakL: peakChromaL(hue) });

/** The gray ramp a brand's `neutral` builds, and the hue its shadow tint follows by default: the pinned gray's when one
 *  is pinned, else the primary's under Follow primary, else the custom tint's. One binding for the ramp and the shadow
 *  (#2184), so the shadow cannot follow a stored `neutral.hue` the ramp does not use. `tintHue` is null for a gray with
 *  no hue, read off the CHROMA that builds the ramp, never off a converter's noise hue (#2241, owner Q58 B, Q73 A); a
 *  hue-less primary gives Follow primary no hue to follow, so its grays are gray (owner Q87 A). `palette` names the
 *  ramp in a refused pin's message. */
export const neutralRamp = (n: BrandInput['neutral'], primary: OKLCH, palette = 'neutral'): { hue: number; chroma: number; tintHue: number | null; steps: Step[] } => {
  const hue = n.anchor ? n.anchor.h : n.auto ? primary.h : n.hue;
  const chroma = n.anchor ? n.anchor.c : n.auto && primary.c < ACHROMATIC_C ? 0 : n.chroma;
  const steps = generateRamp({ hue, chroma, ...(n.anchor ? { anchor: { oklch: n.anchor, stepNum: autoPlaceStep(n.anchor.l) } } : {}), ...(n.pins?.length ? { palette, pins: n.pins } : {}) });
  return { hue, chroma, tintHue: chroma < ACHROMATIC_C ? null : hue, steps };
};
/** The off-white page (#5976, owner Q-P4.7 A): lighter than any gray step, which loses its tint toward white. Each tier is
 *  the grays' hue at one held strength; cards above the page are white. */
const OFF_WHITE_L = { '025': 0.978, '050': 0.956, '100': 0.934 } as const;
/** The strongest tint the page takes (owner Q-P4.9 A), whether it follows the grays or `surfaces.<mode>.tint` sets it. */
export const OFF_WHITE_TINT_MAX = 0.02;
/** The palette family an off-white page ships under: the file's own brand's, or an added brand's, named as its other palettes
 *  are (`<brand>-neutral`). A brand has one light mode, so one page. */
export const offWhiteFamily = (brand?: string): string => (brand ? `${brand}-off-white` : 'off-white');
export const offWhitePage = (brand: string | undefined, grays: { hue: number; chroma: number }, tint?: number): OffWhitePage => {
  const chroma = Math.min(tint ?? grays.chroma, OFF_WHITE_TINT_MAX);
  const steps = (['025', '050', '100'] as const).map((key) => {
    const l = OFF_WHITE_L[key], rgb = oklchToRgb({ l, c: Math.min(chroma, maxChroma(l, grays.hue)), h: grays.hue });
    return { key, rgb, hex: hex(rgb) };
  });
  return { palette: offWhiteFamily(brand), hue: grays.hue, chroma, steps };
};
/** The most chroma a hero can carry and still count as having no hue (#5976, owner Q-R10.4 B): black, white, gray, and a gray with a
 *  tint too faint to see on a button. Higher than `ACHROMATIC_C`, which asks whether a color has a hue to MEASURE. */
export const HUELESS_HERO_C = 0.015;
/** The highest chroma a gray ramp takes (`neutral.chroma`). */
export const NEUTRAL_CHROMA_MAX = 0.03;
/** The lowest disabled-ink contrast this system will emit, on either branch. 3:1 is the
 *  SC 1.4.11 non-text / SC 1.4.3 large-text threshold and where Primer + USWDS sit — the
 *  lowest ratio defensibly called legible. Below this we'd be relying on the WCAG
 *  inactive-component exemption, which this system deliberately does not do. */
export const DISABLED_FLOOR_MIN = 3;
/** The `'full'` branch's fixed promise, and the ceiling of the `'reduced'` dial: AA text. */
export const DISABLED_FLOOR_MAX = 4.5;
/** Normalize `disabledStrategy`, absorbing the two legacy aliases. Both map to `'reduced'`:
 *  `'accessible'` was already a gated floor, and `'conventional'` (~2:1, ungated) is retired
 *  because the floor is now absolute. Single source of truth for `brandTheme` + the read-model. */
export const normalizeDisabledStrategy = (s: string | undefined): 'full' | 'reduced' =>
  s === 'full' ? 'full' : 'reduced';
/** Normalize `disabledMin` into [3, 4.5]. A legacy `'conventional'` input carried no floor of
 *  its own (it targeted ~2:1), so it lands on the 3:1 minimum — RAISING its contrast. */
export const normalizeDisabledMin = (strategy: string | undefined, min: number | undefined): number => {
  if (strategy === 'conventional') return DISABLED_FLOOR_MIN;
  return Math.min(DISABLED_FLOOR_MAX, Math.max(DISABLED_FLOOR_MIN, min ?? DISABLED_FLOOR_MIN));
};
