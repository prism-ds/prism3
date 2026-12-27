/**
 * Prism3 engine — the weights a known face ships, and the nearest of them (#5224, owner decision 2026-12-10, option 1).
 *
 * ONE LIST, read by both readers. Before #5224 this map lived only in the Studio (`apps/studio/src/ui/fonts.ts`), where
 * it warned; the emission had no list of a face's weights, so a style asking for a weight its face lacks shipped that
 * weight anyway (Figma skipped the style, a browser faked the weight). The Studio's Type page and the engine now read
 * this one map: the engine refuses an explicit pick the face lacks and moves a derived one to the nearest weight it
 * has (`theme-brand.ts`), and the Type page disables the same picks and previews the same nearest weight.
 *
 * AN UNKNOWN FACE IS NEVER GUARDED OR MOVED. The map is curated and best-effort: a face missing from it returns null,
 * and every reader treats null as "ships whatever is asked", as the Studio's warning always has.
 *
 * Keys match case-insensitively against the family's primary name. Pure data and arithmetic: no imports, no I/O.
 */

/** The whole ladder, for a face that ships every step of it. */
const EVERY: readonly number[] = [100, 200, 300, 400, 500, 600, 700, 800, 900];
/** A curated map of common families to the numeric weights they ship, upright (each also has an italic unless noted). */
export const KNOWN_WEIGHTS: Readonly<Record<string, readonly number[]>> = {
  'Inter': EVERY,
  'Roboto': EVERY, 'Roboto Mono': [100, 200, 300, 400, 500, 600, 700],
  'Clash Display': [200, 300, 400, 500, 600, 700], 'JetBrains Mono': [100, 200, 300, 400, 500, 600, 700, 800],
  'Helvetica': [400, 700], 'Helvetica Neue': [400, 700], 'Arial': [400, 700],
  'Georgia': [400, 700], 'Times New Roman': [400, 700],
  'Space Grotesk': [300, 400, 500, 600, 700], 'DM Sans': EVERY, 'DM Mono': [300, 400, 500],
  'IBM Plex Sans': [100, 200, 300, 400, 500, 600, 700], 'IBM Plex Mono': [100, 200, 300, 400, 500, 600, 700],
  'Work Sans': EVERY, 'Manrope': [200, 300, 400, 500, 600, 700, 800],
  'Poppins': EVERY, 'Montserrat': EVERY,
  'Lato': [100, 300, 400, 700, 900], 'Open Sans': [300, 400, 500, 600, 700, 800], 'Nunito': [200, 300, 400, 500, 600, 700, 800, 900],
  'Source Sans 3': [200, 300, 400, 500, 600, 700, 800, 900], 'Source Serif 4': [200, 300, 400, 500, 600, 700, 800, 900],
  // #1727 part 2: the Prism3 default theme's display face until #5185 slice E. It ships 400 to 900, each with an italic.
  'Playfair Display': [400, 500, 600, 700, 800, 900],
  // #5185 slice E: the Prism3 default theme's display face from the 2026-12-08 review; Brand B's since #5384, italic.
  // One weight, 400, with an italic.
  'Instrument Serif': [400],
};
const KNOWN_WEIGHTS_LC: Record<string, readonly number[]> = Object.fromEntries(Object.entries(KNOWN_WEIGHTS).map(([k, v]) => [k.toLowerCase(), v]));

/** The known faces that ship NO italic (#5346, #5370), each named as in `KNOWN_WEIGHTS`: the "unless noted" of its header.
 *  `knownCutsOf` reports such a face's weights upright only, so an italic asked of it draws its nearest upright cut.
 *  Clash Display: its publisher, Fontshare, lists six styles, the weights alone.
 *  Manrope (200 to 800) and Space Grotesk (300 to 700): Google Fonts' own family metadata
 *  (fonts.google.com/metadata/fonts) lists upright weights only, no `...i` variant as Inter has, and its CSS API refuses
 *  an italic request for either (`css2?family=Manrope:ital,wght@1,400` answers 400, "Font family not found"). */
export const NO_ITALIC: ReadonlySet<string> = new Set(['Clash Display', 'Manrope', 'Space Grotesk']);
const NO_ITALIC_LC = new Set([...NO_ITALIC].map((k) => k.toLowerCase()));

/** The known weight list for a family's primary name, or null when the family is unknown (never guarded or moved). */
export const knownWeightsOf = (fontName: string | undefined): readonly number[] | null =>
  (fontName ? KNOWN_WEIGHTS_LC[fontName.trim().toLowerCase()] ?? null : null);

const KNOWN_NAME_LC: Record<string, string> = Object.fromEntries(Object.keys(KNOWN_WEIGHTS).map((k) => [k.toLowerCase(), k]));
/** A known family's own spelling, the one Figma loads (`dm sans` → `DM Sans`), or null when the family is unknown (#5642). */
export const knownNameOf = (fontName: string): string | null => KNOWN_NAME_LC[fontName.trim().replace(/\s+/g, ' ').toLowerCase()] ?? null;

/** The weight nearest `weight` among `weights`. A TIE GOES TO THE HEAVIER weight (owner decision on #5224): a style
 *  asking for 500 on a face with 400 and 600 draws 600. `weights` must be non-empty. */
export const nearestWeight = (weights: readonly number[], weight: number): number =>
  weights.reduce((a, w) => {
    const d = Math.abs(w - weight) - Math.abs(a - weight);
    return d < 0 || (d === 0 && w > a) ? w : a;
  });

/** The weights Figma has a style name for (`emit-figma-font.ts` holds the names). A weight between them takes the nearest
 *  one's name (#6105), by the same rule. */
export const NAMED_WEIGHTS: readonly number[] = EVERY;

/** One cut of a family: a numeric weight, upright or italic. */
export type FaceCut = { readonly weight: number; readonly italic: boolean };

/** A known family's cuts from `KNOWN_WEIGHTS`, each weight upright and, unless the face is in `NO_ITALIC`, italic; or
 *  null for an unknown family. */
export const knownCutsOf = (family: string): FaceCut[] | null => {
  const known = knownWeightsOf(family);
  const italic = !NO_ITALIC_LC.has(family.trim().toLowerCase());
  return known ? known.flatMap((weight) => [{ weight, italic: false }, ...(italic ? [{ weight, italic: true }] : [])]) : null;
};

/** The real cut to draw for `weight`: the nearest in the asked style (upright or italic) when the family has one, else
 *  the nearest of any. A tie takes the HEAVIER cut, the rule the engine moves a derived weight by (`nearestWeight`). */
export const nearestCut = (cuts: readonly FaceCut[], weight: number, italic: boolean): FaceCut => {
  const pool = cuts.some((c) => c.italic === italic) ? cuts.filter((c) => c.italic === italic) : cuts;
  const w = nearestWeight(pool.map((c) => c.weight), weight);
  return pool.find((c) => c.weight === w)!;
};

/** The shape `faceLacks` reads: a built theme's `typography`, structurally, so this file imports nothing. */
type TypographyLike = {
  readonly families: readonly { readonly group: string; readonly stack: readonly string[]; readonly variable: boolean }[];
  readonly weightRoles: readonly { readonly role: string; readonly value: number }[];
  readonly familiesByMode?: Readonly<Record<string, readonly { readonly group: string; readonly stack: readonly string[]; readonly variable: boolean }[]>>;
  readonly weightRolesByMode?: Readonly<Record<string, readonly { readonly role: string; readonly value: number }[]>>;
};
/** Whether category `group`'s known face lacks the number weight role `role` is worth: in the base, or in a mode with
 *  its own faces or weights. The first gap found, or null when every face has it or is unknown or variable. The one
 *  check the engine refuses an explicit pick by (`theme-brand.ts`) and the Type page disables a pick by. `skip` leaves a
 *  mode out (null is the base). */
export const faceLacks = (ty: TypographyLike, group: string, role: string, skip?: (mode: string | null) => boolean):
  { readonly face: string; readonly weight: number; readonly has: readonly number[]; readonly mode: string | null } | null => {
  const modes = [...new Set([...Object.keys(ty.familiesByMode ?? {}), ...Object.keys(ty.weightRolesByMode ?? {})])];
  for (const mode of [null, ...modes]) {
    if (skip?.(mode)) continue;
    const fams = (mode && ty.familiesByMode?.[mode]) || ty.families;
    const roles = (mode && ty.weightRolesByMode?.[mode]) || ty.weightRoles;
    const b = fams.find((f) => f.group === group);
    const face = b?.stack[0];
    const has = b && !b.variable ? knownWeightsOf(face) : null;
    const weight = roles.find((w) => w.role === role)?.value;
    if (face && has && weight !== undefined && !has.includes(weight)) return { face, weight, has, mode };
  }
  return null;
};
